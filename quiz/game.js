"use strict";
const KEY="peredbach-kod-profiles-v1", LEGACY="buch-code-mission-v1", PASS=8, MAX=15, $=id=>document.getElementById(id), app=$("app");
const blank=()=>({best:LEVELS.map(()=>null),attempts:LEVELS.map(()=>null),active:null,name:"",finished:null});
let storeOK=true, s=blank(), view="map", selected=null, busy=false, worker=null, timer;
const profiles={activeId:null,items:[]};
const indices=(value,count)=>Array.isArray(value)?[...new Set(value.filter(i=>Number.isInteger(i)&&i>=0&&i<count))]:[];
function cleanAttempt(a,i){
  const count=LEVELS[i][4].length, order=indices(a?.order,count);
  if(!a||a.i!==i||order.length!==count||!Array.isArray(a.answers)||a.answers.length!==count)return null;
  const answers=[];
  for(const r of a.answers){const opts=indices(r?.opts,4);if(opts.length!==4)return null;
    const choice=Number.isInteger(r.choice)&&r.choice>=0&&r.choice<4?r.choice:null,hint=r.hint===true,run=r.run===true;
    const output=r.output&&typeof r.output.output==="string"&&typeof r.output.error==="string"?{output:r.output.output.slice(0,3000),error:r.output.error.slice(0,500)}:null;
    answers.push({choice,hint,run,opts,output,points:choice===null?null:choice===0?(run?1:hint?2:3):0});
  }
  const waiting=answers.findIndex(x=>x.choice===null), max=waiting<0?count-1:waiting;
  const pos=Number.isInteger(a.pos)?Math.min(Math.max(a.pos,0),max):max;
  return {i,pos,order,answers};
}
function recorded(value){
  const x=blank();if(!value||!Array.isArray(value.best)||value.best.length!==LEVELS.length)return x;
  x.name=typeof value.name==="string"?value.name.trim().slice(0,55):"";
  x.best=value.best.map((b,i)=>{if(!b||!Number.isInteger(b.score)||b.score<0||b.score>MAX)return null;
    const missed=indices(b.missed,LEVELS[i][4].length),helped=indices(b.helped,LEVELS[i][4].length).filter(j=>!missed.includes(j));
    const independent=LEVELS[i][4].length-missed.length-helped.length;
    if(b.score<3*independent+helped.length||b.score>3*independent+2*helped.length)return null;
    return {score:b.score,missed,helped};
  });
  x.attempts=LEVELS.map((_,i)=>cleanAttempt(value.attempts?.[i],i));
  if(Number.isInteger(value.active?.i)&&value.active.i>=0&&value.active.i<LEVELS.length){
    const a=cleanAttempt(value.active,value.active.i);
    if(a){x.attempts[a.i]=a;x.active=a;}
  }
  x.finished=x.best.every(b=>b?.score>=PASS)?(Number.isFinite(value.finished)&&value.finished>0&&value.finished<=Date.now()?value.finished:Date.now()):null;
  return x;
}
const currentProfile=()=>profiles.items.find(x=>x.id===profiles.activeId);
function samePseudonym(a,b){return a.trim().normalize("NFC").toLocaleLowerCase("uk-UA")===b.trim().normalize("NFC").toLocaleLowerCase("uk-UA");}
function pickProfile(id){const item=profiles.items.find(x=>x.id===id);if(!item)return false;profiles.activeId=id;s=item.data;selected=null;return true;}
function newProfile(label,data=blank()){
  const id=Date.now().toString(36)+Math.random().toString(36).slice(2,11);
  profiles.items.push({id,label,data});pickProfile(id);
}
function save(){
  if(s.active)s.attempts[s.active.i]=s.active;
  try{localStorage.setItem(KEY,JSON.stringify(profiles));storeOK=true;}catch{storeOK=false;}
}
try{
  const previous=JSON.parse(localStorage.getItem(KEY));
  if(Array.isArray(previous?.items)){
    profiles.items=previous.items.filter(x=>x&&typeof x.id==="string"&&typeof x.label==="string"&&x.label.trim()).map(x=>({id:x.id,label:x.label.trim().slice(0,55),data:recorded(x.data)}));
    pickProfile(previous.activeId);
  }else{
    const old=JSON.parse(localStorage.getItem(LEGACY));
    if(old?.best?.length===LEVELS.length){const x=recorded(old);newProfile(x.name||"Мій профіль",x);save();}
  }
}catch{storeOK=false;}
const esc=(v)=>String(v).replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
const shuffled=arr=>{const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const passed=()=>s.best.filter(b=>b?.score>=PASS).length;
const total=()=>s.best.reduce((a,b)=>a+(b?.score||0),0);
const current=()=>s.active && LEVELS[s.active.i][4][s.active.order[s.active.pos]];
const info=i=>"https://lusbul.github.io/pythonstart/"+LEVELS[i][2]+".html";
const format=n=>new Intl.DateTimeFormat("uk-UA",{dateStyle:"long",timeZone:"Europe/Kyiv"}).format(new Date(n));
const track=(v)=>'<div class="track" aria-hidden="true"><span style="width:'+v+'%"></span></div>';
const stars=(n,limit=MAX,fresh=0)=>'<span class="stars'+(limit===MAX?' meter':' trio')+'" aria-hidden="true">'+Array.from({length:limit},(_,i)=>'<span class="'+(i<n?'filled':'empty')+(limit===MAX&&i===PASS-1?' target':'')+(i<n&&i>=n-fresh?' fresh':'')+'"'+(limit===MAX&&i===PASS-1?' title="Поріг зарахування: 8 балів"':'')+'>'+(i<n?'★':'☆')+'</span>').join('')+'</span>';
const scorePanel=(n,fresh=0)=>'<div class="star-panel"><div class="row between"><strong>'+n+' / '+MAX+' балів</strong><span class="star-status'+(n>=PASS?' reached':'')+'">'+(n>=PASS?'✓ Поріг пройдено':'До порогу: '+(PASS-n)+' б.')+'</span></div>'+stars(n,MAX,fresh)+'</div>';
function set(html,focus){app.innerHTML=html;if(focus){const h=app.querySelector('[data-focus]');if(h){h.setAttribute("tabindex","-1");h.focus();}window.scrollTo(0,0);}}
const graphic=`<svg viewBox="0 0 330 225" aria-hidden="true"><rect x="8" y="8" width="314" height="209" rx="22" fill="#20423a" stroke="#638570"/><path d="M8 48h314" stroke="#638570"/><circle cx="28" cy="28" r="5" fill="#ff9f91"/><circle cx="46" cy="28" r="5" fill="#ffdb67"/><circle cx="64" cy="28" r="5" fill="#bafa79"/><path d="m101 87-28 22 28 22m33 11 28-67m38 12 28 22-28 22" fill="none" stroke="#bafa79" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><g stroke-width="2" stroke-linejoin="round"><path id="hero-star" d="m0-17 5 11 12 2-9 9 2 12L0 11l-10 6 2-12-9-9 12-2Z" transform="translate(78 171)" fill="#ffd36a" stroke="#ffd36a"/><use href="#hero-star" x="43"/><use href="#hero-star" x="86"/><use href="#hero-star" x="129"/><path d="m250 154 5 11 12 2-9 9 2 12-10-6-10 6 2-12-9-9 12-2Z" fill="none" stroke="#b2d3be"/></g></svg>`;
function fileSave(){
  const item=currentProfile();if(!item)return;
  save();
  const blob=new Blob([JSON.stringify({format:"peredbach-kod-progress",version:1,label:item.label,data:s},null,2)],{type:"application/json"});
  const link=document.createElement("a");const url=URL.createObjectURL(blob);link.href=url;link.download="peredbach-kod-progress.json";document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function openProfile(notice="",error=false){
  view="profile";
  const active=currentProfile();
  const cards=profiles.items.map((it,i)=>`<button class="btn secondary" data-profile="${i}">${esc(it.label)}${it.id===profiles.activeId?" · активний":""}</button>`).join("");
  set(`<section class="play panel"><p class="eyebrow">Прогрес на пристрої</p><h1 data-focus>Мій профіль</h1><p>Обери свій профіль або створи новий за псевдонімом. Електронна пошта й пароль не потрібні. Дані зберігаються лише в цьому браузері, без автоматичної синхронізації. На спільному пристрої інші можуть відкрити місцеві профілі.</p>
      ${!storeOK?'<p class="message hint">Автозбереження зараз недоступне. Завантаж файл прогресу, перш ніж закрити сторінку.</p>':""}
      <div id="profile-notice" role="status">${notice?'<p class="message '+(error?'bad':'')+'">'+esc(notice)+'</p>':""}</div>
      ${cards?'<h2>Профілі в цьому браузері</h2><div class="row">'+cards+'</div>':""}
      <form id="profile-form" class="profile-form"><label for="nickname">Твій псевдонім</label><div class="row"><input id="nickname" required maxlength="55" autocomplete="off" placeholder="Наприклад, Зірка_7"><button class="btn" type="submit">Увійти / створити</button></div></form>
      <h2>Копія результатів</h2><p>Щоб продовжити на іншому пристрої, завантаж файл <code>.json</code> і відкрий його кнопкою «Відновити з файлу».</p>
      <div class="row">${active?'<button id="save-file" class="btn secondary">Завантажити прогрес</button>':""}<button id="read-file" class="btn secondary">Відновити з файлу</button><input id="progress-file" type="file" accept=".json,application/json" hidden aria-label="Файл прогресу"></div>
      ${active?'<div class="row profile-footer"><button id="to-map" class="btn">До розділів</button><button id="signout" class="btn secondary">Вийти з профілю</button></div>':""}</section>`,true);
  app.querySelectorAll("[data-profile]").forEach(b=>b.onclick=()=>{pickProfile(profiles.items[+b.dataset.profile].id);save();map();});
  $("profile-form").onsubmit=e=>{e.preventDefault();const n=$("nickname").value.trim().normalize("NFC").slice(0,55);if(!n)return;const prior=profiles.items.find(it=>samePseudonym(it.label,n));if(prior)pickProfile(prior.id);else newProfile(n);save();map();};
  $("read-file").onclick=()=>$("progress-file").click();
  $("progress-file").onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>450000)throw Error();const d=JSON.parse(await f.text());if(d?.format!=="peredbach-kod-progress"||d.version!==1||typeof d.label!=="string"||!d.label.trim()||!Array.isArray(d.data?.best)||d.data.best.length!==LEVELS.length)throw Error();
    const label=d.label.trim().slice(0,45);let unique=label;for(let n=1;profiles.items.some(it=>samePseudonym(it.label,unique));n++)unique=label+" · копія "+n;
    newProfile(unique,recorded(d.data));save();openProfile("Прогрес відновлено в профілі «"+unique+"». Інші профілі не змінено.");
  }catch{openProfile("Не вдалося прочитати файл. Вибери файл прогресу .json, завантажений із тренажера.",true);}};
  if(active){$("save-file").onclick=fileSave;$("to-map").onclick=()=>map();$("signout").onclick=()=>{save();profiles.activeId=null;s=blank();selected=null;save();openProfile();};}
}
function map(focus=true){
  view="map";
  const active=currentProfile();
  const action=active?(s.active?"Продовжити розділ":"Обрати розділ"):"Увійти в профіль";
  const cards=LEVELS.map(([topic,title],i)=>{const b=s.best[i],ok=b?.score>=PASS,resume=!!s.attempts[i];return `<button class="stage" data-stage="${i}"><em>РОЗДІЛ ${String(i+1).padStart(2,"0")}</em><strong>${topic}</strong><span class="quiet">${title}</span><span><span class="badge ${ok?"":"warn"}">${resume?"Є незавершена спроба":ok?"✓ "+b.score+"/15":b?"Найкращий результат · "+b.score+"/15":"Можна почати"}</span></span></button>`;}).join("");
  set(`<section class="hero"><div><p class="eyebrow">Гра-тренажер до PythonStart</p><h1 data-focus><strong>Передбач код</strong></h1><p>Прочитай кілька рядків Python, передбач результат і збирай зірочки. Обирай будь-який розділ: усі дев’ять відкриті від початку.</p><button id="begin" class="btn accent">${action}</button></div>${graphic}</section>
  <details class="rule"><summary>Як грати та набирати бали</summary><p>5 завдань у розділі, 4 варіанти в кожному. За правильну відповідь: <b>3 бали</b> самостійно, <b>2</b> з підказкою, <b>1</b> якщо запускаєш код до підтвердження (навіть якщо вже була підказка). За помилку 0. Після відповіді код можна запускати без втрати балів.</p><p>Одна зірочка дорівнює одному балу. Розділ зараховується з <b>8 із 15</b>, але інші розділи доступні незалежно від балів. Можна перегравати: зберігається найкраща завершена спроба. Сертифікат відкриється після зарахування всіх дев’яти розділів.</p><p>Кожен розділ зберігається окремо у твоєму профілі в цьому браузері. Щоб перенести прогрес, завантаж файл у профілі. Для першого запуску Python потрібен інтернет.</p></details>
  ${active?'<p class="quiet profile-current">Активний профіль: <b>'+esc(active.label)+'</b></p>':""}${storeOK?"":'<p class="message hint">Автозбереження недоступне. Завантаж файл прогресу в профілі перед закриттям сторінки.</p>'}<div class="row between"><h2 id="sections-title" tabindex="-1">Розділи</h2><span class="badge">${passed()} з 9 зараховано</span></div>${track(passed()/9*100)}<div class="route">${cards}</div>`,focus);
  $("begin").onclick=()=>{if(!active)openProfile();else if(s.active)question(true);else $("sections-title").focus();};
  app.querySelectorAll("[data-stage]").forEach(b=>b.onclick=()=>start(+b.dataset.stage));
}
function start(i){
  if(!Number.isInteger(i)||i<0||i>=LEVELS.length||busy)return;
  if(!currentProfile()){openProfile();return;}
  save();s.active=s.attempts[i];selected=null;
  if(s.active){save();question(true);}else newAttempt(i);
}
function newAttempt(i){s.active={i,pos:0,order:shuffled([0,1,2,3,4]), answers:Array.from({length:5},()=>({opts:shuffled([0,1,2,3]),hint:false,run:false,choice:null,points:null,output:null}))};selected=null;save();question(true);}
function highlight(line){
  return line.split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:for|in|if|else|elif|while|def|return|import|from|with|as|and|or|not|break|True|False|None)\b|\b\d+(?:\.\d+)?\b)/g)
    .map((v,i)=>i%2?'<span class="'+(/^["']/.test(v)?"str":/^\d/.test(v)?"num":"kw")+'">'+esc(v)+'</span>':esc(v)).join("");
}
function question(focus=false){
  const a=s.active;if(!a){map();return;}view="question";
  const [topic,title]=LEVELS[a.i],q=current(),r=a.answers[a.pos],done=r.choice!==null;
  if(done)selected=r.choice;
  const pending=a.answers.reduce((n,x)=>n+(x.points||0),0);
  const code=q[1].split("\n").map((l,i)=>'<span class="codeLine"><span class="ln" aria-hidden="true">'+(i+1)+'</span>'+highlight(l)+'</span>').join("");
  const opts=r.opts.map((idx,k)=>`<button class="ans ${done&&idx===0?"good":done&&idx===r.choice?"bad":""}" data-choice="${idx}" aria-pressed="${selected===idx}" ${done?"disabled":""}><span class="letter" aria-hidden="true">${"АБВГ"[k]}</span><code>${esc(q[2][idx])}</code></button>`).join("");
  set(`<section class="play"><div class="row between"><span class="eyebrow">Розділ ${a.i+1}/9 · ${topic}</span></div>
    <h1 data-focus>${q[0]}</h1><div class="row between quiet"><span>Завдання ${a.pos+1} з 5</span><span>Потрібно 8 балів</span></div>${scorePanel(pending,done?r.points:0)}
    <div class="terminal"><div class="termhead"><span class="dots" aria-hidden="true">●●●</span><span>task.py</span></div><pre aria-label="Код Python"><code>${code}</code></pre></div>
    ${q[5]!==undefined?'<p class="badge">На вході: <code>'+esc(q[5])+'</code></p>':""}
    <p><b>Що виведе цей код?</b></p><div class="answers" role="group" aria-label="Варіанти відповідей">${opts}</div>
    <div class="row"><button class="btn secondary" id="hint" ${r.hint||done||busy?"disabled":""}>Підказка${done?"":" · до 2 балів"}</button><button class="btn secondary" id="run" ${busy||r.output?"disabled":""}>${busy?"Запускаю Python…":done?"Запустити Python без штрафу":"Запустити Python · до 1 бала"}</button></div>
    <div id="feedback" aria-live="polite">${r.hint?'<div class="message hint"><b>Підказка</b><p>'+esc(q[3])+'</p></div>':""}
    ${busy?'<p class="quiet">Перший запуск може тривати довше, поки завантажується Python.</p>':""}
    ${r.output?'<div class="output"><div class="termhead">Консоль Python</div><pre>'+esc((r.output.output||"")+(r.output.error?"\n"+r.output.error:"")||"(немає виводу)")+'</pre></div>':""}
    ${r.fail?'<p class="message hint">Python не завантажився. Спробуй ще раз або відповідай без запуску: бали не знято.</p>':""}
    ${done?'<div class="message '+(r.choice===0?"":"bad")+'"><b>'+(r.choice===0?"Правильно · +"+r.points:"Не цього разу · 0 балів")+'</b>'+stars(r.points,3,r.points)+'<p>'+esc(q[4])+'</p></div>':""}</div>
    <div class="row between"><button class="btn secondary" id="back" ${busy?"disabled":""}>До розділів</button><button class="btn" id="confirm" ${!done&&(selected===null||busy)?"disabled":""}>${done?(a.pos===4?"Підсумок розділу":"Наступне завдання"):"Підтвердити відповідь"}</button></div></section>`,focus);
  app.querySelectorAll("[data-choice]").forEach(b=>{b.onclick=()=>{selected=+b.dataset.choice;app.querySelectorAll("[data-choice]").forEach(c=>c.setAttribute("aria-pressed",String(c===b)));$("confirm").disabled=busy;};});
  $("back").onclick=()=>{selected=null;map();};
  $("hint").onclick=()=>{r.hint=true;save();question();$("feedback").setAttribute("tabindex","-1");$("feedback").focus();};
  $("run").onclick=()=>run(q,r,done);
  $("confirm").onclick=()=>{if(busy)return;if(!done&&selected!==null){r.choice=selected;r.points=selected===0?(r.run?1:r.hint?2:3):0;save();question();$("feedback").setAttribute("tabindex","-1");$("feedback").focus();}
    else if(done){if(a.pos===4)finish();else{a.pos++;selected=null;save();question(true);}}};
}
function run(q,r,done){
  if(busy||r.output)return;
  busy=true;r.fail=false;question();
  function finishRun(v){clearTimeout(timer);busy=false;if(v.failed){worker?.terminate();worker=null;r.fail=true;}else{r.output=v;if(!done)r.run=true;}save();question();$("feedback").setAttribute("tabindex","-1");$("feedback").focus();}
  try{if(!worker)worker=new Worker("./worker.js");worker.onmessage=e=>finishRun(e.data);worker.onerror=()=>finishRun({failed:true});timer=setTimeout(()=>finishRun({failed:true}),55000);worker.postMessage({code:q[1],input:q[5]});}catch{finishRun({failed:true});}
}
function finish(){
  const a=s.active,i=a.i, level=LEVELS[i], points=a.answers.reduce((n,x)=>n+x.points,0), missed=a.order.filter((_,j)=>a.answers[j].choice!==0), helped=a.order.filter((_,j)=>a.answers[j].choice===0&&(a.answers[j].hint||a.answers[j].run)), row={score:points,missed,helped};
  const prior=s.best[i], better=!prior||points>prior.score||(points===prior.score&&(missed.length<prior.missed.length||(missed.length===prior.missed.length&&helped.length<prior.helped.length)));
  if(better)s.best[i]=row;s.attempts[i]=null;s.active=null;selected=null;if(passed()===9&&!s.finished)s.finished=Date.now();save();
  view="summary";const ok=points>=PASS;
  set(`<section class="play panel"><p class="eyebrow">${level[0]}</p><h1 data-focus>${ok?"Розділ завершено!":"Ще одна спроба?"}</h1>${scorePanel(points)}<p>${ok?"Розділ зараховано.":prior?.score>=PASS?"Цього разу менше 8 балів. Твій попередній результат збережено.":"Для зарахування потрібно 8 балів. Переглянь, де було складно, і спробуй ще раз."}</p>
  ${review(i,row)}<p><a href="${info(i)}" target="_blank" rel="noopener">Повторити тему в PythonStart</a></p><div class="row"><button class="btn secondary" id="retry">Зіграти ще раз</button><button class="btn secondary" id="back">До розділів</button><button id="next" class="btn">Мій звіт</button></div></section>`,true);
  $("retry").onclick=()=>newAttempt(i);$("back").onclick=()=>map();$("next").onclick=report;
}
function review(i,b){
  const qs=LEVELS[i][4];
  if(!b.missed.length&&!b.helped.length)return '<p class="quiet">Усі відповіді правильні й самостійні.</p>';
  const entries=(a,label)=>a.map(idx=>'<li><strong>'+label+' · '+esc(qs[idx][0])+'</strong><span>'+esc(qs[idx][4])+'</span></li>').join("");
  return '<ul class="checklist">'+entries(b.missed,"Повтори")+entries(b.helped,"Спробуй самостійно")+'</ul>';
}
function report(){
  if(!currentProfile()){openProfile();return;}
  view="report";
  const all=passed()===9;
  set(`<section class="report"><div class="row between no-print"><h1 data-focus>Мій звіт</h1><button class="btn secondary" id="back">До розділів</button></div><p><b>Профіль:</b> ${esc(currentProfile().label)}</p><div class="row no-print"><button class="btn secondary" id="report-file">Завантажити прогрес</button>${all?"":'<button class="btn secondary" id="partial-print">Друк звіту / PDF</button>'}</div>
    ${all?`<div class="panel no-print"><label for="name">Ім’я або псевдонім для сертифіката</label><p class="row"><input id="name" maxlength="55" autocomplete="off" value="${esc(s.name)}" placeholder="Можна залишити порожнім"><button class="btn" id="print">Друк / зберегти PDF</button></p><small class="quiet">Ім’я не надсилається. У вікні друку обери «Зберегти як PDF».</small></div>
    <section class="cert"><div class="seal" aria-hidden="true">✦</div><p class="eyebrow">Передбач код · PythonStart</p><h2>Сертифікат гри</h2><p class="cert-name" id="certname">${esc(s.name.trim()||"Учасник / учасниця гри")}</p><p>Вітаємо! Усі дев’ять розділів тренажера «Передбач код» зараховано.</p><p><b>${total()} зі 135 балів</b> · ${format(s.finished||Date.now())}</p></section>`:`<p class="message hint">Зараховано ${passed()} з 9 розділів. Сертифікат відкриється, коли в кожному буде щонайменше 8 балів.</p>`}
    <h2>На що звернути увагу</h2><p class="quiet">Поради за найкращими завершеними спробами.</p><div>${LEVELS.map(([topic,,,summary],i)=>{const b=s.best[i];return `<section class="panel" style="margin:.55rem 0"><div class="row between"><strong>${topic}</strong><span class="badge ${b?.score>=PASS?"":"warn"}">${b?b.score+" / 15":"Ще не зіграно"}</span></div>${b?review(i,b):'<p class="quiet">'+esc(summary)+'</p>'}<a class="no-print" href="${info(i)}" target="_blank" rel="noopener">Матеріали теми</a></section>`;}).join("")}</div></section>`,true);
  $("back").onclick=()=>map();
  $("report-file").onclick=fileSave;if(!all)$("partial-print").onclick=()=>window.print();
  if(all){$("name").oninput=e=>{s.name=e.target.value;$("certname").textContent=s.name.trim()||"Учасник / учасниця гри";save();};$("print").onclick=()=>window.print();}
}
$("home").onclick=()=>{if(!busy){selected=null;map();}};
$("results").onclick=()=>{if(!busy)report();};
$("profile").onclick=()=>{if(!busy)openProfile();};
map(false);
