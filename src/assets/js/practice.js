(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const api = PracticeSchedule;
  const key = "ve_shift_practice_v1";
  const session = api.restore(StudyProgress.read(key));
  const { log } = session;
  let r = session.round;
  let timer;
  let degraded = false;
  function save() {
    if (degraded) return;
    try { localStorage.setItem(key, JSON.stringify(session)); }
    catch {
      degraded = true;
      $("alert").hidden = false;
      $("alert").textContent = "This browser could not save the round. You can still complete it in this tab.";
      $("storage").textContent = "Tab only.";
    }
  }
  function node(tag,text) {
    const e = document.createElement(tag);
    e.textContent = text;
    return e;
  }
  const answer = q => q.value.toFixed(q.digits) + " " + q.unit;
  const precision = q => q.digits ? "Round to " + q.digits + " decimal place" + (q.digits===1 ? "" : "s") + "." : "Use a whole number.";
  const when = due => due <= api.day() ? "Due now" : due === api.day()+1 ? "Tomorrow" :
    new Date(due * 86400000).toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"});
  const misses = () => r.cards.filter((_,i)=>!r.results[i]?.clear).map(c=>c.id);
  function plan() {
    const seen = api.skills.filter(s=>log[s.id]).sort((a,b)=>log[a.id].due-log[b.id].due);
    const due = seen.filter(s=>log[s.id].due<=api.day()).length;
    $("due").textContent = due ? due+" due for review" : seen.length ? "Caught up for now" : "Start with this round";
    $("upcoming").textContent = seen.length ? seen.length+" of "+api.skills.length+" skills attempted. Next reviews are listed below." :
      "Your first five problems follow the pH loop from the controller to the tank. Your review dates will appear here.";
    $("queue").replaceChildren();
    for (const {id,title} of seen) {
      const line=node("div","");
      line.append(node("span",title),node("strong",when(log[id].due)));
      if (log[id].due <= api.day()) line.className = "pending";
      $("queue").append(line);
    }
  }

  function paper() {
    $("paper").replaceChildren();
    for (const keyPage of [false,true]) {
      const sheet=node("section","");
      sheet.append(node("b", "VISUAL EXPLORER     /     CHAPTER 11     /     OFFLINE TRAINING"),
        node("h1",keyPage?"Worked answers":"Shift practice · PID and pH"),
        node("p",keyPage ? "Mark any missed or uncertain item for a fresh attempt. Check the reasoning as well as the answer." :
          "Work from memory. Include units. For the handover, explain what you see, what it means and which check comes next."));
      r.cards.forEach((c,i)=>{
        const q=api.card(c), item=node("article","");
        item.append(node("h2",(i+1)+". "+q.title+(keyPage && !q.oral ? "   ·   "+answer(q) : "")));
        if (keyPage) {
          item.append(node("p",q.steps.join(" ")),node("p",q.why+" "+q.transfer));
        } else {
          const linked = i > 0 && c.id === "split" && c.version === 0 &&
            r.cards[i-1].id === "command" && r.cards[i-1].version === 0;
          const givens=q.givens.map(([name,value],index)=>
            name+"  "+(linked && index===0 ? "use your previous result" : value));
          item.append(node("p",q.prompt),node("b",givens.join("   /   ")),
            node("p",q.oral?"Handover _________________________________________________________":"Result __________________  "+q.unit+"    "+precision(q)));
        }
        sheet.append(item);
      });
      sheet.append(node("p","Fictional training examples only. No plant operating instructions or exam credit."));
      $("paper").append(sheet);
    }
  }
  $("print").onclick = () => window.print();
  function stop() {
    clearInterval(timer);
    timer = null;
    $("timer").textContent = "Start timer";
    $("clock").value = "1:00";
  }
  $("timer").onclick = () => {
    if (timer) return stop();
    const end = Date.now()+60000;
    $("timer").textContent = "Reset timer";
    timer = setInterval(()=>{
      const left=Math.max(0,Math.ceil((end-Date.now())/1000));
      $("clock").value = left===60 ? "1:00" : "0:"+String(left).padStart(2,"0");
      if (!left) {
        clearInterval(timer);
        timer=null;
        $("timer").textContent = "Start again";
      }
    },250);
  };
  function render(focus=false) {
    stop();
    plan();
    if (r.index === r.cards.length) return finish(focus);
    const q = api.card(r.cards[r.index]), result = r.results[r.index];
    const reviewing = !!result || (q.oral && r.revealed);
    $("finish").hidden = true;
    $("problem").hidden = false;
    $("step").textContent = (r.retry?"Retry":"Question")+" "+(r.index+1)+" of "+r.cards.length;
    $("progress").replaceChildren();
    r.cards.forEach((_,i)=>{
      const marker=node("span","");
      marker.className = r.results[i] ? r.results[i].clear ? "pass" : "due" : i===r.index ? "current" : "";
      $("progress").append(marker);
    });
    $("title").textContent=q.title;
    $("prompt").textContent=q.prompt;
    $("givens").replaceChildren();
    for (const [label,value] of q.givens) {
      const block=node("div","");
      block.append(node("dt",label),node("dd",value));
      $("givens").append(block);
    }
    $("feedback").hidden = !reviewing;
    $("attempt").hidden = reviewing;
    $("form").hidden = $("teach").hidden = q.oral;
    $("oral").hidden = !q.oral;
    $("clue").hidden = !r.hint;
    $("clue").textContent = q.hint + " This attempt will return for review.";
    $("hint").disabled = !!r.hint;
    $("transfer").open = false;
    if (!reviewing) {
      $("form").reset();
      $("error").hidden=true;
      if (!q.oral) {
        $("precision").textContent="Your answer · "+precision(q);
        $("unit").textContent=q.unit;
      }
      if (focus) $("title").focus();
      return;
    }
    const pending = !result;
    $("verdict").className = pending ? "" : result.clear ? "pass" : "due";
    $("verdict").textContent = pending ? "Compare your handover" :
      (result.clear ? "Recalled" : result.correct ? "Correct with help or uncertainty" : "Review this one") +
        (q.oral ? "" : " · "+answer(q));
    const feedback = q.oral ? "" :
      (result.value === null ? "" : "You entered "+result.value+" "+q.unit+". ")+api.grade(q,result.value).reason+" ";
    $("diagnosis").textContent = pending ? "Count a point only if you explained it before opening this guide." :
      feedback + (result.clear ? "Next review · "+when(log[q.id]?.due || api.day())+"." : "Try a new version after this round.");
    $("solution").replaceChildren(...q.steps.map(step=>node("li",step)));
    $("scoreOral").hidden = !pending;
    $("transfer").hidden = $("next").hidden = pending;
    $("follow").textContent=q.why;
    $("reply").textContent=q.transfer;
    $("source").href=q.link;
    $("next").textContent = r.index+1===r.cards.length ? "See my results" : "Next problem →";
    if (focus) $("verdict").focus();
  }

  function score(value,sure) {
    api.record(session,value,sure,api.day());
    save();
    render(true);
  }
  $("form").onsubmit = event=>{
    event.preventDefault();
    const raw=$("answer").value.trim().replace("−","-").replace(",",".").replace(/%$/,"").trim();
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) || !Number.isFinite(Number(raw))) {
      $("error").hidden=false;
      $("answer").focus();
      return;
    }
    score(Number(raw),!$("guess").checked);
  };
  $("hint").onclick=()=>{
    r.hint=true;
    save();
    $("clue").hidden=false;
    $("hint").disabled=true;
  };
  $("teach").onclick=()=>score(null,false);
  $("reveal").onclick=()=>{
    r.revealed=true;
    save();
    render(true);
  };
  $("covered").onclick=()=>score(null,true);
  $("missed").onclick=()=>score(null,false);
  $("next").onclick=()=>{
    if (!r.results[r.index]) return;
    r.index++;
    r.revealed=r.hint=false;
    save();
    render(true);
  };

  function finish(focus) {
    $("finish").hidden=false;
    $("problem").hidden=true;
    const retry=misses();
    $("score").textContent=(r.cards.length-retry.length)+" of "+r.cards.length+" recalled without help";
    $("advice").textContent = retry.length ?
      "Revisit the items in amber. Use a different version to check whether you can explain the rule." :
      "Your review dates are saved in the plan. You can stop here or try another mixed round.";
    $("summary").replaceChildren();
    for (const c of r.cards) {
      const q=api.card(c);
      const a=node("a",q.title+" ↗");
      a.href=q.link;
      a.target="_blank";
      a.rel="noopener";
      const row=node("div","");
      if (retry.includes(q.id)) row.className="pending";
      row.append(a,node("strong",when(log[q.id]?.due || api.day())));
      $("summary").append(row);
    }
    $("retry").hidden=!retry.length;
    $("retry").textContent="Retry "+retry.length+" with new examples";
    $("newRound").className=retry.length ? "" : "primary";
    if (focus) $("score").focus();
  }
  function start(retry=[],focus=true) {
    r=session.round=api.plan(log,api.day(),retry);
    save();
    load(focus);
  }
  function load(focus) {
    $("intro").textContent = r.retry ? "Practice the skills that needed another look." :
      "Four calculations and one spoken handover. Try each one from memory.";
    paper();
    render(focus);
  }
  $("retry").onclick=()=>start(misses());
  $("newRound").onclick=()=>start();
  // Reopen the most recent completed answer or summary until the learner advances.
  window.addEventListener("storage",event=>{
    if (event.key !== key || degraded) return;
    const updated=api.restore(StudyProgress.read(key));
    Object.keys(log).forEach(k=>delete log[k]);
    Object.assign(log,updated.log);
    if (updated.round) {
      r=session.round=updated.round;
      load(false);
    } else start([],false);
  });
  if (r) load(false);
  else start([],false);
})();
