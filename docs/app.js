"use strict";

const $ = (id) => document.getElementById(id);
const modes = { vocab: "Từ vựng", flash: "Flashcard", quiz: "Trắc nghiệm", listen: "Luyện nghe", book: "Trang sách" };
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

const localPreview = location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname);
const pdfName = "B2 華語文能力測驗(高級)(1).pdf";
const audioDir = "FILE NGHE B2/華語文能力測驗關鍵詞彙 - 高階篇/";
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
  return (window.speechSynthesis?.getVoices() ?? []).filter((voice) => voice.lang.replaceAll("_", "-").toLowerCase() === "zh-tw");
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
    [word.zh, word.py, word.vi].some((value) => normalize(value).includes(term)));
  $("vocab-count").textContent = filtered.length + " / " + state.lesson.words.length + " mục";
  $("rows").innerHTML = filtered.length ? filtered.map((word) => `<tr><td class="hanzi" lang="zh-Hant-TW">${esc(word.zh)}</td><td class="pinyin">${esc(word.py)}</td><td>${esc(word.vi)}</td><td class="actions"><button class="icon-button" data-speak="${esc(word.zh)}" aria-label="Nghe ${esc(word.zh)}" title="Phát giọng zh-TW">${speaker}</button><button class="icon-button" data-save="${esc(word.id)}" aria-pressed="${saved.has(word.id)}" aria-label="Lưu từ ${esc(word.zh)}" title="Lưu từ">${saved.has(word.id) ? "★" : "☆"}</button></td></tr>`).join("") : '<tr><td colspan="4" class="empty">Không có từ phù hợp với bộ lọc.</td></tr>';
}

function renderVocab() {
  const label = state.lesson.unit.number > 2 ? "Từ vựng bổ trợ" : "Từ vựng";
  $("content").innerHTML = `<div class="section-head"><div><h2>${label} bài ${state.lesson.id}</h2><span class="muted" id="vocab-count" aria-live="polite"></span></div><a class="button primary" href="${path(state.lesson, "flash")}">Ôn bằng thẻ →</a></div>
    <div class="filters"><input class="filter-input" type="search" id="search" aria-label="Tìm từ vựng trong bài" placeholder="Tìm chữ Hán, pinyin hoặc nghĩa tiếng Việt…"><label><input type="checkbox" id="saved-only"> Chỉ từ đã lưu</label></div>
    <div class="table-wrap"><table aria-label="Từ vựng trong bài"><thead><tr><th scope="col">Chữ Hán</th><th scope="col">Pinyin</th><th scope="col">Nghĩa tiếng Việt</th><th scope="col" class="actions">Nghe / Lưu</th></tr></thead><tbody id="rows"></tbody></table></div>`;
  $("search").addEventListener("input", wordTable);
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
  const url = tracks.get(track) ?? (localPreview ? "../" + encodeURI(audioDir + track + ".mp3") : null);
  $("content").innerHTML = `<section class="panel"><h2>Đối thoại nghe hiểu</h2><p>MP3 giáo trình · ${track}.mp3</p>
    ${url ? '<audio controls preload="metadata" id="track-player"></audio><p id="track-error" role="status"></p>' : '<p class="muted">Thêm tệp MP3 đi kèm sách để nghe bài này.</p>'}
    <button data-materials>Thêm tệp MP3</button></section>
    <section class="panel"><h2>Giọng đọc từng từ</h2><p class="muted">Nút nghe trong bảng từ vựng sử dụng giọng Hoa ngữ Đài Loan (zh-TW) của trình duyệt. Chất lượng tùy giọng có trên thiết bị.</p>
    <div class="controls"><label for="voice-select">Giọng Đài Loan</label><select id="voice-select"></select><button data-speak="你好，歡迎學習華語。">Nghe thử</button></div></section>`;
  if (url) {
    const audio = $("track-player");
    audio.addEventListener("error", () => { $("track-error").textContent = "Không mở được tệp. Hãy chọn lại MP3 của bài này."; });
    audio.src = url;
  }
  voiceOptions();
  $("voice-select").onchange = (event) => persist("b2-voice", event.target.value);
}

function renderBook() {
  const index = lessons.indexOf(state.lesson);
  const item = state.lesson;
  const end = (lessons[index + 1]?.page ?? 224) - 1;
  const answerEnd = (lessons[index + 1]?.answer ?? 377) - 1;
  const base = pdfUrl ?? (localPreview ? "../" + encodeURI(pdfName) : null);
  $("content").innerHTML = `<section class="panel"><h2>Trang giáo trình</h2>
    <p>Bài học và bài tập · Trang ${item.page}–${end}</p>
    <p>Đáp án · Trang ${item.answer}–${answerEnd}</p>
    ${base ? "" : '<p class="muted">Chọn PDF gốc để mở đúng trang sách.</p>'}
    <div class="controls">${base ? `<a class="button primary" href="${base}#page=${item.page}" target="_blank" rel="noopener">Mở bài trong PDF ↗</a><a class="button" href="${base}#page=${item.answer}" target="_blank" rel="noopener">Xem đáp án ↗</a>` : ""}<button data-materials>Chọn PDF</button></div></section>`;
}

const renderers = { vocab: renderVocab, flash: renderFlash, quiz: renderQuiz, listen: renderListen, book: renderBook };
function render() { renderers[state.mode](); }

function toggleMenu(open) {
  $("menu").setAttribute("aria-expanded", open);
  $("menu").firstChild.textContent = open ? "Đóng mục lục " : "Mở mục lục ";
  document.querySelector(".sidebar").classList.toggle("nav-open", open);
}

$("menu").onclick = () => toggleMenu($("menu").getAttribute("aria-expanded") !== "true");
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
