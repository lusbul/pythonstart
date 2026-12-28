'use strict';
const $=id=>document.getElementById(id);
const KEY='pythonstart-buch-christmas-v1';
const starter=i=>i===10?MISSIONS[i].sample:'# Мій різдвяний квест — етап '+(i+1)+'\n';
const initial=()=>({version:2,code:starter(0),codes:{},index:0,done:[],answers:{},inserted:[],inputs:{},reflection:'',references:{},legacyCode:null});
let s=initial();
try{
 const saved=JSON.parse(localStorage.getItem(KEY));
 if(saved&&typeof saved.code==='string'&&Number.isInteger(saved.index)&&saved.index>=0&&saved.index<MISSIONS.length){
  if(saved.version===2)s={...s,...saved};
  else {
   s={...s,index:saved.index,done:Array.isArray(saved.done)?saved.done:[],answers:saved.answers||{},reflection:saved.reflection||'',legacyCode:saved.code,rewardReport:saved.rewardReport};
   if(s.done.includes(10)){s.codes[10]=saved.code;if(saved.inputs?.[10]!=null)s.inputs[10]=saved.inputs[10];}
   s.code=s.codes[s.index]??starter(s.index);
  }
 }
}catch{}
s.codes ||= {};s.references ||= {};s.inputs ||= {};
let undo=null,worker=null,timer=null,busy=false,pending=null,loaded=false;
const promptText='Запропонуй два ASCII-логотипи для фіналу гри «Майстерня Буча»: зірка й кіт. Кожен до трьох рядків. Дай лише команди print() з текстовими рядками, без імпортів та змінних.';
$('prompt').textContent=promptText;
const save=()=>{s.codes[s.index]=s.code;try{localStorage.setItem(KEY,JSON.stringify(s));}catch{}};
const say=(msg,kind='')=>{$('status').textContent=msg;$('status').className=kind;};
const tidy=t=>t.replace(/\r\n?/g,'\n').trimEnd();
const MINI=[
  ["Майстерня Буча","Порада: змініть рядок print() із назвою або один цілий рядок малюнка. Запустіть і перевірте вивіску."],
  ["заряд:","Порада: змініть рядок, який виводить заряд, наприклад додайте до повідомлення власні слова. Перевірте результат із різною кількістю свічок."],
  ["Світла багато!","Порада: зверніть увагу на блок if / elif / else. Перепишіть одне повідомлення своїми словами. Перевірте заряд 0, 2 і 6 (це 0, 1 і 3 свічки)."],
  ["Вітер:","Порада: змініть рядок виведення сили вітру та залишку або інший рядок цього блоку. Переконайтесь, що заряд не від’ємний."],
  ["*","Порада: змініть рядок print() у циклі for: змініть назву змінної циклу або оформлення одного вогника. Вогники мають бути в одному рядку, їх кількість дорівнює заряду."],
  ["Спроб лишилось:","Порада: змініть рядок повідомлення про спроби або успіх у циклі while. Перевірте правильне й неправильне слово."],
  ["Записка:","Порада: напишіть власний підпис записки у print() або змініть інший рядок. Перевірте «Зірка», «ЗІРКА», слово з пробілами на початку й у кінці та порожній рядок."],
  ["Знахідки:","Порада: змініть рядок виведення списку found або його оформлення. Перевірте список після перемоги."],
  ["( o.o )","Порада: придумайте власний рядок ASCII-логотипа або замініть один print() цілим новим малюнком. Перевірте гілку успіху."],
  ["Майстерня Буча","Порада: змініть рядок у функції show_intro(), наприклад вивіску чи повідомлення. Перевірте виклик функції."],
  ["","Порада: напишіть виклики готових функцій у кінці програми."]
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
const readyForFinal=()=>Array.from({length:10},(_,i)=>i).every(i=>s.done.includes(i));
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
    b.disabled=busy||(i===10&&!readyForFinal()&&!s.done.includes(10));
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
  s.codes[s.index]=s.code;
  if(i===10&&!readyForFinal()&&!s.done.includes(10))return;
  s.index=i;s.code=s.codes[i]??starter(i);undo=null;miniAnchor=null;const m=MISSIONS[i];
  $('mini-edit').hidden=i===10;
  $('full-example').textContent=i===10?'Вставити готові функції':'Вставити повний приклад етапу';
  $('scaffold').textContent=i===10?'Вставити готові функції':'Вставити приклад цього етапу';
  $('example-note').textContent=i===10?'Функції вже підготовлено. Напишіть власні виклики в кінці програми.':'Приклад містить тільки код цього етапу. «Скасувати вставку» повертає Ваш код.';
  $('editor-filename').textContent=i===10?'christmas.py':'stage-'+String(i+1).padStart(2,'0')+'.py';
  $('run-note').textContent=i===10?'Запустіть програму після того, як допишете виклики функцій.':'3. Запустіть програму й перевірте результат. Зараховується будь-яка змістовна зміна хоча б одного рядка, якщо код працює.';
  $('legacy-download').hidden=!s.legacyCode;
  $('mini-guide').textContent=MINI[i][1];
  $('stage').textContent='ЕТАП '+String(i+1).padStart(2,'0')+' / '+MISSIONS.length;
  $('task-title').textContent=m.title;$('story').textContent=m.story;$('task').textContent=m.task;
  $('question').textContent='Самоперевірка (необов’язково): '+m.q;$('hint').textContent=m.hint;$('sample').textContent=m.sample;
  if(i!==10)refreshMini();
  $('help').open=false;$('ai').hidden=i!==8;$('code').value=s.code;$('stdin').value=s.inputs[i]??m.stdin;
  $('reflection').value=s.reflection;
  $('inputtip').textContent=m.inputtip;
  $('finish').hidden=s.done.length!==MISSIONS.length;
  $('output').textContent='Тут з’явиться результат запуску.';say('');
  choiceMarkup();paintProgress();syncButtons();save();
  if(focus){$('task-title').focus({preventScroll:true});$('practice').scrollIntoView({block:'start'});}
}
function setCode(c,mark=true){
  undo={code:s.code,inserted:[...s.inserted]};
  s.code=c; $('code').value=c;
  if(mark&&!s.inserted.includes(s.index))s.inserted.push(s.index);
  if(s.index!==10)refreshMini();save();syncButtons();
}
function appendBeforeBreak(code,text){
  const match=code.match(/^([ \t]+)break[ \t]*(?:#.*)?$/m);
  if(!match)return null;
  return code.replace(match[0],text.split('\n').map(l=>match[1]+l).join('\n')+'\n'+match[0]);
}
function completeExample(i){
  return '# Мій різдвяний квест — етап '+(i+1)+'\n'+MISSIONS[i].sample+'\n';
}
$('full-example').onclick=()=>{
  try{
    const i=s.index,code=completeExample(i);
    s.references ||= {};s.references[i]=code;
    setCode(code);
    $('stdin').value=MISSIONS[i].stdin;s.inputs[i]=MISSIONS[i].stdin;save();
    say(i===10?'Готові функції вставлено. Додайте їх виклики в кінці програми.':'Готовий код вставлено в редактор. Змініть хоча б один рядок за порадою або на свій розсуд, а потім запустіть програму.','good');
    $(i===10?'code':'mini-change').focus();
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
$('scaffold').onclick=()=>{ $('full-example').click(); };
$('insert-logo').onclick=()=>{
  const logo=validLogo($('logo').value);
  if(!logo){say('Залиште до трьох команд print() з ASCII-текстом у лапках. Для зворотної риски в рядку пишіть дві риски.','bad');return;}
  const next=logoPatch(s.code,logo)||logoPatch(completeExample(8),logo);
  if(!next){say('Не знайдено break. Вставте логотип у гілку успіху вручну.','bad');return;}
  if(logo===validLogo(MISSIONS[8].logoSample)){s.references ||= {};s.references[s.index]=next;}
  setCode(next);say('Логотип вставлено перед break. Перевірте перемогу й невдачу.','good');
};
$('copy-prompt').onclick=async()=>{try{await navigator.clipboard.writeText(promptText);say('Запит скопійовано. Скопіюйте відповідь ШІ в поле логотипа.','good');}catch{say('Виділіть текст запиту й скопіюйте його вручну.');}};
$('undo').onclick=()=>{if(!undo)return;s.code=undo.code;s.inserted=undo.inserted;undo=null;$('code').value=s.code;if(s.index!==10)refreshMini();save();syncButtons();say('Вставку скасовано.');};
$('code').addEventListener('input',()=>{s.code=$('code').value;undo=null;save();syncButtons();});
$('stdin').addEventListener('input',()=>{s.inputs[s.index]=$('stdin').value;save();});
$('code').addEventListener('keydown',e=>{if(e.key==='Escape'){ $('run').focus();return;}if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();$('run').click();}});
function downloadCode(code,name){
  const url=URL.createObjectURL(new Blob([code],{type:'text/x-python;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),500);
}
$('download').onclick=()=>downloadCode(s.code,s.index===10?'christmas.py':'stage-'+String(s.index+1).padStart(2,'0')+'.py');
$('final-download').onclick=()=>downloadCode(s.index===10?s.code:s.codes[10]??starter(10),'christmas.py');
$('legacy-download').onclick=()=>{if(s.legacyCode)downloadCode(s.legacyCode,'christmas-previous.py');};
$('reflection').addEventListener('input',()=>{s.reflection=$('reflection').value;save();});
$('print-result').onclick=()=>{ $('reflection-print').textContent=s.reflection || 'Рефлексію не додано.';window.print(); };
$('reset').onclick=()=>{if(!busy&&confirm('Почати заново? Збережені коди всіх етапів і прогрес у цьому браузері буде стерто.')){s=initial();undo=null;save();openStage(0,true);}};
$('next').onclick=()=>{
  if(!s.done.includes(s.index))return;
  if(s.index===MISSIONS.length-1){$('finish').hidden=false;$('finish').scrollIntoView({block:'center'});$('reflection').focus();return;}
  const next=s.index+1;
  if(next===10&&!readyForFinal())openStage(Array.from({length:10},(_,i)=>i).find(i=>!s.done.includes(i)),true);
  else openStage(next,true);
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
        worker=new Worker('worker.js?v=independent-20261228');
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
    const refs=s.done.includes(i)||i===10?[]:[s.references?.[i],completeExample(i)].filter(v=>typeof v==='string'&&v.length<=15000);
    const res=await execute(code,[{input:$('stdin').value.replace(/\r\n?/g,'\n').split('\n'),hint_refs:refs,track_calls:i===10}]);
    $('output').textContent=res.map(r=>(r.output||'(без виведення)')+(r.error?'\n'+r.error:'')).join('\n\n');
    if(res.some(r=>r.error)){say('Виправте помилку, показану в консолі.','bad');completed();return;}
    if(i===10&&!s.done.includes(i)){
      const required=['show_intro','charge_lantern','show_light','after_wind','light_path','find_star','show_found'];
      const called=res[0]?.calls||[];
      const missing=required.filter(name=>!called.includes(name));
      if(missing.length){say('Додайте виклики готових функцій: '+missing.map(name=>name+'()').join(', ')+'.','bad');completed();return;}
    }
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
