const studyKey = "b2-study-v3";
const intervals = [0, 1, 3, 7, 14, 30];
const levels = ["Chưa biết", "Khó", "Bình thường", "Đã thuộc"];
const sources = { book: "關鍵詞語 · Trọng điểm", related: "補充詞彙 · Bổ sung", advanced: "進階詞彙 · Nâng cao" };
const partsOfSpeech = { d:"Danh từ", đ:"Động từ", t:"Tính từ", p:"Phó từ", c:"Cụm từ" };
const taipeiDay = (date = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Taipei" }).format(date);
const dayAfter = (day, days) => { const date = new Date(day + "T12:00:00+08:00"); date.setUTCDate(date.getUTCDate() + days); return taipeiDay(date); };
const dayPattern = /^\d{4}-\d{2}-\d{2}$/;
const validDate = (value) => typeof value === "string" && dayPattern.test(value) && !Number.isNaN(Date.parse(value));
const initialStudy = () => ({ version: 3, cards: {}, mistakes: {}, history: {}, scores: [], settings: { theme:"light", size:"normal", rate:1, goal:30, exam:"" } });
let study;
let allWords;
let auditBaseline;

function initializeStudy() {
  auditBaseline = Object.fromEntries(lessons.map((item) => [item.id, item.words.length]));
  for (const item of lessons) {
    for (const word of item.words) word.source = "related";
  }
  let entry;
  for (const row of glossaryV3.trim().split("\n")) {
    if (row.startsWith("@")) {
      const [id, page, status] = row.slice(1).split("|");
      const item = lessons.find((lesson) => lesson.id === id);
      entry = item.glossaryAudit = { page: Number(page), partial:status==="partial", headwords: [], headwordPages:new Map(), phrases: new Map(), additions: new Map() };
    } else if (row.startsWith(">")) {
      const [page, terms] = row.slice(1).split("|");
      for (const term of terms.split("、")) {
        entry.headwords.push(term);
        if (!entry.headwordPages.has(term)) entry.headwordPages.set(term, Number(page));
      }
    } else if (row.startsWith("+")) {
      const [page, phrases] = row.slice(1).split("|");
      for (const term of phrases.split("、")) entry.phrases.set(term, Number(page));
    } else if (row.includes("|")) {
      const [zh, py, vi, pos, check] = row.split("|");
      entry.additions.set(zh, { py, vi, pos, automated:check==="auto" });
    } else {
      entry.headwords.push(...row.split("、"));
    }
  }

  for (const item of lessons) {
    const audit = item.glossaryAudit;
    if (audit) {
      const entries = new Map([...new Set(audit.headwords)].map((zh) => [zh, { page:audit.headwordPages.get(zh) ?? audit.page, phrase:false }]));
      for (const [zh, page] of audit.phrases) entries.set(zh, { page, phrase:true });
      audit.missing = [];
      audit.duplicates = audit.headwords.length - new Set(audit.headwords).size;
      audit.total = entries.size;
      for (const [zh, source] of entries) {
        const existing = item.words.find((word) => word.zh === zh);
        const annotation = audit.additions.get(zh);
        if (!existing && !annotation) { audit.missing.push(zh); continue; }
        const word = existing ?? { zh, id:item.id + ":" + zh };
        if (annotation && (!existing || !annotation.automated)) Object.assign(word,annotation);
        if (annotation?.pos && !word.pos) word.pos=annotation.pos;
        Object.assign(word, source, { source:"book" });
        if (!existing) item.words.push(word);
      }
    }
    for (const [zh, py, vi, pos] of advancedV3[item.id]) {
      if (!item.words.some((word) => word.zh === zh)) item.words.push({ zh, py, vi, pos, id:item.id + ":" + zh, source:"advanced" });
    }
  }
  allWords = new Map(lessons.flatMap((item) => item.words.map((word) => [word.id, word])));
  study = sanitizeStudy(stored(studyKey, initialStudy()));
  for (const id of saved) {
    if (allWords.has(id) && !study.cards[id]) study.cards[id] = { level:0, step:0, due:taipeiDay(), time:0 };
  }
  persist(studyKey, study);
  applyStudySettings();
}

function sanitizeStudy(raw) {
  const clean = initialStudy();
  if (!raw || raw.version !== 3) return clean;
  for (const [id, card] of Object.entries(raw.cards ?? {})) {
    if (!allWords.has(id) || !card || !Number.isInteger(card.level) || card.level < 0 || card.level > 3 || !validDate(card.due)) continue;
    clean.cards[id] = { level:card.level, step:Math.min(5, Math.max(0, Math.trunc(Number(card.step) || 0))), due:card.due, time:safeTimestamp(card.time) };
  }
  for (const [id, item] of Object.entries(raw.mistakes ?? {})) {
    if (!id.includes(":") || !item || !lessons.some((lesson) => lesson.id === item.lesson) || !Number.isSafeInteger(item.count) || item.count < 1 || !validDate(item.due)) continue;
    const { question, answer, explanation } = item;
    if (![question, answer, explanation].every((value) => typeof value === "string" && value.length <= 1500)) continue;
    clean.mistakes[id] = { lesson:item.lesson, word:allWords.has(item.word) ? item.word : null, question, answer, explanation, count:item.count, time:safeTimestamp(item.time), due:item.due };
  }
  for (const [date, count] of Object.entries(raw.history ?? {})) {
    if (validDate(date) && Number.isSafeInteger(count) && count > 0) clean.history[date] = count;
  }
  if (Array.isArray(raw.scores)) clean.scores = raw.scores.filter(entry => entry && lessons.some(l => l.id === entry.lesson) &&
    validDate(entry.date) && Number.isInteger(entry.correct) && Number.isInteger(entry.total) && entry.total > 0 &&
    entry.correct >= 0 && entry.correct <= entry.total).slice(-500).map(({lesson,date,correct,total}) => ({lesson,date,correct,total}));
  const prefs = raw.settings ?? {};
  if (["light","dark"].includes(prefs.theme)) clean.settings.theme = prefs.theme;
  if (["normal","large","larger"].includes(prefs.size)) clean.settings.size = prefs.size;
  if ([0.6,0.8,1,1.2].includes(prefs.rate)) clean.settings.rate = prefs.rate;
  if (Number.isInteger(prefs.goal) && prefs.goal >= 1 && prefs.goal <= 200) clean.settings.goal = prefs.goal;
  if (validDate(prefs.exam)) clean.settings.exam = prefs.exam;
  return clean;
}

function safeTimestamp(value) {
  return Number.isSafeInteger(value) && value>=0 && value<=Date.now()+86400000 ? value : 0;
}

function applyStudySettings() {
  document.documentElement.dataset.theme = study.settings.theme;
  document.documentElement.dataset.size = study.settings.size;
}

function updateStudy() { persist(studyKey, study); }

function recordActivity() {
  const day = taipeiDay();
  study.history[day] = (study.history[day] ?? 0) + 1;
}

function recordRating(word, level) {
  const previous = study.cards[word.id];
  const step = level === 0 ? 0 : level === 1 ? 1 : Math.min(5, (previous?.step ?? 0) + (level === 3 ? 2 : 1));
  const delay = previous ? intervals[step] : 0;
  study.cards[word.id] = { level, step, due:dayAfter(taipeiDay(), delay), time:Date.now() };
  recordActivity();
  updateStudy();
}

function recordMistake(id, question, answer, explanation, word = null) {
  const previous = study.mistakes[id];
  const day = taipeiDay();
  study.mistakes[id] = { lesson:state.lesson.id, word:word?.id ?? null, question, answer, explanation, count:(previous?.count ?? 0)+1, due:day, time:Date.now() };
  if (word) study.cards[word.id] = { level:0, step:0, due:day, time:Date.now() };
  updateStudy();
}

function recordScore(correct, total) {
  study.scores.push({ lesson:state.lesson.id, date:taipeiDay(), correct, total });
  study.scores = study.scores.slice(-500);
  recordActivity();
  updateStudy();
}

function dueWords() {
  const today = taipeiDay();
  return [...allWords.values()].filter((word) => study.cards[word.id]?.due <= today)
    .sort((a,b) => (study.cards[a.id].level-study.cards[b.id].level) || study.cards[a.id].due.localeCompare(study.cards[b.id].due));
}

function saveSetting(key, value) {
  study.settings[key] = value;
  updateStudy();
  applyStudySettings();
}

function exportStudy() {
  const data = { ...study, legacy:{ saved:[...saved], route:stored("b2-route","#1-1/vocab"), voice:stored("b2-voice",""), auto:stored("b2-typing-auto",false) } };
  const url = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)], {type:"application/json"}));
  const a = document.createElement("a");
  a.href=url; a.download="tocfl-b2-"+taipeiDay()+".json"; a.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}

async function importStudy(file) {
  if (!file || file.size > 5_000_000) throw new Error("Chọn tệp JSON dưới 5 MB.");
  const raw = JSON.parse(await file.text());
  if (raw?.version !== 3 || !raw.cards || !raw.settings) throw new Error("Tệp không đúng định dạng sao lưu phiên bản 3.");
  const incoming = sanitizeStudy(raw);
  for (const [id, card] of Object.entries(incoming.cards)) {
    if (!study.cards[id] || card.time > study.cards[id].time) study.cards[id] = card;
  }
  for (const [id, item] of Object.entries(incoming.mistakes)) {
    const current = study.mistakes[id];
    const latest = !current || item.time >= current.time ? item : current;
    study.mistakes[id] = { ...latest, count:Math.max(item.count,current?.count ?? 0) };
  }
  for (const [date, count] of Object.entries(incoming.history)) study.history[date] = Math.max(count,study.history[date] ?? 0);
  study.scores = [...new Map([...study.scores,...incoming.scores].map(s => [JSON.stringify(s),s])).values()].sort((a,b)=>a.date.localeCompare(b.date)).slice(-500);
  study.settings = incoming.settings;
  if (Array.isArray(raw.legacy?.saved)) for (const id of raw.legacy.saved) if (allWords.has(id)) saved.add(id);
  persist("b2-saved",[...saved]);
  if (typeof raw.legacy?.auto === "boolean") persist("b2-typing-auto",raw.legacy.auto);
  if (typeof raw.legacy?.voice === "string") persist("b2-voice",raw.legacy.voice.slice(0,200));
  if (typeof raw.legacy?.route === "string" && /^#\d+-\d+\/[a-z]+$/.test(raw.legacy.route)) persist("b2-route",raw.legacy.route);
  updateStudy();
  applyStudySettings();
}

function ratingButtons() {
  return `<div class="controls" aria-label="Mức độ ghi nhớ">${levels.map((label,index)=>`<button type="button" data-rate="${index}">${label}</button>`).join("")}</div>`;
}

function renderDashboard() {
  const today = taipeiDay();
  let streak = 0;
  let day = study.history[today] ? today : dayAfter(today,-1);
  while (study.history[day]) { streak++; day=dayAfter(day,-1); }
  const checked = Object.values(study.cards).filter(c=>c.time > 0);
  const learned = checked.length;
  const mastered = checked.filter(c=>c.level === 3).length;
  const completed = (item) => item.words.every(w => study.cards[w.id]?.time > 0);
  const avg = study.scores.length ? Math.round(study.scores.reduce((sum,test)=>sum+test.correct/test.total,0)*100/study.scores.length)+"%" : "—";
  const goal = study.settings.goal;
  const reviewedToday = checked.filter(c=>taipeiDay(new Date(c.time))===today).length;
  const countdown = study.settings.exam ? Math.ceil((Date.parse(study.settings.exam)-Date.parse(today))/86400000) : null;
  const stats = [[allWords.size,"Mục từ"],[learned,"Đã học"],[mastered,"Đã thuộc"],[allWords.size-mastered,"Chưa thuộc"],[dueWords().length,"Đến hạn"],[lessons.filter(completed).length+"/30","Bài đã học đủ từ"],[avg,"Điểm trung bình"],[Object.values(study.mistakes).reduce((sum,item)=>sum+item.count,0),"Lượt trả lời sai"],[streak,"Ngày liên tiếp"]];
  $("content").innerHTML = `<section class="panel dashboard-intro"><div class="section-head"><div><h2>Tổng quan học tập</h2><p class="muted">Đã ôn ${reviewedToday}/${goal} từ hôm nay${countdown !== null ? " · "+(countdown >= 0 ? "Còn "+countdown+" ngày đến kỳ thi" : "Ngày thi đã qua") : ""}</p></div><div class="controls"><a class="primary button" href="${esc(stored("b2-route","#1-1/vocab"))}">Tiếp tục bài →</a><a class="button" href="#today">Ôn hôm nay</a></div></div><progress aria-label="Mục tiêu hôm nay" max="${goal}" value="${Math.min(goal,reviewedToday)}"></progress></section>
    <div class="stat-grid">${stats.map(([value,label])=>`<div class="panel stat"><strong>${value}</strong><span>${label}</span></div>`).join("")}</div>
    <section class="panel"><h2>Tiến độ theo chương</h2><div class="unit-progress">${units.map(unit=>{
      const words=unit.lessons.flatMap(l=>l.words), done=words.filter(w=>study.cards[w.id]?.time>0).length;
      return `<div><a href="${path(unit.lessons[0])}">${esc(unit.vi)}</a><progress aria-label="${esc(unit.vi)}" max="${words.length}" value="${done}"></progress><small>${done}/${words.length} từ</small></div>`;
    }).join("")}</div></section>
    <section class="panel"><div class="section-head"><h2>Lịch sử hoạt động</h2><select id="chart-period" aria-label="Khoảng thời gian"><option value="1">7 ngày</option><option value="7">8 tuần</option><option value="30">6 tháng</option></select></div><div id="study-chart" class="study-chart"></div></section>
    <section class="panel"><h2>Cài đặt và sao lưu</h2><form id="study-settings" class="study-settings">
    <label>Giao diện<select name="theme"><option value="light">Sáng</option><option value="dark">Tối</option></select></label>
    <label>Cỡ chữ<select name="size"><option value="normal">Chuẩn</option><option value="large">Lớn</option><option value="larger">Rất lớn</option></select></label>
    <label>Mục tiêu từ/ngày<input type="number" name="goal" min="1" max="200" required></label>
    <label>Ngày thi<input type="date" name="exam"></label><button class="primary">Lưu cài đặt</button></form>
    <div class="controls"><button id="study-export" type="button">Xuất bản sao JSON</button><label class="button">Nhập và gộp tiến độ <input type="file" id="study-import" accept=".json,application/json"></label></div><p id="backup-status" role="status"></p></section>`;
  const chart = () => {
    const interval = Number($("chart-period").value), buckets = interval===1 ? 7 : interval===7 ? 8 : 6;
    const values = Array.from({length:buckets},(_,i)=>{
      const end=dayAfter(today,-(buckets-i-1)*interval);
      const start=dayAfter(end,1-interval);
      return [start.slice(5),Object.entries(study.history).filter(([date])=>date>=start && date<=end).reduce((s,[,n])=>s+n,0)];
    });
    const max=Math.max(1,...values.map(([,count])=>count));
    $("study-chart").innerHTML=values.map(([date,count])=>`<div><small>${count}</small><meter aria-label="${date}" max="${max}" value="${count}"></meter><small>${date}</small></div>`).join("");
  };
  $("chart-period").onchange=chart; chart();
  const form=$("study-settings");
  for (const key of ["theme","size","goal","exam"]) form.elements[key].value=study.settings[key];
  form.onsubmit=(event)=>{event.preventDefault(); const fields=new FormData(form); for(const key of ["theme","size","goal","exam"]) saveSetting(key,key==="goal"?Number(fields.get(key)):fields.get(key)); renderDashboard(); notify("Đã lưu cài đặt.");};
  $("study-export").onclick=exportStudy;
  $("study-import").onchange=async(event)=>{try {await importStudy(event.target.files[0]); renderDashboard(); $("backup-status").textContent="Đã gộp tiến độ từ tệp."; } catch(error){$("backup-status").textContent=error.message;}};
}

function coverageRows() {
  return lessons.map(l => {
    const audit=l.glossaryAudit;
    const counts=Object.fromEntries(Object.keys(sources).map(source=>[source,l.words.filter(w=>w.source===source).length]));
    return { lesson:l.id, before:auditBaseline[l.id], total:l.words.length, ...counts, target:audit&&!audit.partial ? audit.total : null,
      missing:audit&&!audit.partial ? audit.missing : null, phrases:audit ? l.words.filter(w=>w.phrase).length : null,
      duplicates:audit?.duplicates ?? null, page:audit?.page ?? null,
      profiles:l.words.filter(w=>profilesV3[w.id]?.examples?.length>=2).length };
  });
}

function renderCoverage() {
  $("content").innerHTML=`<section class="panel"><h2>教材完整度 · Độ bao phủ giáo trình</h2>
  <p class="muted">Mỗi mục chữ Hán trong cùng bài được đếm một lần. Tỷ lệ chỉ dùng các mục trong bảng sách đã kiểm kê. Pinyin, nghĩa và hồ sơ ví dụ có mức độ rà soát riêng.</p>
  <div class="coverage-table"><table aria-label="Độ bao phủ 30 bài"><thead><tr>${["Bài","Từ cũ","Trong sách","Đã nhập","Còn thiếu","Bổ sung","Nâng cao","Cụm trong sách","Tổng","Bao phủ","Hồ sơ đủ ví dụ","Bài đọc","Câu luyện","Trạng thái"].map(v=>`<th scope="col">${v}</th>`).join("")}</tr></thead><tbody>${coverageRows().map(r=>{
    const item=lessons.find(l=>l.id===r.lesson);
    const ratio=r.target===null ? "—" : (100*r.book/r.target).toFixed(1)+"%";
    const sourcePage=r.page?` <a href="${bookLink(r.page)}" target="_blank" rel="noopener">Trang ${r.page}</a>`:"";
    const values=[`<a href="${path(item)}">${r.lesson}</a>`,r.before,r.target??"—",r.book,r.missing?.length??"—",r.related,r.advanced,r.phrases??"—",r.total,ratio,`${r.profiles}/${r.total}`,1,questionBank(item).length,(r.target===null?"Đã nhập cụm; chờ kiểm bảng chủ đề":r.missing.length?`Thiếu ${esc(r.missing.join("、"))}`:"Đã nhập danh mục")+sourcePage];
    return `<tr>${values.map(v=>`<td>${v}</td>`).join("")}</tr>`;
  }).join("")}</tbody></table></div></section>`;
}

function renderMistakes() {
  const items=Object.entries(study.mistakes).sort((a,b)=>b[1].count-a[1].count);
  $("content").innerHTML=`<section class="panel"><h2>錯題本 · Sổ câu sai</h2>${items.length ? `<div class="controls"><button id="mistakes-start" class="primary">Luyện lại toàn bộ</button></div><div class="mistake-list">${items.map(([,item])=>`<details><summary>Bài ${item.lesson} · ${esc(item.question)} · ${item.count} lần sai</summary><p>${esc(item.answer)} — ${esc(item.explanation)}</p><small>${new Date(item.time).toLocaleString("vi-VN",{timeZone:"Asia/Taipei"})} · Ôn ${item.due}</small></details>`).join("")}</div>`:"<p>Chưa có câu sai. Các lượt sai trong bài kiểm tra và luyện gõ sẽ xuất hiện ở đây.</p>"}</section>`;
  if ($("mistakes-start")) $("mistakes-start").onclick=()=>renderMistakeRound(items);
}

function renderMistakeRound(items) {
  let index=0;
  function next() {
    const entry=items[index];
    if (!entry) {renderMistakes();notify("Đã ôn hết các mục trong lượt này.");return;}
    const [id,item]=entry;
    $("content").innerHTML=`<section class="panel"><h2>Ôn câu sai · ${index+1}/${items.length}</h2><p>${esc(item.question)}</p><button type="button" id="mistake-reveal">Hiện đáp án</button><div id="mistake-solution" hidden><p>${esc(item.answer)} — ${esc(item.explanation)}</p><div class="controls"><button type="button" id="mistake-good" class="primary">Đã nhớ →</button><button type="button" id="mistake-later">Ôn lại hôm nay</button></div></div></section>`;
    $("mistake-reveal").onclick=()=>{$("mistake-solution").hidden=false;$("mistake-good").focus();};
    const finish=(days)=>{study.mistakes[id].due=dayAfter(taipeiDay(),days);recordActivity();updateStudy();index++;next();};
    $("mistake-good").onclick=()=>finish(1);$("mistake-later").onclick=()=>finish(0);
  }
  next();
}
