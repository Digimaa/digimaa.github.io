// DigiMaa v1.3.4: On-device Loved-One Recorded Voice store (IndexedDB, zero cloud)
// Stores short audio clips locally for greetings, encouragements, and individual routine steps.
(function(){
 const DB_NAME='digimaa_voice_clips',STORE='clips',DB_VER=1;
 let _dbp=null,_audio=null,_stopResolve=null;

 function openDB(){
  if(!('indexedDB' in window))return Promise.reject(new Error('no-idb'));
  if(_dbp)return _dbp;
  _dbp=new Promise((res,rej)=>{
   const req=indexedDB.open(DB_NAME,DB_VER);
   req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE,{keyPath:'id'})};
   req.onsuccess=()=>res(req.result);
   req.onerror=()=>{_dbp=null;rej(req.error)};
  });
  return _dbp;
 }

 async function tx(mode,fn){
  const db=await openDB();
  return new Promise((res,rej)=>{
   const t=db.transaction(STORE,mode);
   const st=t.objectStore(STORE);
   let out;
   try{out=fn(st)}catch(e){return rej(e)}
   t.oncomplete=()=>res(out&&'result' in out?out.result:out);
   t.onerror=()=>rej(t.error);
   t.onabort=()=>rej(t.error||new Error('aborted'));
  });
 }

 const VoiceClips={
  supported(){
   return !!(window.indexedDB&&typeof MediaRecorder!=='undefined'&&navigator.mediaDevices&&navigator.mediaDevices.getUserMedia);
  },
  async save(id,blob,durationMs){
   if(!id||!blob)return false;
   const rec={id:String(id),blob,mime:(blob&&blob.type)||'audio/webm',durationMs:Math.max(0,Math.round(durationMs||0)),updatedAt:Date.now()};
   await tx('readwrite',st=>st.put(rec));
   return true;
  },
  async get(id){
   if(!id)return null;
   try{return (await tx('readonly',st=>st.get(String(id))))||null}catch(e){return null}
  },
  async has(id){
   const r=await this.get(id);
   return !!(r&&r.blob);
  },
  async listIds(){
   try{return (await tx('readonly',st=>st.getAllKeys())).map(String)}catch(e){return []}
  },
  async del(id){
   if(!id)return;
   try{await tx('readwrite',st=>st.delete(String(id)))}catch(e){}
  },
  async deleteByPrefix(prefix){
   if(!prefix)return;
   try{
    const ids=await this.listIds();
    const drop=ids.filter(k=>k.startsWith(prefix));
    if(!drop.length)return;
    await tx('readwrite',st=>{drop.forEach(k=>st.delete(k))});
   }catch(e){}
  },
  async clearAll(){
   try{await tx('readwrite',st=>st.clear())}catch(e){}
  },
  stop(){
   if(_audio){try{_audio.pause();_audio.currentTime=0}catch(e){}_audio=null}
   if(_stopResolve){const r=_stopResolve;_stopResolve=null;r(false)}
  },
  async play(id){
   this.stop();
   const rec=await this.get(id);
   if(!rec||!rec.blob)return false;
   let url='';
   try{url=URL.createObjectURL(rec.blob)}catch(e){return false}
   return new Promise(res=>{
    let done=false;
    const finish=ok=>{
     if(done)return;done=true;
     clearTimeout(timer);
     if(_audio===a)_audio=null;
     if(_stopResolve===cancel)_stopResolve=null;
     try{a.pause()}catch(e){}
     try{URL.revokeObjectURL(url)}catch(e){}
     res(ok);
    };
    const cancel=()=>finish(false);
    const a=new Audio(url);
    a.preload='auto';
    _audio=a;_stopResolve=cancel;
    const maxWait=Math.min(20000,Math.max(4000,(rec.durationMs||15000)+2500));
    const timer=setTimeout(()=>finish(true),maxWait);
    a.onended=()=>finish(true);
    a.onerror=()=>finish(false);
    try{
     const p=a.play();
     if(p&&typeof p.then==='function')p.catch(()=>finish(false));
    }catch(e){finish(false)}
   });
  },
  record(maxMs=15000,onTick){
   let mr=null,stream=null,cancelled=false,stopped=false,startedAt=0,tickIv=null,autoT=null;
   const cleanup=()=>{
    clearInterval(tickIv);clearTimeout(autoT);
    if(stream){try{stream.getTracks().forEach(t=>t.stop())}catch(e){}stream=null}
   };
   const stopNow=()=>{
    if(stopped)return;stopped=true;
    clearInterval(tickIv);clearTimeout(autoT);
    if(mr&&mr.state==='recording'){try{mr.stop()}catch(e){}}
   };
   const cancelNow=()=>{cancelled=true;stopNow()};
   const promise=(async()=>{
    try{
     if(!this.supported())return {error:'unsupported'};
     // v1.3.4 (#12): release native SpeechRecognizer before opening MediaRecorder mic
     if(window.Speech&&typeof window.Speech.pauseListening==='function'){
      try{await window.Speech.pauseListening()}catch(e){}
     }
     // On native Android/iOS, request runtime RECORD_AUDIO permission up front if plugin is present
     const Cap=window.Capacitor,SR=Cap&&Cap.isNativePlatform&&Cap.isNativePlatform()&&Cap.Plugins&&Cap.Plugins.SpeechRecognition;
     if(SR&&typeof SR.checkPermissions==='function'){
      try{
       let st=await SR.checkPermissions();
       if(st&&st.speechRecognition!=='granted'&&typeof SR.requestPermissions==='function'){
        st=await SR.requestPermissions();
       }
      }catch(e){}
     }
     if(cancelled)return null;
     stream=await navigator.mediaDevices.getUserMedia({audio:true});
     if(cancelled){cleanup();return null}
     const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
     const prefs=isIOS?['audio/mp4','audio/webm;codecs=opus','audio/webm']:['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus'];
     let mime='';
     if(typeof MediaRecorder.isTypeSupported==='function'){
      mime=prefs.find(m=>{try{return MediaRecorder.isTypeSupported(m)}catch(e){return false}})||'';
     }
     try{
      mr=mime?new MediaRecorder(stream,{mimeType:mime}):new MediaRecorder(stream);
     }catch(e){
      mime='';
      mr=new MediaRecorder(stream);
     }
     const chunks=[];
     return await new Promise(res=>{
      mr.ondataavailable=e=>{if(e&&e.data&&e.data.size>0)chunks.push(e.data)};
      mr.onerror=()=>{cleanup();res({error:'failed'})};
      mr.onstop=()=>{
       const dur=startedAt?Math.max(100,Date.now()-startedAt):0;
       const type=mime||(chunks[0]&&chunks[0].type)||'audio/webm';
       cleanup();
       if(cancelled||!chunks.length)return res(null);
       res({blob:new Blob(chunks,{type}),durationMs:dur});
      };
      startedAt=Date.now();
      if(typeof onTick==='function'){
       onTick(0,maxMs);
       tickIv=setInterval(()=>{onTick(Math.min(maxMs,Date.now()-startedAt),maxMs)},200);
      }
      autoT=setTimeout(stopNow,maxMs);
      try{
       mr.start();
      }catch(e){
       // Fallback if mimeType-specific MediaRecorder failed on start()
       try{
        mime='';
        mr=new MediaRecorder(stream);
        mr.ondataavailable=ev=>{if(ev&&ev.data&&ev.data.size>0)chunks.push(ev.data)};
        mr.onerror=()=>{cleanup();res({error:'failed'})};
        mr.onstop=()=>{
         const dur=startedAt?Math.max(100,Date.now()-startedAt):0;
         const type=(chunks[0]&&chunks[0].type)||'audio/webm';
         cleanup();
         if(cancelled||!chunks.length)return res(null);
         res({blob:new Blob(chunks,{type}),durationMs:dur});
        };
        mr.start();
       }catch(e2){cleanup();res({error:'failed'})}
      }
     });
    }catch(e){
     cleanup();
     const nm=String((e&&e.name)||'');
     if(/NotAllowed|Permission|Security/i.test(nm))return {error:'permission'};
     return {error:'failed'};
    }
   })();
   return {stop:stopNow,cancel:cancelNow,promise};
  }
 };

 window.VoiceClips=VoiceClips;
})();
