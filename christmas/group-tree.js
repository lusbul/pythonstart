'use strict';
(()=>{
const el=id=>document.getElementById(id);
const API='https://pohon-turtle-tree.lus0561.chatgpt.site/api/start-tree';
const keyValid=x=>/^[a-f0-9]{48}$/.test(x||'');
const parsed=new URLSearchParams(location.hash.slice(1)).get('group');
let group=keyValid(parsed)?parsed:'';
try{if(!group)group=sessionStorage.getItem('buch-first-year-group')||'';}catch{}
let token='';try{token=localStorage.getItem('buch-first-year-device')||'';}catch{}
if(!keyValid(token)){token=Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join('');try{localStorage.setItem('buch-first-year-device',token)}catch{}}
let works=[],connected=false,loading=false,poll=null;
const cn=el('tree-picture'),ctx=cn.getContext('2d');
function draw(){
 const count=works.length;let rows=4;while(rows*(rows+1)/2<count)rows++;
 const W=1000,H=Math.max(1120,rows*130+330);cn.height=H;
 const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#091b30');bg.addColorStop(1,'#173d59');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 for(let i=0;i<100;i++){let x=(i*137.51+42)%W,y=(i*i*13.91+97)%H;ctx.globalAlpha=.11+(i%4)*.06;ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(x,y,1.6+i%4,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
 ctx.textAlign='center';ctx.fillStyle='#f9d785';ctx.font='bold 34px system-ui,sans-serif';ctx.fillText('РІЗДВЯНА МАЙСТЕРНЯ БУЧА',500,61);ctx.fillStyle='#e8f5ff';ctx.font='26px system-ui,sans-serif';ctx.fillText('Спільна ялинка · Python Start',500,102);
 const top=240,bottom=H-144,dy=(bottom-top)/(rows+.45),dx=Math.min(178,830/rows);
 ctx.fillStyle='#79522c';ctx.fillRect(469,bottom-5,62,100);
 for(let i=rows-1;i>=0;i--){const y=top+i*dy,half=Math.min(460,80+(i+1)*dx/2);let g=ctx.createLinearGradient(500-half,y,500+half,y+dy);g.addColorStop(0,'#12634c');g.addColorStop(.47,'#279473');g.addColorStop(1,'#074936');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(500,y-dy*.95);ctx.lineTo(500+half,y+dy*.83);ctx.quadraticCurveTo(500,y+dy*1.08,500-half,y+dy*.83);ctx.closePath();ctx.fill();}
 function star(x,y,R){ctx.beginPath();for(let i=0;i<10;i++){let a=-Math.PI/2+i*Math.PI/5,r=i%2?R*.45:R;let px=x+r*Math.cos(a),py=y+r*Math.sin(a);i?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath();ctx.fillStyle='#ffd266';ctx.shadowColor='#ffdc82';ctx.shadowBlur=24;ctx.fill();ctx.shadowBlur=0}
 star(500,top-dy*.77,48);
 let slots=[];for(let r=0;r<rows;r++)for(let j=0;j<=r;j++)slots.push({x:500+(j-r/2)*dx,y:top+r*dy+dy*.37,r,j}); // distribute across branches before filling gaps
 slots.sort((a,b)=>((a.r+a.j)%2)-((b.r+b.j)%2)||b.r-a.r||a.j-b.j);
 works.forEach((w,i)=>{const p=slots[i],R=Math.min(58,dx*.43,dy*.47);if(!p)return;
 ctx.strokeStyle='#f8d47e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x,p.y-R-17);ctx.lineTo(p.x,p.y-R+2);ctx.stroke();ctx.fillStyle='#d8b66d';ctx.fillRect(p.x-9,p.y-R-5,18,11);
 let g=ctx.createRadialGradient(p.x-R*.28,p.y-R*.4,R*.08,p.x,p.y,R);if(i%2){g.addColorStop(0,'#fdf4bd');g.addColorStop(.45,'#edbd46');g.addColorStop(1,'#b57b15')}else{g.addColorStop(0,'#8cd1ff');g.addColorStop(.43,'#2677c5');g.addColorStop(1,'#164580')}ctx.fillStyle=g;ctx.shadowColor='#0008';ctx.shadowBlur=8;ctx.beginPath();ctx.arc(p.x,p.y,R,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle=i%2?'#ffdb79':'#89caff';ctx.lineWidth=2;ctx.stroke();
 ctx.fillStyle=i%2?'#402400':'#fff';let size=Math.min(26,R*.52);do{ctx.font='bold '+size+'px system-ui,sans-serif';if(ctx.measureText(w.name).width<=R*1.68||size<=9)break;size--;}while(true);ctx.textBaseline='middle';ctx.fillText(w.name,p.x,p.y+3);ctx.textBaseline='alphabetic';
 });
 ctx.fillStyle='#e5f1ff';ctx.font='24px system-ui,sans-serif';ctx.fillText(count+' '+(count===1?'іменна прикраса':'іменних прикрас'),500,H-30);
 el('tree-count').textContent=count+' / 55';
 el('tree-names').replaceChildren(...works.map(w=>{const l=document.createElement('li');l.textContent=w.name+(w.mine?' · моя':'');if(w.mine)l.className='mine';return l}));
 el('tree-code').disabled=!connected||!count;el('tree-pdf').disabled=!connected||!count;
}
async function call(body){const h={Authorization:'Bearer '+group,'X-Participant-Token':token};let opt={headers:h,cache:'no-store'};if(body){h['Content-Type']='application/json';opt={...opt,method:'POST',body:JSON.stringify(body)}}let r=await fetch(API,opt),data=await r.json();if(!r.ok)throw Error(data.error||'Немає підключення.');return data;}
async function refresh(){if(!keyValid(group)||loading)return;loading=true;try{works=(await call()).works;connected=true;el('tree-join').hidden=true;el('tree-live').textContent='Ялинка онлайн · оновлюється автоматично';const mine=works.find(w=>w.mine);if(mine&&!el('tree-name').value)el('tree-name').value=mine.name;draw()}catch(e){connected=false;el('tree-join').hidden=false;el('tree-live').textContent=e.message;draw()}finally{loading=false}}
function connect(value){let k=value.trim();if(!keyValid(k)){try{k=new URLSearchParams(new URL(k).hash.slice(1)).get('group')}catch{}}if(!keyValid(k)){el('tree-live').textContent='Потрібне групове посилання від викладачки.';return}group=k;try{sessionStorage.setItem('buch-first-year-group',k)}catch{}history.replaceState(null,'','#group='+k);clearInterval(poll);refresh();poll=setInterval(refresh,7000)}
el('tree-connect').onclick=()=>connect(el('tree-group').value);
el('on-tree').onclick=async()=>{const status=el('tree-submit-status');if(s.done.length!==MISSIONS.length){status.textContent='Спочатку пройдіть усі 11 етапів.';return}if(!connected){status.textContent='Спочатку приєднайтеся до групи за посиланням викладачки.';el('group-tree').scrollIntoView({behavior:'smooth'});return}let name=el('tree-name').value.trim().normalize('NFC');if(!/^[\p{L}][\p{L}\p{M}’'ʼ-]{0,19}$/u.test(name)){status.textContent='Введіть лише ім’я або псевдонім (до 20 літер).';return}if(loading){status.textContent='Спробуйте за мить.';return}loading=true;el('on-tree').disabled=true;try{works=(await call({name})).works;draw();status.textContent='Готово! Ваша прикраса вже на ялинці.';el('group-tree').scrollIntoView({behavior:'smooth'})}catch(e){status.textContent=e.message}finally{loading=false;el('on-tree').disabled=false}};
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)}
el('tree-code').onclick=()=>{if(!works.length)return;const names=JSON.stringify(works.map(w=>w.name));const code='# Спільна ялинка Python Start\n# Використовуємо лише списки, цикли, функції та print()\n\nnames = '+names+'\n\ndef draw_tree(names):\n    rows = 1\n    while rows * (rows + 1) // 2 < len(names):\n        rows += 1\n    width = rows * 24\n    print("*".center(width))\n    index = 0\n    for row in range(1, rows + 1):\n        line = ""\n        for ball in range(row):\n            name = names[index] if index < len(names) else "*"\n            line += ("(" + name + ")").center(24)\n            index += 1\n        print(line.center(width))\n    print("|||".center(width))\n\ndraw_tree(names)\n';download(new Blob([code],{type:'text/x-python;charset=utf-8'}),'yalynka-grupy.py')};
function pdf(){const jpeg=Uint8Array.from(atob(cn.toDataURL('image/jpeg',.93).split(',')[1]),x=>x.charCodeAt(0)), enc=new TextEncoder(),parts=[],offsets=[0];let size=0;const put=v=>{const b=typeof v==='string'?enc.encode(v):v;parts.push(b);size+=b.length};const obj=(n,a,b,c)=>{offsets[n]=size;put(n+' 0 obj\n'+a);if(b)put(b);if(c)put(c);put('\nendobj\n')};let pw=595,ph=842,scale=Math.min((pw-30)/cn.width,(ph-30)/cn.height),w=cn.width*scale,h=cn.height*scale,stream='q '+w.toFixed(3)+' 0 0 '+h.toFixed(3)+' '+((pw-w)/2).toFixed(3)+' '+((ph-h)/2).toFixed(3)+' cm /Im0 Do Q\n';put('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');obj(4,'<< /Type /XObject /Subtype /Image /Width '+cn.width+' /Height '+cn.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n',jpeg,'\nendstream');obj(5,'<< /Length '+enc.encode(stream).length+' >>\nstream\n'+stream+'endstream');const xref=size;put('xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');return new Blob(parts,{type:'application/pdf'})}
el('tree-pdf').onclick=()=>download(pdf(),'yalynka-grupy.pdf');
draw();if(keyValid(group))connect(group);
})();
