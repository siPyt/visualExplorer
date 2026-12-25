(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const cases = PharmaCases;
  const storage = "ve_packaging_review_v1";
  const results = StudyProgress.read(storage);
  const references = {
    "211.125":["C","211","G","Labeling issuance"],
    "211.188":["C","211","J","Batch production and control records"],
    "211.192":["C","211","J","Production record review"],
    "11.10":["A","11","B","Closed system controls"],
    "11.50":["A","11","B","Signature manifestations"],
    "11.70":["A","11","B","Signature and record linking"]
  };
  const part11 = "https://www.fda.gov/regulatory-information/search-fda-guidance-documents/part-11-electronic-records-electronic-signatures-scope-and-application";
  function node(tag, text) {
    const el=document.createElement(tag);
    if (text !== undefined) el.textContent=text;
    return el;
  }
  function rows(c) {
    return c.log.map(row=>{
      const tr=node("tr");
      tr.append(...row.map(value=>node("td",value)));
      return tr;
    });
  }
  function link(label, href) {
    const a=node("a",label+" ↗");
    a.href=href;
    a.target="_blank";
    a.rel="noopener";
    return a;
  }
  function sources(c) {
    $("refs").replaceChildren(...c.refs.map(id=>{
      const [chapter,part,sub,title]=references[id];
      return link("21 CFR "+id+" · "+title,
        "https://www.ecfr.gov/current/title-21/chapter-I/subchapter-"+chapter+"/part-"+part+
        "/subpart-"+sub+"/section-"+id);
    }));
    if (c.refs.some(id=>id.startsWith("11."))) $("refs").append(link("FDA · Part 11 scope and application",part11));
    $("caveat").textContent=c.caveat || "";
  }
  let index,current,phase,clean;
  const missed = () => cases.findIndex(c=>results[c.lot]==="review");
  const unseen = () => cases.findIndex(c=>!results[c.lot]);
  function list() {
    const clear=cases.filter(c=>results[c.lot]==="clear").length;
    const due=cases.filter(c=>results[c.lot]==="review").length;
    $("count").textContent=clear+" / 6 clear";
    $("review").textContent="Review misses ("+due+")";
    $("review").disabled=!due;
    $("cases").replaceChildren(...cases.map((c,i)=>new Option(
      (i+1)+". "+c.title+(results[c.lot]==="clear"?" · Clear":results[c.lot]==="review"?" · Review":""),i)));
    $("cases").selectedIndex=index;
  }
  function load(i, focus=true) {
    index=i;
    current=cases[i];
    clean=true;
    list();
    $("lot").textContent=current.lot+" · Training copy";
    for (const id of ["title","area","brief","rule","evidence","counter","answer"]) $(id).textContent=current[id];
    $("example").textContent=current.handover;
    $("log").replaceChildren(...rows(current));
    $("decision").hidden=false;
    for(const id of ["found","done","write","rubric","finish"]) $(id).hidden=true;
    $("draft").value="";
    $("draft").readOnly=false;
    $("status").textContent="";
    $("compare").hidden=false;
    $("follow").open=false;
    $("checks").replaceChildren();
    $("number").value="";
    sources(current);
    ask(1);
    try { history.replaceState(null,"","?case="+(index+1)); } catch {}
    if (focus) $("title").focus();
  }
  function ask(n) {
    phase=n;
    const number=n===1 && current.numeric !== undefined;
    $("found").hidden=n===1;
    $("form").hidden=false;
    $("numeric").hidden=$("number").disabled=!number;
    $("number").readOnly=false;
    $("numeric").querySelector("button").disabled=false;
    $("feedback").hidden=true;
    $("step").textContent=n===1?"1 of 3 · Check the record":"2 of 3 · Interpret the evidence";
    $("question").textContent=n===1?current.question:"Which conclusion does the packet support?";
    $("options").replaceChildren();
    if (!number) {
      const choices=n===1?current.options:current.decision;
      choices.forEach((choice,i)=>{
        const btn=node("button",choice);
        btn.type="button";
        btn.onclick=()=>judge(i);
        $("options").append(btn);
      });
    }
  }
  function judge(value) {
    if (!$("feedback").hidden) return;
    const expected=phase===2?current.key:(current.numeric ?? current.pick);
    const right=value===expected;
    clean=clean && right;
    $("number").readOnly=true;
    $("numeric").querySelector("button").disabled=true;
    [...$("options").children].forEach((btn,i)=>{
      btn.disabled=true;
      if (i===expected) btn.className="pass";
      else if (i===value) btn.className="due";
    });
    $("feedback").hidden=false;
    $("verdict").className=right?"pass":"due";
    $("verdict").textContent=right?"Supported by the record":current.numeric !== undefined && phase===1?"Recheck the balance":"Check the highlighted evidence";
    const lead=!right && $("options").children.length ? "Best fit · "+$("options").children[expected].textContent+" " : "";
    $("reason").textContent=lead+(phase===1?current.explain:current.rationale);
    $("next").textContent=phase===1?"Open additional evidence":"Give the handover";
    $("verdict").focus();
  }
  $("form").onsubmit=event=>{
    event.preventDefault();
    if (phase===1 && current.numeric !== undefined) judge($("number").valueAsNumber);
  };
  $("next").onclick=()=>{
    if (phase===1) {
      ask(2);
      $("question").focus({preventScroll:true});
      $("found").scrollIntoView({block:"start"});
    } else {
      $("decision").hidden=true;
      $("write").hidden=false;
      $("write-title").focus();
    }
  };
  $("compare").onclick=()=>{
    $("compare").hidden=true;
    $("draft").readOnly=true;
    $("finish").hidden=$("rubric").hidden=false;
    $("checks").replaceChildren(...current.checks.map(item=>{
      const label=node("label");
      label.className="check";
      const check=node("input");
      check.type="checkbox";
      label.append(check,node("span",item));
      return label;
    }));
    $("status").textContent="Mark only the points you covered before seeing the example. You score your own handover.";
    $("rubric").scrollIntoView({block:"nearest"});
  };
  $("finish").onclick=()=>{
    const points=$("checks").querySelectorAll("input:checked").length;
    const passed=clean && points===3;
    Object.assign(results,StudyProgress.read(storage));
    results[current.lot]=passed?"clear":"review";
    try { localStorage.setItem(storage,JSON.stringify(results)); }
    catch {
      $("alert").hidden=false;
      $("alert").textContent="Browser storage unavailable. Results last only in this tab.";
    }
    list();
    $("checks").querySelectorAll("input").forEach(el=>el.disabled=true);
    $("finish").hidden=true;
    $("done").hidden=false;
    $("outcome").textContent=passed?"Case clear":"Saved for review";
    $("outcome").className=passed?"pass":"due";
    $("advice").textContent=(clean?"Both decisions matched. ":"Revisit the missed decision. ")+
      "Handover self-check · "+points+" of 3 points."+
      (cases.every(c=>results[c.lot]==="clear")?" You have cleared all six training reports.":"");
    $("advance").textContent=unseen()!==-1?"Next new case →":missed()!==-1?"Review a miss":"Practice another case";
    $("outcome").focus();
  };
  $("advance").onclick=()=>load(unseen()!==-1?unseen():missed()!==-1?missed():(index+1)%cases.length);
  $("retry").onclick=()=>load(index);
  $("review").onclick=()=>load(missed());
  $("cases").onchange=()=>load($("cases").selectedIndex);
  $("print").onclick=()=>window.print();
  function printBook() {
    for (const key of [false,true]) {
      for(let i=0;i<cases.length;i+=2) {
        const sheet=node("section");
        sheet.append(node("b","VISUAL EXPLORER   /   PHARMA PACKAGING   /   FICTIONAL TRAINING"),
          node("h1",(key?"Worked handovers":"Batch record review")+" · "+(1+i/2)+" of 3"),
          node("p",key?"Check your reasoning against these examples. These packets cannot establish batch disposition.":
            "First choose the evidence to request. Then read the extra evidence and write a fact, a limitation and a next check."));
        for (const c of cases.slice(i,i+2)) {
          const block=node("article");
          block.append(node("h2",c.lot+" · "+c.title));
          if (key) {
            block.append(node("b",c.numeric!==undefined?"Unexplained labels · "+c.numeric:c.options[c.pick]),
              node("p",c.explain),node("b",c.decision[c.key]),node("p",c.rationale),node("p",c.handover),node("b",c.follow),node("p",c.answer),
              node("p","Reading · 21 CFR "+c.refs.join(" and ")+". "+(c.caveat||"")));
          } else {
            const table=node("table");
            table.append(...rows(c));
            block.append(node("p",c.brief),node("p",c.rule),table,node("b",c.question),node("div"),node("p","Extra evidence · "+c.evidence),node("div"),node("div"));
            block.querySelectorAll("div").forEach(d=>d.className="line");
          }
          sheet.append(block);
        }
        $("paper").append(sheet);
      }
    }
  }
  printBook();
  const direct=Number(new URLSearchParams(location.search).get("case"))-1;
  load(cases[direct]?direct:missed()!==-1?missed():Math.max(0,unseen()),false);
})();
