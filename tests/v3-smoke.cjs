const assert = require("node:assert/strict");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const { chromium } = require(process.env.B2_PLAYWRIGHT || "playwright");

(async () => {
  const browser = await chromium.launch({ channel:"chrome", headless:true });
  try {
    const context=await browser.newContext({viewport:{width:1440,height:960},acceptDownloads:true});
    await context.addInitScript(() => {
      if (!localStorage.getItem("v3-test-seeded")) {
        localStorage.setItem("b2-saved",JSON.stringify(["1-1:年齡"]));
        localStorage.setItem("b2-route",JSON.stringify("#1-3/vocab"));
        localStorage.setItem("v3-test-seeded","1");
      }
    });
    const page=await context.newPage();
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    const base=process.env.B2_PREVIEW||pathToFileURL("docs/index.html").href;
    async function go(route,selector) {
      await page.goto(base+"#"+route);
      await page.locator(selector).first().waitFor({state:"visible",timeout:5000});
    }
    await go("home","#study-settings");
    assert.equal(await page.getByText("Tiếp tục bài →").getAttribute("href"),"#1-3/vocab");
    assert.equal(await page.evaluate(()=>study.cards["1-1:年齡"].level),0);
    await page.locator('[name="theme"]').selectOption("dark");
    await page.locator('[name="size"]').selectOption("large");
    await page.locator('[name="goal"]').fill("50");
    await page.locator('[name="exam"]').fill("2027-03-15");
    await page.getByRole("button",{name:"Lưu cài đặt"}).click();
    assert.equal(await page.locator("html").getAttribute("data-theme"),"dark");
    assert.equal(await page.locator("html").getAttribute("data-size"),"large");
    await page.reload();
    assert.equal(await page.locator("html").getAttribute("data-theme"),"dark");

    await go("2-1/vocab","#source-filter");
    await page.locator("#source-filter").selectOption("book");
    await page.locator("#search").fill("yanhua");
    await page.getByRole("button",{name:"演化",exact:true}).click();
    assert.equal(await page.locator("#word-profile ol li").count(),2);
    assert.match(await page.locator("#word-profile").innerText(),/Trang 36/);
    await page.getByRole("button",{name:"Đã thuộc",exact:true}).click();
    await page.locator("#word-profile .close").click();
    assert.equal(await page.evaluate(()=>study.cards["2-1:演化"].level),3);

    await go("2-1/course","#course-pinyin");
    await page.locator("#course-pinyin").uncheck();
    assert.ok(await page.locator(".course-pinyin").first().isHidden());
    await page.locator("#course-vi").uncheck();
    assert.ok(await page.locator(".course-vi").isHidden());

    await go("1-1/flash","#flash-direction");
    for(const direction of ["vi","py","audio","zh"]){await page.locator("#flash-direction").selectOption(direction);assert.ok(await page.locator("#flash-card").isVisible());}
    await page.locator("#flash-card").click();
    await page.getByRole("button",{name:"Khó",exact:true}).click();
    assert.equal(await page.evaluate(()=>study.cards["1-1:年齡"].level),1);

    await go("1-1/typing","#typing-mode");
    await page.locator("#typing-auto").check();
    await page.locator("#typing-input").fill("外籍");
    await page.getByText("Từ 2 / 10",{exact:true}).waitFor();
    await page.locator("#typing-input").fill("婚礼");
    await page.locator("#typing-check").click();
    assert.equal(await page.evaluate(()=>study.mistakes["typing:1-1:婚姻"].count),1);
    for(const mode of ["pinyin","audio","sentence","passage"]){await page.locator("#typing-mode").selectOption(mode);assert.ok(await page.locator("#typing-input").isVisible());}

    await go("1-1/review","[data-round]");
    await page.locator('[data-round="30"]').click();
    for (let n=0;n<30;n++){
      await page.locator("[data-choice]").first().click();
      await page.locator("#bank-next").click();
    }
    assert.ok(await page.getByRole("heading",{name:"Kết quả"}).isVisible());
    assert.equal(await page.evaluate(()=>study.scores.at(-1).total),30);

    await go("1-1/quiz","#book-answer-1");
    await page.locator('#book-answer-1 [value="B"]').check();
    await page.getByRole("button",{name:"Chấm điểm",exact:true}).click();
    assert.match(await page.locator("#book-quiz-score").innerText(),/Đúng 1\/1/);

    await go("mistakes","#mistakes-start");
    await page.locator("#mistakes-start").click();
    await page.locator("#mistake-reveal").click();
    await page.locator("#mistake-good").click();
    await go("today","#flash-count");

    await go("home","#study-export");
    const pending=page.waitForEvent("download");
    await page.locator("#study-export").click();
    const download=await pending;
    const data=JSON.parse(fs.readFileSync(await download.path(),"utf8"));
    assert.equal(data.version,3);
    const clean=await browser.newContext();
    const restored=await clean.newPage();
    await restored.goto(base+"#home");
    await restored.locator("#study-import").setInputFiles({name:"backup.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(data))});
    await restored.getByText("Đã gộp tiến độ từ tệp.").waitFor();
    assert.equal(await restored.evaluate(()=>study.cards["2-1:演化"].level),3);
    assert.equal(await restored.evaluate(()=>study.settings.goal),50);
    await clean.close();

    const rows=await page.evaluate(()=>coverageRows().map(r=>({...r,questions:questionBank(lessons.find(l=>l.id===r.lesson)).length})));
    assert.equal(rows.length,30);
    assert.equal(await page.evaluate(()=>Object.keys(materialReadings).length),30);
    assert.ok(rows.every(r=>r.questions>=30&&r.phrases>0));
    assert.equal(rows.find(r=>r.lesson==="2-1").target,82);
    assert.ok(rows.every(r=>r.target>0&&r.target===r.book&&r.missing.length===0&&r.profiles>=1));
    assert.equal(await page.evaluate(()=>allWords.get("4-3:露天").page),102);
    const routes={ vocab:"#search",course:".course-lines",read:"#source-page",phrases:".phrase-list",contrast:".comparison-list",grammar:"#grammar-copy",typing:"#typing-form",cloze:"#cloze-form",flash:"#flash-count",quiz:"#book-quiz-form",review:"[data-round]",listen:"#track-player",book:"#content .panel" };
    for (const row of rows) {
      for (const [mode,selector] of Object.entries(routes)){
        await go(row.lesson+"/"+mode,selector);
        assert.equal(await page.evaluate(()=>state.lesson.id),row.lesson);
        if(mode==="read"){
          await page.locator("#material-quiz").waitFor();
          assert.equal(await page.locator('#material-quiz input[type="radio"]').count(),4);
          const answer=await page.evaluate(()=>materialReadings[state.lesson.id].answer);
          await page.locator("#material-quiz label").filter({hasText:answer}).first().click();
          await page.getByRole("button",{name:"Chấm câu đọc hiểu"}).click();
          assert.match(await page.locator("#material-result").innerText(),/^Đúng!/);
        }
      }
    }
    await go("1-1/listen","#track-player");
    await page.waitForFunction(()=>document.querySelector("#track-player").readyState>=1);
    await page.locator("#speech-rate").selectOption("1.2");
    assert.equal(await page.locator("#track-player").evaluate(a=>a.playbackRate),1.2);

    await page.setViewportSize({width:390,height:844});
    for (const route of ["home","2-1/vocab","10-3/course","10-3/quiz","coverage"]){
      await go(route,"#content h2");
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Mobile overflow on "+route);
    }
    await page.screenshot({path:process.env.B2_TEST_SCREENSHOT||".b2-ocr/v3-mobile.jpg"});
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({rows, routeChecks:30*Object.keys(routes).length}));
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
