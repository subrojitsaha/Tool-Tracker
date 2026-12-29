'use strict';
/* The task list. It lives in this browser first, so it works offline, and syncs to your Google Sheet through script/Code.gs.
   A task: {id,title,day:'YYYY-MM-DD',time:'HH:MM'|null,area,must,note,done,doneOn,at,up,gone}. `up` is when it last changed;
   the newest change wins. Deleting sets `gone`, so the other device learns about it. */
const Store=(()=>{
  const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
  const set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  let rows=get('tasks',{}),dirty=get('dirty',{}),link=get('link',''),last=0,error='',badLink=false,running=null,again=false,timer;
  const bin={};   // deleted while the app is open, so Undo still works after the sheet has dropped them
  const subs=[];
  const tell=()=>{set('tasks',rows);set('dirty',dirty);subs.forEach(f=>f())};
  const url=()=>link.split('?')[0],code=()=>new URL(link).searchParams.get('code');
  const connected=()=>!!link;

  /* No headers on purpose: a plain-text POST is the only kind Apps Script answers across sites. */
  async function call(action,data,signal){
    let res;
    try{res=await fetch(url(),{method:'POST',body:JSON.stringify({action,code:code(),...data}),signal})}
    catch(e){if(signal?.aborted)throw e;throw Error('no connection to your sheet.')}
    const out=await res.json().catch(()=>null);
    if(!out)throw Error('the script did not answer. Check it is deployed with access set to Anyone.');
    if(out.error==='code'){badLink=true;throw Error('the code in your link is wrong.')}
    if(out.error)throw Error(out.error);
    badLink=false;return out;
  }
  function sync(){
    if(!link)return Promise.resolve();
    if(running){again=true;return running}
    const sent={...dirty};
    running=call('sync',{rows:Object.keys(sent).map(id=>rows[id]).filter(Boolean)}).then(out=>{
      for(const id in sent)if(dirty[id]===sent[id])delete dirty[id];
      const next={};
      for(const r of out.rows)next[r.id]=r;
      for(const id in dirty)if(rows[id])next[id]=rows[id];   // changed here while the call was running
      rows=next;last=Date.now();error='';
    },e=>{error=e.message}).then(()=>{running=null;tell();if(again){again=false;return sync()}});
    return running;
  }
  const soon=()=>{clearTimeout(timer);timer=setTimeout(sync,400)};
  function put(id,patch){
    const old=rows[id]||bin[id];if(!old)return;
    const up=Math.max(Date.now(),(old.up||0)+1);
    rows[id]={...old,...patch,up};if(patch.gone)bin[id]=rows[id];dirty[id]=up;tell();soon();
  }
  return{
    connected,sync,put,
    add(task){const id=Date.now().toString(36)+Math.random().toString(36).slice(2,8);rows[id]={id};put(id,task);return id},
    list:()=>Object.values(rows).filter(t=>!t.gone),
    sort:async(brief,signal)=>(await call('sort',brief,signal)).items||[],
    status:()=>({connected:!!link,badLink,error,last,pending:Object.keys(dirty).length}),
    onChange:f=>subs.push(f),
    connect(l){
      try{const u=new URL(l);if(u.protocol!=='https:'||u.hostname!=='script.google.com'||!u.searchParams.get('code'))return false}catch{return false}
      link=l;badLink=false;error='';set('link',l);
      for(const id in rows)dirty[id]=rows[id].up;   // anything typed before connecting goes up too
      tell();sync();return true;
    },
    start(){
      tell();sync();
      setInterval(()=>{if(!document.hidden)sync()},60000);
      addEventListener('focus',sync);addEventListener('online',sync);
      document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
    }
  };
})();
