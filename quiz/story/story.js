"use strict";
const KEY="pythonstart-lighthouse-v1", byId=id=>document.getElementById(id), app=byId("app");
const course=["strings","basics","basics","basics","basics","conditions","loops","strings","data","functions","files","libraries","projects"];
const empty=()=>({pos:0,rows:SCENES.map(()=>({draft:null,hint:false,example:false,cleared:false,tries:0,output:"",points:0}))});
let state=empty(), mode="home", busy=false, worker, timer, storage=true, resetCheck=false;
try{const v=JSON.parse(localStorage.getItem(KEY));if(v?.rows?.length===SCENES.length&&Number.isInteger(v.pos)&&v.pos>=0&&v.pos<SCENES.length)state=v;}catch{storage=false}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));storage=true;}catch{storage=false}};
const esc=value=>String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const done=()=>state.rows.filter(r=>r.cleared).length, sum=()=>state.rows.reduce((a,r)=>a+r.points,0);
const unlocked=i=>i===0||state.rows[i-1].cleared;
const lighthouse='<svg viewBox="0 0 260 200" aria-hidden="true"><rect x="1" y="1" width="258" height="198" rx="20" fill="#183f4d" stroke="#559195"/><path d="M10 148q30-16 62 0t60 0 60 0 58 0M10 172q30-16 62 0t60 0 60 0 58 0" fill="none" stroke="#68a5ab" stroke-width="3"/><path d="M129 66L242 35v65Z" fill="#ffdf8d" opacity=".5"/><path d="M92 63l25-23 25 23v13H92z" fill="#ffc56d"/><path d="M99 77h36l14 68H86z" fill="#f3fff6"/><path d="M91 122h53l4 23H87z" fill="#5a95a4"/><circle cx="117" cy="68" r="7" fill="#162e37"/><path d="M62 145h92l18 13H47z" fill="#99c7a8"/></svg>';
function set(html,focus=true){app.innerHTML=html;if(focus){const h=app.querySelector("h1");if(h){h.tabIndex=-1;h.focus();}window.scrollTo(0,0);}}
function home(focus=true){
 mode="home";
 set(`<section class="hero"><div><p class="label">Текстова гра · PythonStart</p><h1>Маяк, що згас</h1><p>Туман накрив берег, ліхтар маяка згас, а теплохід чекає на сигнал. У цій пригоді ти не просто обираєш відповіді: підказуєш герою, що написати в Python, і бачиш, як це рухає історію.</p><button id="begin" class="button">${done()===SCENES.length?"Відкрити фінал":done()||state.rows.some(r=>r.draft!==null)?"Продовжити історію":"Почати історію"}</button></div>${lighthouse}</section>
 <div class="panel"><h2>Як грати</h2><p>Читай ситуацію, змінюй кілька рядків і запускай Python. Неправильні спроби не знімають зірочки. За розв’язання: <b>3</b> самостійно, <b>2</b> із підказкою, <b>1</b> із прикладом. Щоденник збирає історію й результати для PDF.</p><p>Для першого запуску Python потрібен інтернет.</p></div>
 <div class="row between"><h2>Розділи історії</h2><span class="badge">${done()} / ${SCENES.length} завершено</span></div>
 <div class="steps">${SCENES.map((s,i)=>`<button data-step="${i}" ${unlocked(i)?"":"disabled"}>${i+1}. ${s[0]}<small>${s[1]}${state.rows[i].cleared?" · ✓":""}</small></button>`).join("")}</div>`,focus);
 byId("begin").onclick=()=>{const i=state.rows.findIndex(r=>!r.cleared);if(i<0)report();else openScene(i)};
 app.querySelectorAll("[data-step]").forEach(b=>b.onclick=()=>openScene(+b.dataset.step));
}
function sample(t){
 const [vars,,incoming=[],files={}]=t;
 const py=x=>JSON.stringify(x).replaceAll("true","True").replaceAll("false","False");
 return Object.entries(vars).map(([k,v])=>k+" = "+py(v)).concat(incoming.map(x=>"Введення: "+x),Object.entries(files).map(([k,v])=>k+":\n"+v.trimEnd())).join("\n");
}
function openScene(i,result=null,focus=true){
 if(!unlocked(i))return;state.pos=i;save();mode="scene";
 const row=state.rows[i],[title,topic,story,task,starter,solution,hint,after,tests,why]=SCENES[i],example=sample(tests[0]);
 set(`<section class="scene"><div class="row between"><span class="label">Ситуація ${i+1} з ${SCENES.length} · ${topic}</span><span class="badge"><span class="star">★</span> ${sum()} балів</span></div><h1>${title}</h1>
 <div class="panel scene-story"><p>${story}</p></div><div class="panel"><h2>Що зробити</h2><p>${task}</p><details open><summary>Дані та очікуваний вивід</summary>${example?'<pre>'+esc(example)+'</pre>':""}<pre><b>Має вийти:</b>\n${esc(tests[0][1])}</pre></details></div>
 <div class="editor"><label for="draft">Редактор Python</label><textarea id="draft" maxlength="3000" spellcheck="false" autocapitalize="off" autocomplete="off" rows="${Math.min(12,Math.max(4,starter.split("\n").length+1))}" ${busy?"disabled":""}>${esc(row.draft??starter)}</textarea></div>
 <div class="row"><button id="run" class="button" ${busy?"disabled":""}>${busy?"Перевіряю…":"Запустити й перевірити"}</button><button id="hint" class="button secondary" ${row.hint||busy?"disabled":""}>Підказка · до 2 ★</button><button id="example" class="button secondary" ${row.example||busy?"disabled":""}>Показати приклад · до 1 ★</button></div>
 ${row.hint?'<div class="panel hint"><b>Підказка</b><p>'+hint+'</p></div>':""}
 ${row.example?'<div class="panel hint"><b>Приклад коду</b><pre>'+esc(solution)+'</pre><button id="use" class="button secondary" '+(busy?"disabled":"")+'>Вставити приклад</button></div>':""}
 <div id="feedback" aria-live="polite">${busy?'<p>Перший запуск може тривати довше: завантажується Python.</p>':""}
 ${result&&!result.ok?'<div class="panel error"><b>Ще не готово</b><p>'+esc(result.message)+'</p>'+(result.output?'<pre>Вивід:\n'+esc(result.output)+'</pre>':"")+'</div>':""}
 ${row.cleared?'<div class="panel pass"><b>Пройдено · '+row.points+' ★</b><pre>'+esc(row.output)+'</pre><p>'+why+'</p><p>'+after+'</p></div>':""}
 ${!storage?'<p>У цьому браузері прогрес не зберігається. Збережи щоденник у PDF перед закриттям вкладки.</p>':""}</div>
 <div class="row between"><button id="back" class="button secondary" ${busy?"disabled":""}>До розділів</button>${row.cleared?'<button id="next" class="button" '+(busy?"disabled":"")+'>'+(i===SCENES.length-1?"Фінал і PDF":"Далі в історії")+'</button>':""}</div></section>`,focus);
 byId("draft").oninput=e=>{row.draft=e.target.value;save()};
 byId("draft").onkeydown=e=>{if(e.key==="Tab"&&!e.shiftKey){e.preventDefault();const t=e.target;t.setRangeText("    ",t.selectionStart,t.selectionEnd,"end");row.draft=t.value;save();}};
 byId("back").onclick=()=>home();
 byId("hint").onclick=()=>{row.hint=true;openScene(i,null,false);};
 byId("example").onclick=()=>{row.example=true;openScene(i,null,false);};
 if(byId("use"))byId("use").onclick=()=>{row.draft=solution;openScene(i,null,false);byId("draft").focus();};
 if(byId("next"))byId("next").onclick=()=>i===SCENES.length-1?report():openScene(i+1);
 byId("run").onclick=()=>check(i,byId("draft").value);
}
function check(i,code){
 if(busy)return;
 const row=state.rows[i];row.draft=code;busy=true;openScene(i,null,false);
 const failure=message=>({ok:false,message});
 const finish=result=>{
  clearTimeout(timer);if(!busy)return;busy=false;
  if(result.ok){const score=row.example?1:row.hint?2:3;if(!row.cleared||score>=row.points){row.points=score;row.output=result.output;row.accepted=code;}row.cleared=true;}
  if(!result.transport)row.tries++;
  save();openScene(i,result,false);const f=byId("feedback");f.tabIndex=-1;f.focus();
 };
 const stop=msg=>{worker?.terminate();worker=null;finish({...failure(msg),transport:true});};
 try {
  worker??=new Worker("./runner.js");
  worker.onmessage=({data})=>{if(data.ready){clearTimeout(timer);timer=setTimeout(()=>stop("Код виконувався задовго. Перевір, чи цикл має умову зупинки."),3500);}
   else if(data.failed){stop("Python не завантажився. Перевір інтернет і запусти ще раз.");}
   else if(data.result)finish(data.result);};
  worker.onerror=()=>stop("Не вдалося запустити Python. Спробуй ще раз.");
  timer=setTimeout(()=>stop("Завантаження Python тривало задовго. Спробуй ще раз."),55000);
  worker.postMessage({code,tests:SCENES[i][8],stage:i});
 }catch{stop("Не вдалося запустити Python. Відкрий гру через HTTPS.");}
}
function pyString(x){return JSON.stringify(String(x));}
function program(){
 const code=['# Маяк, що згас — історія з твоїми рішеннями','# Запусти цей файл у Python 3. Радіопозивний вводиться з клавіатури.','import io','import json',''];
 SCENES.forEach((s,i)=>{
   const row=state.rows[i], on=s[8][0], vars=on[0], files=on[3];
   code.push('print('+pyString('\n'+(i+1)+'. '+s[0])+')','print('+pyString(s[2])+')');
   for(const [k,v] of Object.entries(vars))code.push(k+' = json.loads('+pyString(JSON.stringify(v))+')');
   if(on[2]?.length)code.push('print('+pyString("Введи позивний (наприклад: "+on[2][0]+")")+')');
   if(files)code.push('def open(name, encoding="utf-8"):\n    return io.StringIO('+pyString(files["log.txt"])+')');
   code.push(row.accepted||s[5], 'print('+pyString(s[7])+')','');
 });
 return code.join("\n");
}
function file(){
 const a=document.createElement("a");const u=URL.createObjectURL(new Blob([program()],{type:"text/x-python;charset=utf-8"}));a.href=u;a.download="mayak-istoriya.py";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1500);
}
function report(){
 mode="report";const all=done()===SCENES.length;
 set(`<section class="report"><p class="label">Щоденник пригоди</p><h1>Маяк, що згас</h1><p>Історія, зібрана з пройдених ситуацій. ${done()} із ${SCENES.length} завершено · ${sum()} зі ${SCENES.length*3} ★.</p>
 <div class="row no-print"><button id="pdf" class="button">Друк / зберегти PDF</button>${all?'<button id="python-file" class="button secondary">Завантажити історію .py</button>':""}<button id="back" class="button secondary">До розділів</button></div>
 ${done()?SCENES.map((s,i)=>state.rows[i].cleared?`<article class="panel"><p class="label">${i+1} · ${s[1]}</p><h2>${s[0]}</h2><p>${s[2]}</p><p><b>Вивід:</b></p><pre>${esc(state.rows[i].output)}</pre><p>${s[7]}</p><p><b>${state.rows[i].points} ★ · ${s[9]}</b></p><a class="lesson-link no-print" href="../../${course[i]}.html">Повторити тему в PythonStart</a></article>`:"").join(""):'<div class="panel"><p>Ще немає завершених ситуацій. Почни з імені біля дверей.</p></div>'}
 ${all?'<div class="panel pass"><h2>Світло повернулося!</h2><p>Вітаємо! Твоя програма провела героя крізь усі ситуації. Тепер у тебе є повна історія й окремий файл Python.</p></div>':""}</section>`);
 byId("pdf").onclick=()=>window.print();byId("back").onclick=()=>home();
 if(all)byId("python-file").onclick=file;
}
byId("journal").onclick=()=>{if(!busy)report();};
home(false);
