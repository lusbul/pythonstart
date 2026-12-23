'use strict';
const $=id=>document.getElementById(id);
const KEY='pythonstart-buch-christmas-v1';
const initial=()=>({code:'# Мій різдвяний квест\n',index:0,done:[],answers:{},inserted:[],inputs:{},before:null,reflection:''});
let s=initial();
try{const saved=JSON.parse(localStorage.getItem(KEY));if(saved&&typeof saved.code==='string'&&saved.index>=0&&saved.index<MISSIONS.length)s={...s,...saved};}catch{}
let undo=null,worker=null,timer=null,busy=false,pending=null,loaded=false;
const promptText='Запропонуй два ASCII-логотипи для фіналу гри «Майстерня Буча»: зірка й кіт. Кожен до трьох рядків. Дай лише команди print() з текстовими рядками, без імпортів та змінних.';
$('prompt').textContent=promptText;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(s));}catch{}};
const say=(msg,kind='')=>{$('status').textContent=msg;$('status').className=kind;};
const tidy=t=>t.replace(/\r\n?/g,'\n').trimEnd();
const marker=i=>'# Етап '+(i+1);
const append=(code,i,fragment)=>tidy(code)+'\n\n'+marker(i)+'\n'+fragment+'\n';
function syncButtons(){
  const passed=s.done.includes(s.index);
  $('next').disabled=busy||!passed;
  $('next').textContent=s.index===MISSIONS.length-1?'Мій результат →':'Далі →';
  for(const id of ['run','grade','scaffold','insert-logo'])$(id).disabled=busy;
  $('stop').hidden=!busy;
  $('undo').disabled=busy||!undo;
}
function paintProgress(){
  $('count').textContent=s.done.length+' / '+MISSIONS.length;
  $('progress').value=s.done.length;
  $('steps').replaceChildren(...MISSIONS.map((m,i)=>{
    const li=document.createElement('li'), b=document.createElement('button');
    b.type='button'; b.textContent=(s.done.includes(i)?'✓ ':'')+String(i+1).padStart(2,'0')+' '+m.name;
    if(i===s.index)b.setAttribute('aria-current','step');
    b.disabled=busy||!(i===0||s.done.includes(i-1)||s.done.includes(i));
    b.onclick=()=>openStage(i,true);li.append(b);return li;
  }));
}
function choiceMarkup(){
  const m=MISSIONS[s.index],a=s.answers[s.index];
  $('choices').replaceChildren(...m.opts.map((o,k)=>{
    const b=document.createElement('button');b.type='button';b.className='choice';b.textContent=o;
    b.setAttribute('aria-pressed',String(a===k));
    b.onclick=()=>{s.answers[s.index]=k;save();choiceMarkup();$('choices').children[k].focus();};
    return b;
  }));
  $('feedback').textContent=a==null?'':a===m.correct?'Так! Тепер перевірте цю ідею в коді.':'Спробуйте ще раз. '+m.hint;
  $('feedback').className='small '+(a==null?'':a===m.correct?'good':'bad');
}
function openStage(i,focus=false){
  s.index=i;const m=MISSIONS[i];
  $('stage').textContent='ЕТАП '+String(i+1).padStart(2,'0')+' / '+MISSIONS.length;
  $('task-title').textContent=m.title;$('story').textContent=m.story;$('task').textContent=m.task;
  $('question').textContent=m.q;$('hint').textContent=m.hint;$('sample').textContent=m.sample;
  $('help').open=false;$('ai').hidden=i!==8;$('code').value=s.code;$('stdin').value=s.inputs[i]??m.stdin;
  $('reflection').value=s.reflection;
  $('inputtip').textContent=i===0?'Для вивіски вхідні дані не потрібні.':'Використовуйте ціле число від 0 до 5 для свічок. Порожній рядок між відповідями означає натискання Enter.';
  $('finish').hidden=s.done.length!==MISSIONS.length;
  $('output').textContent='Тут з’явиться результат запуску.';say('');
  choiceMarkup();paintProgress();syncButtons();save();
  if(focus){$('task-title').focus({preventScroll:true});$('practice').scrollIntoView({block:'start'});}
}
function setCode(c,mark=true){
  undo={code:s.code,inserted:[...s.inserted]};
  s.code=c; $('code').value=c;
  if(mark&&!s.inserted.includes(s.index))s.inserted.push(s.index);
  save();syncButtons();
}
function appendBeforeBreak(code,text){
  const match=code.match(/^([ \t]+)break[ \t]*(?:#.*)?$/m);
  if(!match)return null;
  return code.replace(match[0],text.split('\n').map(l=>match[1]+l).join('\n')+'\n'+match[0]);
}
function autofill(i,code){
  const m=MISSIONS[i];
  if(i<6){
    if(i===3)return append('from random import randint\n'+code,i,m.sample.split('\n').slice(2).join('\n'));
    return append(code,i,m.sample);
  }
  if(i===6){
    const whileLine=/^while tries > 0:\s*$/m;
    const old=/^    answer = input\("Слово: "\)\n    if answer == "зірка":$/m;
    if(!whileLine.test(code)||!old.test(code))return null;
    return code.replace(whileLine,'clue = "акріз"\nsecret = clue[::-1]\nprint("Записка:", clue)\nwhile tries > 0:').replace(old,'    answer = input("Слово: ").strip().lower()\n    if answer == "":\n        continue\n    if answer == secret:');
  }
  if(i===7){
    const loop=/^while tries > 0:\s*$/m;
    if(!loop.test(code))return null;
    const inserted=appendBeforeBreak(code.replace(loop,'found = ["ліхтар"]\nwhile tries > 0:'),'found.append("зірка")');
    return inserted&&append(inserted,i,'print("Знахідки:", ", ".join(found))');
  }
  if(i===8)return logoPatch(code,m.sample);
  if(i===9){
    const match=code.match(/^(# Етап 1\n)([\s\S]+?)(?=\n# Етап 2(?:\n|$))/m);
    if(!match||!match[2].trim())return null;
    const indented=match[2].trimEnd().split('\n').map(l=>'    '+l).join('\n');
    return code.replace(match[0],match[1]+'def show_intro():\n'+indented+'\n\nshow_intro()\n');
  }
  if(i===10){
    const old=/^glow = glow - wind\nif glow < 0:\n    glow = 0$/m;
    const anchor=/^wind = randint\(0, 2\)$/m;
    if(!old.test(code)||!anchor.test(code))return null;
    return code.replace(old,'glow = after_wind(glow, wind)').replace(anchor,'def after_wind(charge, gust):\n    left = charge - gust\n    if left < 0:\n        return 0\n    return left\n\nwind = randint(0, 2)');
  }
  return null;
}
function logoPatch(code,logo){
  if(!logo.includes('print('))return null;
  let result=code.replace(/^([ \t]*)# Початок логотипа\n[\s\S]*?^\1# Кінець логотипа\n?/m,'');
  return appendBeforeBreak(result,'# Початок логотипа\n'+logo+'\n# Кінець логотипа');
}
function validLogo(input){
  const lines=input.trim().split('\n').map(x=>x.trim()).filter(Boolean);
  return lines.length>=1&&lines.length<=3&&lines.every(line=>/^[\x20-\x7e]{1,90}$/.test(line)&&/^print\((?:"(?:[^"\\]|\\\\|\\"|\\')*"|'(?:[^'\\]|\\\\|\\'|\\")*')\)$/.test(line)) ? lines.join('\n'):null;
}
$('scaffold').onclick=()=>{
  if(s.inserted.includes(s.index)||s.done.includes(s.index)){say('Цей етап уже додано. За потреби відредагуйте його у своєму коді.');return;}
  const c=autofill(s.index,s.code);
  if(!c){say('Не знайшов точне місце в зміненому коді. Скористайтеся підказкою й додайте рядки вручну.','bad');return;}
  setCode(c);say('Заготовка додана. Змініть її, якщо хочете, а потім перевірте етап.','good');
};
$('insert-logo').onclick=()=>{
  const logo=validLogo($('logo').value);
  if(!logo){say('Залиште до трьох команд print() з ASCII-текстом у лапках. Для зворотної риски в рядку пишіть дві риски.','bad');return;}
  const next=logoPatch(s.code,logo);
  if(!next){say('Не знайдено break. Вставте логотип у гілку успіху вручну.','bad');return;}
  setCode(next);say('Логотип вставлено перед break. Перевірте перемогу й невдачу.','good');
};
$('copy-prompt').onclick=async()=>{try{await navigator.clipboard.writeText(promptText);say('Запит скопійовано. Скопіюйте відповідь ШІ в поле логотипа.','good');}catch{say('Виділіть текст запиту й скопіюйте його вручну.');}};
$('undo').onclick=()=>{if(!undo)return;s.code=undo.code;s.inserted=undo.inserted;undo=null;$('code').value=s.code;save();syncButtons();say('Вставку скасовано.');};
$('code').addEventListener('input',()=>{s.code=$('code').value;undo=null;save();syncButtons();});
$('stdin').addEventListener('input',()=>{s.inputs[s.index]=$('stdin').value;save();});
$('code').addEventListener('keydown',e=>{if(e.key==='Escape'){ $('run').focus();return;}if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();$('run').click();}});
function download(){
  const url=URL.createObjectURL(new Blob([s.code],{type:'text/x-python;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='christmas.py';a.click();setTimeout(()=>URL.revokeObjectURL(url),500);
}
$('download').onclick=download;$('final-download').onclick=download;
$('reflection').addEventListener('input',()=>{s.reflection=$('reflection').value;save();});
$('print-result').onclick=()=>{ $('reflection-print').textContent=s.reflection || 'Рефлексію не додано.';window.print(); };
$('reset').onclick=()=>{if(!busy&&confirm('Почати заново? Збережені код і прогрес у цьому браузері буде стерто.')){s=initial();undo=null;save();openStage(0,true);}};
$('next').onclick=()=>{
  if(!s.done.includes(s.index))return;
  if(s.index===MISSIONS.length-1){$('finish').hidden=false;$('finish').scrollIntoView({block:'center'});$('reflection').focus();return;}
  openStage(s.index+1,true);
};
const inp=(candles,...answers)=>({input:['Оля',String(candles),...answers],wind:2});
const success=()=>inp(3,'зірка');
const fail=()=>inp(3,'сніг','ніч','кіт');
const noLight=()=>inp(0);
const normalized=()=>inp(3,'','  ЗІРКА  ');
const has=(r,l)=>r.output.includes(l);
const lines=r=>r.output.trimEnd().split('\n');
const win=r=>has(r,'Скринька відкрита!');
const lose=r=>has(r,'Зірку не знайдено.');
const finds=(r,star)=>JSON.stringify(r.values.found)===JSON.stringify(star?['ліхтар','зірка']:['ліхтар']);
const picture=r=>{
  const ls=lines(r),i=ls.findIndex(l=>l.includes('Скринька відкрита'));
  const end=ls.findIndex((l,j)=>j>i&&l.startsWith('Знахідки:'));
  return i>=0&&end>i&&ls.slice(i+1,end).some(l=>l.trim().length>0&&/^[\x20-\x7e]+$/.test(l));
};
const suites=[
  [[{input:[]}],([a])=>lines(a).length>=4&&lines(a).slice(0,3).every(l=>/^[\x20-\x7e]+$/.test(l))&&lines(a).slice(0,3).some(l=>l.includes('*')), 'Потрібні три рядки ASCII-малюнка зі зірочкою * і рядок назви.'],
  [[inp(3),inp(1)],([a,b])=>a.values.glow===6&&b.values.glow===2&&has(a,'заряд')&&has(a,'Оля'), 'Перевірте glow = candles * 2 і виведення імені та заряду.'],
  [[inp(0),inp(1),inp(3)],rs=>rs.every((r,i)=>r.values.glow===[0,2,6][i])&&new Set(rs.map(r=>lines(r).at(-1).trim().replace(/\d+/g,'#').toLowerCase())).size===3,'Для 0, 1 і 3 свічок перевірте заряд і три різні повідомлення про стан ліхтаря.'],
  [[inp(3),inp(0)],([a,b])=>a.values.glow===4&&b.values.glow===0&&a.randint.some(x=>x[0]===0&&x[1]===2),'За вітру 2 залишок після 3 свічок дорівнює 4, після 0 свічок — 0.'],
  [[inp(3)],([a])=>a.hasfor&&lines(a).includes('****'),'За залишку 4 потрібен цикл for, який виводить **** одним рядком.'],
  [[success(),fail(),noLight()],([a,b,c])=>a.haswhile&&win(a)&&a.prompts.length===3&&lose(b)&&b.values.tries===0&&lose(c)&&c.prompts.length===2,'Перевірте успіх, три помилки, а також відсутність запиту слова без світла.'],
  [[normalized(),fail()],([a,b])=>a.values.clue==='акріз'&&a.values.secret==='зірка'&&win(a)&&a.values.tries===3&&lose(b),'Перевірте зріз записки, strip().lower() і continue для порожньої відповіді.'],
  [[success(),fail()],([a,b])=>finds(a,true)&&finds(b,false),'Додавайте зірку до списку лише після правильної відповіді.'],
  [[success(),fail()],([a,b])=>picture(a)&&!picture(b)&&finds(a,true)&&finds(b,false),'Після успіху очікується ASCII-малюнок між повідомленням про скриньку та знахідками. Після невдачі він не потрібен.'],
  [[success()],([a])=>a.defs.includes('show_intro')&&lines(a).slice(0,3).some(l=>l.includes('*'))&&lines(a).filter(l=>l.includes('Майстерня Буча')).length<=1&&win(a)&&picture(a),'Визначте й викличте show_intro(). Вивіска має з’явитися один раз, а гра має завершитися.'],
  [[{...normalized(),function_tests:true},fail(),noLight()],([a,b,c])=>JSON.stringify(a.functions.after_wind)==='[4,0]'&&a.values.glow===4&&win(a)&&picture(a)&&finds(a,true)&&lose(b)&&finds(b,false)&&lose(c)&&finds(c,false),'Перевірте return в after_wind(), виклик функції в грі та всі три фінальні сценарії.']
];
function finishWorker(message,kind='bad'){
  if(worker)worker.terminate();
  worker=null;loaded=false;pending=null;clearTimeout(timer);busy=false;
  say(message,kind);paintProgress();syncButtons();
}
function execute(code,tests){
  return new Promise((resolve,reject)=>{
    try{
      if(!worker){
        worker=new Worker('worker.js');
        worker.onmessage=({data})=>{
          if(!pending)return;
          if(data.ready){loaded=true;clearTimeout(timer);say('Виконую код…');timer=setTimeout(()=>pending?.reject(new Error('Перевищено час виконання. Перевірте умову циклу.')),5000);return;}
          if(data.error)pending.reject(new Error(data.error));else pending.resolve(data.results);
        };
        worker.onerror=()=>pending?.reject(new Error('Не вдалося запустити Python. Спробуйте оновити сторінку та перевірте підключення.'));
      }
      pending={resolve,reject};
      timer=setTimeout(()=>reject(new Error(loaded?'Перевищено час виконання. Перевірте умову циклу.':'Python не встиг завантажитися. Перевірте інтернет і спробуйте ще раз.')),loaded?6000:40000);
      worker.postMessage({code,tests});
    }catch(e){reject(e);}
  });
}
async function run(grade){
  if(busy)return;
  if(!s.code.trim()||s.code.length>15000){say('Додайте код до редактора. Максимум 15 000 символів.','bad');return;}
  const i=s.index,code=s.code;
  if(grade&&s.answers[i]!==MISSIONS[i].correct){say('Спершу дайте правильну відповідь на коротке запитання зліва.','bad');return;}
  busy=true;paintProgress();syncButtons();say(loaded?'Виконую код…':'Завантажую Python для першого запуску…');
  const [tests,predicate,tip]=suites[i];
  function completed(){
    clearTimeout(timer);pending=null;busy=false;paintProgress();syncButtons();
  }
  try{
    const res=await execute(code,grade?tests:[{input:$('stdin').value.replace(/\r\n?/g,'\n').split('\n')}]);
    $('output').textContent=res.map((r,j)=>(grade&&res.length>1?'Перевірка '+(j+1)+'\n':'')+(r.output||'(без виведення)')+(r.error?'\n'+r.error:'')).join('\n\n');
    if(res.some(r=>r.error)){say('Виправте помилку, показану в консолі.','bad');completed();return;}
    if(!grade){say('Код виконано. Для зарахування натисніть «Перевірити етап».','good');completed();return;}
    if(!predicate(res)){say(tip,'bad');completed();return;}
    if(i===suites.length-1&&s.before){
      clearTimeout(timer);pending=null;
      const baseline=await execute(s.before,tests);
      if(baseline.some(r=>r.error)||!res.every((r,j)=>r.output===baseline[j].output)){
        say('Після функцій текст гри змінився. Збережіть попередню поведінку й повторіть перевірку.','bad');completed();return;
      }
    }
    if(s.code!==code||s.answers[i]!==MISSIONS[i].correct){say('Код або відповідь змінилися під час запуску. Перевірте ще раз.','bad');completed();return;}
    if(i===8&&!s.done.includes(9))s.before=code;
    if(!s.done.includes(i))s.done.push(i);
    if(s.done.length===MISSIONS.length)$('finish').hidden=false;
    say(i===suites.length-1?'Гру перевірено! Зірка Буча світить.':'Етап пройдено. Ваш код переходить далі.','good');
    save();completed();
  }catch(e){finishWorker(e.message||'Помилка виконання.');}
}
$('run').onclick=()=>run(false);$('grade').onclick=()=>run(true);
$('stop').onclick=()=>{if(pending)pending.reject(new Error('Виконання зупинено. Код залишився в редакторі.'));};
openStage(s.index);
