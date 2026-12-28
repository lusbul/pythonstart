async function roomCode(value){const code=value.replace(/\s/g,'');if(!/^\d{8}$/.test(code))throw Error('Введіть 8 цифр коду ялинки.');const r=await fetch('https://pohon-turtle-tree.lus0561.chatgpt.site/api/rooms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'join',course:'start',code})});if(!r.ok)throw Error(r.status===404?'Перевірте код і рік навчання.':'Спробуйте ще раз.');return (await r.json()).group}
'use strict';
(()=>{
const el=id=>document.getElementById(id);
const API='https://pohon-turtle-tree.lus0561.chatgpt.site/api/start-tree';
const keyValid=x=>/^[a-f0-9]{48}$/.test(x||'');
const OPEN_GROUP='christmas-start-2026';
const parsed=new URLSearchParams(location.hash.slice(1)).get('group');
let group=keyValid(parsed)?parsed:'';el('codeBox').hidden=!!group;
const groupValid=x=>keyValid(x)||x===OPEN_GROUP;
let token='';try{token=localStorage.getItem('buch-first-year-device')||'';}catch{}
if(!keyValid(token)){token=Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join('');try{localStorage.setItem('buch-first-year-device',token)}catch{}}
let works=[],connected=false,loading=false,poll=null;
const cn=el('tree-picture'),ctx=cn.getContext('2d');
const fir=new Image(); let firReady=false,firSettled=false;
const directView=new URLSearchParams(location.hash.slice(1)).get('view')==='tree';
function draw(){
 const count=works.length;let rows=4;while(rows*(rows+1)/2<count)rows++;
 const W=1000,H=Math.max(1280,rows*115+390);cn.height=H;
 const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#091b30');bg.addColorStop(1,'#173d59');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 for(let i=0;i<100;i++){let x=(i*137.51+42)%W,y=(i*i*13.91+97)%H;ctx.globalAlpha=.11+(i%4)*.06;ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(x,y,1.6+i%4,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
 ctx.textAlign='center';ctx.fillStyle='#f9d785';ctx.font='bold 34px system-ui,sans-serif';ctx.fillText('РІЗДВЯНА МАЙСТЕРНЯ БУЧА',500,61);ctx.fillStyle='#e8f5ff';ctx.font='26px system-ui,sans-serif';ctx.fillText('Спільна ялинка · Python Start',500,102);
 const treeTop=190, treeH=H-275, treeW=Math.min(930,treeH*950/1187), treeX=(W-treeW)/2;
 const floor=ctx.createRadialGradient(500,H-90,10,500,H-90,treeW*.48);floor.addColorStop(0,'#b6d3e43b');floor.addColorStop(1,'#b6d3e400');ctx.fillStyle=floor;ctx.fillRect(20,H-117,960,76);
 if(firReady){ctx.drawImage(fir,treeX,treeTop,treeW,treeH);}else{
   ctx.fillStyle='#79522c';ctx.fillRect(475,H-150,50,65);
   for(let i=4;i>=0;i--){const y=treeTop+treeH*(i+.2)/5,half=treeW*(i+1)/11;let g=ctx.createLinearGradient(500-half,y,500+half,y+treeH*.2);g.addColorStop(0,'#174b35');g.addColorStop(.5,'#307655');g.addColorStop(1,'#0d3527');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(500,y-45);ctx.lineTo(500+half,y+treeH*.16);ctx.quadraticCurveTo(500,y+treeH*.2,500-half,y+treeH*.16);ctx.closePath();ctx.fill();}
 }
 function star(x,y,R){const gold=ctx.createLinearGradient(x-R,y-R,x+R,y+R);gold.addColorStop(0,'#fff7d1');gold.addColorStop(.38,'#ffde7f');gold.addColorStop(.7,'#b67820');gold.addColorStop(1,'#fce492');ctx.beginPath();for(let i=0;i<10;i++){let a=-Math.PI/2+i*Math.PI/5,r=i%2?R*.46:R;let px=x+r*Math.cos(a),py=y+r*Math.sin(a);i?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath();ctx.fillStyle=gold;ctx.shadowColor='#ffd878';ctx.shadowBlur=25;ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#ffe5a0';ctx.lineWidth=1.5;ctx.stroke()}
 star(500,treeTop-3,48);
 const top=treeTop+treeH*.24, bottom=treeTop+treeH*.84, dy=(bottom-top)/(rows-1),dx=Math.min(178,treeW*.81/(rows-1));
 let pool=[];for(let r=0;r<rows;r++)for(let j=0;j<=r;j++)pool.push({x:500+(j-r/2)*dx,y:top+r*dy,r,j});
 const slots=[];while(pool.length){let best=0,score=-Infinity;pool.forEach((p,i)=>{let v=slots.length?Math.min(...slots.map(q=>Math.hypot(p.x-q.x,p.y-q.y))):-Math.hypot(p.x-500,p.y-(top+bottom)*.5);if(v>score){score=v;best=i}});slots.push(pool.splice(best,1)[0]);}
 works.forEach((w,i)=>{const p=slots[i],R=Math.min(58,dx*.43,dy*.43);if(!p)return;
 ctx.strokeStyle='#f8d47e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x,p.y-R-17);ctx.lineTo(p.x,p.y-R+2);ctx.stroke();const cap=ctx.createLinearGradient(p.x-10,0,p.x+10,0);cap.addColorStop(0,'#a56e29');cap.addColorStop(.45,'#fff1b5');cap.addColorStop(1,'#b1843a');ctx.fillStyle=cap;ctx.fillRect(p.x-9,p.y-R-5,18,11);
 let g=ctx.createRadialGradient(p.x-R*.28,p.y-R*.4,R*.08,p.x,p.y,R);if(i%2){g.addColorStop(0,'#fffbdc');g.addColorStop(.40,'#f9c44e');g.addColorStop(.77,'#cc8f18');g.addColorStop(1,'#74470d')}else{g.addColorStop(0,'#c2e8ff');g.addColorStop(.40,'#377fcf');g.addColorStop(.76,'#1055a5');g.addColorStop(1,'#0a274a')}ctx.fillStyle=g;ctx.shadowColor='#0008';ctx.shadowBlur=8;ctx.beginPath();ctx.arc(p.x,p.y,R,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle=i%2?'#ffdb79':'#89caff';ctx.lineWidth=2;ctx.stroke();
 ctx.fillStyle='#ffffff4c';ctx.beginPath();ctx.ellipse(p.x-R*.36,p.y-R*.47,R*.19,R*.10,-.6,0,Math.PI*2);ctx.fill();ctx.fillStyle=i%2?'#402400':'#fff';let size=Math.min(26,R*.52);do{ctx.font='bold '+size+'px system-ui,sans-serif';if(ctx.measureText(w.name).width<=R*1.68||size<=9)break;size--;}while(true);ctx.textBaseline='middle';ctx.fillText(w.name,p.x,p.y+3);ctx.textBaseline='alphabetic';
 });
 ctx.fillStyle='#e5f1ff';ctx.font='24px system-ui,sans-serif';ctx.fillText(count+' '+(count===1?'іменна прикраса':'іменних прикрас'),500,H-30);
 el('tree-count').textContent=count+' / 55';
 el('tree-names').replaceChildren(...works.map(w=>{const l=document.createElement('li');l.textContent=w.name+(w.mine?' · моя':'');if(w.mine)l.className='mine';return l}));
 el('tree-code').disabled=!connected||!count;el('tree-pdf').disabled=!connected||!count||!firSettled;
}
async function call(body){const h={Authorization:'Bearer '+group,'X-Participant-Token':token};let opt={headers:h,cache:'no-store'};if(body){h['Content-Type']='application/json';opt={...opt,method:'POST',body:JSON.stringify(body)}}let r=await fetch(API,opt),data=await r.json();if(!r.ok)throw Error(data.error||'Немає підключення.');return data;}
let refreshPromise=null, posting=false;
const nameValid=name=>/^[\p{L}][\p{L}\p{M}’'ʼ-]{0,19}$/u.test(name);
const finished=()=>s.done.length===MISSIONS.length;
const reported=()=>finished()&&nameValid(s.rewardReport?.name||'');
function reveal(){el('group-tree').hidden=false;draw();el('group-tree').scrollIntoView({behavior:'smooth',block:'start'})}
function syncReward(){
 const ok=reported(), mine=works.find(w=>w.mine);
 el('reward-actions').hidden=!ok;
 el('tree-name').readOnly=ok;
 if(ok)el('tree-name').value=s.rewardReport.name;
 el('on-tree').hidden=!ok||!!mine;
 el('on-tree').disabled=!ok||posting||!!mine;
 el('see-tree').hidden=!ok||!mine;
 if(!directView&&(!ok||!mine))el('group-tree').hidden=true;
 if(ok&&mine){el('tree-submit-status').textContent='Ваша прикраса вже на ялинці. Додати другу не можна.';}
 else if(ok&&connected)el('tree-submit-status').textContent='Можете додати одну іменну прикрасу.';
 else if(ok)el('tree-submit-status').textContent='Введіть код своєї групи, щоб додати прикрасу.';
}
async function refresh(){
 if(!groupValid(group)||posting||(!directView&&!reported()))return;
 if(refreshPromise)return refreshPromise;
 refreshPromise=(async()=>{try{
  works=(await call()).works;connected=true;el('tree-live').textContent='Ялинка онлайн · оновлюється автоматично';
  syncReward();if(directView||(!el('group-tree').hidden&&works.some(w=>w.mine)))draw();
 }catch(e){connected=false;syncReward();el('tree-submit-status').textContent=e.message;el('tree-live').textContent=e.message;}
 finally{refreshPromise=null}})();return refreshPromise;
}
function connect(value){
 if(!groupValid(value))return;
 group=value;clearInterval(poll);refresh();poll=setInterval(refresh,7000);
}
el('see-tree').onclick=()=>{if(reported()&&works.some(w=>w.mine))reveal()};
el('on-tree').onclick=async()=>{
 const status=el('tree-submit-status');if(!reported()||posting)return;
 if(works.some(w=>w.mine)){syncReward();reveal();return}
 posting=true;el('on-tree').disabled=true;
 try{
  if(refreshPromise)await refreshPromise;
  if(!group)group=await roomCode(el('roomCode').value);const data=await call({name:s.rewardReport.name});works=data.works;connected=true;
  if(!works.some(w=>w.mine))throw Error('Прикраса ще не збережена. Спробуйте знову.');
  el('codeBox').hidden=true;history.replaceState(null,'','#group='+group);connect(group);syncReward();reveal();status.textContent='Готово! Ваша іменна прикраса вже на ялинці.';
 }catch(e){status.textContent=e.message;}
 finally{posting=false;const message=status.textContent;syncReward();status.textContent=message}
};
function reportCanvas(name){
 const c=document.createElement('canvas');c.width=1240;c.height=1754;const g=c.getContext('2d');
 g.fillStyle='#fbf8ef';g.fillRect(0,0,c.width,c.height);
 g.fillStyle='#112438';g.fillRect(0,0,c.width,282);
 g.fillStyle='#ffd183';g.font='bold 28px system-ui,sans-serif';g.fillText('PYTHON START · РІЗДВЯНА ПРИГОДА',80,81);
 g.fillStyle='#ffffff';g.font='bold 52px system-ui,sans-serif';g.fillText('Майстерня Буча',80,153);
 g.font='33px system-ui,sans-serif';g.fillStyle='#e3eef2';g.fillText('Підсумковий звіт · 11 із 11 етапів виконано',80,220);
 g.fillStyle='#173c34';g.font='bold 37px system-ui,sans-serif';g.fillText('Учасник / учасниця: '+name,80,350);
 g.font='27px system-ui,sans-serif';g.fillStyle='#46616b';g.fillText('Дата: '+new Date().toLocaleDateString('uk-UA'),80,401);
 g.font='bold 32px system-ui,sans-serif';g.fillStyle='#173c34';g.fillText('Мої завершені етапи',80,484);
 MISSIONS.forEach((m,i)=>{let y=535+i*48;g.fillStyle='#155f50';g.font='bold 27px system-ui,sans-serif';g.fillText('✓',88,y);g.fillStyle='#173c34';g.font='28px system-ui,sans-serif';g.fillText(String(i+1).padStart(2,'0')+'. '+m.name,132,y)});
 g.fillStyle='#173c34';g.font='bold 32px system-ui,sans-serif';g.fillText('Моя рефлексія',80,1135);
 g.font='28px system-ui,sans-serif';g.fillStyle='#263f4a';let y=1185;
 const content=(el('reflection').value.trim()||'Рефлексію не додано.').slice(0,600);
 for(const paragraph of content.split('\n').slice(0,12)){let line='';for(const word of paragraph.split(/\s+/)){const candidate=line?line+' '+word:word;if(g.measureText(candidate).width>1080&&line){if(y<1560)g.fillText(line,80,y);y+=41;line=word}else line=candidate}if(y<1560)g.fillText(line,80,y,1080);y+=41}
 g.fillStyle='#155f50';g.fillRect(80,1600,1080,3);g.font='26px system-ui,sans-serif';g.fillText('Гру створено на Python. Код можна завантажити окремим файлом .py.',80,1655,1080);
 return c;
}
el('print-result').onclick=()=>{
 if(!finished()){el('report-status').textContent='Спочатку виконайте всі етапи.';return}
 const name=el('tree-name').value.trim().normalize('NFC');
 if(!nameValid(name)){el('report-status').textContent='Введіть ім’я або псевдонім (до 20 літер, без прізвища).';el('tree-name').focus();return}
 try{
  const file=pdf(reportCanvas(name));download(file,'zvit-rizdviana-maisternia.pdf');
  s.rewardReport={name};save();syncReward();el('report-status').textContent='Звіт підготовлено та розпочато завантаження. Сюрприз відкрито!';
  if(groupValid(group))connect(group);el('reward-actions').scrollIntoView({behavior:'smooth',block:'center'});
 }catch(e){el('report-status').textContent='Не вдалося сформувати PDF. Спробуйте ще раз.'}
};
el('reset').addEventListener('click',()=>{setTimeout(()=>{if(!reported()&&!directView){clearInterval(poll);connected=false;works=[];el('report-status').textContent='';el('tree-name').value='';}syncReward()},0)});
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)}
el('tree-code').onclick=()=>{if(!works.length)return;const names=JSON.stringify(works.map(w=>w.name));const code='# Спільна ялинка Python Start\n# Використовуємо лише списки, цикли, функції та print()\n\nnames = '+names+'\n\ndef draw_tree(names):\n    rows = 1\n    while rows * (rows + 1) // 2 < len(names):\n        rows += 1\n    width = rows * 24\n    print("*".center(width))\n    index = 0\n    for row in range(1, rows + 1):\n        line = ""\n        for ball in range(row):\n            name = names[index] if index < len(names) else "*"\n            line += ("(" + name + ")").center(24)\n            index += 1\n        print(line.center(width))\n    print("|||".center(width))\n\ndraw_tree(names)\n';download(new Blob([code],{type:'text/x-python;charset=utf-8'}),'yalynka-grupy.py')};
function pdf(canvas=cn){const jpeg=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.93).split(',')[1]),x=>x.charCodeAt(0)), enc=new TextEncoder(),parts=[],offsets=[0];let size=0;const put=v=>{const b=typeof v==='string'?enc.encode(v):v;parts.push(b);size+=b.length};const obj=(n,a,b,c)=>{offsets[n]=size;put(n+' 0 obj\n'+a);if(b)put(b);if(c)put(c);put('\nendobj\n')};let pw=595,ph=842,scale=Math.min((pw-30)/canvas.width,(ph-30)/canvas.height),w=canvas.width*scale,h=canvas.height*scale,stream='q '+w.toFixed(3)+' 0 0 '+h.toFixed(3)+' '+((pw-w)/2).toFixed(3)+' '+((ph-h)/2).toFixed(3)+' cm /Im0 Do Q\n';put('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');obj(4,'<< /Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n',jpeg,'\nendstream');obj(5,'<< /Length '+enc.encode(stream).length+' >>\nstream\n'+stream+'endstream');const xref=size;put('xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');return new Blob(parts,{type:'application/pdf'})}
el('tree-pdf').onclick=()=>download(pdf(),'yalynka-grupy.pdf');
fir.onload=()=>{firReady=true;firSettled=true;if(!el('group-tree').hidden)draw()};fir.onerror=()=>{firSettled=true;if(!el('group-tree').hidden)draw()};fir.src='real-fir.webp';
syncReward();if(directView){el('group-tree').hidden=false;draw();requestAnimationFrame(()=>el('group-tree').scrollIntoView({block:'start'}))}
if(groupValid(group)&&(directView||reported()))connect(group);
})();
