const $=id=>document.getElementById(id);

let photos=[], placements=[], selected=-1, orientation='portrait', mode='auto', dims=[100,150], drag=null;
const DB_NAME='PrintMasterLocal', DB_VERSION=1, STORE='projects';
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,DB_VERSION);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE,{keyPath:'id'})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function dbAction(action, value){const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,action==='getAll'?'readonly':'readwrite');const store=tx.objectStore(STORE);let req;if(action==='put')req=store.put(value);else if(action==='getAll')req=store.getAll();else if(action==='delete')req=store.delete(value);else if(action==='get')req=store.get(value);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);tx.oncomplete=()=>db.close();tx.onerror=()=>reject(tx.error)})}
function dataUrlFromBlob(blob){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob)})}
function blobFromDataUrl(url){return fetch(url).then(r=>r.blob())}

const paper=$('paper'), sheet=$('sheet');
function getDims(){let d=paper.value==='custom'?[+ $('customW').value,+ $('customH').value]:paper.value.split(',').map(Number);if(orientation==='landscape')d.reverse();return d}
function updatePaper(){dims=getDims();$('custom').classList.toggle('hidden',paper.value!=='custom');$('paperInfo').textContent=`${dims[0]} × ${dims[1]} мм · ${orientation==='portrait'?'книжная':'альбомная'}`;sheet.style.aspectRatio=`${dims[0]}/${dims[1]}`;render()}
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),2100)}
function autoLayout(){if(!photos.length)return;const m=Math.max(0,+$('margin').value||0),g=Math.max(0,+$('gap').value||0),w=dims[0]-2*m,h=dims[1]-2*m;let best=null;
 for(let c=1;c<=Math.min(10,photos.length);c++){let r=Math.ceil(photos.length/c),cw=(w-(c-1)*g)/c,ch=(h-(r-1)*g)/r;if(cw<=0||ch<=0)continue;let score=0;photos.forEach(p=>{let s=Math.min(cw/p.width,ch/p.height);score+=p.width*p.height*s*s});if(!best||score>best.score)best={c,r,cw,ch,score}}
 if(!best)return;placements=photos.map((p,i)=>{let col=i%best.c,row=Math.floor(i/best.c),s=Math.min(best.cw/p.width,best.ch/p.height);let ww=p.width*s,hh=p.height*s;return{x:m+col*(best.cw+g)+(best.cw-ww)/2,y:m+row*(best.ch+g)+(best.ch-hh)/2,w:ww,h:hh}});selected=-1;render()}
function render(){const [W,H]=dims,scale=sheet.clientWidth/W||1;sheet.innerHTML='';sheet.style.aspectRatio=`${W}/${H}`;if(!photos.length){sheet.innerHTML='<div class="empty">Добавьте изображения<br>для начала работы</div>'}else{photos.forEach((p,i)=>{let q=placements[i];if(!q)return;let el=document.createElement('img');el.src=p.url;el.className='placed'+(selected===i?' selected':'');el.draggable=false;el.style.left=(q.x*scale)+'px';el.style.top=(q.y*scale)+'px';el.style.width=(q.w*scale)+'px';el.style.height=(q.h*scale)+'px';el.addEventListener('pointerdown',e=>startDrag(e,i,'move'));sheet.append(el);if(selected===i){let h=document.createElement('div');h.className='resize';h.addEventListener('pointerdown',e=>startDrag(e,i,'resize'));sheet.append(h)}})}
 $('count').textContent=`${photos.length} фото`;$('jpgBtn').disabled=!photos.length;$('pdfBtn').disabled=!photos.length;$('removeBtn').disabled=selected<0;$('selectedInfo').textContent=selected>=0?`Фото ${selected+1}: ${placements[selected].w.toFixed(1)} × ${placements[selected].h.toFixed(1)} мм`:'Выберите изображение на листе, чтобы переместить или изменить размер.';
 $('thumbs').innerHTML='';photos.forEach((p,i)=>{let im=document.createElement('img');im.src=p.url;im.className='thumb'+(selected===i?' active':'');im.onclick=()=>{selected=i;render()};$('thumbs').append(im)})}
function startDrag(e,i,kind){e.preventDefault();e.stopPropagation();selected=i;let q=placements[i],rect=sheet.getBoundingClientRect();drag={i,kind,startX:e.clientX,startY:e.clientY,orig:{...q},scale:rect.width/dims[0]};render();sheet.setPointerCapture(e.pointerId)}
sheet.addEventListener('pointermove',e=>{if(!drag)return;let d=drag,dx=(e.clientX-d.startX)/d.scale,dy=(e.clientY-d.startY)/d.scale,q=placements[d.i];if(d.kind==='move'){q.x=Math.max(0,Math.min(dims[0]-q.w,d.orig.x+dx));q.y=Math.max(0,Math.min(dims[1]-q.h,d.orig.y+dy))}else{let ratio=d.orig.w/d.orig.h,nw=Math.max(10,d.orig.w+dx),nh=nw/ratio;if(d.orig.h+dy>nh)nh=d.orig.h+dy,nw=nh*ratio;q.w=Math.min(nw,dims[0]-q.x);q.h=Math.min(nh,dims[1]-q.y)}render()});
sheet.addEventListener('pointerup',()=>drag=null);sheet.addEventListener('pointercancel',()=>drag=null);
$('files').addEventListener('change',async e=>{for(const f of e.target.files){if(!f.type.startsWith('image/'))continue;let url=URL.createObjectURL(f);let img=new Image();img.src=url;await img.decode();photos.push({url,width:img.naturalWidth,height:img.naturalHeight,name:f.name})}autoLayout();toast(`Добавлено: ${e.target.files.length}`);e.target.value=''});
paper.onchange=updatePaper;$('customW').onchange=updatePaper;$('customH').onchange=updatePaper;
document.querySelectorAll('[data-orient]').forEach(b=>b.onclick=()=>{orientation=b.dataset.orient;document.querySelectorAll('[data-orient]').forEach(x=>x.classList.toggle('active',x===b));updatePaper()});
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;document.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('active',x===b));if(mode==='auto')autoLayout();else toast('Ручной режим: перетаскивайте фото на листе')});
$('autoBtn').onclick=autoLayout;$('fitBtn').onclick=autoLayout;
$('removeBtn').onclick=()=>{if(selected<0)return;photos.splice(selected,1);placements.splice(selected,1);selected=-1;if(mode==='auto')autoLayout();else render()};
$('clearBtn').onclick=()=>{photos.forEach(p=>URL.revokeObjectURL(p.url));photos=[];placements=[];selected=-1;render()};
function renderExportCanvas(){const dpi=+$('dpi').value,scale=dpi/25.4,w=Math.round(dims[0]*scale),h=Math.round(dims[1]*scale);if(w*h>120000000)throw Error('Слишком большой лист для памяти телефона');let c=document.createElement('canvas');c.width=w;c.height=h;let ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);return Promise.all(photos.map((p,i)=>new Promise((resolve,reject)=>{let im=new Image();im.onload=()=>{let q=placements[i];ctx.drawImage(im,q.x*scale,q.y*scale,q.w*scale,q.h*scale);resolve()};im.onerror=reject;im.src=p.url}))).then(()=>c)}
$('jpgBtn').onclick=async()=>{try{let c=await renderExportCanvas();c.toBlob(blob=>{let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`PrintMaster_${dims[0]}x${dims[1]}_${$('dpi').value}dpi.jpg`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);toast('JPG готов к сохранению')},'image/jpeg',.98)}catch(e){toast(e.message)}};
$('pdfBtn').onclick=async()=>{try{let c=await renderExportCanvas(),data=c.toDataURL('image/png');let win=window.open('','_blank');if(!win){toast('Разрешите всплывающие окна для печати');return}win.document.write(`<html><head><title>Print Master</title><style>@page{size:${dims[0]}mm ${dims[1]}mm;margin:0}html,body{margin:0;padding:0;width:${dims[0]}mm;height:${dims[1]}mm}img{display:block;width:${dims[0]}mm;height:${dims[1]}mm}</style></head><body><img src="${data}" onload="setTimeout(()=>print(),350)"></body></html>`);win.document.close();toast('Открылось системное окно печати — выберите «Сохранить как PDF»')}catch(e){toast(e.message)}};

async function saveCurrentProject(){
 if(!photos.length){toast('Сначала добавьте изображения');return}
 const name=prompt('Название проекта','Мой макет '+new Date().toLocaleDateString('ru-RU'));
 if(name===null)return;
 try{
  const savedPhotos=[];
  for(const p of photos){const response=await fetch(p.url);const blob=await response.blob();savedPhotos.push({data:await dataUrlFromBlob(blob),width:p.width,height:p.height,name:p.name})}
  const project={id:Date.now(),name:name.trim()||'Без названия',created:new Date().toISOString(),
   paper:paper.value,customW:+$('customW').value,customH:+$('customH').value,
   orientation,mode,margin:+$('margin').value,gap:+$('gap').value,dpi:+$('dpi').value,
   photos:savedPhotos,placements};
  await dbAction('put',project);toast('Проект сохранён на этом телефоне')
 }catch(e){toast('Не удалось сохранить. Возможно, не хватает памяти телефона.')}
}
async function showProjects(){
 try{
  const list=await dbAction('getAll');const host=$('projectsList');host.innerHTML='';
  if(!list.length){host.innerHTML='<p class="muted">Сохранённых проектов пока нет.</p>'}
  list.sort((a,b)=>b.id-a.id).forEach(p=>{
   const row=document.createElement('div');row.className='projectItem';
   const meta=document.createElement('div');meta.className='meta';
   const title=document.createElement('b');title.textContent=p.name;
   const sub=document.createElement('small');sub.textContent=new Date(p.created).toLocaleString('ru-RU')+' · '+p.photos.length+' фото';
   meta.append(title,sub);
   const load=document.createElement('button');load.textContent='Открыть';load.onclick=()=>loadProject(p.id);
   const del=document.createElement('button');del.textContent='Удалить';del.onclick=async()=>{if(confirm('Удалить проект «'+p.name+'»?')){await dbAction('delete',p.id);showProjects()}};
   row.append(meta,load,del);host.append(row)
  });
  $('projectsDialog').showModal()
 }catch(e){toast('Не удалось открыть список проектов')}
}
async function loadProject(id){
 try{
  const p=await dbAction('get',id);if(!p)return;
  photos.forEach(x=>URL.revokeObjectURL(x.url));photos=[];
  for(const item of p.photos){const blob=await blobFromDataUrl(item.data);photos.push({url:URL.createObjectURL(blob),width:item.width,height:item.height,name:item.name})}
  paper.value=p.paper;$('customW').value=p.customW||100;$('customH').value=p.customH||150;
  orientation=p.orientation;mode=p.mode;$('margin').value=p.margin;$('gap').value=p.gap;$('dpi').value=p.dpi||300;
  document.querySelectorAll('[data-orient]').forEach(b=>b.classList.toggle('active',b.dataset.orient===orientation));
  document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));
  placements=p.placements||[];selected=-1;updatePaper();$('projectsDialog').close();toast('Проект открыт')
 }catch(e){toast('Не удалось загрузить проект')}
}
$('saveProject').onclick=saveCurrentProject;
$('openProject').onclick=showProjects;
$('closeProjects').onclick=()=>$('projectsDialog').close();

if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
updatePaper();