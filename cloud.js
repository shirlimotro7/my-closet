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
      fb={auth,fs,au,db};
      if(auth.getRedirectResult)await auth.getRedirectResult(au).catch(()=>null);
      user=await new Promise(res=>{const un=auth.onAuthStateChanged(au,u=>{un();res(u)})});
      return fb;
    })();
  }

  /* ---------- account ---------- */
  async function signIn(){
    await init();const{auth,au}=fb;const p=new auth.GoogleAuthProvider();p.setCustomParameters?.({prompt:'select_account'});
    let cred;
    try{cred=await auth.signInWithPopup(au,p)}
    catch(e){if(/popup-blocked|operation-not-supported/.test(e?.code||'')){await auth.signInWithRedirect(au,p);return null}throw e}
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
        for(const p of pendingList()){
          const ref=fb.fs.doc(fb.db,'users',uid0,p.s,String(p.k));
          if(p.op==='del')await fb.fs.deleteDoc(ref);
          else{const v=await LOCAL.get(p.s,p.k);if(v===undefined){unmark(p.s,p.k,p.op);continue}await fb.fs.setDoc(ref,await encode(p.s,p.k,v))}
          unmark(p.s,p.k,p.op);
        }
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
    if(store==='kv'&&key==='settings'){v={...v};delete v.key}
    return{json:JSON.stringify(v),at:Date.now()};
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
        if(store==='kv'&&d.id==='settings'){const cur=await local.get('kv','settings');v={...v,key:cur?.key||''}}
        await local.put(store,d.id,v);collect(v,seen);
      }
      for(const k of await local.keys(store)){
        if(remote.has(String(k))||pend.has(store+'/'+k))continue;
        if(store==='kv'&&k==='settings')continue;
        await local.del(store,k);
      }
    }
    // fetch only the pictures this device does not have yet
    const have=new Set((await local.keys('blobs')).map(String));
    const MK='closet-noblob-'+uid0;let miss;try{miss=new Set(JSON.parse(localStorage.getItem(MK)||'[]'))}catch{miss=new Set()}
    const need=[...seen].filter(id=>!have.has(id)&&!docIds.has(id)&&!miss.has(id));let n=0;
    for(const id of need){
      const s=await fb.fs.getDoc(fb.fs.doc(fb.db,'users',uid0,'blobs',id));
      if(s.exists())await local.put('blobs',id,decode('blobs',s.data()));else miss.add(id);
      onProgress?.(++n,need.length);
    }
    localStorage.setItem(MK,JSON.stringify([...miss].slice(-3000)));
    return true;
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
    init,signIn,signOut,flush,pull,uploadAll,put,del,
    setLocal:l=>{LOCAL=l},
    user:()=>user,
    pending:()=>pendingList().length,
    isNew:()=>uid0&&localStorage.getItem('closet-new-'+uid0)==='1',
    clearNew:()=>localStorage.removeItem('closet-new-'+uid0),
  };
})();
