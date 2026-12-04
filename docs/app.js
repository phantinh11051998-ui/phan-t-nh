"use strict";

const $ = (id) => document.getElementById(id);
const modes = { vocab: "Từ vựng", course:"Bài khóa", read: "Đọc hiểu", phrases:"Cụm từ", contrast:"Từ gần nghĩa", grammar:"Ngữ pháp", typing: "Luyện gõ", cloze: "Điền từ", flash: "Flashcard", quiz: "Trắc nghiệm", review: "Kiểm tra luyện tập", listen: "Luyện nghe", book: "Trang sách" };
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

function availableChineseVoices() {
  return (window.speechSynthesis?.getVoices() ?? []).filter(v=>/^(zh|cmn)([-_]|$)/i.test(v.lang));
}

function speak(word) {
  const voices = taiwanVoices();
  const voice = availableChineseVoices().find((choice) => choice.name === stored("b2-voice", "")) ??
    voices.find((choice) => /Hsiao|YunJhe|曉|雲哲/i.test(choice.name)) ?? voices[0];
  if (!voice) {
    notify("Thiết bị chưa có giọng Đài Loan. Trong Luyện nghe, bạn có thể chọn giọng Hoa ngữ khác nếu thiết bị có.");
    return;
  }
  window.speechSynthesis.cancel();
  if (window.speechSynthesis.paused) window.speechSynthesis.resume();
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = voice.lang || twLocale;
  utterance.voice = voice;
  utterance.rate = study.settings.rate;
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
  const general = { home:renderDashboard,today:()=>flashStudy(dueWords(),"今日複習 · Ôn hôm nay",true),mistakes:renderMistakes,coverage:renderCoverage };
  const topPage=Object.hasOwn(general,id);
  const item = lessons.find((entry) => entry.id === (topPage ? stored("b2-route","#1-1/vocab").slice(1).split("/")[0] : id)) ?? lessons[0];
  const currentMode = Object.hasOwn(modes, mode) ? mode : "vocab";
  if (state && state.lesson !== item) {
    $("chapters").querySelector(`[data-unit="${state.lesson.unit.number}"]`)?.removeAttribute("open");
    toggleMenu(false);
    window.scrollTo(0, 0);
  }
  window.speechSynthesis?.cancel();
  state = { lesson: item, mode: currentMode };
  if (!topPage) persist("b2-route", path(item, currentMode));
  for (const selector of [".crumb",".hero","#modes","#pager"]) document.querySelector(selector).hidden=topPage;
  document.querySelectorAll(".study-nav a").forEach(anchor=>anchor.toggleAttribute("aria-current",topPage && anchor.hash===location.hash));
  document.title = (topPage ? "" : item.vi + " | ") + "TOCFL B2 華語學習中心 3.0";
  $("crumb-unit").textContent = "Chương " + item.unit.number;
  $("crumb-lesson").textContent = "Bài " + item.id;
  $("lesson-meta").textContent = "Bài " + item.id + " · " + item.unit.vi;
  $("lesson-title").textContent = item.vi;
  $("lesson-zh").textContent = item.zh;
  showNav();
  const index = lessons.indexOf(item);
  const prev = lessons[index - 1], next = lessons[index + 1];
  $("pager").innerHTML = (prev ? `<a class="button" href="${path(prev)}">← Bài ${prev.id}</a>` : "") + (next ? `<a class="button" href="${path(next)}">Bài ${next.id} →</a>` : "");
  if(topPage) general[id]();
  else render();
}

const normalize = (value) => value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");
function wordTable() {
  const term = normalize($("search").value.trim());
  const filtered = state.lesson.words.filter((word) => (!$("saved-only").checked || saved.has(word.id)) &&
    (!$("reading-only").checked || word.inReading) &&
    (!$("source-filter").value || $("source-filter").value===word.source) &&
    (!$("pos-filter").value || $("pos-filter").value===(profilesV3[word.id]?.pos??word.pos??"unknown")) &&
    (!$("rating-filter").value || $("rating-filter").value===String(study.cards[word.id]?.level??"new")) &&
    [word.zh, word.py, word.vi].some((value) => normalize(value).includes(term)));
  $("vocab-count").textContent = filtered.length + " / " + state.lesson.words.length + " mục";
  $("rows").innerHTML = filtered.length ? filtered.map((word) => `<tr><td class="hanzi" lang="zh-Hant-TW"><button class="reading-word" type="button" data-word-profile="${esc(word.id)}">${esc(word.zh)}</button></td><td class="pinyin">${esc(word.py)}</td><td>${esc(word.vi)}<small class="word-source">${esc(sources[word.source])}${word.page?" · Trang "+word.page:""}</small></td><td class="actions"><button class="icon-button" data-speak="${esc(word.zh)}" aria-label="Nghe ${esc(word.zh)}" title="Phát giọng Hoa ngữ">${speaker}</button><button class="icon-button" data-save="${esc(word.id)}" aria-pressed="${saved.has(word.id)}" aria-label="Lưu từ ${esc(word.zh)}" title="Lưu từ">${saved.has(word.id) ? "★" : "☆"}</button></td></tr>`).join("") : '<tr><td colspan="4" class="empty">Không có từ phù hợp với bộ lọc.</td></tr>';
}

function renderVocab() {
  const label = "Từ vựng";
  $("content").innerHTML = `<div class="section-head"><div><h2>${label} bài ${state.lesson.id}</h2><span class="muted" id="vocab-count" aria-live="polite"></span></div><a class="button primary" href="${path(state.lesson, "flash")}">Ôn bằng thẻ →</a></div>
    <div class="filters"><input class="filter-input" type="search" id="search" aria-label="Tìm từ vựng trong bài" placeholder="Tìm chữ Hán, pinyin hoặc nghĩa tiếng Việt…"><label><input type="checkbox" id="reading-only"> Từ trong bài đọc</label><label><input type="checkbox" id="saved-only"> Chỉ từ đã lưu</label></div>
    <div class="filters"><select id="source-filter" aria-label="Lọc theo nguồn"><option value="">Mọi nguồn</option>${Object.entries(sources).map(([key,label])=>`<option value="${key}">${label}</option>`).join("")}</select>
    <select id="pos-filter" aria-label="Lọc theo từ loại"><option value="">Mọi từ loại</option>${Object.entries(partsOfSpeech).map(([key,label])=>`<option value="${key}">${label}</option>`).join("")}<option value="unknown">Chưa rà soát</option></select>
    <select id="rating-filter" aria-label="Lọc theo mức nhớ"><option value="">Mọi trạng thái</option><option value="new">Chưa đánh giá</option>${levels.map((label,i)=>`<option value="${i}">${label}</option>`).join("")}</select></div>
    <div class="table-wrap"><table aria-label="Từ vựng trong bài"><thead><tr><th scope="col">Chữ Hán</th><th scope="col">Pinyin</th><th scope="col">Nghĩa tiếng Việt</th><th scope="col" class="actions">Nghe / Lưu</th></tr></thead><tbody id="rows"></tbody></table></div>`;
  $("search").addEventListener("input", wordTable);
  $("reading-only").addEventListener("change", wordTable);
  $("saved-only").addEventListener("change", wordTable);
  for(const id of ["source-filter","pos-filter","rating-filter"]) $(id).onchange=wordTable;
  wordTable();
}

function shuffled(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

function voiceOptions() {
  const select = $("voice-select");
  if (!select) return;
  const taiwan = taiwanVoices();
  const voices = availableChineseVoices();
  select.replaceChildren(new Option(taiwan.length ? "Tự động · ưu tiên Đài Loan" : "Chọn giọng Hoa ngữ thay thế", ""),
    ...voices.map((voice) => new Option(voice.name+" · "+voice.lang, voice.name)));
  select.value = voices.some((voice) => voice.name === stored("b2-voice", "")) ? stored("b2-voice", "") : "";
  select.disabled = !voices.length;
}

function renderListen() {
  const track = state.lesson.track;
  const url = tracks.get(track) ?? "./media/" + track + ".mp3";
  $("content").innerHTML = `<section class="panel"><h2>Đối thoại nghe hiểu</h2><p>MP3 giáo trình · ${track}.mp3</p>
    <audio controls preload="metadata" id="track-player" aria-label="Tệp nghe bài ${state.lesson.id}"></audio><p id="track-error" role="status"></p>
    <details><summary>Tệp nghe mở đầu · 00-0.mp3</summary><audio controls preload="none" src="./media/00-0.mp3" aria-label="Tệp nghe mở đầu"></audio></details></section>
    <section class="panel"><h2>聽力訓練 · Nghe bài biên soạn</h2><p class="muted">Giọng tổng hợp từ thiết bị, ưu tiên Hoa ngữ Đài Loan. Nếu không có zh-TW, chọn giọng Hoa ngữ thay thế trong danh sách.</p>
    <div class="controls"><label for="voice-select">Giọng đọc</label><select id="voice-select"></select>
    <label for="speech-rate">Tốc độ</label><select id="speech-rate">${[0.6,0.8,1,1.2].map(n=>`<option value="${n}">${n}×</option>`).join("")}</select></div>
    <div class="controls"><select id="listen-target" aria-label="Nội dung nghe"><option value="all">Toàn đoạn</option>${lessonNotesV3[state.lesson.id].sentences.map((_,i)=>`<option value="s${i}">Câu ${i+1}</option>`).join("")}${state.lesson.practice.readingWords.map((_,i)=>`<option value="w${i}">Từ ${i+1}</option>`).join("")}</select>
    <button type="button" id="speak-play">Phát / nghe lại</button><button type="button" id="speak-pause">Tạm dừng / tiếp tục</button><button type="button" id="speak-stop">Dừng</button></div>
    <details><summary>Hiện nội dung nghe</summary><p id="listen-transcript" lang="zh-Hant-TW"></p></details>
    <div class="controls"><a href="${path(state.lesson,"typing")}">Nghe và gõ →</a><a href="${path(state.lesson,"review")}">Nghe và chọn đáp án →</a></div></section>`;
  const audio = $("track-player");
  audio.addEventListener("error", () => { $("track-error").textContent = "Không tải được MP3. Hãy thử tải lại trang hoặc mở tệp từ Tài liệu của tôi."; });
  audio.src = url;
  voiceOptions();
  $("voice-select").onchange = (event) => persist("b2-voice", event.target.value);
  const rate=$("speech-rate");
  rate.value=study.settings.rate;
  audio.playbackRate=study.settings.rate;
  rate.onchange=()=>{saveSetting("rate",Number(rate.value));audio.playbackRate=study.settings.rate;};
  const notes=lessonNotesV3[state.lesson.id];
  const update=()=>{
    const current=$("listen-target").value;
    const i=Number(current.slice(1));
    $("listen-transcript").textContent=current==="all"?notes.sentences.map(s=>s.zh).join(""):current.startsWith("s")?notes.sentences[i].zh:state.lesson.practice.readingWords[i].zh;
  };
  $("listen-target").onchange=update; update();
  $("speak-play").onclick=()=>speak($("listen-transcript").textContent);
  $("speak-pause").onclick=()=>{const synth=window.speechSynthesis;if(synth) synth.paused?synth.resume():synth.pause();};
  $("speak-stop").onclick=()=>window.speechSynthesis?.cancel();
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
  const material = materialReadings[state.lesson.id];
  const materialOptions = shuffled([material.answer, ...material.distractors]);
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
    </section><section class="panel">
    <h2>材料閱讀 · Đọc tài liệu bổ trợ</h2>
    <div class="source-language-grid">
      <article lang="zh-Hant-TW"><h3>${esc(material.title)}</h3><p>${esc(material.zh)}</p>
        <button type="button" data-speak="${esc(material.zh)}">Nghe đoạn</button></article>
      <details lang="vi"><summary>Bản dịch tiếng Việt</summary><p>${esc(material.vi)}</p></details>
    </div>
    <form id="material-quiz"><fieldset class="choice-set">
      <legend lang="zh-Hant-TW">${esc(material.prompt)}</legend>
      ${materialOptions.map((option, index) => `<label lang="zh-Hant-TW"><input type="radio" name="material" value="${index}" required> ${esc(option)}</label>`).join("")}
    </fieldset><button class="primary">Chấm câu đọc hiểu</button> <p id="material-result" role="status"></p></form>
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
  $("material-quiz").onsubmit = (event) => {
    event.preventDefault();
    const selected = Number(new FormData(event.currentTarget).get("material"));
    const correct = materialOptions[selected] === material.answer;
    $("material-result").textContent = (correct ? "Đúng! " : "Đáp án: " + material.answer + ". ") + material.explanation;
    if (!correct) recordMistake("material:" + state.lesson.id, material.prompt, material.answer, material.explanation);
    event.currentTarget.querySelectorAll("input, button").forEach(control => { control.disabled = true; });
  };
  $("content").querySelectorAll("[data-reading-word]").forEach((button) => {
    button.onclick = () => {
      const word = practice.readingWords[Number(button.dataset.readingWord)];
      $("reading-gloss").innerHTML = `<strong lang="zh-Hant-TW">${esc(word.zh)}</strong> <span class="pinyin">${esc(word.py)}</span><span>${esc(word.vi)}</span><button type="button" class="icon-button" data-speak="${esc(word.zh)}" aria-label="Nghe ${esc(word.zh)}">${speaker}</button>`;
    };
  });
  $("reading-quiz").onsubmit = (event) => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("reading-answer");
    const matched=choices[Number(value)] === practice.choices[0];
    if (!matched) recordMistake("reading:"+state.lesson.id,practice.question,practice.choices[0],"Bài khóa có câu trả lời này. Mở bản dịch ở mục Bài khóa.");
    $("reading-result").textContent = matched
      ? "Đúng!" : "Đáp án đúng là " + practice.choices[0] + "。";
  };
}

function renderTyping() {
  const fromReading = activePractice().readingWords;
  const included = new Set(fromReading.map((word) => word.id));
  const extra = shuffled(state.lesson.words.filter((word) => !included.has(word.id)));
  const vocabulary = [...fromReading, ...extra].slice(0, 10);
  const notes = lessonNotesV3[state.lesson.id];
  let words=vocabulary, typingMode="meaning";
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
      <div class="controls"><label for="typing-mode">Chế độ</label><select id="typing-mode"><option value="meaning">Nghĩa → chữ Hán</option><option value="pinyin">Pinyin → chữ Hán</option><option value="audio">Nghe → chữ Hán</option><option value="sentence">Gõ câu ví dụ</option><option value="passage">Gõ đoạn văn</option></select></div>
      <label class="typing-auto"><input type="checkbox" id="typing-auto" ${auto ? "checked" : ""}> Tự chuyển khi gõ đúng</label>
      <form id="typing-form"><label for="typing-input">Chữ Hán phồn thể</label>
        <input id="typing-input" class="filter-input typing-input" lang="zh-Hant-TW" autocomplete="off" spellcheck="false" required>
        <div class="controls"><button id="typing-check" class="primary">Kiểm tra</button><button type="button" id="typing-hint">Hiện pinyin</button><button type="button" id="typing-next">Bỏ qua →</button></div>
        <p class="exercise-feedback" id="typing-feedback" role="status">${lastCorrect ? `Đúng: <span lang="zh-Hant-TW">${esc(lastCorrect)}</span>` : ""}</p><p id="typing-pinyin" class="pinyin" hidden>${esc(word.py)}</p>
      </form></section>`;
    const prompt=$("content").querySelector(".typing-prompt");
    if(typingMode==="audio"){
      prompt.textContent="";
      const button=document.createElement("button");button.type="button";button.dataset.speak=word.zh;button.textContent="Nghe từ";prompt.append(button);
    }else if(typingMode==="pinyin")prompt.textContent=word.py;
    else if(typingMode==="sentence"||typingMode==="passage"){prompt.textContent=word.zh;prompt.lang="zh-Hant-TW";}
    $("typing-mode").value=typingMode;
    $("typing-mode").onchange=(event)=>{
      typingMode=event.target.value;
      const sentenceItems=notes.sentences.map((s,i)=>({...s,id:state.lesson.id+":sentence:"+i,vi:"Gõ lại câu tiếng Trung"}));
      words=typingMode==="sentence"?sentenceItems:typingMode==="passage"?[{zh:sentenceItems.map(s=>s.zh).join(""),py:sentenceItems.map(s=>s.py).join(" "),id:state.lesson.id+":passage",vi:notes.vi}]:vocabulary;
      index=0;correct=0;lastCorrect="";showWord(true);
    };
    $("typing-hint").onclick = () => { $("typing-pinyin").hidden = false; $("typing-input").focus(); };
    $("typing-next").onclick = () => { lastCorrect = ""; index++; showWord(true); };
    let composing = false;
    const input = $("typing-input");
    const matches = () => ["sentence","passage"].includes(typingMode) ? canonicalAnswer(input.value)===canonicalAnswer(word.zh) :
      input.value.normalize("NFC").trim().replace(/\s+/gu, "") === word.zh;
    function advanceWhenCorrect() {
      if (!auto || composing || checked || !matches()) return;
      checked = true;
      correct++;
      recordActivity();updateStudy();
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
      if (matched) {correct++;recordActivity();updateStudy();}
      else recordMistake("typing:"+word.id,word.vi,word.zh,"Cách đọc: "+word.py,allWords.get(word.id));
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

const renderers = { vocab: renderVocab, read: renderReading, typing: renderTyping, cloze: renderCloze, quiz: renderTextbookQuiz, listen: renderListen, book: renderBook };
Object.assign(renderers,{course:renderCourse,phrases:renderPhrases,contrast:renderContrast,grammar:renderGrammar,review:renderPracticeBank,flash:()=>flashStudy(state.lesson.words,"單字卡 · Flashcard")});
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
  if (button.dataset.wordProfile) showWordProfile(button.dataset.wordProfile);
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
$("word-profile").onclick=(event)=>{
  const button=event.target.closest("[data-speak]");
  if(button)speak(button.dataset.speak);
  if(event.target.closest('a[href^="#"]')) $("word-profile").close();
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
initializeStudy();
if (!location.hash) history.replaceState(null, "", "#home");
navigate();
