#!/usr/bin/env node
// Render per-lesson case files from course.json + cases/lib/engine.mjs.
// Outputs knowledge.md / index.mjs / mindmap.md / diagram.mmd / interactive.html.
import { readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const root = path.resolve(fileURLToPath(new URL("../", import.meta.url)));
process.chdir(root);
const course = JSON.parse(await readFile("course.json", "utf8"));
const engine = await import(pathToFileURL(path.resolve("cases/lib/engine.mjs")));

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const jsonShort = (v) => {
  const s = JSON.stringify(v);
  if (s === undefined) return "undefined";
  return s === null ? "null" : s.length > 46 ? s.slice(0, 45) + "…" : s;
};

function knowledgeMd(l) {
  const points = Array.isArray(l.points) && l.points.length
    ? l.points.map((p) => [`## ${p.title}`, "", String(p.body).trim(), ""].join("\n"))
    : [[
        "## 关键规则", "", l.mechanism, "",
        "## 条件变化", "", l.workedExample, "",
      ].join("\n")];
  return [
    `# ${l.title}`, "", l.question, "",
    String(l.intro || l.story).trim(), "",
    ...points,
    "## 验证边界", "", l.limitations, "",
    "## 来源", "", ...l.sources.map((s) => `- ${s.label}：${s.ref}`), "",
  ].join("\n");
}

function indexMjs(l) {
  const cases = l.experiments
    .map((e) => `  { label: ${JSON.stringify(e.label)}, input: ${JSON.stringify(e.input)}, expected: ${JSON.stringify(e.expected)} },`)
    .join("\n");
  return [
    "/**",
    ` * @title ${l.title}`,
    ` * @group ${l.group}`,
    ` * @description ${l.goal}`,
    " */",
    'import assert from "node:assert/strict";',
    'import { simulate } from "../lib/engine.mjs";',
    "",
    "const cases = [",
    cases,
    "];",
    "",
    `for (const c of cases) {`,
    `  const r = simulate(${JSON.stringify(l.id)}, c.input);`,
    "  assert.equal(r.outcome, c.expected, c.label);",
    "  assert.ok(r.events.length > 0, c.label + ': events');",
    "  assert.ok(r.checks.length > 0, c.label + ': checks');",
    "  for (const check of r.checks) assert.equal(check.pass, true, check.name);",
    '  console.log(JSON.stringify({ case: c.label, input: c.input, result: r }, null, 2));',
    "}",
    "",
  ].join("\n");
}

// ---- sequence diagram generation ----------------------------------------
function runExperiments(l) {
  return l.experiments.map((e) => ({
    ...e,
    result: engine.simulate(l.id, e.input),
  }));
}

function actorLabel(a) {
  const kindIcon = { human: "actor", key: "participant", client: "actor", app: "participant", service: "participant", db: "participant", scan: "participant", tx: "participant", ext: "participant", task: "participant", pkg: "participant", ctx: "participant", run: "participant" };
  return `${kindIcon[a.kind] || "participant"} ${a.id} as ${a.label}`;
}

function diagramMmd(l, runs) {
  const actors = l.sequence.actors;
  const arrows = l.sequence.arrows;
  const lines = ["sequenceDiagram", "autonumber", ...actors.map(actorLabel)];
  // common prefix of event titles across runs
  const titles = runs.map((r) => r.result.events.map((e) => e.title));
  let prefix = 0;
  if (titles.length > 1) {
    outer: while (true) {
      const t = titles[0][prefix];
      if (t === undefined) break;
      for (const row of titles.slice(1)) if (row[prefix] !== t) break outer;
      prefix++;
    }
  }
  const arrowLine = (title, indent) => {
    const route = arrows[title];
    const label = title.replace(/[：:]/g, "：");
    if (!route) return `${indent}Note over ${actors[0].id}: ${label}`;
    const [f, t2] = route;
    if (f === t2) return `${indent}${f}->>${f}: ${label}`;
    return `${indent}${f}->>${t2}: ${label}`;
  };
  for (let i = 0; i < prefix; i++) lines.push(arrowLine(titles[0][i], "  "));
  if (titles.some((row) => row.length > prefix) || runs.length > 1) {
    lines.push("  alt " + runs[0].label);
    runs.forEach((r, idx) => {
      if (idx > 0) lines.push("  else " + r.label);
      for (let i = prefix; i < r.result.events.length; i++) lines.push(arrowLine(r.result.events[i].title, "    "));
      const res = r.result;
      const target = actors[0].id;
      const resp = `${res.outcome}：${res.summary}`.replace(/[：:]/g, "：");
      let lastTo = arrows[r.result.events.at(-1)?.title]?.[1] || actors[1].id;
      if (lastTo === target) lastTo = actors[1].id;
      lines.push(`    ${lastTo}-->>${target}: ${resp}`);
    });
    lines.push("  end");
  } else if (titles[0].length) {
    for (let i = prefix; i < titles[0].length; i++) lines.push(arrowLine(titles[0][i], "  "));
    const res = runs[0].result;
    lines.push(`  ${actors.at(-1).id}-->>${actors[0].id}: ${res.outcome}：${res.summary}`);
  }
  return lines.join("\n") + "\n";
}

// ---- interactive.html ----------------------------------------------------
function interactiveHtml(l, runs) {
  const data = {
    id: l.id,
    title: l.title,
    question: l.question,
    goal: l.goal,
    mechanism: l.mechanism,
    workedExample: l.workedExample,
    limitations: l.limitations,
    status: course.status,
    actors: l.sequence.actors,
    arrows: l.sequence.arrows,
    inputs: l.inputs,
    runs: runs.map((r) => ({ label: r.label, input: r.input, outcome: r.outcome, result: r.result })),
    visual: l.visual || null,
    quiz: l.quiz,
    api: l.api,
  };
  const payload = JSON.stringify(data).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(l.title)} · 时序实验</title>
<style>
:root{--bg:#1e1e1e;--panel:#252526;--panel2:#2d2d2d;--line:#333;--text:#ccc;--dim:#8a8a8a;--faint:#666;--accent:#4ec9b0;--blue:#569cd6;--yellow:#dcdcaa;--red:#f44747;--green:#6a9955}
*{margin:0;padding:0;box-sizing:border-box}
html,body{height:100%}
body{background:var(--bg);color:var(--text);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'PingFang SC','Microsoft YaHei',sans-serif;font-size:14px;line-height:1.6}
.wrap{max-width:1180px;margin:0 auto;padding:16px 20px 40px}
header.top{border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:14px}
h1{font-size:18px;color:#fff;font-weight:600}
.q{color:var(--dim);font-size:13px;margin-top:2px}
.statusline{color:var(--faint);font-size:11px;margin-top:4px}
.controls{display:flex;flex-wrap:wrap;gap:10px;align-items:center;background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:10px 12px;margin-bottom:14px;position:sticky;top:0;z-index:5}
.ctl{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--dim)}
select{background:var(--panel2);color:var(--text);border:1px solid var(--line);border-radius:4px;padding:4px 8px;font-size:12px;font-family:inherit}
button{background:#0e639c;color:#fff;border:none;padding:6px 14px;border-radius:4px;cursor:pointer;font-size:12px;font-family:inherit}
button:hover{background:#1177bb}
button.ghost{background:var(--panel2);color:var(--dim);border:1px solid var(--line)}
button.ghost:hover{color:var(--text)}
button:disabled{background:#333;color:#777;cursor:not-allowed}
.mode{display:flex;gap:0;border:1px solid var(--line);border-radius:4px;overflow:hidden}
.mode button{border-radius:0;background:var(--panel2);color:var(--dim)}
.mode button.on{background:#0e639c;color:#fff}
.runinfo{font-size:12px;color:var(--yellow);margin-left:auto}
.seqwrap{background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:12px;overflow-x:auto;margin-bottom:14px}
.seqhint{display:none;font-size:11px;color:var(--faint);margin-bottom:6px}
@media(max-width:640px){.seqhint{display:block}}
.seq-title{font-size:11px;letter-spacing:.08em;color:var(--faint);text-transform:uppercase;margin-bottom:8px}
svg.seq{display:block;min-width:640px}
.lifeline{stroke:#3a3a3a;stroke-dasharray:4 4}
.actorbox{fill:var(--panel2);stroke:var(--line);rx:4}
.actorname{fill:#ddd;font-size:12px;text-anchor:middle}
.actorkind{fill:var(--faint);font-size:9px;text-anchor:middle;text-transform:uppercase;letter-spacing:.05em}
.msg{stroke:var(--accent);stroke-width:1.6;fill:none;marker-end:url(#arrow)}
.msg.anim{stroke-dasharray:260;stroke-dashoffset:260;animation:draw .5s ease forwards}
@keyframes draw{to{stroke-dashoffset:0}}
@keyframes fadeUp{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
.msglabel{fill:#ddd;font-size:11px;text-anchor:middle}
.msgdetail{fill:var(--faint);font-size:9.5px;text-anchor:middle}
.selfloop{stroke:var(--blue);stroke-width:1.4;fill:none}
.selflabel{fill:#bbb;font-size:11px}
.resp{stroke:var(--yellow);stroke-dasharray:5 4;stroke-width:1.4}
.resplabel{fill:var(--yellow);font-size:11px;text-anchor:middle}
.stepbadge{fill:var(--panel2);stroke:#3a3a3a}
.steptext{fill:var(--faint);font-size:9px;text-anchor:middle}
.grid{display:grid;grid-template-columns:1fr 340px;gap:14px}
@media(max-width:960px){.grid{grid-template-columns:1fr}}
.statecard{background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:12px;margin-bottom:14px}
.statecard h3{font-size:13px;color:#fff;margin-bottom:2px}
.statecard .note{font-size:11px;color:var(--faint);margin-bottom:10px}
.grp{border:1px solid var(--line);border-radius:6px;padding:10px;margin-bottom:10px;background:rgba(255,255,255,0.015)}
.grp.commit{border-color:rgba(78,201,176,.45);border-style:dashed}
.grp h4{font-size:11px;color:var(--dim);text-transform:uppercase;letter-spacing:.05em;margin-bottom:8px}
.fld{display:flex;justify-content:space-between;gap:10px;padding:4px 6px;border-radius:3px;font-size:12px}
.fld .k{color:var(--dim)}
.fld .v{font-family:'Menlo',Monaco,monospace;font-size:11.5px;color:var(--yellow);text-align:right;word-break:break-all}
.fld.changed{background:rgba(78,201,176,.14);animation:flash 1s ease}
@keyframes flash{0%{background:rgba(78,201,176,.38)}100%{background:rgba(78,201,176,.14)}}
.fld .old{color:var(--red);text-decoration:line-through;margin-right:6px;font-size:10.5px}
.log{background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:10px 12px;font-family:'Menlo',Monaco,monospace;font-size:11.5px;line-height:1.7;max-height:220px;overflow-y:auto}
.log .t{color:var(--accent)}
.log .ok{color:var(--green)}
.log .bad{color:var(--red)}
.log .dim{color:var(--faint)}
.log div{animation:fadeUp .3s ease}
details.why{background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:10px 14px;margin-bottom:12px}
details.why summary{cursor:pointer;color:var(--blue);font-size:13px;font-weight:500;user-select:none}
details.why[open] summary{margin-bottom:8px}
details.why h4{font-size:12.5px;color:#ddd;margin:10px 0 4px}
details.why p{font-size:13px;color:var(--text)}
.quiz{background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:12px 14px}
.quiz h3{font-size:13.5px;color:#fff;margin-bottom:8px}
.quiz .opts{display:flex;flex-direction:column;gap:6px}
.quiz button{background:var(--panel2);color:var(--text);border:1px solid var(--line);text-align:left}
.quiz button:hover{border-color:var(--accent)}
.quiz button.right{border-color:var(--green);color:var(--green)}
.quiz button.wrong{border-color:var(--red);color:var(--red)}
.fb{margin-top:8px;font-size:12.5px;color:var(--dim);min-height:20px}
.api{margin-top:10px;font-family:'Menlo',Monaco,monospace;font-size:11px;color:var(--faint)}
.api b{color:var(--yellow)}
.compare{display:grid;grid-template-columns:1fr 1fr;gap:14px}
@media(max-width:960px){.compare{grid-template-columns:1fr}}
.cmp-col{background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:10px}
.cmp-col h4{font-size:12px;color:#fff;margin-bottom:6px}
.cmp-col .exp{font-size:11px;color:var(--accent);font-family:Menlo,monospace;margin-bottom:4px}
footer{margin-top:18px;color:var(--faint);font-size:11px;border-top:1px solid var(--line);padding-top:10px}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style>
</head>
<body>
<div class="wrap">
<header class="top">
<h1>${esc(l.title)}</h1>
<div class="q">${esc(l.question)}</div>
<div class="statusline">${esc(course.status)} · 本页所有数据为本地模拟，可直接从磁盘打开</div>
</header>
<div class="controls" id="controls"></div>
<div id="single">
<div class="seqwrap"><div class="seq-title">时序视图 · 每一步对应一次真实调用或检查</div><div class="seqhint">时序图较宽，左右滑动查看完整过程。</div><div id="seqhost"></div></div>
<div class="grid">
<div>
<div class="statecard" id="statecard"></div>
<div class="log" id="log" aria-live="polite"></div>
</div>
<div>
<details class="why" open><summary>为什么会这样</summary>
<h4>关键规则</h4><p>${esc(l.mechanism)}</p>
<h4>条件变化</h4><p>${esc(l.workedExample)}</p>
<h4>验证边界</h4><p>${esc(l.limitations)}</p>
</details>
<div class="quiz" id="quiz"></div>
<div class="api" id="apibox"></div>
</div>
</div>
</div>
<div id="compareview" style="display:none">
<div class="compare" id="comparegrid"></div>
<details class="why" style="margin-top:14px"><summary>两条路径差在哪里</summary><div id="cmpwhy"></div></details>
</div>
<footer>教学模拟 · teaching-viz · 数据来自 course.json 与共享引擎 engine.mjs</footer>
</div>
<script>
const D=${payload};
</script>
<script>
"use strict";
const $=(s,el)=> (el||document).querySelector(s);
const fmt=v=>{const s=JSON.stringify(v);return s===undefined?"undefined":s===null?"null":s.length>60?s.slice(0,59)+"…":s;};
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
// ---- controls ----
const controls=$("#controls");
const inputState={};D.inputs.forEach(f=>{inputState[f.key]=f.options[0].value;});
D.inputs.forEach(f=>{
 const wrap=document.createElement("label");wrap.className="ctl";
 const sel=document.createElement("select");sel.id="in_"+f.key;sel.setAttribute("aria-label",f.label);
 f.options.forEach(o=>{const op=document.createElement("option");op.value=o.value;op.textContent=f.label+"："+o.label;sel.appendChild(op);});
 sel.addEventListener("change",()=>{inputState[f.key]=sel.value;reset();});
 wrap.appendChild(sel);controls.appendChild(wrap);
});
const modeEl=document.createElement("div");modeEl.className="mode";modeEl.setAttribute("role","group");modeEl.setAttribute("aria-label","视图模式");
const bSeq=document.createElement("button");bSeq.textContent="单路时序";bSeq.className="on";
const bCmp=document.createElement("button");bCmp.textContent="并排对比";
modeEl.append(bSeq,bCmp);controls.appendChild(modeEl);
const bStep=document.createElement("button");bStep.textContent="单步 ▸";
const bPlay=document.createElement("button");bPlay.textContent="播放 ▶";
const bReset=document.createElement("button");bReset.className="ghost";bReset.textContent="重置";
controls.append(bStep,bPlay,bReset);
const runinfo=document.createElement("span");runinfo.className="runinfo";runinfo.setAttribute("aria-live","polite");controls.appendChild(runinfo);
bSeq.addEventListener("click",()=>{mode="single";bSeq.classList.add("on");bCmp.classList.remove("on");$("#single").style.display="";$("#compareview").style.display="none";reset();});
bCmp.addEventListener("click",()=>{mode="compare";bCmp.classList.add("on");bSeq.classList.remove("on");$("#single").style.display="none";$("#compareview").style.display="";renderCompare();});
// ---- state ----
let mode="single",run=null,step=-1,timer=null;
function currentRun(){return D.runs.find(r=>D.inputs.every(f=>r.input[f.key]===inputState[f.key]))||D.runs[0];}
function pickCompareRuns(){
 const a=currentRun();let b=D.runs.find(r=>r!==a&&Object.keys(r.input).some(k=>r.input[k]!==a.input[k]))||D.runs[1]||a;
 return [a,b];
}
// ---- sequence svg ----
function el(n,attrs){const e=document.createElementNS("http://www.w3.org/2000/svg",n);for(const k in attrs)e.setAttribute(k,attrs[k]);return e;}
function drawSeq(host,runData,upto,scale){
 const actors=D.actors,W=Math.max(640,actors.length*168),headH=46,gap=54;
 const events=runData.result.events;
 const H=headH+ (events.length+2)*gap+30;
 const svg=el("svg",{class:"seq",viewBox:"0 0 "+W+" "+H,width:W* (scale||1),height:H*(scale||1),role:"img","aria-label":"时序图："+D.title});
 svg.innerHTML='<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#4ec9b0"/></marker></defs>';
 const xs=actors.map((_,i)=> (W/actors.length)*(i+0.5));
 actors.forEach((a,i)=>{
  const x=xs[i];
  svg.append(el("rect",{class:"actorbox",x:x-64,y:8,width:128,height:headH-16,rx:4}));
  const nm=el("text",{class:"actorname",x:x,y:26});nm.textContent=a.label;svg.append(nm);
  const kd=el("text",{class:"actorkind",x:x,y:40});kd.textContent=a.kind;svg.append(kd);
  svg.append(el("line",{class:"lifeline",x1:x,y1:headH,x2:x,y2:H-10}));
 });
 events.forEach((ev,i)=>{
  const y=headH+ (i+1)*gap;
  const shown=i<=upto;
  const g=el("g",{opacity:shown?"1":"0.06"});
  const bd=el("circle",{class:shown?"stepbadge":"",cx:10,cy:y-8,r:8});g.append(bd);
  const st=el("text",{class:"steptext",x:10,y:y-5});st.textContent=i+1;g.append(st);
  const route=D.arrows[ev.title];
  if(route){
   const fi=actors.findIndex(a=>a.id===route[0]),ti=actors.findIndex(a=>a.id===route[1]);
   if(fi>=0&&ti>=0){
    if(fi===ti){
     const x=xs[fi];
     g.append(el("path",{class:"selfloop"+(shown&&!reduced?" anim":""),d:"M "+(x)+" "+y+" c 26 0 26 22 0 22"}));
     const t=el("text",{class:"selflabel",x:x+40,y:y+14});t.textContent=ev.title;g.append(t);
    }else{
     const line=el("line",{class:"msg"+(shown&&!reduced?" anim":""),x1:xs[fi]+(ti>fi?66:-66),y1:y,x2:xs[ti]+(ti>fi?-66:66),y2:y});
     g.append(line);
     const mid=(xs[fi]+xs[ti])/2;
     const t=el("text",{class:"msglabel",x:mid,y:y-8});t.textContent=ev.title;g.append(t);
     if(ev.detail){const d=el("text",{class:"msgdetail",x:mid,y:y+14});d.textContent=ev.detail.length>34?ev.detail.slice(0,33)+"…":ev.detail;g.append(d);}
    }
   }
  }else{
   const t=el("text",{class:"selflabel",x:xs[0]+16,y:y+2});t.textContent="· "+ev.title;g.append(t);
  }
  svg.append(g);
 });
 if(upto>=events.length-1){
  const y=headH+(events.length+1)*gap;
  const last=D.arrows[events.at(-1).title];
  const fi=last?actors.findIndex(a=>a.id===last[1]):1;
  const g=el("g",{});
  g.append(el("line",{class:"resp",x1:xs[fi>0?fi:1],y1:y,x2:xs[0],y2:y}));
  const t=el("text",{class:"resplabel",x:(xs[fi>0?fi:1]+xs[0])/2,y:y-6});t.textContent=runData.result.outcome;g.append(t);
  const s=el("text",{class:"msgdetail",x:(xs[fi>0?fi:1]+xs[0])/2,y:y+14});s.textContent=runData.result.summary.slice(0,40);g.append(s);
  svg.append(g);
 }
 host.innerHTML="";host.appendChild(svg);
}
// ---- state card ----
function stateCard(){
 const host=$("#statecard");
 const runData=run; if(!runData){host.innerHTML="<h3>当前状态</h3><div class='note'>重置后等待执行。</div>";return;}
 const st=step>=0?runData.result.events[Math.min(step,runData.result.events.length-1)].after:{};
 const before=step>0?runData.result.events[step-1].after:null;
 const groups=[];
 if(D.visual&&D.visual.groups){groups.push(...D.visual.groups);}
 else{groups.push({title:"引擎状态（随步骤变化）",fields:Object.keys(st).map(k=>({label:k,key:k}))});}
 let html="<h3>"+(D.visual?D.visual.title:"当前状态")+"</h3><div class='note'>"+(D.visual?D.visual.note:"字段变化高亮显示。")+"</div>";
 for(const g of groups){
  html+="<div class='grp"+(g.commit?" commit":"")+"'><h4>"+g.title+"</h4>";
  for(const f of g.fields){
   const cur=st[f.key];const old=before?(f.key in before?before[f.key]:undefined):undefined;
   const changed=before!==null&&JSON.stringify(old)!==JSON.stringify(cur);
   html+="<div class='fld"+(changed?" changed":"")+"'><span class='k'>"+f.label+"</span><span class='v'>"+(changed&&old!==undefined?"<span class='old'>"+fmt(old)+"</span>":"")+fmt(cur)+"</span></div>";
  }
  html+="</div>";
 }
 host.innerHTML=html;
}
// ---- log ----
function logLine(){
 const host=$("#log");
 if(step<0){host.innerHTML="<div class='dim'>尚未执行。选择条件后按“单步”或“播放”。</div>";return;}
 const ev=run.result.events[step];
 const div=document.createElement("div");
 div.innerHTML="<span class='t'>["+(step+1)+"] "+ev.title+"</span> <span class='dim'>"+ev.detail+"</span>";
 host.appendChild(div);host.scrollTop=host.scrollHeight;
}
function logResult(){
 const host=$("#log");
 const r=run.result;
 const div=document.createElement("div");
 const ok=r.checks.every(c=>c.pass);
 div.innerHTML="<span class='"+(ok?"ok":"bad")+"'>结果："+r.outcome+" — "+r.summary+"</span> <span class='dim'>检查："+r.checks.map(c=>c.name+(c.pass?"✓":"✗")).join("，")+"</span>";
 host.appendChild(div);host.scrollTop=host.scrollHeight;
}
// ---- flow ----
function reset(){
 if(timer){clearInterval(timer);timer=null;bPlay.textContent="播放 ▶";}
 run=mode==="single"?currentRun():null;step=-1;
 $("#log").innerHTML="";runinfo.textContent="";
 if(mode==="single"){drawSeq($("#seqhost"),run,-1);stateCard();}
}
function doStep(){
 if(!run)run=currentRun();
 if(step>=run.result.events.length){return false;}
 step++;logLine();stateCard();drawSeq($("#seqhost"),run,step);
 if(step===run.result.events.length-1){logResult();runinfo.textContent=run.label+" → "+run.result.outcome;}
 return step<run.result.events.length;
}
bStep.addEventListener("click",()=>{if(mode!=="single")bSeq.click();doStep();});
bPlay.addEventListener("click",()=>{
 if(mode!=="single")bSeq.click();
 if(timer){clearInterval(timer);timer=null;bPlay.textContent="播放 ▶";return;}
 bPlay.textContent="暂停 ❚❚";
 if(step>=run.result.events.length-1)reset();
 const tick=()=>{if(!doStep()){clearInterval(timer);timer=null;bPlay.textContent="播放 ▶";}};
 timer=setInterval(tick,reduced?250:900);tick();
});
bReset.addEventListener("click",reset);
// ---- quiz ----
(function(){
 const host=$("#quiz");
 host.innerHTML="<h3>"+D.quiz.question+"</h3><div class='opts'></div><div class='fb' aria-live='polite'></div>";
 const opts=$(".opts",host),fb=$(".fb",host);
 D.quiz.choices.forEach((c,i)=>{
  const b=document.createElement("button");b.textContent=c;
  b.addEventListener("click",()=>{
   [...opts.children].forEach(x=>x.classList.remove("right","wrong"));
   if(i===D.quiz.correct)b.classList.add("right");else b.classList.add("wrong");
   fb.textContent=(i===D.quiz.correct?"✓ ":"✗ ")+D.quiz.feedback[i];
  });
  opts.appendChild(b);
 });
})();
$("#apibox").innerHTML="<b>"+D.api.method+"</b> "+D.api.path;
// ---- compare ----
function miniSeq(host,r){
 drawSeq(host,r,r.result.events.length-1,0.82);
}
function renderCompare(){
 const [a,b]=pickCompareRuns();
 const grid=$("#comparegrid");grid.innerHTML="";
 for(const r of [a,b]){
  const col=document.createElement("div");col.className="cmp-col";
  col.innerHTML="<h4>"+r.label+"</h4><div class='exp'>"+JSON.stringify(r.input)+" → "+r.outcome+"</div><div class='seqhost'></div>";
  grid.appendChild(col);
  miniSeq($(".seqhost",col),r);
 }
 const why=$("#cmpwhy");
 const diffKeys=[...new Set([...Object.keys(a.result.state),...Object.keys(b.result.state)])].filter(k=>JSON.stringify(a.result.state[k])!==JSON.stringify(b.result.state[k]));
 why.innerHTML="<p style='font-size:13px;margin:6px 0'>两条路径只改变一个条件，最终差异字段：</p>"+diffKeys.map(k=>"<div class='fld'><span class='k'>"+k+"</span><span class='v'>"+fmt(a.result.state[k])+" ⟶ "+fmt(b.result.state[k])+"</span></div>").join("")+"<p style='font-size:12px;color:#8a8a8a;margin-top:8px'>"+a.result.summary+" / "+b.result.summary+"</p>";
}
reset();
</script>
</body>
</html>`;
}

// ---- write ----
const existing = new Set(await readdir(path.join(root, "cases")));
for (const l of course.lessons) {
  const dir = path.join(root, "cases", l.id);
  await mkdir(dir, { recursive: true });
  const runs = runExperiments(l);
  await writeFile(path.join(dir, "knowledge.md"), knowledgeMd(l));
  await writeFile(path.join(dir, "index.mjs"), indexMjs(l));
  await writeFile(path.join(dir, "mindmap.md"), knowledgeMd(l).split("\n").filter((s) => /^#{1,6} /.test(s)).join("\n") + "\n");
  await writeFile(path.join(dir, "diagram.mmd"), diagramMmd(l, runs));
  await writeFile(path.join(dir, "interactive.html"), interactiveHtml(l, runs));
  existing.delete(l.id);
}
console.log(JSON.stringify({ rendered: course.lessons.length, stale: [...existing].filter((d) => d !== "lib") }));
