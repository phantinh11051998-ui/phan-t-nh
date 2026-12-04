function googleTranslateLink(text, source = "zh-TW", target = "vi") {
  const params = new URLSearchParams({ sl: source, tl: target, text, op: "translate" });
  return "https://translate.google.com/?" + params.toString();
}

function setupTranslationBar() {
  const form = $("translate-form");
  form.onsubmit = (event) => {
    event.preventDefault();
    const text = $("translate-text").value.trim();
    if (!text) return;
    const toVietnamese = $("translate-direction").value === "zh-vi";
    window.open(googleTranslateLink(text, toVietnamese ? "zh-TW" : "vi", toVietnamese ? "vi" : "zh-TW"),
      "_blank", "noopener,noreferrer");
  };
}

function bookPageImage(page) {
  return "./media/reading/" + String(page).padStart(3, "0") + ".webp";
}

function renderSourceReading() {
  const lesson = state.lesson;
  const reference = textbookExercises[lesson.id];
  const pages = Array.from({ length: reference.readEnd - reference.readStart + 1 }, (_, index) => reference.readStart + index);
  const picker = $("source-page");
  const section = $("book-reader");
  const translation = $("source-translation");
  const translateButton = $("source-translate");
  const translateStatus = $("source-translate-status");
  const translateOptions = { sourceLanguage: "zh-Hant", targetLanguage: "vi" };
  const translations = new Map();
  let turn = 0;

  function showPage(page) {
    turn++;
    const copy = textbookOcr[page] ?? "";
    $("source-page-image").src = bookPageImage(page);
    $("source-page-image").alt = "Bản scan tiếng Trung phồn thể trang " + page;
    $("source-page-caption").textContent = "Trang " + page + " · bản scan giáo trình";
    $("source-original").href = bookLink(page);
    $("source-ocr").textContent = copy;
    $("source-transcript").hidden = !copy;
    $("source-google").href = googleTranslateLink(copy);
    $("source-google").hidden = !copy;
    translation.textContent = translations.get(page) ?? "";
    translation.hidden = !translations.has(page);
    translateStatus.textContent = "";
    translateButton.disabled = !copy || !window.Translator;
    $("source-prev").disabled = page === pages[0];
    $("source-next").disabled = page === pages.at(-1);
    picker.value = page;
  }

  picker.replaceChildren(...pages.map((page) => new Option("Trang " + page, page)));
  picker.onchange = () => showPage(Number(picker.value));
  $("source-prev").onclick = () => showPage(Number(picker.value) - 1);
  $("source-next").onclick = () => showPage(Number(picker.value) + 1);
  translateButton.onclick = async () => {
    const page = Number(picker.value);
    const request = ++turn;
    const isCurrent = () => request === turn && section.isConnected;
    if (translations.has(page)) {
      translation.hidden = !translation.hidden;
      return;
    }
    translateButton.disabled = true;
    translateStatus.textContent = "Đang chuẩn bị bản dịch…";
    let translator;
    try {
      const availability = await window.Translator.availability(translateOptions);
      if (!isCurrent()) return;
      if (availability === "unavailable") throw new Error("Translation unavailable");
      translator = await window.Translator.create({
        ...translateOptions,
        monitor(monitor) {
          monitor.addEventListener("downloadprogress", (event) => {
            if (isCurrent()) translateStatus.textContent = "Đang tải dữ liệu dịch " + Math.round(event.loaded * 100) + "%…";
          });
        },
      });
      if (!isCurrent()) return;
      const result = await translator.translate(textbookOcr[page]);
      if (!isCurrent()) return;
      translations.set(page, result);
      translation.textContent = result;
      translation.hidden = false;
      translateStatus.textContent = "Bản dịch tự động từ văn bản nhận dạng.";
    } catch {
      if (isCurrent()) translateStatus.textContent = "Thiết bị này chưa dịch được ngay trên trang. Hãy chọn Mở Google Dịch.";
    } finally {
      translator?.destroy();
      if (isCurrent()) translateButton.disabled = false;
    }
  };

  showPage(pages[0]);
  if (!window.Translator) translateButton.hidden = true;
}

function renderTextbookQuiz() {
  const lesson = state.lesson;
  const reference = textbookExercises[lesson.id];
  const index = lessons.indexOf(lesson);
  const lastPage = (lessons[index + 1]?.page ?? 224) - 1;
  const pages = Array.from({ length: lastPage - lesson.page + 1 }, (_, offset) => offset + lesson.page);
  $("content").innerHTML = `<section class="panel"><div class="section-head"><h2>Trắc nghiệm theo sách</h2><a class="button" href="${path(lesson, "review")}">Ôn từ vựng</a></div>
    <p class="muted">Đọc đề trên trang scan hoặc trong sách, rồi chọn A–D theo đúng số câu in trong giáo trình.</p>
    <div class="controls source-controls"><label for="quiz-page">Trang đề</label><select id="quiz-page">${pages.map((page) => `<option value="${page}">Trang ${page}</option>`).join("")}</select><a id="quiz-pdf" class="button" target="_blank" rel="noopener">Mở trang PDF ↗</a><button type="button" id="jump-to-answers">Đến phiếu trả lời ↓</button></div>
    <div class="book-quiz-grid">
      <figure class="scan-sheet"><img id="quiz-scan" width="1193" height="1654" decoding="async" alt=""><figcaption id="quiz-scan-caption"></figcaption></figure>
      <form id="book-quiz-form"><h3>Phiếu trả lời</h3>
        <div class="book-answer-grid">${[...reference.key].map((_, index) => `<fieldset class="cloze-row book-answer" id="book-answer-${index + 1}"><legend>Câu ${index + 1}</legend><div class="choice-set cloze-choices">${[..."ABCD"].map((letter) => `<label><input type="radio" name="book-${index + 1}" value="${letter}"><span class="choice-letter">${letter}</span></label>`).join("")}</div><small class="cloze-feedback"></small></fieldset>`).join("")}</div>
        <div class="controls"><button class="primary">Chấm điểm</button><button type="reset">Làm lại</button><a class="button" href="${bookLink(reference.answerPage ?? lesson.answer)}" target="_blank" rel="noopener">Đáp án gốc ↗</a></div>
        <p role="status" id="book-quiz-score" class="exercise-feedback"></p>
      </form>
    </div></section>`;
  const picker = $("quiz-page");
  const showPage = () => {
    const page = Number(picker.value);
    $("quiz-scan").src = bookPageImage(page);
    $("quiz-scan").alt = "Đề trắc nghiệm gốc trang " + page;
    $("quiz-scan-caption").textContent = "Trang " + page + " · giữ nguyên số câu và lựa chọn của sách";
    $("quiz-pdf").href = bookLink(page);
  };
  picker.onchange = showPage;
  showPage();

  const form = $("book-quiz-form");
  let submitted = false;
  $("jump-to-answers").onclick = () => form.querySelector("input").focus();
  const clearResult = (row) => {
    row.removeAttribute("data-result");
    row.querySelector("small").textContent = "";
  };
  form.onchange = (event) => {
    submitted=false;
    clearResult(event.target.closest("fieldset"));
    $("book-quiz-score").textContent = "";
  };
  form.onreset = () => {
    submitted=false;
    form.querySelectorAll("fieldset").forEach(clearResult);
    $("book-quiz-score").textContent = "";
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    const entries = new FormData(form);
    if (!Array.from(entries).length) {
      $("book-quiz-score").textContent = "Chọn ít nhất một đáp án để chấm.";
      return;
    }
    if (submitted) return;
    submitted=true;
    let correct = 0;
    let attempted = 0;
    [...reference.key].forEach((letter, index) => {
      const row = $("book-answer-" + (index + 1));
      const answer = entries.get("book-" + (index + 1));
      if (!answer) {
        clearResult(row);
        return;
      }
      attempted++;
      const matched = answer === letter;
      correct += Number(matched);
      if (!matched) recordMistake("book:"+lesson.id+":"+number,"Câu "+number+" trong giáo trình",letter,"Đối chiếu bảng đáp án từ trang "+(reference.answerPage??lesson.answer)+".");
      row.dataset.result = matched ? "correct" : "wrong";
      row.querySelector("small").textContent = matched ? "Đúng" : "Đáp án " + letter;
    });
    $("book-quiz-score").textContent = "Đúng " + correct + "/" + attempted + " câu đã chọn. Còn " + (reference.key.length - attempted) + " câu chưa làm.";
    recordScore(correct,attempted);
  };
}
