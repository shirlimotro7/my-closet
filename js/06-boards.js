'use strict';
/* Look boards editor. */
/* ======================= boards ======================= */
const RANK=['מעיל','ז׳קט','חולצה','טופ','סוודר','שמלה','אוברול','בגד ים','חצאית','מכנסיים','ג׳ינס','נעליים','תיק','כובע','צעיף','חגורה','תכשיט','משקפיים','אחר'];
const SLOTS=[[6,4,44],[52,5,42],[8,44,40],[54,40,38],[12,70,28],[58,70,26],[36,28,26],[70,30,22]];
async function lookToBoard(L){
  const its=[...L.items].sort((a,b)=>RANK.indexOf(a.category)-RANK.indexOf(b.category));
  const els=[];
  if(L.extraBlob){els.push({id:newId(),kind:'image',ref:await putBlob(await cutWhite(L.extraBlob))})}
  for(const it of its)els.push({id:newId(),kind:'item',ref:it.id});
  els.splice(SLOTS.length);
  els.forEach((e,i)=>Object.assign(e,{x:SLOTS[i][0],y:SLOTS[i][1],w:SLOTS[i][2],z:i+1,rot:0}));
  els.push({id:newId(),kind:'text',text:L.title,x:5,y:89,w:90,z:30,rot:0,size:6});
  return{id:newId(),title:L.title,bg:'#f4efe9',elements:els,created:Date.now(),updated:Date.now()};
}
const elBlob=e=>e.kind==='item'?S.items.find(i=>i.id===e.ref)?.cut||S.items.find(i=>i.id===e.ref)?.img:e.kind==='image'?e.ref:'';
function elHTML(e,sel){
  const st=`left:${num(e.x)}%;top:${num(e.y)}%;width:${num(e.w)}%;z-index:${num(e.z)|0};transform:rotate(${num(e.rot)}deg)`;
  const cls='el'+(sel===e.id?' sel':'');
  if(e.kind==='text')return`<div class="${cls} txt" data-el="${esc(e.id)}" style="${st};font-size:${num(e.size)||6}cqw">${esc(e.text)}</div>`;
  const b=elBlob(e);return b?`<div class="${cls}" data-el="${esc(e.id)}" style="${st}"><img data-blob="${esc(b)}" alt="" draggable="false"></div>`:'';
}
const stageHTML=(b,sel)=>arr(b.elements).map(e=>elHTML(e,sel)).join('');
function renderBoards(){
  const list=[...S.boards].sort((a,b)=>num(b.updated)-num(a.updated));
  $('#boards').innerHTML=list.length?list.map(b=>`<button class="bcard" data-b="${esc(b.id)}"><div class="stage mini" style="background:${hex(b.bg)}">${stageHTML(b)}</div>${esc(b.title||'לוק')}<small>${arr(b.elements).length} פריטים</small></button>`).join('')
   :`<div class="empty" style="grid-column:1/-1"><h3>עוד אין לוקים</h3><p class="muted">פותחים לוח חדש, או שומרים לוק שהסטייליסטית הציעה.</p></div>`;
  hydrate($('#boards'));
}
$('#boards').addEventListener('click',e=>{const c=e.target.closest('[data-b]');if(!c)return;const b=S.boards.find(x=>x.id===c.dataset.b);if(b)openBoard(structuredClone(b))});
$('#newBoard').onclick=()=>{const b={id:newId(),title:'לוק חדש',bg:'#f4efe9',elements:[],created:Date.now(),updated:Date.now()};openBoard(b);saveSoon(0)};
let cur=null,sel=null,dragging=false;
function openBoard(b){cur=b;sel=null;$('#boardList').hidden=true;$('#editor').hidden=false;$('#bTitle').value=b.title||'';$('#bBg').value=hex(b.bg);drawStage();scrollTo(0,0)}
$('#back').onclick=()=>{flushSave();cur=null;$('#editor').hidden=true;$('#boardList').hidden=false;renderBoards()};
$('#delBoard').onclick=e=>confirmBtn(e.currentTarget,async()=>{const b=cur;clearTimeout(saveT);cur=null;await ddel('boards',b.id);S.boards=S.boards.filter(x=>x.id!==b.id);$('#editor').hidden=true;$('#boardList').hidden=false;renderBoards()});
const stage=$('#stage');
function drawStage(){stage.style.background=hex(cur.bg);stage.innerHTML=stageHTML(cur,sel);hydrate(stage);showSel()}
function showSel(){const e=cur?.elements.find(x=>x.id===sel);$('#selbar').hidden=!e;const t=$('#selText');t.hidden=!(e&&e.kind==='text');if(e&&e.kind==='text'&&document.activeElement!==t)t.value=e.text;$$('#stage .el').forEach(x=>{x.classList.toggle('sel',x.dataset.el===sel);x.querySelector('.handle')?.remove();if(x.dataset.el===sel)x.insertAdjacentHTML('beforeend','<span class="handle" aria-hidden="true"></span>')});syncSize()}
let saveT,chain=Promise.resolve();
function saveSoon(ms=500){clearTimeout(saveT);saveT=setTimeout(flushSave,ms)}
function flushSave(){clearTimeout(saveT);if(!cur)return;cur.updated=Date.now();const b=structuredClone(cur);chain=chain.then(()=>saveBoard(b)).catch(e=>toast('השמירה נכשלה'))}
// gestures: drag to move, pinch (two fingers) to resize and rotate, corner handle to resize
const ptrs=new Map();let gest=null;
const selIt=()=>cur?.elements.find(x=>x.id===sel);
const selEl=()=>stage.querySelector(`[data-el="${CSS.escape(sel||'')}"]`);
function applyEl(it,el=selEl()){if(!el)return;el.style.left=it.x+'%';el.style.top=it.y+'%';el.style.width=it.w+'%';el.style.transform=`rotate(${num(it.rot)}deg)`;if(it.kind==='text')el.style.fontSize=(num(it.size)||6)+'cqw';syncSize()}
function setSize(it,w){w=Math.max(5,Math.min(150,w));const k=w/num(it.w||w);if(it.kind==='text')it.size=Math.max(1.5,num(it.size||6)*k);
  const cx=num(it.x)+num(it.w)/2;it.w=Math.round(w*10)/10;it.x=Math.round((cx-it.w/2)*10)/10}
function startGesture(mode){
  const it=selIt(),r=stage.getBoundingClientRect(),P=[...ptrs.values()];
  if(!it||!P.length){gest=null;return}
  const base={it,r,x:num(it.x),y:num(it.y),w:num(it.w),size:num(it.size||6),rot:num(it.rot),moved:false};
  if(P.length>=2){const[a,b]=P;gest={...base,mode:'pinch',d:Math.hypot(b.x-a.x,b.y-a.y)||1,ang:Math.atan2(b.y-a.y,b.x-a.x),cx:(a.x+b.x)/2,cy:(a.y+b.y)/2}}
  else gest={...base,mode,sx:P[0].x,sy:P[0].y};
  dragging=true;
}
stage.addEventListener('pointerdown',e=>{
  const h=e.target.closest('.handle'),el=e.target.closest('.el');
  if(!el&&!ptrs.size){sel=null;showSel();return}
  if(el&&!ptrs.size&&el.dataset.el!==sel){sel=el.dataset.el;showSel()}
  if(!selIt())return;
  e.preventDefault();ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});try{stage.setPointerCapture(e.pointerId)}catch{}
  startGesture(h?'resize':'move');
});
stage.addEventListener('pointermove',e=>{
  if(!ptrs.has(e.pointerId)||!gest)return;
  ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const g=gest,it=g.it,W=g.r.width,H=g.r.height,P=[...ptrs.values()];g.moved=true;
  if(g.mode==='pinch'&&P.length>=2){const[a,b]=P,d=Math.hypot(b.x-a.x,b.y-a.y),ang=Math.atan2(b.y-a.y,b.x-a.x);
    it.w=g.w;it.x=g.x;it.size=g.size;setSize(it,g.w*d/g.d);
    it.rot=Math.round(g.rot+(ang-g.ang)*180/Math.PI);
    it.x=Math.round((it.x+((a.x+b.x)/2-g.cx)/W*100)*10)/10;it.y=Math.round((g.y+((a.y+b.y)/2-g.cy)/H*100)*10)/10}
  else if(g.mode==='resize'){it.w=g.w;it.x=g.x;it.size=g.size;const dx=e.clientX-g.sx,dy=e.clientY-g.sy;setSize(it,g.w+(dx+dy)/W*100*.75);it.x=g.x}
  else if(g.mode==='move'){it.x=Math.round((g.x+(e.clientX-g.sx)/W*100)*10)/10;it.y=Math.round((g.y+(e.clientY-g.sy)/H*100)*10)/10}
  applyEl(it);
});
function endPtr(e){if(!ptrs.delete(e.pointerId))return;const moved=gest?.moved;
  if(ptrs.size)startGesture('move');else{gest=null;dragging=false}
  if(moved)saveSoon()}
stage.addEventListener('pointerup',endPtr);stage.addEventListener('pointercancel',endPtr);
// mouse wheel resizes on a computer
stage.addEventListener('wheel',e=>{const it=selIt();if(!it||!e.target.closest('.el'))return;e.preventDefault();setSize(it,num(it.w)*(e.deltaY<0?1.06:1/1.06));applyEl(it);saveSoon(600)},{passive:false});
function syncSize(){const it=selIt(),s=$('#selSize');if(it&&s&&document.activeElement!==s)s.value=Math.round(num(it.w))}
$('#selSize').addEventListener('input',e=>{const it=selIt();if(!it)return;setSize(it,+e.target.value);applyEl(it);saveSoon(600)});
$('#selbar').addEventListener('click',e=>{
  const a=e.target.closest('[data-act]')?.dataset.act;const it=cur?.elements.find(x=>x.id===sel);if(!a||!it)return;
  const zs=cur.elements.map(x=>num(x.z));
  if(a==='bigger'){it.w=Math.min(100,num(it.w)*1.15);if(it.kind==='text')it.size=num(it.size||6)*1.15}
  if(a==='smaller'){it.w=Math.max(6,num(it.w)/1.15);if(it.kind==='text')it.size=Math.max(2,num(it.size||6)/1.15)}
  if(a==='rotL')it.rot=num(it.rot)-8;
  if(a==='rotR')it.rot=num(it.rot)+8;
  if(a==='front')it.z=Math.max(...zs)+1;
  if(a==='back')it.z=Math.min(...zs)-1;
  if(a==='del'){cur.elements=cur.elements.filter(x=>x!==it);sel=null}
  drawStage();saveSoon();
});
$('#selText').addEventListener('input',e=>{const it=cur?.elements.find(x=>x.id===sel);if(!it)return;it.text=str(e.target.value,200);const d=stage.querySelector(`[data-el="${CSS.escape(it.id)}"]`);if(d)d.textContent=it.text;saveSoon(800)});
$('#bTitle').addEventListener('input',e=>{if(!cur)return;cur.title=str(e.target.value,80);saveSoon(800)});
$('#bBg').addEventListener('input',e=>{if(!cur)return;cur.bg=hex(e.target.value);stage.style.background=cur.bg;saveSoon(800)});
const topZ=()=>Math.max(0,...cur.elements.map(x=>num(x.z)))+1;
$('#addText').onclick=()=>{const t={id:newId(),kind:'text',text:'הלוק שלי',x:10,y:40,w:80,z:topZ(),rot:0,size:7};cur.elements.push(t);sel=t.id;drawStage();saveSoon();$('#selText').focus()};
$('#addItem').onclick=()=>{
  if(!S.items.length){toast('הארון ריק. קודם מוסיפים בגדים.');return}
  openSheet(`<div class="sheethead"><h2>בחירת בגד</h2><button data-close>סגירה</button></div>${pickTabs()}<div class="pick">${S.items.map(i=>`<button class="card" data-pick="${esc(i.id)}">${tile(i)}<small>${esc(i.name)}</small></button>`).join('')}</div>`);
  panel.querySelector('.pick').addEventListener('click',e=>{const p=e.target.closest('[data-pick]');if(!p)return;const n={id:newId(),kind:'item',ref:p.dataset.pick,x:30,y:25,w:40,z:topZ(),rot:0};cur.elements.push(n);sel=n.id;closeSheet();drawStage();saveSoon()});
};
$('#addImg').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f||!cur)return;
  const c=await blobCanvas(f,1200);const id=await putBlob(await toBlob(c,'image/jpeg',.88));const w=Math.round(Math.min(50,75*c.width/c.height));const n={id:newId(),kind:'image',ref:id,x:Math.round((100-w)/2),y:8,w,z:topZ(),rot:0};cur.elements.push(n);sel=n.id;drawStage();saveSoon();
});
$('#tryBoard').onclick=()=>{const ids=cur.elements.filter(e=>e.kind==='item').map(e=>e.ref);if(!ids.length){toast('אין בגדים מהארון בלוק הזה');return}flushSave();goTry(ids)};
$('#woreBoard').onclick=async()=>{const ids=cur.elements.filter(e=>e.kind==='item').map(e=>e.ref);if(!ids.length){toast('אין בגדים מהארון בלוק הזה');return}await logWear(ids,cur.title);toast('נרשם ביומן של היום')};
// share: render the board to an image
async function boardImage(b){
  const W=1080,H=1350,c=canvasOf(W,H),x=c.getContext('2d');
  x.fillStyle=hex(b.bg);x.fillRect(0,0,W,H);
  await document.fonts?.load?.('700 40px "Frank Ruhl Libre"').catch(()=>{});
  for(const e of[...arr(b.elements)].sort((p,q)=>num(p.z)-num(q.z))){
    const L=num(e.x)/100*W,T=num(e.y)/100*H,w=num(e.w)/100*W;
    x.save();
    if(e.kind==='text'){const fs=(num(e.size)||6)/100*W;x.font=`700 ${fs}px "Frank Ruhl Libre",Georgia,serif`;x.fillStyle='#171416';x.textAlign='center';x.direction='rtl';x.textBaseline='top';
      x.translate(L+w/2,T+fs*.6);x.rotate(num(e.rot)*Math.PI/180);String(e.text).split('\n').forEach((ln,i)=>x.fillText(ln,0,-fs*.6+i*fs*1.1,w))}
    else{const id=elBlob(e);if(id){const im=await loadImg(await blobUrl(id));const h=w*im.naturalHeight/im.naturalWidth;x.translate(L+w/2,T+h/2);x.rotate(num(e.rot)*Math.PI/180);x.drawImage(im,-w/2,-h/2,w,h)}}
    x.restore();
  }
  return toBlob(c,'image/jpeg',.92);
}
$('#share').onclick=async e=>{
  const b=e.currentTarget;b.disabled=true;flushSave();
  try{const blob=await boardImage(cur);const file=new File([blob],(cur.title||'look').replace(/[\\/:*?"<>|]/g,'')+'.jpg',{type:'image/jpeg'});
    if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:cur.title,text:cur.title}).catch(()=>{})}
    else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('התמונה ירדה למכשיר. אפשר לשלוח אותה לחברות.')}}
  catch(err){toast('לא הצלחתי ליצור את התמונה')}
  b.disabled=false;
};
