'use strict';
{
const $=id=>document.getElementById(id), B=document.body;
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const p2=n=>String(n).padStart(2,'0');
const key=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const parse=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const okDay=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&key(parse(s))===s;
const okTime=s=>typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const addDays=n=>{const d=new Date();d.setHours(12);d.setDate(d.getDate()+n);return key(d)};
const gap=s=>Math.round((parse(s)-parse(key(new Date())))/864e5);
const fmt=(d,o)=>d.toLocaleDateString(undefined,o);
const clock=t=>{const[h,m]=t.split(':');return new Date(2000,0,1,h,m).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})};

let tasks=[],openId=null,today=key(new Date());
const nodes=new Map();

/* ---- messages ---- */
const say=t=>{$('msg').textContent=t||'';$('msg').hidden=!t};
let undoFn=null,toastT;
const toast=(t,fn)=>{$('toasttext').textContent=t;undoFn=fn;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,8000)};
$('undo').onclick=()=>{$('toast').hidden=true;undoFn?.()};

/* ---- list ---- */
const TICK='<svg width="14" height="11" viewBox="0 0 14 11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 5.5l4 4 7-8"/></svg>';
function make(id){
  const li=document.createElement('li');
  li.innerHTML=`<div class="row"><button class="tick"><i>${TICK}</i></button><button class="what" aria-expanded="false"><b></b><small></small></button></div>`;
  li.querySelector('.tick').onclick=()=>{const t=tasks.find(x=>x.id===id);if(!t)return;
    const done=!t.done;Store.put(id,{done,doneOn:done?key(new Date()):null})};
  li.querySelector('.what').onclick=()=>{openId=openId===id?null:id;draw()};
  return li;
}
function editor(li,t){
  const f=document.createElement('div');f.className='edit';
  f.innerHTML='<input id="edit-title" aria-label="Task"><input id="edit-day" type="date" aria-label="Day"><input id="edit-time" type="time" aria-label="Time"><button id="edit-move"></button><button id="edit-del">Delete</button>';
  li.append(f);
  const q=s=>f.querySelector(s);
  q('#edit-title').value=t.title;q('#edit-day').value=t.day;q('#edit-time').value=t.time||'';
  q('#edit-title').onchange=e=>{const v=e.target.value.trim();v?Store.put(t.id,{title:v}):e.target.value=t.title};
  q('#edit-title').onkeydown=e=>{if(e.key==='Enter'){e.target.blur();openId=null;draw()}};
  q('#edit-day').onchange=e=>{if(okDay(e.target.value))Store.put(t.id,{day:e.target.value})};
  q('#edit-time').onchange=e=>Store.put(t.id,{time:e.target.value||null});
  const later=t.day<=today;q('#edit-move').textContent=later?'Move to tomorrow':'Move to today';
  q('#edit-move').onclick=()=>{openId=null;Store.put(t.id,{day:later?addDays(1):today});draw()};
  q('#edit-del').onclick=()=>{openId=null;Store.put(t.id,{gone:true});toast('Task deleted',()=>Store.put(t.id,{gone:false}))};
}
function fill(ul,list){
  list.forEach((t,i)=>{
    let li=nodes.get(t.id);if(!li)nodes.set(t.id,li=make(t.id));
    li.className=(t.done?'done ':'')+(t.must?'must':'');
    li.querySelector('b').textContent=t.title;
    const late=t.done?0:-gap(t.day),sm=li.querySelector('small'),bits=[];
    if(late<0)bits.push(late===-1?'Tomorrow':fmt(parse(t.day),{weekday:'short',day:'numeric',month:'short'}));
    if(t.time)bits.push(clock(t.time));if(t.area)bits.push(t.area);if(t.note)bits.push(t.note);
    sm.textContent=bits.join(', ');
    if(late>0){const e=document.createElement('em');e.textContent=late===1?'1 day late':late+' days late';sm.prepend(e,bits.length?', ':'')}
    sm.hidden=!sm.textContent;
    const tk=li.querySelector('.tick');tk.setAttribute('aria-pressed',!!t.done);tk.setAttribute('aria-label',(t.done?'Reopen: ':'Complete: ')+t.title);
    const isOpen=openId===t.id,ed=li.querySelector('.edit');
    li.querySelector('.what').setAttribute('aria-expanded',isOpen);
    if(isOpen&&!ed)editor(li,t);if(!isOpen&&ed)ed.remove();
    if(ul.children[i]!==li)ul.insertBefore(li,ul.children[i]||null);
  });
  while(ul.children.length>list.length)ul.lastChild.remove();
}
function draw(){
  today=key(new Date());
  $('date').textContent=fmt(new Date(),{weekday:'long',day:'numeric',month:'long'});
  const by=(a,b)=>(!!b.must-!!a.must)||(a.time||'99').localeCompare(b.time||'99')||a.day.localeCompare(b.day)||(a.at-b.at);
  const live=tasks.filter(t=>!t.done),now=live.filter(t=>t.day<=today).sort(by);
  const next=live.filter(t=>t.day>today).sort((a,b)=>a.day.localeCompare(b.day)||by(a,b));
  const done=tasks.filter(t=>t.done&&t.doneOn===today);
  fill($('today'),now);fill($('next'),next);fill($('done'),done);
  for(const id of nodes.keys())if(!tasks.some(t=>t.id===id))nodes.delete(id);
  $('h-next').hidden=!next.length;$('d-done').hidden=!done.length;$('h-done').textContent=`Done today (${done.length})`;
  $('empty').hidden=now.length>0;
  {
    $('empty').textContent=done.length?'Everything for today is done.':'Nothing for today yet. Say what is on your mind, in any order, and it gets split into tasks.';
    $('left').textContent=now.length?`${now.length} left`+(done.length?`, ${done.length} done`:''):done.length?`All ${done.length} done`:'Nothing planned yet';
  }
  $('n').textContent=now.length;$('open').setAttribute('aria-label',`Open tasks, ${now.length} left`);
}
setInterval(()=>{if(key(new Date())!==today)draw()},30000);
document.addEventListener('visibilitychange',()=>{if(key(new Date())!==today)draw()});

/* ---- brief to tasks ---- */
const brief=$('brief');
brief.value=store.get('draft')||'';
const keep=()=>{store.set('draft',brief.value);$('sort').disabled=!brief.value.trim()||busy};
let busy=false,ctl=null;
brief.addEventListener('input',()=>{say('');keep()});keep();
const clean=x=>{const title=String(x?.title??'').trim().slice(0,240);
  return title&&{title,day:okDay(x.day)?x.day:today,time:okTime(x.time)?x.time:null,area:x.area?String(x.area).slice(0,24):null,must:x.must===true,note:x.note?String(x.note).slice(0,160):null}};
const rough=t=>t.split(/\n+|[.;]\s+|,\s*(?:and\s+)?(?:then\s+)?|\s+and then\s+/i).map(s=>s.replace(/^[\s\-*•]+|[\s.,;]+$/g,'')).filter(Boolean).map(s=>clean({title:s[0].toUpperCase()+s.slice(1)}));
function add(items){
  const at=Date.now(),ids=items.map((x,i)=>Store.add({...x,at:at+i,done:false,doneOn:null}));
  brief.value='';keep();
  toast(ids.length===1?'1 task added':`${ids.length} tasks added`,()=>ids.forEach(id=>Store.put(id,{gone:true})));
}
const setBusy=b=>{busy=b;brief.readOnly=b;brief.classList.toggle('busy',b);$('asis').hidden=!b;$('sort').textContent=b?'Sorting…':'Sort into tasks';keep()};
async function sortIt(){
  const text=brief.value.trim();if(busy||!text)return;say('');
  if(!Store.connected()){say('Sorting needs your sheet connected. You can still add this without sorting.');$('asis').hidden=false;return}
  setBusy(true);ctl=new AbortController();let items=null,why='';
  const days=Array.from({length:14},(_,i)=>{const d=parse(addDays(i));return `${key(d)} ${d.toLocaleDateString('en',{weekday:'long'})}${i===0?' (today)':i===1?' (tomorrow)':''}`});
  try{
    const r=await Store.sort({text:text.slice(0,20000),days,now:`${p2(new Date().getHours())}:${p2(new Date().getMinutes())}`,have:tasks.filter(t=>!t.done).slice(0,80).map(t=>t.title)},ctl.signal);
    items=r.map(clean).filter(Boolean);
    if(!items.length)why='No new task found in that. Add a little more, or check it is not on the list already.';
  }catch(e){
    if(ctl.signal.aborted)items=rough(text);
    else why=`Couldn't sort that: ${e.message} Your words are still in the box.`;
  }
  if(items?.length)add(items);
  setBusy(false);
  if(why){say(why);$('asis').hidden=!!(items&&!items.length)}
}
$('sort').onclick=sortIt;
$('asis').onclick=async()=>{if(busy){ctl?.abort();return}
  $('asis').hidden=true;say('');const l=rough(brief.value).filter(Boolean);if(l.length)add(l)};
const touch=matchMedia('(pointer:coarse)').matches;
brief.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&!e.shiftKey&&(!touch||e.ctrlKey||e.metaKey)){e.preventDefault();sortIt()}});

/* ---- voice: any dictation that types into a text box works (Windows + H, Wispr Flow, the iPhone keyboard mic) ---- */
const hint=touch?'Tap the box, then the mic on your keyboard, and talk.':/Win/.test(navigator.userAgent)?'Click the box, press Windows + H, and talk.':'';
$('hint').textContent=hint;$('hint').hidden=!hint;

/* ---- saved list and sync ---- */
const ago=()=>{const s=Store.status();
  $('sync').textContent=!s.connected?'Not connected. Saved on this device only.':s.error?`Not synced: ${s.error}`:s.pending?'Saving…':s.last?`Synced ${new Date(s.last).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}`:'Connecting…';
  $('connect').hidden=s.connected&&!s.badLink};
Store.onChange(()=>{tasks=Store.list().filter(t=>t.title&&okDay(t.day));draw();ago()});
$('connect').onsubmit=e=>{e.preventDefault();if(Store.connect($('link').value.trim()))$('link').value='';else say('That is not the right link. It starts with https://script.google.com and has code= in it.')};
$('sync').onclick=()=>{if(Store.connected())Store.sync();else{$('connect').hidden=false;$('link').focus()}};
Store.start();

/* ---- the arrow at the edge of the laptop screen (only inside the Windows app, see desktop/) ---- */
if(window.desk){
  B.classList.add('pin','mini');$('shut').hidden=false;
  desk.onFold(open=>{B.classList.toggle('mini',!open);if(open)brief.focus()});
  $('open').onclick=()=>desk.fold(true);$('shut').onclick=()=>desk.fold(false);
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!B.classList.contains('mini'))desk.fold(false)});
}
}
