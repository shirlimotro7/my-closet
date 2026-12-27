'use strict';
/* Google sign-in and cloud sync (Firebase Auth + Firestore).
   The closet still lives in IndexedDB on the device; when signed in, every change is
   mirrored to Firestore under users/{uid}/..., and pulled back on other devices.
   Without window.FIREBASE_CONFIG (firebase-config.js) the app works locally as before. */
window.CLOUD=(()=>{
  const CONFIG=window.FIREBASE_CONFIG||null;
  const SDK='https://www.gstatic.com/firebasejs/'+(window.FIREBASE_SDK||'13.5.1')+'/';
  const uid0=localStorage.getItem('closet-uid')||'';
  const MAX=900000; // Firestore doc limit is 1 MiB; keep room for the other fields
  let fb=null,user=null,readyP=null;

  function init(){
    if(!CONFIG)return Promise.resolve(null);
    return readyP||=(async()=>{
      const[app,auth,fs]=await Promise.all(['app','auth','firestore'].map(m=>import(SDK+'firebase-'+m+'.js')));
      const a=app.initializeApp(CONFIG);
      const au=auth.getAuth(a);
      let db;try{db=fs.initializeFirestore(a,{ignoreUndefinedProperties:true})}catch{db=fs.getFirestore(a)}
      fb={auth,fs,au,db,app:a};
      if(auth.getRedirectResult)await auth.getRedirectResult(au).catch(()=>null);
      user=await new Promise(res=>{const un=auth.onAuthStateChanged(au,u=>{un();res(u)})});
      // ask the browser to keep this site's storage (the sign-in and the closet) instead of clearing it
      try{navigator.storage?.persist?.()}catch{}
      return fb;
    })();
  }

  /* ---------- free credits (Cloud Functions, see functions/) ---------- */
  let fnP=null;
  async function callable(name){
    await init();
    fnP||=import(SDK+'firebase-functions.js').then(f=>({f,fns:f.getFunctions(fb.app,'us-central1')}));
    const{f,fns}=await fnP;return f.httpsCallable(fns,name,{timeout:180000});
  }
  async function credits(){if(!CONFIG||!uid0)return null;const r=await(await callable('credits'))({});return r.data}
  async function ai(payload){const r=await(await callable('ai'))(payload);return r.data}

  /* ---------- account ---------- */
  async function signIn(){
    // the sign-in window must open right on the tap: if the sign-in code was still loading, ask for one more tap
    // (falling back to a redirect does not work in Safari and newer Chrome, which block the sign-in page's storage on another domain)
    if(!fb){await init();const e=new Error('TAP_AGAIN');e.code='tap-again';throw e}
    const{auth,au}=fb;const p=new auth.GoogleAuthProvider();p.setCustomParameters?.({prompt:'select_account'});
    let cred;
    try{cred=await auth.signInWithPopup(au,p)}
    catch(e){if(/popup-blocked/.test(e?.code||'')){const t=new Error('TAP_AGAIN');t.code='tap-again';throw t}throw e}
    user=cred.user;await afterSignIn();return user;
  }
  async function afterSignIn(){
    const{fs,db}=fb,u=user;
    const ref=fs.doc(db,'users',u.uid),snap=await fs.getDoc(ref);
    const info={name:u.displayName||'',email:u.email||'',photo:u.photoURL||'',lastSeen:Date.now()};
    if(!snap.exists())info.created=Date.now();
    await fs.setDoc(ref,info,{merge:true});
    localStorage.setItem('closet-uid',u.uid);
    if(!snap.exists())localStorage.setItem('closet-new-'+u.uid,'1');
  }
  // already signed in on this site (e.g. after a redirect sign-in, or the device lost its note of it)
  async function adopt(){
    await init();if(!user)return null;
    await afterSignIn();return user;
  }
  async function signOut(){
    await init();
    if(pendingList().length)await flush().catch(()=>{});
    await fb.auth.signOut(fb.au);
    localStorage.removeItem('closet-uid');
    return uid0;
  }

  /* ---------- pending queue (survives closing the app while offline) ---------- */
  const PK=()=>'closet-pending-'+uid0;
  const pendingList=()=>{try{return JSON.parse(localStorage.getItem(PK())||'[]')}catch{return[]}};
  const setPending=l=>localStorage.setItem(PK(),JSON.stringify(l));
  function mark(op,store,key){const l=pendingList().filter(p=>!(p.s===store&&p.k===key));l.push({op,s:store,k:key});setPending(l)}
  function unmark(store,key,op){setPending(pendingList().filter(p=>!(p.s===store&&p.k===key&&p.op===op)))}

  let LOCAL=null; // {get(store,key)} supplied by the app, reads IndexedDB without syncing
  let flushing=null;
  function put(store,key,val){if(!uid0||!CONFIG)return;mark('put',store,key);kick()}
  function del(store,key){if(!uid0||!CONFIG)return;mark('del',store,key);kick()}
  let kt;function kick(){clearTimeout(kt);kt=setTimeout(()=>flush().catch(()=>{}),400)}
  function flush(){
    return flushing||=(async()=>{
      try{
        await init();if(!user||user.uid!==uid0||!LOCAL)return;
        let err=null;
        for(const p of pendingList()){
          // one failing doc must not hold back everything queued after it
          try{
            const ref=fb.fs.doc(fb.db,'users',uid0,p.s,String(p.k));
            if(p.op==='del')await fb.fs.deleteDoc(ref);
            else{const v=await LOCAL.get(p.s,p.k);if(v===undefined){unmark(p.s,p.k,p.op);continue}await fb.fs.setDoc(ref,await encode(p.s,p.k,v))}
            unmark(p.s,p.k,p.op);
          }catch(e){err=e;if(/unavailable|offline|network|unauthenticated|permission/i.test(String(e?.code||e?.message)))break}
        }
        if(err)throw err;
      }finally{flushing=null}
    })();
  }

  /* ---------- encoding ---------- */
  const b64=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.onerror=()=>rej(r.error);r.readAsDataURL(b)});
  const unb64=(d,t)=>{const s=atob(d),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return new Blob([a],{type:t||'image/jpeg'})};
  async function shrink(blob){
    const png=/png/.test(blob.type);
    const bmp=await createImageBitmap(blob);let w=bmp.width,h=bmp.height,out=blob;
    for(let i=0;i<8;i++){
      const k=Math.min(1,(i?.8**i:1)*1600/Math.max(w,h));
      const c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);
      c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
      out=await new Promise(r=>c.toBlob(r,png?'image/png':'image/jpeg',.85));
      if(out.size*1.37<MAX)break;
    }
    return out;
  }
  async function encode(store,key,v){
    if(store==='blobs'){let b=v;if(b.size*1.37>=MAX)b=await shrink(b);return{type:b.type||'image/jpeg',data:await b64(b),at:Date.now()}}
    let json=JSON.stringify(v);
    // saved searches can grow past the doc limit: keep the newest ones in the cloud copy
    if(json.length>=MAX&&v&&typeof v==='object'&&!Array.isArray(v)){const o={...v},ks=Object.keys(o);while(json.length>=MAX&&ks.length){delete o[ks.shift()];json=JSON.stringify(o)}}
    else if(json.length>=MAX&&Array.isArray(v)){let a=v.slice();while(json.length>=MAX&&a.length>1){a=a.slice(0,-1);json=JSON.stringify(a)}}
    return{json,at:Date.now()};
  }
  const decode=(store,d)=>store==='blobs'?unb64(d.data,d.type):JSON.parse(d.json);

  /* ---------- pull: make this device match the account ---------- */
  // local: {get(store,key),put(store,key,v),del(store,key),keys(store)}
  async function pull(local,onProgress){
    await init();if(!user||user.uid!==uid0)return false;
    const pend=new Set(pendingList().map(p=>p.s+'/'+p.k));
    const seen=new Set(),docIds=new Set();
    for(const store of['items','boards','wear','kv']){
      const snap=await fb.fs.getDocs(fb.fs.collection(fb.db,'users',uid0,store));
      const remote=new Set();
      for(const d of snap.docs){
        remote.add(d.id);docIds.add(d.id);if(pend.has(store+'/'+d.id))continue;
        let v=decode(store,d.data());
        const cur=await local.get(store,d.id);
        // the Gemini key follows the account: the cloud copy wins, a key only on this device is uploaded
        if(store==='kv'&&d.id==='settings'){if(!v.key&&cur?.key){v={...v,key:cur.key};mark('put',store,d.id)}}
        // never lose what is on this device: lists and maps are merged with the cloud copy
        else if(store==='kv'&&cur!==undefined){const m=merge(cur,v);if(m.changed){v=m.v;mark('put',store,d.id)}}
        await local.put(store,d.id,v);collect(v,seen);
      }
      // docs that exist only on this device are uploaded, never deleted
      for(const k of await local.keys(store)){
        if(remote.has(String(k))||pend.has(store+'/'+k))continue;
        mark('put',store,k);
      }
    }
    // fetch only the pictures this device does not have yet
    const have=new Set((await local.keys('blobs')).map(String));
    // ids not found in the cloud are retried after a while (another device may still be uploading them)
    const MK='closet-noblob2-'+uid0;let miss;try{miss=JSON.parse(localStorage.getItem(MK)||'{}')}catch{miss={}}
    const now=Date.now(),fresh=id=>miss[id]&&now-miss[id]<30*60000;
    const need=[...seen].filter(id=>!have.has(id)&&!docIds.has(id)&&!fresh(id));
    queued={need,miss,MK};
    return true;
  }
  // one download per picture at a time, shared by the background queue and the screen
  const inflight=new Map();
  function fetchBlob(id){
    if(!inflight.has(id))inflight.set(id,(async()=>{try{const s=await fb.fs.getDoc(fb.fs.doc(fb.db,'users',uid0,'blobs',String(id)));if(!s.exists())return null;const b=decode('blobs',s.data());await LOCAL?.put?.('blobs',id,b);return b}finally{setTimeout(()=>inflight.delete(id),60000)}})());
    return inflight.get(id);
  }
  // the pictures found by pull(), downloaded in the background, several at once
  let queued=null;
  async function pullBlobs(local,onProgress,parallel=8){
    if(!queued)return 0;const{need,miss,MK}=queued;queued=null;
    let n=0,i=0;const now=Date.now();
    const worker=async()=>{while(i<need.length){const id=need[i++];
      try{if(await local.get('blobs',id)){n++;continue}const b=await fetchBlob(id);if(b)delete miss[id];else miss[id]=now}catch{}
      onProgress?.(++n,need.length)}};
    await Promise.all(Array.from({length:Math.min(parallel,need.length)},worker));
    localStorage.setItem(MK,JSON.stringify(Object.fromEntries(Object.entries(miss).slice(-3000))));
    return need.length;
  }
  // every picture in the account that this device doesn't have (for recovering lost photos)
  async function pullAllBlobs(local){
    if(!CONFIG||!uid0)return 0;await init();if(!user||user.uid!==uid0)return 0;
    const have=new Set((await local.keys('blobs')).map(String));let n=0;
    const snap=await fb.fs.getDocs(fb.fs.collection(fb.db,'users',uid0,'blobs'));
    for(const d of snap.docs)if(!have.has(d.id)){try{await local.put('blobs',d.id,decode('blobs',d.data()));n++}catch{}}
    return n;
  }
  // delete every document of this account, then the sign-in itself
  async function deleteAccount(){
    if(!CONFIG||!uid0)return false;await init();if(!user||user.uid!==uid0)throw new Error('NOT_SIGNED_IN');
    for(const store of['items','boards','wear','kv','blobs']){
      const snap=await fb.fs.getDocs(fb.fs.collection(fb.db,'users',uid0,store));
      for(const d of snap.docs)await fb.fs.deleteDoc(fb.fs.doc(fb.db,'users',uid0,store,d.id));
    }
    await fb.fs.deleteDoc(fb.fs.doc(fb.db,'users',uid0));
    setPending([]);
    try{await fb.au.currentUser?.delete?.()}catch{}  // may need a recent sign-in; the data is already gone
    try{await fb.auth.signOut(fb.au)}catch{}
    localStorage.removeItem('closet-uid');
    return true;
  }
  // one picture on demand (when the screen shows an image this device doesn't have)
  async function getBlob(id){
    if(!CONFIG||!uid0)return null;
    try{await init();if(!user||user.uid!==uid0)return null;return await fetchBlob(id)}catch{return null}
  }
  function merge(loc,rem){
    if(Array.isArray(loc)&&Array.isArray(rem)){
      const key=x=>x&&typeof x==='object'?(x.id||x.img||JSON.stringify(x)):JSON.stringify(x);
      const ks=new Set(rem.map(key));const extra=loc.filter(x=>!ks.has(key(x)));
      if(!extra.length)return{v:rem,changed:false};
      const all=[...rem,...extra];if(all.every(x=>x&&x.at))all.sort((a,b)=>b.at-a.at);
      return{v:all,changed:true};
    }
    if(loc&&rem&&typeof loc==='object'&&typeof rem==='object'&&!Array.isArray(loc)&&!Array.isArray(rem)&&!('name' in rem)&&!('style' in rem)){
      const extra=Object.keys(loc).filter(k=>!(k in rem));
      return extra.length?{v:{...rem,...Object.fromEntries(extra.map(k=>[k,loc[k]]))},changed:true}:{v:rem,changed:false};
    }
    return{v:rem,changed:false};
  }
  const ID=/^[0-9a-z]{8,16}$/;
  function collect(v,out){if(typeof v==='string'){if(ID.test(v))out.add(v)}else if(Array.isArray(v))v.forEach(x=>collect(x,out));else if(v&&typeof v==='object')Object.values(v).forEach(x=>collect(x,out))}

  // upload everything on this device (first sign-in with an existing closet)
  async function uploadAll(local){
    for(const store of['items','boards','wear','kv','blobs'])for(const k of await local.keys(store))mark('put',store,k);
    await flush();
  }

  return{
    enabled:!!CONFIG,uid:uid0,
    dbName:()=>uid0?'my-closet-'+uid0:'my-closet',
    init,signIn,adopt,signOut,credits,ai,flush,pull,uploadAll,put,del,getBlob,pullAllBlobs,pullBlobs,deleteAccount,
    setLocal:l=>{LOCAL=l},
    user:()=>user,
    pending:()=>pendingList().length,
    isNew:()=>uid0&&localStorage.getItem('closet-new-'+uid0)==='1',
    clearNew:()=>localStorage.removeItem('closet-new-'+uid0),
  };
})();
