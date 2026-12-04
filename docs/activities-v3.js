function renderCourse() {
  const item=state.lesson, notes=lessonNotesV3[item.id];
  const words=[...item.practice.readingWords].sort((a,b)=>b.zh.length-a.zh.length);
  const marked=new RegExp("("+words.map(word=>word.zh.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|")+")","gu");
  const speakButton=(text,label)=>`<button type="button" data-speak="${esc(text)}">${label}</button>`;
  $("content").innerHTML=`<section class="panel course"><h2>課文 · Bài khóa</h2><p class="muted">Bài biên soạn theo chủ đề Bài ${item.id} · tham khảo từ trang ${item.page}. Pinyin bài khóa tạo tự động.</p>
    <div class="controls"><label><input type="checkbox" id="course-pinyin" checked> Pinyin</label><label><input type="checkbox" id="course-vi" checked> Tiếng Việt</label>
    ${speakButton(notes.sentences.map(s=>s.zh).join(""),"Nghe toàn bài")}</div>
    <article class="reading-paper"><h3 lang="zh-Hant-TW">${esc(item.practice.title)}</h3><ol class="course-lines">${notes.sentences.map(s=>`<li><div lang="zh-Hant-TW">${s.zh.split(marked).map(part=>{
      const word=words.find(w=>w.zh===part);
      return word?`<button type="button" class="reading-word" data-word-profile="${esc(word.id)}">${esc(part)}</button>`:esc(part);
    }).join("")}</div><p class="pinyin course-pinyin">${esc(s.py)}</p>${speakButton(s.zh,"Nghe câu")}</li>`).join("")}</ol>${speakButton(notes.sentences.map(s=>s.zh).join(""),"Nghe đoạn")}</article>
    <section class="course-vi"><h3>Bản dịch tiếng Việt</h3><p>${esc(notes.vi)}</p></section>
    <a class="source-link" href="${path(item,"read")}">Đọc phần giáo trình</a></section>`;
  $("course-pinyin").onchange=e=>$("content").querySelectorAll(".course-pinyin").forEach(p=>{p.hidden=!e.target.checked;});
  $("course-vi").onchange=e=>{$("content").querySelector(".course-vi").hidden=!e.target.checked;};
}

function showWordProfile(id) {
  const word=allWords.get(id);
  if (!word) return;
  const profile=profilesV3[id];
  const card=study.cards[id];
  $("word-profile-body").innerHTML=`<h2 lang="zh-Hant-TW">${esc(word.zh)}</h2><p class="pinyin">${esc(word.py)}</p><p>${esc(word.vi)}</p>
  <p class="muted">${esc(partsOfSpeech[profile?.pos??word.pos]??"Từ loại chưa rà soát")} · ${sources[word.source]}${word.page ? ` · <a href="${bookLink(word.page)}" target="_blank" rel="noopener">Trang ${word.page}</a>`:""}${word.automated?" · Pinyin tạo tự động":""}</p>
  ${profile ? `<p>${esc(profile.usage)}</p>${profile.collocations ? `<p lang="zh-Hant-TW">${esc(profile.collocations.join("、"))}</p>`:""}${profile.related ? `<a class="source-link" href="${path(state.lesson,"contrast")}">So sánh ${esc(profile.related.join("／"))}</a>`:""}${profile.automated?"<p class='muted'>Pinyin ví dụ tạo tự động.</p>":""}<ol>${profile.examples.map(([zh,py,vi])=>`<li><strong lang="zh-Hant-TW">${esc(zh)}</strong><p class="pinyin">${esc(py)}</p><p>${esc(vi)}</p><button type="button" data-speak="${esc(zh)}">Nghe câu</button></li>`).join("")}</ol>`:"<p class='muted'>Hồ sơ ví dụ và cách dùng chưa được biên tập riêng.</p>"}
  <div class="controls"><button type="button" data-speak="${esc(word.zh)}">Nghe từ</button></div><p class="muted" id="profile-level">${card ? levels[card.level] : "Chưa đánh giá"}</p>${ratingButtons()}`;
  $("word-profile-body").querySelectorAll("[data-rate]").forEach(button=>button.onclick=()=>{
    const level=Number(button.dataset.rate);
    recordRating(word,level);
    $("profile-level").textContent=levels[level];
  });
  if (!$("word-profile").open) $("word-profile").showModal();
}

function renderPhrases() {
  const phrases=state.lesson.words.filter(w=>w.phrase || w.source==="advanced" && w.pos==="c");
  $("content").innerHTML=`<section class="panel"><h2>常用詞組 · Cụm từ</h2><div class="phrase-list">${phrases.map(word=>`<article><button type="button" data-word-profile="${esc(word.id)}" lang="zh-Hant-TW">${esc(word.zh)}</button><p class="pinyin">${esc(word.py)}</p><p>${esc(word.vi)}</p><small>${esc(sources[word.source])}${word.page?" · Trang "+word.page:""}</small></article>`).join("") || '<p>Chưa có cụm được kiểm chứng cho bài này.</p>'}</div></section>`;
}

function renderContrast() {
  const rows=contrastsV3[state.lesson.id] ?? [];
  $("content").innerHTML=`<section class="panel"><h2>近義詞辨析 · Phân biệt từ gần nghĩa</h2>
    ${rows.length ? `<dl class="comparison-list">${rows.map(([word,usage])=>`<dt lang="zh-Hant-TW">${esc(word)}</dt><dd>${esc(usage)}</dd>`).join("")}</dl>` : `<p>Bài này chưa có bảng so sánh biên tập riêng. Xem các nhóm đã đối chiếu trong <a href="#1-1/contrast">Bài 1-1</a>, <a href="#2-1/contrast">Bài 2-1</a> và <a href="#2-3/contrast">Bài 2-3</a>.</p>`}</section>`;
}

function renderGrammar() {
  const notes=lessonNotesV3[state.lesson.id];
  const sentence=notes.sentences[notes.example];
  $("content").innerHTML=`<section class="panel"><h2>文法 · Ngữ pháp</h2><h3 lang="zh-Hant-TW">${esc(notes.grammar)}</h3><p>${esc(notes.usage)}</p>
    <div class="reading-paper"><p lang="zh-Hant-TW">${esc(sentence.zh)}</p><p class="pinyin">${esc(sentence.py)}</p><button type="button" data-speak="${esc(sentence.zh)}">Nghe ví dụ</button></div>
    <p><strong>Lưu ý</strong> ${esc(notes.mistake)}</p><details><summary>Xem bản dịch đoạn chứa ví dụ</summary><p>${esc(notes.vi)}</p></details>
    <form id="grammar-copy" class="controls"><label for="grammar-input">Vận dụng · gõ lại câu ví dụ</label><input id="grammar-input" class="filter-input" lang="zh-Hant-TW" required><button class="primary">Kiểm tra</button><span role="status" id="grammar-result"></span></form></section>`;
  $("grammar-copy").onsubmit=e=>{e.preventDefault();$("grammar-result").textContent=canonicalAnswer($("grammar-input").value)===canonicalAnswer(sentence.zh)?"Đúng!":"Đối chiếu trật tự từng vế với câu phía trên.";};
}

function canonicalAnswer(value) {
  return value.normalize("NFKC").replace(/[\s\p{P}]/gu,"");
}

function flashStudy(words, heading, global = false) {
  let ordered=[...words], index=0, flipped=false;
  let direction="zh", only=false, auto=false;
  const draws=()=>only?ordered.filter(w=>study.cards[w.id]?.level!==3):ordered;
  const draw=(focus=false)=>{
    const items=draws();
    const word=items[index];
    const faces={zh:word?.zh,vi:word?.vi,py:word?.py,audio:"Nghe rồi đoán từ"};
    $("content").innerHTML=`<section class="panel"><div class="section-head"><h2>${heading}</h2><span id="flash-count" aria-live="polite">${word?index+1:0}/${items.length}</span></div>
      <div class="controls flash-options"><select id="flash-direction" aria-label="Chiều flashcard"><option value="zh">Trung → Việt</option><option value="vi">Việt → Trung</option><option value="py">Pinyin → Chữ Hán</option><option value="audio">Nghe → Đoán từ</option></select><label><input type="checkbox" id="flash-only" ${only?"checked":""}> Chưa thuộc</label><label><input type="checkbox" id="flash-auto" ${auto?"checked":""}> Tự đọc</label><button type="button" id="flash-shuffle">Xáo trộn</button></div>
      ${word?`<button type="button" class="flash" id="flash-card" aria-pressed="${flipped}"><strong lang="${direction==="zh"?"zh-Hant-TW":direction==="vi"?"vi":"und"}">${esc(faces[direction])}</strong>${flipped?`<b lang="zh-Hant-TW">${esc(word.zh)}</b><br><span class="pinyin">${esc(word.py)}</span><br>${esc(word.vi)}`:"Bấm để lật thẻ"}</button>
      <div class="controls"><button type="button" id="flash-prev" ${index?"":"disabled"}>← Thẻ trước</button><button type="button" id="flash-next" ${index+1<items.length?"":"disabled"}>Thẻ sau →</button><button type="button" data-speak="${esc(word.zh)}">Nghe từ</button></div>
      ${flipped?ratingButtons():""}`:`<p>${global?"Không có từ đến hạn ôn.":"Không có từ trong bộ lọc."}</p>`}</section>`;
    $("flash-direction").value=direction;
    $("flash-direction").onchange=e=>{direction=e.target.value;flipped=false;draw();if(auto&&word)speak(word.zh);};
    $("flash-only").onchange=e=>{only=e.target.checked;index=0;flipped=false;draw();};
    $("flash-auto").onchange=e=>{auto=e.target.checked;if(auto&&word)speak(word.zh);};
    $("flash-shuffle").onclick=()=>{ordered=shuffled(ordered);index=0;flipped=false;draw();if(auto&&draws()[0])speak(draws()[0].zh);};
    if (!word) return;
    const move=(delta)=>{index+=delta;flipped=false;draw(true);if(auto&&draws()[index])speak(draws()[index].zh);};
    $("flash-prev").onclick=()=>move(-1);
    $("flash-next").onclick=()=>move(1);
    $("flash-card").onclick=()=>{flipped=!flipped;draw(true);};
    $("flash-card").onkeydown=e=>{
      if(e.key==="ArrowLeft" && index>0){e.preventDefault();move(-1);}
      if(e.key==="ArrowRight" && index+1<items.length){e.preventDefault();move(1);}
    };
    if (focus) $("flash-card").focus();
    $("content").querySelectorAll("[data-rate]").forEach(b=>b.onclick=()=>{
      const level=Number(b.dataset.rate);
      recordRating(word,level);
      if(global)ordered=ordered.filter(w=>w!==word);
      else if(!(only&&level===3))index++;
      index=Math.min(index,Math.max(0,draws().length-1));
      flipped=false;draw(true);if(auto&&draws()[index])speak(draws()[index].zh);
    });
  };
  draw();
}

function questionBank(item) {
  const material = materialReadings[item.id];
  const questions=[];
  for(const word of item.words){
    const variants=[
      ["meaning","Chọn nghĩa tiếng Việt",word.zh,word.vi,"vi",""],
      ["hanzi","Chọn chữ Hán","Nghĩa: "+word.vi,word.zh,"zh",""],
      ["pinyin","Chọn pinyin",word.zh,word.py,"py",""],
      ["audio","Nghe và chọn chữ Hán","Nghe từ rồi chọn cách viết đúng.",word.zh,"zh",word.zh],
    ];
    for(const [type,label,prompt,answer,field,audio] of variants){
      const wrong=[...new Set(item.words.map(w=>w[field]).filter(value=>value!==answer))];
      if(wrong.length<3)continue;
      questions.push({id:type+":"+word.id,label,prompt,answer,distractors:wrong,word,audio,explanation:`${word.zh} (${word.py}) có nghĩa là ${word.vi}.`});
    }
  }
  const passage=item.practice;
  questions.push({id:"reading:"+item.id,label:"Đọc hiểu",prompt:passage.passage.replace(/\[([^\]|]+)(?:\|[^\]]+)?\]/g,"$1")+"\n"+passage.question,answer:passage.choices[0],distractors:passage.choices.slice(1),explanation:"Đoạn đọc nêu: "+passage.choices[0]+"。 Xem bản dịch ở Bài khóa."});
  for(const [i,word] of passage.words.entries()){
    let gapIndex=-1;
    const prompt=passage.passage.replace(/\[([^\]|]+)(?:\|[^\]]+)?\]/g,(_,term)=>++gapIndex===i?"〔　〕":term);
    questions.push({id:"cloze:"+item.id+":"+i,label:"Điền từ",prompt,answer:word.zh,
     distractors:[...new Set([...passage.words,...item.words].map(w=>w.zh).filter(v=>v!==word.zh))].slice(0,8),word,explanation:`${word.zh} (${word.py}) nghĩa là ${word.vi}. Đọc cả câu để thấy cách dùng trong đoạn.`});
  }
  for(const [i,[prompt,answer,...distractors]] of (sentencePractice[item.id]??[]).entries()){
    questions.push({id:"sentence:"+item.id+":"+i,label:"Hoàn thành câu",prompt,answer,distractors,explanation:`Từ phù hợp trong ngữ cảnh là ${answer}.`});
  }
  const contrasts=contrastsV3[item.id];
  for(const [index,[term,usage]] of contrasts.entries()){
    const match=usage.split(";");
    const regex=new RegExp(term,"gu");
    const context=match[1]?.trim();
    if(!context?.includes(term)) continue;
    questions.push({id:"contrast:"+item.id+":"+index,label:"Phân biệt từ gần nghĩa",prompt:match[0]+": "+context.replace(regex,"〔　〕"),answer:term,
      distractors:contrasts.filter(([other])=>other!==term).map(([other])=>other),explanation:usage});
  }
  const sentence=lessonNotesV3[item.id].sentences.find(s=>s.zh.includes("，"));
  if(sentence){
    const parts=sentence.zh.replace(/。$/,"").split("，").filter(Boolean);
    if(parts.length>=2&&parts[0]!==parts[1])questions.push({id:"order:"+item.id,label:"Sắp xếp các vế",prompt:"Chọn thứ tự câu xuất hiện trong bài khóa.",answer:sentence.zh.replace(/。$/,""),
      distractors:[[parts[1],parts[0],...parts.slice(2)].join("，")],explanation:"Bài khóa đặt các vế theo thứ tự: "+parts.join(" → ")+"."});
  }
  questions.push({...material, id:"material:"+item.id, label:"Đọc hiểu", prompt:material.title+"\n"+material.zh+"\n"+material.prompt});
  return questions;
}

function renderPracticeBank() {
  const item=state.lesson, bank=questionBank(item);
  $("content").innerHTML=`<section class="panel"><h2>Kiểm tra luyện tập</h2><p class="muted">${bank.length} câu sinh từ dữ liệu bài và bài đọc bổ trợ. Đề theo số sách nằm ở mục Trắc nghiệm.</p>
    <div class="controls">${[10,20,30].map(n=>`<button type="button" data-round="${n}">${n} câu</button>`).join("")}</div></section>`;
  $("content").querySelectorAll("[data-round]").forEach(button=>button.onclick=()=>{
    const length=Number(button.dataset.round);
    const categories=new Map();
    for(const question of shuffled(bank)){
      if(!categories.has(question.label))categories.set(question.label,[]);
      categories.get(question.label).push(question);
    }
    const questions=[];
    while(questions.length<length && [...categories.values()].some(group=>group.length)){
      for(const group of shuffled([...categories.values()])) if(group.length && questions.length<length) questions.push(group.pop());
    }
    let index=0, correct=0;
    function draw(){
      const q=questions[index];
      if(!q){
        recordScore(correct,questions.length);
        $("content").innerHTML=`<section class="panel"><h2>Kết quả</h2><p>Đúng ${correct}/${questions.length} câu.</p><div class="controls"><button type="button" id="bank-restart">Làm lượt mới</button><a href="#mistakes" class="button">Sổ câu sai</a></div></section>`;
        $("bank-restart").onclick=renderPracticeBank;
        return;
      }
      const options=shuffled([q.answer,...shuffled(q.distractors).slice(0,3)]);
      $("content").innerHTML=`<section class="panel"><div class="section-head"><h2>${q.label}</h2><span>Câu ${index+1}/${questions.length}</span></div>
        <p class="question-prompt" lang="${q.word&&q.label==="Chọn chữ Hán"||q.audio?"vi":"zh-Hant-TW"}">${esc(q.prompt)}</p>${q.audio?`<button type="button" data-speak="${esc(q.audio)}">Nghe từ</button>`:""}
        <div class="options">${options.map((answer,i)=>`<button data-choice="${i}">${esc(answer)}</button>`).join("")}</div>
        <p id="bank-feedback" role="status"></p><button class="primary" type="button" id="bank-next" hidden>Tiếp tục →</button></section>`;
      $("content").querySelectorAll("[data-choice]").forEach(b=>b.onclick=()=>{
        const matched=options[Number(b.dataset.choice)]===q.answer;
        correct+=Number(matched);
        if(!matched)recordMistake(q.id,q.prompt,q.answer,q.explanation,q.word);
        $("content").querySelectorAll("[data-choice]").forEach(option=>{
          option.disabled=true;
          if(options[Number(option.dataset.choice)]===q.answer)option.classList.add("correct");
        });
        $("bank-feedback").textContent=(matched?"Đúng! ":"Đáp án: "+q.answer+". ")+q.explanation;
        $("bank-next").hidden=false;
        $("bank-next").focus();
      });
      $("bank-next").onclick=()=>{index++;draw();};
    }
    draw();
  });
}
