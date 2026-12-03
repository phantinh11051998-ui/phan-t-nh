"use strict";

const $ = (id) => document.getElementById(id);
const modes = { vocab: "Từ vựng", read: "Đọc hiểu", typing: "Luyện gõ", cloze: "Điền từ", flash: "Flashcard", quiz: "Trắc nghiệm", review: "Ôn từ", listen: "Luyện nghe", book: "Trang sách" };
const units = [];
const lessons = [];
let unit;
let lesson;
for (const line of curriculum.trim().split("\n")) {
  if (line.startsWith("# ")) {
    const [zh, vi] = line.slice(2).split("|");
    unit = { zh, vi, number: units.length + 1, lessons: [] };
    units.push(unit);
  } else if (line.startsWith("@ ")) {
    const [page, answer, zh, vi] = line.slice(2).split("|");
    const sub = unit.lessons.length + 1;
    lesson = { id: unit.number + "-" + sub, page: Number(page), answer: Number(answer), zh, vi, unit, track: String(unit.number).padStart(2, "0") + "-" + sub, words: [] };
    unit.lessons.push(lesson);
    lessons.push(lesson);
  } else {
    const [zh, py, vi] = line.split("|");
    lesson.words.push({ zh, py, vi, id: lesson.id + ":" + zh });
  }
}

for (const item of lessons) {
  const practice = practiceReadings[item.id];
  const words = [...practice.passage.matchAll(/\[([^\]]+)\]/g)].map((match) => {
    const [zh, py, vi] = match[1].split("|");
    const existing = item.words.find((word) => word.zh === zh);
    if (existing) {
      existing.inReading = true;
      return existing;
    }
    const word = { zh, py, vi, id: item.id + ":" + zh, inReading: true };
    item.words.push(word);
    return word;
  });
  const readingWords = [...words];
  for (const [zh, py, vi] of practice.glossary) {
    let word = item.words.find((entry) => entry.zh === zh);
    if (!word) {
      word = { zh, py, vi, id: item.id + ":" + zh };
      item.words.push(word);
    }
    word.inReading = true;
    readingWords.push(word);
  }
  item.practice = { ...practice, words, readingWords: [...new Map(readingWords.map((word) => [word.id, word])).values()] };
}

const bookParts = [1, 62, 118, 178, 238, 296, 357];
const twLocale = "zh-TW";
const stored = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
};
const persist = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { notify("Trình duyệt đang giới hạn việc lưu tiến độ trên thiết bị này."); }
};
const saved = new Set(stored("b2-saved", []));
let state;
let pdfUrl;
const tracks = new Map();
let flashIndex = 0;
let flipped = false;
let quiz;
let statusTimer;

const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"})[char]);
const path = (item, mode = "vocab") => "#" + item.id + "/" + mode;
const speaker = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5ZM15 9a4 4 0 0 1 0 6m2.5-8.5a7.5 7.5 0 0 1 0 11"/></svg>';

function notify(message) {
  $("status").textContent = message;
  $("status").hidden = false;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { $("status").hidden = true; }, 6500);
}

function taiwanVoices() {
  return (window.speechSynthesis?.getVoices() ?? []).filter((voice) =>
    /^(zh|cmn)(-hant)?-tw$/i.test(voice.lang.replaceAll("_", "-")));
}

function speak(word) {
  const voices = taiwanVoices();
  const voice = voices.find((choice) => choice.name === stored("b2-voice", "")) ??
    voices.find((choice) => /Hsiao|YunJhe|曉|雲哲/i.test(choice.name)) ?? voices[0];
  if (!voice) {
    notify("Thiết bị chưa có giọng Hoa ngữ Đài Loan (zh-TW). Bạn có thể dùng MP3 gốc ở mục Luyện nghe.");
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = twLocale;
  utterance.voice = voice;
  utterance.rate = .85;
  utterance.onerror = (event) => {
    if (!["canceled", "interrupted"].includes(event.error)) notify("Giọng Đài Loan chưa phát được. Hãy thử chọn giọng khác trong mục Luyện nghe.");
  };
  window.speechSynthesis.speak(utterance);
}

function showNav() {
  const previouslyOpen = [...$("chapters").querySelectorAll("details[open]")].map((element) => Number(element.dataset.unit));
  $("chapters").innerHTML = units.map((group) => `<details data-unit="${group.number}" ${group === state.lesson.unit || previouslyOpen.includes(group.number) ? "open" : ""}><summary><span class="unit-number">${String(group.number).padStart(2, "0")}</span>${esc(group.vi)}</summary><div class="lesson-links">${group.lessons.map((item) => `<a class="lesson-link" href="${path(item)}" ${item === state.lesson ? 'aria-current="page"' : ""}><small>${item.id}</small><span>${esc(item.vi)}</span></a>`).join("")}</div></details>`).join("");
  $("modes").innerHTML = Object.entries(modes).map(([key, title]) => `<a href="${path(state.lesson, key)}" ${key === state.mode ? 'aria-current="page"' : ""}>${title}</a>`).join("");
}

function navigate() {
  const [id, mode] = location.hash.slice(1).split("/");
  const item = lessons.find((entry) => entry.id === id) ?? lessons[0];
  const currentMode = Object.hasOwn(modes, mode) ? mode : "vocab";
  if (state && state.lesson !== item) {
    $("chapters").querySelector(`[data-unit="${state.lesson.unit.number}"]`)?.removeAttribute("open");
    toggleMenu(false);
    window.scrollTo(0, 0);
  }
  window.speechSynthesis?.cancel();
  state = { lesson: item, mode: currentMode };
  persist("b2-route", path(item, currentMode));
  flashIndex = 0;
  flipped = false;
  quiz = null;
  document.title = item.vi + " | Sổ tay Hoa ngữ B2";
  $("crumb-unit").textContent = "Chương " + item.unit.number;
  $("crumb-lesson").textContent = "Bài " + item.id;
  $("lesson-meta").textContent = "Bài " + item.id + " · " + item.unit.vi;
  $("lesson-title").textContent = item.vi;
  $("lesson-zh").textContent = item.zh;
  showNav();
  const index = lessons.indexOf(item);
  const prev = lessons[index - 1], next = lessons[index + 1];
  $("pager").innerHTML = (prev ? `<a class="button" href="${path(prev)}">← Bài ${prev.id}</a>` : "") + (next ? `<a class="button" href="${path(next)}">Bài ${next.id} →</a>` : "");
  render();
}

const normalize = (value) => value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");
function wordTable() {
  const term = normalize($("search").value.trim());
  const filtered = state.lesson.words.filter((word) => (!$("saved-only").checked || saved.has(word.id)) &&
    (!$("reading-only").checked || word.inReading) &&
    [word.zh, word.py, word.vi].some((value) => normalize(value).includes(term)));
  $("vocab-count").textContent = filtered.length + " / " + state.lesson.words.length + " mục";
  $("rows").innerHTML = filtered.length ? filtered.map((word) => `<tr><td class="hanzi" lang="zh-Hant-TW">${esc(word.zh)}</td><td class="pinyin">${esc(word.py)}</td><td>${esc(word.vi)}</td><td class="actions"><button class="icon-button" data-speak="${esc(word.zh)}" aria-label="Nghe ${esc(word.zh)}" title="Phát giọng zh-TW">${speaker}</button><button class="icon-button" data-save="${esc(word.id)}" aria-pressed="${saved.has(word.id)}" aria-label="Lưu từ ${esc(word.zh)}" title="Lưu từ">${saved.has(word.id) ? "★" : "☆"}</button></td></tr>`).join("") : '<tr><td colspan="4" class="empty">Không có từ phù hợp với bộ lọc.</td></tr>';
}

function renderVocab() {
  const label = state.lesson.unit.number > 2 ? "Từ vựng bổ trợ" : "Từ vựng";
  $("content").innerHTML = `<div class="section-head"><div><h2>${label} bài ${state.lesson.id}</h2><span class="muted" id="vocab-count" aria-live="polite"></span></div><a class="button primary" href="${path(state.lesson, "flash")}">Ôn bằng thẻ →</a></div>
    <div class="filters"><input class="filter-input" type="search" id="search" aria-label="Tìm từ vựng trong bài" placeholder="Tìm chữ Hán, pinyin hoặc nghĩa tiếng Việt…"><label><input type="checkbox" id="reading-only"> Từ trong bài đọc</label><label><input type="checkbox" id="saved-only"> Chỉ từ đã lưu</label></div>
    <div class="table-wrap"><table aria-label="Từ vựng trong bài"><thead><tr><th scope="col">Chữ Hán</th><th scope="col">Pinyin</th><th scope="col">Nghĩa tiếng Việt</th><th scope="col" class="actions">Nghe / Lưu</th></tr></thead><tbody id="rows"></tbody></table></div>`;
  $("search").addEventListener("input", wordTable);
  $("reading-only").addEventListener("change", wordTable);
  $("saved-only").addEventListener("change", wordTable);
  wordTable();
}

function flashContent() {
  const words = state.lesson.words;
  const word = words[flashIndex];
  $("flash-count").textContent = "Thẻ " + (flashIndex + 1) + " / " + words.length;
  $("flash-card").innerHTML = `<strong lang="zh-Hant-TW">${esc(word.zh)}</strong>${flipped ? `<span class="pinyin">${esc(word.py)}</span><br>${esc(word.vi)}` : '<span class="muted">Bấm để xem pinyin và nghĩa</span>'}`;
  $("flash-card").setAttribute("aria-pressed", flipped);
  $("flash-voice").dataset.speak = word.zh;
  $("flash-prev").disabled = flashIndex === 0;
  $("flash-next").disabled = flashIndex === words.length - 1;
}

function renderFlash() {
  $("content").innerHTML = `<section class="panel"><div class="section-head"><h2>Flashcard</h2><span id="flash-count" class="muted" aria-live="polite"></span></div>
    <button class="flash" id="flash-card" type="button"></button>
    <div class="controls"><button id="flash-prev">← Thẻ trước</button><button id="flash-next">Thẻ sau →</button><button id="flash-voice">Nghe từ</button></div></section>`;
  $("flash-card").onclick = () => { flipped = !flipped; flashContent(); };
  $("flash-prev").onclick = () => { flashIndex--; flipped = false; flashContent(); };
  $("flash-next").onclick = () => { flashIndex++; flipped = false; flashContent(); };
  flashContent();
}

function shuffled(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

function renderQuiz() {
  quiz ??= { words: shuffled(state.lesson.words).slice(0, 10), index: 0, score: 0, chosen: null, options: null };
  const word = quiz.words[quiz.index];
  if (!word) {
    $("content").innerHTML = `<section class="panel"><h2>Kết quả</h2><p>Bạn trả lời đúng <strong>${quiz.score}/${quiz.words.length}</strong> câu.</p><button id="quiz-restart" class="primary">Làm lượt mới</button></section>`;
    $("quiz-restart").onclick = () => { quiz = null; renderQuiz(); };
    return;
  }
  quiz.options ??= shuffled([word.vi, ...shuffled([...new Set(state.lesson.words.map((item) => item.vi))].filter((vi) => vi !== word.vi)).slice(0, 3)]);
  const answered = quiz.chosen !== null;
  $("content").innerHTML = `<section class="panel"><div class="section-head"><h2>Chọn nghĩa đúng</h2><span class="muted">Câu ${quiz.index + 1} / ${quiz.words.length}</span></div>
    <p class="hanzi" lang="zh-Hant-TW">${esc(word.zh)}</p>
    <div class="options">${quiz.options.map((vi, index) => `<button data-option="${index}" ${answered ? "disabled" : ""} class="${answered && vi === word.vi ? "correct" : answered && index === quiz.chosen ? "wrong" : ""}">${esc(vi)}</button>`).join("")}</div>
    <p role="status">${answered ? (quiz.options[quiz.chosen] === word.vi ? "Đúng!" : "Đáp án đúng là " + esc(word.vi) + ".") : ""}</p>
    ${answered ? '<button id="quiz-next" class="primary">Tiếp tục →</button>' : ""}</section>`;
  $("content").querySelectorAll("[data-option]").forEach((button) => {
    button.onclick = () => {
      quiz.chosen = Number(button.dataset.option);
      quiz.score += Number(quiz.options[quiz.chosen] === word.vi);
      renderQuiz();
      $("quiz-next").focus();
    };
  });
  if (answered) $("quiz-next").onclick = () => { quiz.index++; quiz.chosen = null; quiz.options = null; renderQuiz(); $("content").querySelector("button").focus(); };
}

function voiceOptions() {
  const select = $("voice-select");
  if (!select) return;
  const voices = taiwanVoices();
  select.replaceChildren(new Option(voices.length ? "Chọn tự động" : "Chưa có giọng zh-TW", ""),
    ...voices.map((voice) => new Option(voice.name, voice.name)));
  select.value = voices.some((voice) => voice.name === stored("b2-voice", "")) ? stored("b2-voice", "") : "";
  select.disabled = !voices.length;
}

function renderListen() {
  const track = state.lesson.track;
  const url = tracks.get(track) ?? "./media/" + track + ".mp3";
  $("content").innerHTML = `<section class="panel"><h2>Đối thoại nghe hiểu</h2><p>MP3 giáo trình · ${track}.mp3</p>
    <audio controls preload="metadata" id="track-player" aria-label="Tệp nghe bài ${state.lesson.id}"></audio><p id="track-error" role="status"></p>
    <details><summary>Tệp nghe mở đầu · 00-0.mp3</summary><audio controls preload="none" src="./media/00-0.mp3" aria-label="Tệp nghe mở đầu"></audio></details></section>
    <section class="panel"><h2>Giọng đọc từng từ</h2><p class="muted">Nút nghe trong bảng từ vựng sử dụng giọng Hoa ngữ Đài Loan (zh-TW) của trình duyệt. Chất lượng tùy giọng có trên thiết bị.</p>
    <div class="controls"><label for="voice-select">Giọng Đài Loan</label><select id="voice-select"></select><button data-speak="你好，歡迎學習華語。">Nghe thử</button></div></section>`;
  const audio = $("track-player");
  audio.addEventListener("error", () => { $("track-error").textContent = "Không tải được MP3. Hãy thử tải lại trang hoặc mở tệp từ Tài liệu của tôi."; });
  audio.src = url;
  voiceOptions();
  $("voice-select").onchange = (event) => persist("b2-voice", event.target.value);
}

function bookLink(page) {
  if (pdfUrl) return pdfUrl + "#page=" + page;
  const first = bookParts.findLast((start) => start <= page);
  return "./media/book-" + String(first).padStart(3, "0") + ".pdf#page=" + (page - first + 1);
}

function renderBook() {
  const index = lessons.indexOf(state.lesson);
  const item = state.lesson;
  const end = (lessons[index + 1]?.page ?? 224) - 1;
  const answerEnd = (lessons[index + 1]?.answer ?? 377) - 1;
  $("content").innerHTML = `<section class="panel"><h2>Trang giáo trình</h2>
    <p>Bài học và bài tập · Trang ${item.page}–${end}</p>
    <p>Đáp án · Trang ${item.answer}–${answerEnd}</p>
    <div class="controls"><a class="button primary" href="${bookLink(item.page)}" target="_blank" rel="noopener">Mở bài trong PDF ↗</a><a class="button" href="${bookLink(item.answer)}" target="_blank" rel="noopener">Xem đáp án ↗</a></div></section>`;
}

function activePractice() {
  return state.lesson.practice;
}

function readPassage(practice, cloze = false) {
  let index = 0;
  const extraTerms = practice.glossary.map(([zh]) => zh).sort((a, b) => b.length - a.length);
  const extraPattern = new RegExp("(" + extraTerms.join("|") + ")", "gu");
  const wordButton = (word) => `<button type="button" class="reading-word" data-reading-word="${practice.readingWords.indexOf(word)}">${esc(word.zh)}</button>`;
  return practice.passage.split(/(\[[^\]]+\])/).map((part) => {
    if (!part.startsWith("[")) {
      return cloze ? esc(part) : part.split(extraPattern).map((segment) => {
        const word = extraTerms.includes(segment) && practice.readingWords.find((entry) => entry.zh === segment);
        return word ? wordButton(word) : esc(segment);
      }).join("");
    }
    const word = practice.words[index];
    index++;
    return cloze
      ? `<a class="blank-marker" id="blank-marker-${index}" href="#!blank-${index}" data-blank-link="${index}" aria-label="Đến ô ${index}">${index}<span id="blank-text-${index}"></span></a>`
      : wordButton(word);
  }).join("");
}

function renderReading() {
  const practice = activePractice();
  const choices = shuffled(practice.choices);
  $("content").innerHTML = `<section class="panel" id="book-reader">
    <h2>Đọc hiểu trong giáo trình</h2>
    <p class="muted">Xem nguyên văn các phần điền từ, đọc tài liệu và đọc đoạn ngắn theo trang sách.</p>
    <div class="controls source-controls"><button type="button" id="source-prev" aria-label="Trang trước">←</button>
      <label class="sr-only" for="source-page">Trang đọc</label><select id="source-page"></select>
      <button type="button" id="source-next" aria-label="Trang sau">→</button><a class="button" id="source-original" target="_blank" rel="noopener">Mở PDF ↗</a>
      <a class="button" href="${path(state.lesson, "quiz")}">Làm câu hỏi theo sách →</a></div>
    <div class="source-language-grid">
      <figure class="scan-sheet"><img id="source-page-image" width="1193" height="1654" decoding="async" alt=""><figcaption id="source-page-caption"></figcaption></figure>
      <div class="translation-pane" id="source-transcript"><h3>Đọc Trung–Việt</h3>
        <p class="muted">Văn bản nhận dạng có thể sai, nhất là phần chữ dọc và hình. Đối chiếu với bản scan khi cần.</p>
        <div class="controls"><button type="button" id="source-translate">Dịch bên cạnh</button><a class="button" id="source-google" target="_blank" rel="noopener noreferrer">Mở Google Dịch ↗</a></div>
        <p id="source-translate-status" role="status"></p>
        <div id="source-translation" class="scan-transcript" lang="vi" hidden></div>
        <details class="ocr-details"><summary>Chữ phồn thể để sao chép</summary><div class="scan-transcript" id="source-ocr" lang="zh-Hant-TW"></div></details>
      </div>
    </div>
    </section><details class="panel supplemental-reading">
    <summary>Đọc và tra từ bài bổ trợ</summary>
    <article class="reading-paper" lang="zh-Hant-TW"><h3>${esc(practice.title)}</h3><p>${readPassage(practice)}</p></article>
    <div id="reading-gloss" class="reading-gloss" aria-live="polite"></div>
    <div class="reading-vocab"><strong>Từ trong bài đọc</strong><ul>${practice.readingWords.map((word, index) =>
      `<li><button type="button" data-reading-word="${index}" lang="zh-Hant-TW">${esc(word.zh)}</button></li>`).join("")}</ul></div>
    <h3>Kiểm tra bài bổ trợ</h3><p lang="zh-Hant-TW">${esc(practice.question)}</p>
      <form id="reading-quiz"><fieldset class="choice-set"><legend class="sr-only">Chọn câu trả lời</legend>
        ${choices.map((choice, index) => `<label lang="zh-Hant-TW"><input type="radio" name="reading-answer" value="${index}" required> <span>${esc(choice)}</span></label>`).join("")}
      </fieldset><button class="primary">Kiểm tra</button> <span id="reading-result" role="status"></span></form>
    </details>`;
  renderSourceReading();
  $("content").querySelectorAll("[data-reading-word]").forEach((button) => {
    button.onclick = () => {
      const word = practice.readingWords[Number(button.dataset.readingWord)];
      $("reading-gloss").innerHTML = `<strong lang="zh-Hant-TW">${esc(word.zh)}</strong> <span class="pinyin">${esc(word.py)}</span><span>${esc(word.vi)}</span><button type="button" class="icon-button" data-speak="${esc(word.zh)}" aria-label="Nghe ${esc(word.zh)}">${speaker}</button>`;
    };
  });
  $("reading-quiz").onsubmit = (event) => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("reading-answer");
    $("reading-result").textContent = choices[Number(value)] === practice.choices[0]
      ? "Đúng!" : "Đáp án đúng là " + practice.choices[0] + "。";
  };
}

function renderTyping() {
  const fromReading = activePractice().readingWords;
  const included = new Set(fromReading.map((word) => word.id));
  const extra = shuffled(state.lesson.words.filter((word) => !included.has(word.id)));
  const words = [...fromReading, ...extra].slice(0, 10);
  let index = 0;
  let correct = 0;
  let checked = false;
  let auto = stored("b2-typing-auto", false);
  let lastCorrect = "";
  function showWord(focus = false) {
    const word = words[index];
    if (!word) {
      $("content").innerHTML = `<section class="panel"><h2>Kết quả luyện gõ</h2><p role="status">Bạn gõ đúng ${correct}/${words.length} từ.</p><button type="button" id="typing-restart" class="primary">Luyện lại</button></section>`;
      $("typing-restart").onclick = renderTyping;
      $("typing-restart").focus();
      return;
    }
    checked = false;
    $("content").innerHTML = `<section class="panel">
      <div class="section-head"><h2>Luyện gõ chữ phồn thể</h2><span class="muted">Từ ${index + 1} / ${words.length}</span></div>
      <p class="muted">Dùng bộ gõ tiếng Trung phồn thể và nhập chữ Hán theo nghĩa tiếng Việt.</p><p class="typing-prompt">${esc(word.vi)}</p>
      <label class="typing-auto"><input type="checkbox" id="typing-auto" ${auto ? "checked" : ""}> Tự chuyển khi gõ đúng</label>
      <form id="typing-form"><label for="typing-input">Chữ Hán phồn thể</label>
        <input id="typing-input" class="filter-input typing-input" lang="zh-Hant-TW" autocomplete="off" spellcheck="false" required>
        <div class="controls"><button id="typing-check" class="primary">Kiểm tra</button><button type="button" id="typing-hint">Hiện pinyin</button><button type="button" id="typing-next">Bỏ qua →</button></div>
        <p class="exercise-feedback" id="typing-feedback" role="status">${lastCorrect ? `Đúng: <span lang="zh-Hant-TW">${esc(lastCorrect)}</span>` : ""}</p><p id="typing-pinyin" class="pinyin" hidden>${esc(word.py)}</p>
      </form></section>`;
    $("typing-hint").onclick = () => { $("typing-pinyin").hidden = false; $("typing-input").focus(); };
    $("typing-next").onclick = () => { lastCorrect = ""; index++; showWord(true); };
    let composing = false;
    const input = $("typing-input");
    const matches = () => input.value.normalize("NFC").trim().replace(/\s+/gu, "") === word.zh;
    function advanceWhenCorrect() {
      if (!auto || composing || checked || !matches()) return;
      checked = true;
      correct++;
      lastCorrect = word.zh;
      index++;
      showWord(true);
    }
    $("typing-auto").onchange = (event) => {
      auto = event.target.checked;
      persist("b2-typing-auto", auto);
      advanceWhenCorrect();
    };
    input.addEventListener("compositionstart", () => { composing = true; });
    input.addEventListener("compositionend", () => {
      composing = false;
      queueMicrotask(advanceWhenCorrect);
    });
    input.addEventListener("input", (event) => {
      if (!event.isComposing) advanceWhenCorrect();
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && (event.isComposing || composing || event.keyCode === 229)) event.preventDefault();
    });
    $("typing-form").onsubmit = (event) => {
      event.preventDefault();
      if (composing || checked) return;
      checked = true;
      const matched = matches();
      if (matched) correct++;
      $("typing-feedback").innerHTML = matched ? "Đúng!" : `Đáp án <strong lang="zh-Hant-TW">${esc(word.zh)}</strong> · ${esc(word.py)}`;
      input.readOnly = true;
      $("typing-check").disabled = true;
      $("typing-next").textContent = "Từ sau →";
      $("typing-next").focus();
    };
    if (focus) input.focus();
  }
  showWord();
}

function renderCloze() {
  const practice = activePractice();
  const sentences = (sentencePractice[state.lesson.id] ?? []).map(([prompt, correct, ...wrong]) =>
    ({ prompt, correct, choices: shuffled([correct, ...wrong]) }));
  const formChoices = practice.words.map((word) => {
    const tailored = clozeOptions[state.lesson.id]?.[word.zh];
    const others = [...new Set([...practice.words, ...shuffled(lessons.filter((item) => item !== state.lesson)).flatMap((item) => item.practice.words)].map((item) => item.zh))].filter((value) => value !== word.zh);
    return shuffled([word.zh, ...(tailored ?? others.slice(0, 3))]);
  });
  const options = (choices, name) => choices.map((choice, option) => `<label lang="zh-Hant-TW"><input type="radio" name="${name}" value="${option}" required><span class="choice-letter">${"ABCD"[option]}</span><span>${esc(choice)}</span></label>`).join("");
  $("content").innerHTML = `<section class="panel"><form id="cloze-form">
    ${sentences.length ? `<h2>Hoàn thành câu</h2><p class="muted">Chọn từ đúng cho mỗi câu.</p><div class="cloze-questions">
      ${sentences.map((entry, index) => `<fieldset class="cloze-row sentence-row" id="sentence-row-${index}"><legend>Câu ${index + 1}</legend><p lang="zh-Hant-TW">${esc(entry.prompt)}</p><div class="choice-set cloze-choices">${options(entry.choices, "sentence-" + index)}</div><small class="cloze-feedback"></small></fieldset>`).join("")}
    </div>` : ""}
    <h2>Điền từ vào đoạn văn bổ trợ</h2>
    <p class="muted">Đọc cả đoạn rồi chọn một trong bốn đáp án A–D cho mỗi ô. <a class="source-link inline-source" href="${path(state.lesson, "quiz")}">Làm đề gốc theo số câu trong sách →</a></p>
    <article class="reading-paper" lang="zh-Hant-TW"><h3>${esc(practice.title)}</h3><p>${readPassage(practice, true)}</p></article>
    <div class="cloze-questions">
    ${formChoices.map((choices, index) => `<fieldset class="cloze-row" id="cloze-row-${index + 1}"><legend>Ô ${index + 1}</legend><div class="choice-set cloze-choices">
      ${options(choices, "cloze-" + (index + 1))}</div><small class="cloze-feedback" id="cloze-feedback-${index + 1}"></small></fieldset>`).join("")}
    </div><div class="controls"><button class="primary">Chấm điểm</button><button type="reset">Làm lại</button></div><p class="exercise-feedback" id="cloze-score" role="status"></p></form></section>`;
  $("content").querySelectorAll("[data-blank-link]").forEach((link) => {
    link.onclick = (event) => { event.preventDefault(); $("cloze-row-" + link.dataset.blankLink).querySelector("input").focus(); };
  });
  const form = $("cloze-form");
  function clearResult(index) {
    $("cloze-feedback-" + index).textContent = "";
    $("cloze-row-" + index).removeAttribute("data-result");
  }
  form.onchange = (event) => {
    const [kind, number] = event.target.name.split("-");
    const index = Number(number);
    if (kind === "sentence") {
      const row = $("sentence-row-" + index);
      row.removeAttribute("data-result");
      row.querySelector("small").textContent = "";
      $("cloze-score").textContent = "";
      return;
    }
    $("blank-text-" + index).textContent = " " + formChoices[index - 1][Number(event.target.value)];
    clearResult(index);
    $("cloze-score").textContent = "";
  };
  form.onreset = () => {
    for (let index = 1; index <= practice.words.length; index++) {
      $("blank-text-" + index).textContent = "";
      clearResult(index);
    }
    form.querySelectorAll(".sentence-row").forEach((row) => {
      row.removeAttribute("data-result");
      row.querySelector("small").textContent = "";
    });
    $("cloze-score").textContent = "";
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    const entries = new FormData(form);
    let score = 0;
    sentences.forEach((entry, index) => {
      const row = $("sentence-row-" + index);
      const matched = entry.choices[Number(entries.get("sentence-" + index))] === entry.correct;
      score += Number(matched);
      row.dataset.result = matched ? "correct" : "wrong";
      row.querySelector("small").innerHTML = matched ? "Đúng" : `Đáp án <strong lang="zh-Hant-TW">${esc(entry.correct)}</strong>`;
    });
    practice.words.forEach((word, index) => {
      const number = index + 1;
      const answer = formChoices[index][Number(entries.get("cloze-" + number))];
      const matched = answer === word.zh;
      score += Number(matched);
      $("cloze-row-" + number).dataset.result = matched ? "correct" : "wrong";
      $("cloze-feedback-" + number).innerHTML = matched ? "Đúng" : `Đáp án <strong lang="zh-Hant-TW">${esc(word.zh)}</strong> · ${esc(word.vi)}`;
    });
    $("cloze-score").textContent = "Bạn trả lời đúng " + score + "/" + (sentences.length + practice.words.length) + " câu và ô trống.";
  };
}

const renderers = { vocab: renderVocab, read: renderReading, typing: renderTyping, cloze: renderCloze, flash: renderFlash, quiz: renderTextbookQuiz, review: renderQuiz, listen: renderListen, book: renderBook };
function render() { renderers[state.mode](); }

function toggleMenu(open) {
  $("menu").setAttribute("aria-expanded", open);
  $("menu").firstChild.textContent = open ? "Đóng mục lục " : "Mở mục lục ";
  document.querySelector(".sidebar").classList.toggle("nav-open", open);
}

$("menu").onclick = () => toggleMenu($("menu").getAttribute("aria-expanded") !== "true");
setupTranslationBar();
$("materials").onclick = () => $("material-dialog").showModal();
$("content").onclick = (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.hasAttribute("data-materials")) $("material-dialog").showModal();
  if (button.dataset.speak) speak(button.dataset.speak);
  if (button.dataset.save) {
    const id = button.dataset.save;
    if (saved.has(id)) saved.delete(id);
    else saved.add(id);
    persist("b2-saved", [...saved]);
    if ($("saved-only").checked) {
      wordTable();
      ($("rows").querySelector("[data-save]") ?? $("saved-only")).focus();
    } else {
      button.textContent = saved.has(id) ? "★" : "☆";
      button.setAttribute("aria-pressed", saved.has(id));
    }
  }
};
$("pdf-file").onchange = () => {
  const file = $("pdf-file").files[0];
  if (!file || !file.name.toLowerCase().endsWith(".pdf")) return;
  if (pdfUrl) URL.revokeObjectURL(pdfUrl);
  pdfUrl = URL.createObjectURL(file);
  $("selection").textContent = "Đã chọn " + file.name;
  if (state.mode === "book") renderBook();
};
$("audio-files").onchange = () => {
  let count = 0;
  for (const file of $("audio-files").files) {
    const match = /^(\d{2}-\d)\.mp3$/i.exec(file.name);
    if (!match || !lessons.some((item) => item.track === match[1])) continue;
    const oldUrl = tracks.get(match[1]);
    if (oldUrl) URL.revokeObjectURL(oldUrl);
    tracks.set(match[1], URL.createObjectURL(file));
    count++;
  }
  $("selection").textContent = count ? "Đã chọn " + count + " tệp nghe. Tổng cộng " + tracks.size + "/30 bài có MP3 trong phiên này." :
    "Hãy chọn tệp đúng tên trong giáo trình, ví dụ 01-1.mp3.";
  if (state.mode === "listen") renderListen();
};
window.speechSynthesis?.addEventListener("voiceschanged", voiceOptions);
window.addEventListener("hashchange", navigate);
if (!location.hash) history.replaceState(null, "", stored("b2-route", "#1-1/vocab"));
navigate();
