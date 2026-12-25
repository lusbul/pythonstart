'use strict';
const $=id=>document.getElementById(id);
const KEY='pythonstart-buch-christmas-v1';
const initial=()=>({code:'# Мій різдвяний квест\n',index:0,done:[],answers:{},inserted:[],inputs:{},before:null,reflection:'',references:{},entries:{}});
let s=initial();
try{const saved=JSON.parse(localStorage.getItem(KEY));if(saved&&typeof saved.code==='string'&&saved.index>=0&&saved.index<MISSIONS.length)s={...s,...saved};}catch{}
let undo=null,worker=null,timer=null,busy=false,pending=null,loaded=false;
const promptText='Запропонуй два ASCII-логотипи для фіналу гри «Майстерня Буча»: зірка й кіт. Кожен до трьох рядків. Дай лише команди print() з текстовими рядками, без імпортів та змінних.';
$('prompt').textContent=promptText;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(s));}catch{}};
const say=(msg,kind='')=>{$('status').textContent=msg;$('status').className=kind;};
const tidy=t=>t.replace(/\r\n?/g,'\n').trimEnd();
const MINI=[
  ["Майстерня Буча","Порада: змініть рядок print() із назвою або один цілий рядок малюнка. Запустіть і перевірте вивіску."],
  ["заряд:","Порада: змініть рядок, який виводить заряд, наприклад додайте до повідомлення власні слова. Перевірте результат із різною кількістю свічок."],
  ["Світла багато!","Порада: зверніть увагу на блок if / elif / else. Перепишіть одне повідомлення своїми словами. Перевірте заряд 0, 2 і 6 (це 0, 1 і 3 свічки)."],
  ["Вітер:","Порада: змініть рядок виведення сили вітру та залишку або інший рядок цього блоку. Переконайтесь, що заряд не від’ємний."],
  ["*","Порада: змініть рядок print() у циклі for: придумайте інший візерунок щонайменше з двох символів. Вогники мають бути в одному рядку."],
  ["Спроб лишилось:","Порада: змініть рядок повідомлення про спроби або успіх у циклі while. Перевірте правильне й неправильне слово."],
  ["Записка:","Порада: напишіть власний підпис записки у print() або змініть інший рядок. Перевірте слово з великими літерами й пробілами."],
  ["Знахідки:","Порада: змініть рядок виведення списку found або його оформлення. Перевірте список після перемоги."],
  ["( o.o )","Порада: придумайте власний рядок ASCII-логотипа або замініть один print() цілим новим малюнком. Перевірте гілку успіху."],
  ["Майстерня Буча","Порада: змініть рядок у функції show_intro(), наприклад вивіску чи повідомлення. Перевірте виклик функції."],
  ["Залишок:","Порада: зверніть увагу на after_wind() і рядок виведення залишку. Перепишіть повідомлення або інший рядок та перевірте 0 і 3 свічки."]
];
let miniAnchor=null;
function miniLine(){
  const needle=JSON.stringify(MINI[s.index][0]);
  const lines=s.code.split('\n');
  let at=lines.findIndex(line=>line.includes(needle));
  if(at<0&&miniAnchor&&lines[miniAnchor.at]===miniAnchor.line)at=miniAnchor.at;
  if(at>=0)miniAnchor={at,line:lines[at]};
  return {lines,at};
}
function refreshMini(){
  const {lines,at}=miniLine();
  $('mini-change').value=at<0?'':lines[at].trimStart();
  $('mini-change').placeholder=at<0?'Спочатку вставте повний приклад або змініть код у редакторі':'Введіть власний рядок Python';
}
const marker=i=>'# Етап '+(i+1);
const append=(code,i,fragment)=>tidy(code)+'\n\n'+marker(i)+'\n'+fragment+'\n';
function syncButtons(){
  const passed=s.done.includes(s.index);
  $('next').disabled=busy||!passed;
  $('next').textContent=s.index===MISSIONS.length-1?'Мій результат →':'Далі →';
  for(const id of ['run','grade','scaffold','insert-logo','full-example','apply-mini'])$(id).disabled=busy;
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
  $('feedback').textContent=a==null?'':a===m.correct?'Так! Можете продовжити роботу з кодом.':'Підказка: '+m.hint;
  $('feedback').className='small '+(a==null?'':a===m.correct?'good':'bad');
}
function openStage(i,focus=false){
  s.references ||= {}; s.entries ||= {};
  if(!s.done.includes(i)){
    if(focus&&i>s.index&&!s.inserted.includes(i)&&!Object.hasOwn(s.entries,i))s.entries[i]=s.code;
    if(!Object.hasOwn(s.references,i)&&!s.inserted.includes(i)){
      const proposed=autofill(i,s.code);
      if(proposed)s.references[i]=proposed;
    }
  }
  s.index=i;miniAnchor=null;const m=MISSIONS[i];
  $('stage').textContent='ЕТАП '+String(i+1).padStart(2,'0')+' / '+MISSIONS.length;
  $('task-title').textContent=m.title;$('story').textContent=m.story;$('task').textContent=m.task;
  $('question').textContent='Самоперевірка (необов’язково): '+m.q;$('hint').textContent=m.hint;$('sample').textContent=m.sample;
  $('mini-guide').textContent=MINI[i][1];refreshMini();
  $('help').open=false;$('ai').hidden=i!==8;$('code').value=s.code;$('stdin').value=s.inputs[i]??m.stdin;
  $('reflection').value=s.reflection;
  $('inputtip').textContent=i===0?'Для вивіски вхідні дані не потрібні.':i===2?'Якщо вводите кількість свічок — ціле число від 0 до 5 (заряд = свічки × 2). Якщо вводите заряд безпосередньо — ціле число від 0 до 10. Вводьте відповіді відповідно до свого коду, по одній на рядок.':'Використовуйте ціле число від 0 до 5 для кількості свічок; це дає заряд від 0 до 10. Порожній рядок між відповідями означає натискання Enter.';
  $('finish').hidden=s.done.length!==MISSIONS.length;
  $('output').textContent='Тут з’явиться результат запуску.';say('');
  choiceMarkup();paintProgress();syncButtons();save();
  if(focus){$('task-title').focus({preventScroll:true});$('practice').scrollIntoView({block:'start'});}
}
function setCode(c,mark=true){
  undo={code:s.code,inserted:[...s.inserted]};
  s.code=c; $('code').value=c;
  if(mark&&!s.inserted.includes(s.index))s.inserted.push(s.index);
  refreshMini();save();syncButtons();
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
function completeExample(i){
  let code=initial().code;
  for(let step=0;step<=i;step++){
    const next=autofill(step,code);
    if(!next)throw Error('Не вдалося підготувати повний приклад.');
    code=next;
  }
  return code;
}
$('full-example').onclick=()=>{
  try{
    const i=s.index,code=completeExample(i);
    s.references ||= {};s.references[i]=code;
    setCode(code);
    $('stdin').value=MISSIONS[i].stdin;s.inputs[i]=MISSIONS[i].stdin;save();
    say('Готовий код вставлено в редактор. Змініть хоча б один рядок за порадою або на свій розсуд, а потім запустіть програму.','good');
    $('mini-change').focus();
  }catch(e){say(e.message,'bad');}
};
$('apply-mini').onclick=()=>{
  const {lines,at}=miniLine(),replacement=$('mini-change').value.trim();
  if(at<0){say('Цей рядок не знайдено. Змініть будь-який рядок у редакторі або вставте повний приклад.','bad');return;}
  if(!replacement||replacement===lines[at].trim()){
    say('Перепишіть цілий рядок або змініть інший рядок у редакторі.','bad');return;
  }
  lines[at]=lines[at].match(/^\s*/)[0]+replacement;
  miniAnchor={at,line:lines[at]};
  setCode(lines.join('\n'));
  run();
};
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
  s.references ||= {};s.references[s.index]=c;setCode(c);say('Заготовку додано. Змініть зміст хоча б одного рядка і запустіть код.','good');
};
$('insert-logo').onclick=()=>{
  const logo=validLogo($('logo').value);
  if(!logo){say('Залиште до трьох команд print() з ASCII-текстом у лапках. Для зворотної риски в рядку пишіть дві риски.','bad');return;}
  const next=logoPatch(s.code,logo);
  if(!next){say('Не знайдено break. Вставте логотип у гілку успіху вручну.','bad');return;}
  if(logo===validLogo(MISSIONS[8].sample)){s.references ||= {};s.references[s.index]=next;}
  setCode(next);say('Логотип вставлено перед break. Перевірте перемогу й невдачу.','good');
};
$('copy-prompt').onclick=async()=>{try{await navigator.clipboard.writeText(promptText);say('Запит скопійовано. Скопіюйте відповідь ШІ в поле логотипа.','good');}catch{say('Виділіть текст запиту й скопіюйте його вручну.');}};
$('undo').onclick=()=>{if(!undo)return;s.code=undo.code;s.inserted=undo.inserted;undo=null;$('code').value=s.code;refreshMini();save();syncButtons();say('Вставку скасовано.');};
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
function finishWorker(message,kind='bad'){
  if(worker)worker.terminate();
  worker=null;loaded=false;pending=null;clearTimeout(timer);busy=false;
  say(message,kind);paintProgress();syncButtons();
}
function execute(code,tests){
  return new Promise((resolve,reject)=>{
    try{
      if(!worker){
        worker=new Worker('worker.js?v=own-line-20261225');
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
async function run(){
  if(busy)return;
  if(!s.code.split('\n').some(line=>line.trim()&&!line.trim().startsWith('#'))||s.code.length>15000){say('Додайте код до редактора. Максимум 15 000 символів.','bad');return;}
  const i=s.index,code=s.code;
  busy=true;paintProgress();syncButtons();say(loaded?'Виконую код…':'Завантажую Python для першого запуску…');
  function completed(){
    clearTimeout(timer);pending=null;busy=false;paintProgress();syncButtons();
  }
  try{
    const refs=s.done.includes(i)?[]:[s.references?.[i],s.entries?.[i],completeExample(i)].filter(v=>typeof v==='string'&&v.length<=15000);
    const res=await execute(code,[{input:$('stdin').value.replace(/\r\n?/g,'\n').split('\n'),hint_refs:refs}]);
    $('output').textContent=res.map(r=>(r.output||'(без виведення)')+(r.error?'\n'+r.error:'')).join('\n\n');
    if(res.some(r=>r.error)){say('Виправте помилку, показану в консолі.','bad');completed();return;}
    if(!s.done.includes(i)&&res.some(r=>r.same_hint)){say('Код працює! Але потрібно змістовно змінити хоча б один рядок коду. Один символ, коментар, пробіли або лапки не зараховуються. Скористайтеся порадою і запустіть ще раз.','bad');completed();return;}
    if(s.code!==code){say('Код змінився під час запуску. Запустіть ще раз.','bad');completed();return;}
    if(!s.done.includes(i))s.done.push(i);
    if(s.done.length===MISSIONS.length)$('finish').hidden=false;
    say(i===MISSIONS.length-1?'Програма виконалась без помилок! Зірка Буча світить.':'Код працює! Етап зараховано. Натисніть «Далі».','good');
    save();completed();
  }catch(e){finishWorker(e.message||'Помилка виконання.');}
}
$('run').onclick=run;$('grade').onclick=run;
$('stop').onclick=()=>{if(pending)pending.reject(new Error('Виконання зупинено. Код залишився в редакторі.'));};
openStage(s.index);
