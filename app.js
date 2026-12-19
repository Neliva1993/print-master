const $=id=>document.getElementById(id);
let assets=[],items=[],selected=-1,orientation='portrait',fitMode='contain',dims=[210,297],drag=null;
const DB='PrintMasterLocal',STORE='projects';
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),2200)}
function getDims(){let d=$('paper').value==='custom'?[+$('paperW').value,+$('paperH').value]:$('paper').value.split(',').map(Number);if(orientation==='landscape')d.reverse();return d}
function updatePaper(){dims=getDims();$('customPaper').classList.toggle('hidden',$('paper').value!=='custom');$('paperInfo').textContent=`${dims[0]} × ${dims[1]} мм · ${orientation==='portrait'?'книжная':'альбомная'}`;render()}
function openDB(){return new Promise((ok,no)=>{let r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE,{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function db(action,value){let d=await openDB();return new Promise((ok,no)=>{let tx=d.transaction(STORE,action==='all'?'readonly':'readwrite'),s=tx.objectStore(STORE),r=action==='all'?s.getAll():action==='put'?s.put(value):action==='get'?s.get(value):s.delete(value);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);tx.oncomplete=()=>d.close()})}
function dataURL(blob){return new Promise((ok,no)=>{let r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(blob)})}
function makePlacement(assetId,w,h,rotation=0,fit='contain'){return {assetId,w,h,rotation,fit,x:0,y:0}}
function addCopies(){let a=assets.find(x=>x.id===selectedAsset);if(!a){toast('Сначала выберите исходное изображение');return}let w=Math.max(5,+$('itemW').value||85),h=Math.max(5,+$('itemH').value||45),n=Math.max(1,Math.min(200,+$('copies').value||1)),rot=+$('rotation').value;
 for(let i=0;i<n;i++)items.push(makePlacement(a.id,w,h,rot,fitMode));
 autoPack(false);toast(`Добавлено элементов: ${n} · ${w} × ${h} мм`)}
let selectedAsset=null;
function autoPack(show=true){if(!items.length){render();return}let m=Math.max(0,+$('margin').value||0),g=Math.max(0,+$('gap').value||0),W=dims[0]-2*m,H=dims[1]-2*m;
 let placed=[];let x=m,y=m,rowH=0;
 for(let it of items){let w=it.w,h=it.h;if(it.rotation%180!==0)[w,h]=[h,w];
  if(w>W||h>H){it.x=m;it.y=m;continue}
  if(x+w>dims[0]-m+0.001){x=m;y+=rowH+g;rowH=0}
  if(y+h>dims[1]-m+0.001){ // keep item visible, indicate overflow below the printable area
    it.x=m;it.y=Math.max(m,dims[1]-h-m);continue
  }
  it.x=x;it.y=y;x+=w+g;rowH=Math.max(rowH,h)
 }
 render();if(show)toast('Автораскладка выполнена')}
function render(){dims=getDims();let W=dims[0],H=dims[1],scale=sheet.clientWidth/W||1;sheet.innerHTML='';
 sheet.style.aspectRatio=`${W}/${H}`;
 if(!items.length)sheet.innerHTML='<div class="empty">Добавьте изображение<br>и разместите его на листе</div>';
 items.forEach((it,i)=>{let a=assets.find(x=>x.id===it.assetId);if(!a)return;let im=document.createElement('img');im.src=a.url;im.className='placed'+(selected===i?' selected':'');im.draggable=false;
 let iw=it.w,ih=it.h;if(it.rotation%180!==0)[iw,ih]=[ih,iw];
 im.style.left=(it.x*scale)+'px';im.style.top=(it.y*scale)+'px';im.style.width=(iw*scale)+'px';im.style.height=(ih*scale)+'px';im.style.objectFit=it.fit;im.style.transform=`rotate(${it.rotation}deg)`;im.style.transformOrigin='center center';
 im.addEventListener('pointerdown',e=>startDrag(e,i));sheet.append(im);
 if($('cutLines').checked){let line=document.createElement('div');line.style.cssText=`position:absolute;left:${it.x*scale}px;top:${it.y*scale}px;width:${iw*scale}px;height:${ih*scale}px;border:1px dashed ${selected===i?'#1684bb':'#89999f'};pointer-events:none`;sheet.append(line)}
 });
 $('count').textContent=`${items.length} шт.`;$('jpgBtn').disabled=!items.length;$('pdfBtn').disabled=!items.length;$('removeSelected').disabled=selected<0;$('selectedInfo').textContent=selected>=0?(()=>{let it=items[selected],a=assets.find(x=>x.id===it.assetId);return `${a?.name||'Изображение'} · ${it.w} × ${it.h} мм · поворот ${it.rotation}° · ${it.fit==='cover'?'обрезка':'целиком'}`})():'Выберите элемент на листе, чтобы переместить его пальцем.';
 $('thumbs').innerHTML='';assets.forEach(a=>{let wrap=document.createElement('div');wrap.className='thumbWrap';let im=document.createElement('img');im.src=a.url;im.className='thumb'+(selectedAsset===a.id?' active':'');im.onclick=()=>{selectedAsset=a.id;let q=assets.find(x=>x.id===a.id);$('addCopies').disabled=false;render();toast('Выбрано: '+q.name)};let nm=document.createElement('span');nm.className='thumbName';nm.textContent=a.name;wrap.append(im,nm);$('thumbs').append(wrap)})}
function startDrag(e,i){e.preventDefault();selected=i;drag={i,sx:e.clientX,sy:e.clientY,x:items[i].x,y:items[i].y,scale:sheet.getBoundingClientRect().width/dims[0]};render();sheet.setPointerCapture(e.pointerId)}
sheet.addEventListener('pointermove',e=>{if(!drag)return;let it=items[drag.i];it.x=Math.max(0,Math.min(dims[0]-it.w,drag.x+(e.clientX-drag.sx)/drag.scale));it.y=Math.max(0,Math.min(dims[1]-it.h,drag.y+(e.clientY-drag.sy)/drag.scale));render()});
sheet.addEventListener('pointerup',()=>drag=null);sheet.addEventListener('pointercancel',()=>drag=null);
$('files').onchange=async e=>{for(let f of e.target.files){if(!f.type.startsWith('image/'))continue;let url=URL.createObjectURL(f),im=new Image();im.src=url;await im.decode();assets.push({id:'a'+Date.now()+Math.random().toString(16).slice(2),url,name:f.name,width:im.naturalWidth,height:im.naturalHeight})}if(assets.length){selectedAsset=assets[assets.length-1].id;$('addCopies').disabled=false;toast(`Изображений в библиотеке: ${assets.length}`)}render();e.target.value=''};
$('preset').onchange=()=>{if($('preset').value!=='custom'){let [w,h]=$('preset').value.split(',');$('itemW').value=w;$('itemH').value=h}};
$('itemW').oninput=()=>$('preset').value='custom';$('itemH').oninput=()=>$('preset').value='custom';
document.querySelectorAll('[data-orient]').forEach(b=>b.onclick=()=>{orientation=b.dataset.orient;document.querySelectorAll('[data-orient]').forEach(x=>x.classList.toggle('active',x===b));updatePaper()});
document.querySelectorAll('[data-fit]').forEach(b=>b.onclick=()=>{fitMode=b.dataset.fit;document.querySelectorAll('[data-fit]').forEach(x=>x.classList.toggle('active',x===b))});
$('paper').onchange=updatePaper;$('paperW').onchange=updatePaper;$('paperH').onchange=updatePaper;$('addCopies').onclick=addCopies;$('autoPack').onclick=()=>autoPack(true);
$('removeSelected').onclick=()=>{if(selected<0)return;items.splice(selected,1);selected=-1;render()};
$('clearSheet').onclick=()=>{items=[];selected=-1;render()};
$('clearAssets').onclick=()=>{if(!confirm('Удалить все исходные изображения?'))return;assets.forEach(a=>URL.revokeObjectURL(a.url));assets=[];items=[];selected=-1;selectedAsset=null;$('addCopies').disabled=true;render()};
function exportCanvas(){let dpi=+$('dpi').value,s=dpi/25.4,w=Math.round(dims[0]*s),h=Math.round(dims[1]*s);if(w*h>110000000)throw Error('Слишком большой лист для памяти телефона');let c=document.createElement('canvas');c.width=w;c.height=h;let ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
 return Promise.all(items.map(it=>new Promise((ok,no)=>{let a=assets.find(x=>x.id===it.assetId);if(!a){ok();return}let im=new Image();im.onload=()=>{let iw=it.w*s,ih=it.h*s,sw=iw,sh=ih,sx=0,sy=0,ratio=im.width/im.height,box=iw/ih;
 if(it.fit==='contain'){let sc=Math.min(iw/im.width,ih/im.height);sw=im.width*sc;sh=im.height*sc;sx=(iw-sw)/2;sy=(ih-sh)/2}else if(ratio>box){sw=ih*ratio;sx=(iw-sw)/2}else{sh=iw/ratio;sy=(ih-sh)/2}
 ctx.save();ctx.translate((it.x+it.w/2)*s,(it.y+it.h/2)*s);ctx.rotate(it.rotation*Math.PI/180);ctx.beginPath();ctx.rect(-iw/2,-ih/2,iw,ih);ctx.clip();ctx.drawImage(im,sx-iw/2,sy-ih/2,sw,sh);ctx.restore();
 if($('cutLines').checked){ctx.save();ctx.strokeStyle='#777';ctx.lineWidth=Math.max(1,s*.12);ctx.setLineDash([s, s*.6]);ctx.strokeRect(it.x*s,it.y*s,it.w*s,it.h*s);ctx.restore()}ok()};im.onerror=no;im.src=a.url}))).then(()=>c)}
$('jpgBtn').onclick=async()=>{try{let c=await exportCanvas();c.toBlob(b=>{let u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=`PrintMaster_${dims[0]}x${dims[1]}_${$('dpi').value}dpi.jpg`;a.click();setTimeout(()=>URL.revokeObjectURL(u),2500);toast('JPG подготовлен')},'image/jpeg',.98)}catch(e){toast(e.message)}};
$('pdfBtn').onclick=async()=>{try{let c=await exportCanvas(),data=c.toDataURL('image/png'),win=window.open('','_blank');if(!win){toast('Разрешите всплывающие окна');return}win.document.write(`<html><head><title>Print Master</title><style>@page{size:${dims[0]}mm ${dims[1]}mm;margin:0}html,body{margin:0;width:${dims[0]}mm;height:${dims[1]}mm}img{width:${dims[0]}mm;height:${dims[1]}mm;display:block}</style></head><body><img src="${data}" onload="setTimeout(()=>print(),400)"></body></html>`);win.document.close();toast('В печати выберите «Сохранить как PDF»')}catch(e){toast(e.message)}};
async function saveProject(){if(!assets.length){toast('Нет изображений для сохранения');return}let name=prompt('Название проекта','Мой макет');if(name===null)return;try{let aa=[];for(let a of assets){let b=await fetch(a.url).then(r=>r.blob());aa.push({id:a.id,name:a.name,width:a.width,height:a.height,data:await dataURL(b)})}await db('put',{id:Date.now(),name:name||'Без названия',created:new Date().toISOString(),paper:$('paper').value,paperW:+$('paperW').value,paperH:+$('paperH').value,orientation,margin:+$('margin').value,gap:+$('gap').value,dpi:+$('dpi').value,preset:$('preset').value,itemW:+$('itemW').value,itemH:+$('itemH').value,copies:+$('copies').value,rotation:+$('rotation').value,fitMode,cutLines:$('cutLines').checked,assets:aa,items});toast('Проект сохранён на устройстве')}catch(e){toast('Не удалось сохранить проект: возможно, не хватает памяти')}}
async function showProjects(){let ps=await db('all');let host=$('projectsList');host.innerHTML='';if(!ps.length)host.textContent='Сохранённых проектов пока нет.';ps.sort((a,b)=>b.id-a.id).forEach(p=>{let row=document.createElement('div');row.className='projectItem';let meta=document.createElement('div');meta.className='meta';let b=document.createElement('b');b.textContent=p.name;let sm=document.createElement('small');sm.textContent=new Date(p.created).toLocaleString('ru-RU')+' · '+p.items.length+' элементов';meta.append(b,sm);let load=document.createElement('button');load.textContent='Открыть';load.onclick=()=>loadProject(p.id);let del=document.createElement('button');del.textContent='Удалить';del.onclick=async()=>{if(confirm('Удалить проект?')){await db('delete',p.id);showProjects()}};row.append(meta,load,del);host.append(row)});$('projectsDialog').showModal()}
async function loadProject(id){let p=await db('get',id);if(!p)return;assets=[];for(let a of p.assets){let blob=await fetch(a.data).then(r=>r.blob());assets.push({...a,url:URL.createObjectURL(blob)})}items=p.items||[];$('paper').value=p.paper;$('paperW').value=p.paperW;$('paperH').value=p.paperH;orientation=p.orientation;$('margin').value=p.margin;$('gap').value=p.gap;$('dpi').value=p.dpi;$('preset').value=p.preset;$('itemW').value=p.itemW;$('itemH').value=p.itemH;$('copies').value=p.copies;$('rotation').value=p.rotation;fitMode=p.fitMode;$('cutLines').checked=p.cutLines;selected=-1;selectedAsset=assets[0]?.id||null;$('addCopies').disabled=!assets.length;document.querySelectorAll('[data-orient]').forEach(b=>b.classList.toggle('active',b.dataset.orient===orientation));document.querySelectorAll('[data-fit]').forEach(b=>b.classList.toggle('active',b.dataset.fit===fitMode));updatePaper();$('projectsDialog').close();toast('Проект открыт')}
$('saveProject').onclick=saveProject;$('openProject').onclick=showProjects;$('closeProjects').onclick=()=>$('projectsDialog').close();
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
updatePaper();