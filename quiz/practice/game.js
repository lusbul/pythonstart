"use strict";
const isPuzzle=document.documentElement.dataset.mode==="puzzle";
const mode=isPuzzle?"puzzle":"debug", key="pythonstart-"+mode+"-2026-v1";
const $=id=>document.getElementById(id), root=$("app");
const esc=x=>String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const content=i=>PACKS[i][isPuzzle?4:3];
const FRESH=()=>({attempts:0,first:null,last:null,hint:false,shown:false,count:null,marked:[],order:[],checked:null});
const base=()=>({name:"",rows:PACKS.map((_,i)=>content(i).map(FRESH))});
let state=base(),storage=true,runWorker,runTimer,busy=false,current=null,notice="";
try{const saved=JSON.parse(localStorage.getItem(key));if(saved?.rows?.length===PACKS.length&&saved.rows.every((r,i)=>Array.isArray(r)&&r.length===content(i).length))state=saved;}catch{storage=false}
function save(){try{localStorage.setItem(key,JSON.stringify(state));storage=true;}catch{storage=false}}
const labels={green:"Засвоєно",yellow:"Зверни увагу",red:"Перевір себе ще раз",gray:"Не перевірено"};
const icons={green:"✓",yellow:"!",red:"×",gray:"○"};
const countChecked=()=>state.rows.flat().filter(r=>r.attempts>0).length;
const maxTasks=PACKS.reduce((a,_,i)=>a+content(i).length,0);
function color(rows){
 if(!rows.some(r=>r.attempts))return "gray";
 if(rows.every(r=>r.first===true&&r.last===true&&r.independent===true))return "green";
 if(!rows.some(r=>r.last===true))return "red";
 return "yellow";
}
const countOK=i=>state.rows[i].filter(x=>x.last===true).length;
const tag=c=>'<span class="status '+c+'">'+icons[c]+' '+labels[c]+'</span>';
const printCode=v=>'<pre class="printcode">'+esc(v)+'</pre>';
function show(html,focus=true){
 root.innerHTML=html;
 if(focus){const h=root.querySelector("h1");if(h){h.tabIndex=-1;h.focus();}window.scrollTo(0,0);}
}
const title=isPuzzle?"Код-пазл":"Знайди помилку";
const mapTitle=isPuzzle?"Моя карта Python":"Що я вмію перевіряти";
function tiles(clickable){
 return PACKS.map(([name,path,summary],i)=>{
 const c=color(state.rows[i]), done=countOK(i),total=content(i).length;
 const r=`<small>РОЗДІЛ ${String(i+1).padStart(2,"0")}</small><strong>${name}</strong>${tag(c)}<small>Правильно: ${done} з ${total}</small>${!clickable?'<small>'+summary+'</small>':""}`;
 return clickable?`<button class="tile ${c}" data-topic="${i}">${r}</button>`:`<article class="tile ${c}">${r}<a class="no-print" href="../../${path}.html">Повторити тему</a></article>`;
 }).join("");
}
function legend(){
 return '<div class="legend">'+["green","yellow","red","gray"].map(tag).join("")+'</div><p class="note">Зелений: усі задачі правильно з першої перевірки, без допомоги. Жовтий: є правильні відповіді, але не всі задачі завершено самостійно з першого разу. Червоний: перевірку вже зроблено, правильних відповідей поки немає. Сірий: ще не було перевірки.</p>';
}
function home(focus=true){
 current=null;notice="";
 show(`<section class="hero"><div><p class="eyebrow">9 розділів PythonStart · ${maxTasks} задач</p><h1>${title}</h1><p>${isPuzzle?"Збери програму з рядків. Після кожної перевірки твоя карта покаже, що вже виходить і що варто повторити.":"Спочатку передбач, скільки рядків із помилками. Потім познач їх у коді й перевір себе. Після перевірки побачиш пояснення та виправлений фрагмент."}</p></div><div class="hero-glyph" aria-hidden="true">${isPuzzle?"{ : }":">_?"}</div></section>
 <div class="panel"><div class="row between"><strong>${countChecked()} / ${maxTasks} задач перевірено</strong><button id="open-report" class="btn">${isPuzzle?"Відкрити мою карту":"Мій звіт"}</button></div><p>Обери будь-який розділ. Інші відкриті відразу. ${storage?"Результати зберігаються на цьому пристрої.":"Автозбереження недоступне у цьому браузері."}</p>${legend()}</div>
 <h2>Розділи</h2><div class="grid">${tiles(true)}</div>`,focus);
 $("open-report").onclick=()=>report();
 root.querySelectorAll("[data-topic]").forEach(b=>b.onclick=()=>topic(+b.dataset.topic));
}
function report(){
 current=null;notice="";
 show(`<section class="report"><p class="eyebrow">${title} · Підсумкова карта</p><h1>${mapTitle}</h1><p class="tagline">${countChecked()} із ${maxTasks} задач перевірено. Готові розділи й ті, до яких варто повернутися.</p><p>Ім’я або псевдонім: <b id="print-name">${esc(state.name.trim()||"не вказано")}</b></p>
 <div class="row no-print"><input id="name" class="name-input" maxlength="55" aria-label="Ім’я або псевдонім" placeholder="За бажанням: ім’я або псевдонім" value="${esc(state.name)}"><button id="print" class="btn">Друк / зберегти PDF</button><button id="back" class="btn secondary">До розділів</button></div>
 ${legend()}<div class="grid">${tiles(false)}</div></section>`);
 $("name").oninput=e=>{state.name=e.target.value;$("print-name").textContent=state.name.trim()||"не вказано";save();};
 $("print").onclick=()=>window.print();$("back").onclick=()=>home();
}
function topic(i){
 current=null;notice="";
 const c=color(state.rows[i]), ds=content(i);
 show(`<section class="work"><p class="eyebrow">Розділ ${i+1} з 9</p><h1>${PACKS[i][0]}</h1><p>${PACKS[i][2]}</p>${tag(c)}<div class="grid actions">${ds.map((d,j)=>{
 const r=state.rows[i][j];return `<button class="tile" data-task="${j}"><small>ЗАДАЧА ${j+1}</small><strong>${d[0]}</strong><small>${!r.attempts?"Ще не перевірено":r.last?"✓ Зараховано":"Потрібно повторити"}</small></button>`;}).join("")}</div>
 <div class="row"><button id="back" class="btn secondary">Усі розділи</button><button id="report" class="btn">Мій звіт</button></div></section>`);
 $("back").onclick=()=>home();$("report").onclick=()=>report();root.querySelectorAll("[data-task]").forEach(b=>b.onclick=()=>{notice="";task(i,+b.dataset.task)});
}
const sequence=x=>x.split("\n").map((s,i)=>({i,s}));
function mixed(length){
 const a=Array.from({length},(_,i)=>i);
 for(let i=length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
 if(a.every((v,i)=>v===i))a.push(a.shift());return a;
}
function checkOrder(order,d,i){
 const n=sequence(d[2]).length;if(order.length!==n||new Set(order).size!==n)return false;
 if(order.every((v,k)=>v===k))return true;
 // In the two project puzzles, initial setup statements are independent.
 // Accept any ordering of the two-line function and the two assignments.
 if(i===8&&order.slice(4).every((v,k)=>v===k+4)){
  const k=order.indexOf(0);
  return k>=0&&k<3&&order[k+1]===1&&order.slice(0,4).every(v=>v>=0&&v<4);
 }
 return false;
}
function puzzleArea(d,r,j,i){
 if(!r.pool){r.pool=mixed(sequence(d[2]).length);save();}
 const lines=sequence(d[2]), remaining=r.pool.filter(k=>!r.order.includes(k));
 const a=r.order.map((k,pos)=>`<div class="block"><button type="button" class="piece" data-remove="${pos}" aria-label="Повернути рядок ${pos+1} до набору: ${esc(lines[k].s.trim())}"><code>${esc(lines[k].s)}</code></button><button class="btn secondary move" aria-label="Рядок ${pos+1} вище" data-move="${pos}:-1" ${pos===0?"disabled":""}>↑</button><button class="btn secondary move" aria-label="Рядок ${pos+1} нижче" data-move="${pos}:1" ${pos===r.order.length-1?"disabled":""}>↓</button></div>`).join("");
 const b=remaining.map(k=>`<div class="block"><button type="button" class="piece" data-add="${k}"><code>${esc(lines[k].s)}</code></button></div>`).join("");
 return `<div class="panel"><p>Торкнися рядка в наборі, щоб додати його в кінець. Стрілки міняють порядок; дотик до зібраного рядка повертає його в набір. Відступи вже є. Для точної перевірки використовуй лише запропоновані рядки.</p><details class="details"><summary>Очікуваний вивід</summary>${printCode(d[3])}</details>
 <h2>Твоя програма</h2><div class="assembly blocks">${a||"<p>Програма поки порожня.</p>"}</div>
 <h2>Набір рядків</h2><div class="blocks">${b||'<p class="quiet">Усі рядки використано.</p>'}</div></div>
 <div class="row"><button class="btn" id="verify" ${remaining.length||busy?"disabled":""}>Перевірити порядок</button><button class="btn secondary" id="hint" ${r.hint||busy?"disabled":""}>Підказка</button><button class="btn secondary" id="clear" ${!r.order.length||busy?"disabled":""}>Очистити збірку</button></div>
 ${r.hint?'<p class="panel tint yellow"><b>Почни з цього рядка:</b> <code>'+esc(lines[0].s.trim())+'</code></p>':""}`;
}
function debugArea(d,r){
 const lines=sequence(d[2]);
 const buttons=Array.from({length:lines.length+1},(_,k)=>`<button class="btn secondary" data-count="${k}" aria-pressed="${r.count===k}" ${r.checked?"disabled":""}>${k}</button>`).join("");
 const code=lines.map(({i,s})=>{
 const n=i+1, chosen=r.marked.includes(n),need=d[4].includes(n), verified=!!r.checked;
 return `<button class="line ${verified?(need?"correct":chosen?"missed":""):""}" data-line="${n}" aria-pressed="${chosen}" ${verified?"disabled":""}><b>${n}</b><code>${esc(s)}</code>${verified&&(need||chosen)?'<span class="symbol">'+(need?(chosen?"✓":"!"):"×")+'</span><span class="note" hidden>'+(!need?"зайвий":chosen?"знайдено":"пропущено")+'</span>':""}</button>`;}).join("");
 return `<div class="panel"><h2>Скільки рядків треба виправити?</h2><p>Спочатку обери кількість. Потім познач номери рядків у коді. Рахуй рядки, а не символи.</p><div class="pick-count" role="group" aria-label="Прогноз кількості">${buttons}</div>
 <div class="codebox">${code}</div></div><div class="row">
 ${r.checked?'<button class="btn secondary" id="retry">Спробувати ще раз</button>':'<button class="btn" id="verify" '+(r.count===null?"disabled":"")+'>Перевірити прогноз і рядки</button>'}
 </div>`;
}
function explain(d,r){
 if(!r.checked)return "";
 const v=r.checked;
 if(isPuzzle)return `<div class="panel tint ${v.ok?"green":"red"}"><b>${v.ok?"Порядок правильний.":"Порядок ще не підходить."}</b><p>${v.ok?"Рядки стоять у правильному порядку. Ось очікуваний вивід.":"Перевір, чи створюєш змінні до використання і чи рядки з відступом стоять під потрібною командою."}</p>${v.ok?printCode(d[3]):""}</div>`;
 const list=d[4].join(", ")||"немає";
 return `<div class="panel tint ${v.ok?"green":"red"}"><b>${v.ok?"Точно!":"Є що уточнити."}</b><p>Твій прогноз: ${v.count}. Треба виправити ${d[4].length} · рядки: ${list}. Твій вибір: ${v.lines.join(", ")||"жодного"}.</p><p>${d[5]}</p></div><div class="codebox">${printCode(d[3])}</div>`;
}
function task(i,j,focus=true){
 current={i,j};const r=state.rows[i][j],d=content(i)[j];
 show(`<section class="work"><div class="row between"><span class="eyebrow">${PACKS[i][0]} · ${j+1} з ${content(i).length}</span>${tag(color(state.rows[i]))}</div><h1>${d[0]}</h1><p>${d[1]}</p>
 ${isPuzzle?puzzleArea(d,r,j,i):debugArea(d,r)}
 <div class="feedback" id="feedback" aria-live="polite">${explain(d,r)}${notice}</div>
 ${r.checked&&(!isPuzzle||r.checked.ok)?'<div class="row actions"><button class="btn secondary" id="run" '+(busy?"disabled":"")+'>Запустити '+(isPuzzle?"зібраний":"виправлений")+' Python</button></div>':""}
 <div class="row actions"><button class="btn secondary" id="back" ${busy?"disabled":""}>До розділу</button><button class="btn secondary" id="report" ${busy?"disabled":""}>Мій звіт</button>${r.attempts&&j+1<content(i).length?'<button class="btn" id="next" '+(busy?"disabled":"")+'>Наступна задача</button>':""}</div></section>`,focus);
 const redraw=()=>{save();task(i,j,false);};
 const adjust=()=>{r.checked=null;notice="";redraw();};
 const action=(selector,handler)=>root.querySelectorAll(selector).forEach(btn=>btn.onclick=()=>{if(!busy)handler(btn);});
 if(isPuzzle){
  action("[data-add]",b=>{r.order.push(+b.dataset.add);adjust();root.querySelector("[data-add]")?.focus();});
  action("[data-remove]",b=>{r.order.splice(+b.dataset.remove,1);adjust();root.querySelector("[data-add]")?.focus();});
  action("[data-move]",b=>{const [pos,delta]=b.dataset.move.split(":").map(Number),at=pos+delta;[r.order[pos],r.order[at]]=[r.order[at],r.order[pos]];adjust();(root.querySelector('[data-move="'+at+':'+delta+'"]:not(:disabled)')??root.querySelector('[data-remove="'+at+'"]'))?.focus();});
  $("hint").onclick=()=>{r.hint=true;notice="";redraw();};$("clear").onclick=()=>{r.order=[];adjust();};
 }else{
  action("[data-count]",b=>{r.count=+b.dataset.count;redraw();root.querySelector('[data-count="'+r.count+'"]')?.focus();});
  action("[data-line]",b=>{const k=+b.dataset.line;r.marked=r.marked.includes(k)?r.marked.filter(x=>x!==k):[...r.marked,k].sort((a,b)=>a-b);redraw();root.querySelector('[data-line="'+k+'"]')?.focus();});
  if($("retry"))$("retry").onclick=()=>{r.count=null;r.marked=[];r.shown=true;adjust();};
 }
 if($("verify"))$("verify").onclick=()=>{
   if(busy)return;
   const ok=isPuzzle?checkOrder(r.order,d,i):r.count===d[4].length&&r.marked.join(",")===d[4].join(",");
   if(r.attempts===0){r.first=ok;r.independent=!r.hint&&!r.shown;}
   r.attempts++;r.last=ok;r.checked=isPuzzle?{ok}:{ok,count:r.count,lines:[...r.marked]};
   notice="";redraw();const f=$("feedback");f.tabIndex=-1;f.focus();
 };
 if($("run"))$("run").onclick=()=>runCode(isPuzzle?r.order.map(k=>sequence(d[2])[k].s).join("\n"):d[3],i,j);
 $("back").onclick=()=>topic(i);$("report").onclick=()=>report();
 if($("next"))$("next").onclick=()=>{notice="";task(i,j+1);};
}
function runCode(code,i,j){
 if(busy)return;busy=true;
 notice='<p class="panel">Запускаю Python. Першого разу завантаження може зайняти кілька секунд.</p>';task(i,j,false);
 const finish=(result,failed=false)=>{
  clearTimeout(runTimer);busy=false;
  if(failed){runWorker?.terminate();runWorker=null;notice='<p class="panel tint red">Не вдалося завантажити Python. Перевір з’єднання й повтори запуск.</p>';}
  else notice='<div class="panel"><b>Вивід Python</b>'+printCode(((result.output||"")+(result.error?"\n"+result.error:"")).trim()||"(без виводу)")+'</div>';
  task(i,j,false);$("feedback").tabIndex=-1;$("feedback").focus();
 };
 try{runWorker??=new Worker("../worker.js");runWorker.onmessage=e=>finish(e.data,e.data.failed);runWorker.onerror=()=>finish({},true);runTimer=setTimeout(()=>finish({},true),55000);runWorker.postMessage({code});}catch{finish({},true);}
}
$("top-map").onclick=()=>{if(!busy)home();};
home(false);
