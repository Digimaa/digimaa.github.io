// DigiMaa v1.3.5: On-device Loved-One Recorded Voice store (IndexedDB + in-memory preload cache, zero cloud)
// Stores short audio clips locally for greetings, encouragements, completion messages, and individual routine steps.
(function(){
 const DB_NAME='digimaa_voice_clips',STORE='clips',DB_VER=1;
 let _dbp=null,_audio=null,_stopResolve=null,_playGen=0,_playingId=null;
 const _cache=new Map(); // id -> { url, durationMs }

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

 function dropCache(id){
  const k=String(id);
  const prev=_cache.get(k);
  if(prev&&prev.url){try{URL.revokeObjectURL(prev.url)}catch(e){}}
  _cache.delete(k);
 }

 function putCache(id,blob,durationMs){
  const k=String(id);
  dropCache(k);
  if(!blob)return null;
  try{
   const url=URL.createObjectURL(blob);
   const entry={url,durationMs:Math.max(0,Math.round(durationMs||0))};
   _cache.set(k,entry);
   return entry;
  }catch(e){return null}
 }


 // v1.3.7 (#13): Automatic leading & trailing silence trimming for Family Voice recordings.
 // Scans RMS in 10ms frames from both ends, keeps ~50ms lead-in + ~80ms tail with 10ms fade-in/out, encodes mono WAV.
 function trimSilencePcm(samples,sampleRate,opts){
  opts=opts||{};
  if(!samples||!samples.length||!sampleRate)return null;
  const threshold=opts.threshold!=null?opts.threshold:0.018;
  const frameLen=Math.max(1,Math.floor(sampleRate*0.01)); // 10ms frames
  const nFrames=Math.floor(samples.length/frameLen);
  if(nFrames<2)return null;
  let firstActive=-1,lastActive=-1;
  for(let f=0;f<nFrames;f++){
   let sumSq=0;const start=f*frameLen,end=Math.min(samples.length,start+frameLen);
   for(let j=start;j<end;j++){const v=samples[j];sumSq+=v*v}
   const rms=Math.sqrt(sumSq/(end-start));
   if(rms>=threshold){if(firstActive===-1)firstActive=f;lastActive=f}
  }
  if(firstActive===-1)return null; // completely silent -> keep original
  const leadPad=Math.floor(sampleRate*(opts.leadMs!=null?opts.leadMs:50)/1000);
  const tailPad=Math.floor(sampleRate*(opts.tailMs!=null?opts.tailMs:80)/1000);
  const startIdx=Math.max(0,firstActive*frameLen-leadPad);
  const endIdx=Math.min(samples.length,(lastActive+1)*frameLen+tailPad);
  const outLen=endIdx-startIdx;
  if(outLen<Math.floor(sampleRate*0.12))return null; // too short after trim -> keep original
  const out=new Float32Array(outLen);
  const fadeN=Math.min(Math.floor(sampleRate*0.01),Math.floor(outLen/4));
  for(let k=0;k<outLen;k++){
   let env=1;
   if(k<fadeN)env=k/fadeN;
   else if(k>outLen-fadeN)env=(outLen-k)/fadeN;
   out[k]=Math.max(-1,Math.min(1,samples[startIdx+k]*env));
  }
  return {samples:out,sampleRate,durationMs:Math.max(100,Math.round(outLen*1000/sampleRate)),trimmedStartMs:Math.round(startIdx*1000/sampleRate),trimmedEndMs:Math.round((samples.length-endIdx)*1000/sampleRate)};
 }
 function encodeMonoWav(samples,sampleRate){
  const n=samples.length,buf=new ArrayBuffer(44+n*2),v=new DataView(buf);
  const ws=(o,s)=>{for(let j=0;j<s.length;j++)v.setUint8(o+j,s.charCodeAt(j))};
  ws(0,'RIFF');v.setUint32(4,36+n*2,true);ws(8,'WAVE');ws(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,sampleRate,true);v.setUint32(28,sampleRate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);ws(36,'data');v.setUint32(40,n*2,true);
  for(let k=0;k<n;k++){const s=Math.max(-1,Math.min(1,samples[k]));v.setInt16(44+k*2,s<0?s*0x8000:s*0x7FFF,true)}
  return new Blob([buf],{type:'audio/wav'});
 }
 async function trimSilenceBlob(blob,fallbackDurationMs){
  if(!blob||typeof blob.arrayBuffer!=='function')return {blob,durationMs:fallbackDurationMs,trimmed:false};
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return {blob,durationMs:fallbackDurationMs,trimmed:false};
  let ctx=null;
  try{
   const ab=await blob.arrayBuffer();
   ctx=new AC();
   const audioBuf=await ctx.decodeAudioData(ab.slice(0));
   const nCh=audioBuf.numberOfChannels,len=audioBuf.length,sr=audioBuf.sampleRate;
   const mono=new Float32Array(len);
   if(nCh===1){mono.set(audioBuf.getChannelData(0))}
   else{
    for(let ch=0;ch<nCh;ch++){const d=audioBuf.getChannelData(ch);for(let k=0;k<len;k++)mono[k]+=d[k]/nCh}
   }
   const res=trimSilencePcm(mono,sr);
   if(!res)return {blob,durationMs:fallbackDurationMs,trimmed:false};
   const wav=encodeMonoWav(res.samples,sr);
   return {blob:wav,durationMs:res.durationMs,trimmed:true,trimmedStartMs:res.trimmedStartMs,trimmedEndMs:res.trimmedEndMs};
  }catch(e){
   return {blob,durationMs:fallbackDurationMs,trimmed:false};
  }finally{
   if(ctx){try{await ctx.close()}catch(e){}}
  }
 }

 const VoiceClips={
  trimSilencePcm,
  encodeMonoWav,
  trimSilenceBlob,
  supported(){
   return !!(window.indexedDB&&typeof MediaRecorder!=='undefined'&&navigator.mediaDevices&&navigator.mediaDevices.getUserMedia);
  },
  async save(id,blob,durationMs){
   if(!id||!blob)return false;
   const rec={id:String(id),blob,mime:(blob&&blob.type)||'audio/webm',durationMs:Math.max(0,Math.round(durationMs||0)),updatedAt:Date.now()};
   await tx('readwrite',st=>st.put(rec));
   putCache(rec.id,blob,rec.durationMs);
   return true;
  },
  async get(id){
   if(!id)return null;
   try{return (await tx('readonly',st=>st.get(String(id))))||null}catch(e){return null}
  },
  hasCached(id){
   return !!id&&_cache.has(String(id));
  },
  async has(id){
   if(!id)return false;
   if(_cache.has(String(id)))return true;
   const r=await this.get(id);
   if(r&&r.blob){putCache(id,r.blob,r.durationMs);return true}
   return false;
  },
  async preload(ids){
   if(!Array.isArray(ids)||!ids.length)return;
   const need=ids.filter(Boolean).map(String).filter(k=>!_cache.has(k));
   if(!need.length)return;
   try{
    const db=await openDB();
    await new Promise((res)=>{
     const t=db.transaction(STORE,'readonly');
     const st=t.objectStore(STORE);
     need.forEach(k=>{
      try{
       const req=st.get(k);
       req.onsuccess=()=>{const r=req.result;if(r&&r.blob)putCache(k,r.blob,r.durationMs)};
      }catch(e){}
     });
     t.oncomplete=()=>res();
     t.onerror=()=>res();
     t.onabort=()=>res();
    });
   }catch(e){}
  },
  async listIds(){
   try{return (await tx('readonly',st=>st.getAllKeys())).map(String)}catch(e){return []}
  },
  async del(id){
   if(!id)return;
   dropCache(id);
   try{await tx('readwrite',st=>st.delete(String(id)))}catch(e){}
  },
  async deleteByPrefix(prefix){
   if(!prefix)return;
   try{
    const ids=await this.listIds();
    const drop=ids.filter(k=>k.startsWith(prefix));
    drop.forEach(k=>dropCache(k));
    if(!drop.length)return;
    await tx('readwrite',st=>{drop.forEach(k=>st.delete(k))});
   }catch(e){}
  },
  async clearAll(){
   for(const k of [..._cache.keys()])dropCache(k);
   try{await tx('readwrite',st=>st.clear())}catch(e){}
  },
  isPlaying(id){
   if(!_audio)return false;
   return id?_playingId===String(id):true;
  },
  stop(){
   _playGen++;
   _playingId=null;
   if(_audio){try{_audio.pause();_audio.currentTime=0}catch(e){}_audio=null}
   if(_stopResolve){const r=_stopResolve;_stopResolve=null;r(false)}
  },
  async playBlob(blob,durationMs){
   this.stop();
   if(!blob)return false;
   const myGen=_playGen;
   let url='';
   try{url=URL.createObjectURL(blob)}catch(e){return false}
   return this._playUrl(url,durationMs||15000,myGen,true,'__preview__');
  },
  async play(id){
   this.stop();
   if(!id)return false;
   const k=String(id);
   const myGen=_playGen;
   let entry=_cache.get(k);
   if(!entry){
    const rec=await this.get(k);
    if(myGen!==_playGen)return false;
    if(!rec||!rec.blob)return false;
    entry=putCache(k,rec.blob,rec.durationMs);
    if(!entry)return false;
   }
   if(myGen!==_playGen)return false;
   return this._playUrl(entry.url,entry.durationMs,myGen,false,k);
  },
  _playUrl(url,durationMs,myGen,revokeAfter,id){
   return new Promise(res=>{
    if(myGen!==_playGen){if(revokeAfter){try{URL.revokeObjectURL(url)}catch(e){}}return res(false)}
    let done=false;
    const finish=ok=>{
     if(done)return;done=true;
     clearTimeout(timer);
     if(_audio===a){_audio=null;_playingId=null}
     if(_stopResolve===cancel)_stopResolve=null;
     try{a.pause();a.currentTime=0}catch(e){}
     if(revokeAfter){try{URL.revokeObjectURL(url)}catch(e){}}
     res(ok);
    };
    const cancel=()=>finish(false);
    const a=new Audio(url);
    a.preload='auto';
    _audio=a;_playingId=id;_stopResolve=cancel;
    const maxWait=Math.min(20000,Math.max(4000,(durationMs||15000)+2500));
    const timer=setTimeout(()=>finish(true),maxWait);
    a.onended=()=>finish(true);
    a.onerror=()=>finish(false);
    try{
     const p=a.play();
     if(p&&typeof p.catch==='function')p.catch(()=>finish(false));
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
     if(window.Speech&&typeof window.Speech.pauseListening==='function'){
      try{await window.Speech.pauseListening()}catch(e){}
     }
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
      mr.onstop=async()=>{
       const dur=startedAt?Math.max(100,Date.now()-startedAt):0;
       const type=mime||(chunks[0]&&chunks[0].type)||'audio/webm';
       cleanup();
       if(cancelled||!chunks.length)return res(null);
       const rawBlob=new Blob(chunks,{type});
       const out=await trimSilenceBlob(rawBlob,dur);
       res({blob:out.blob,durationMs:out.durationMs||dur,trimmed:!!out.trimmed});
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
       try{
        mime='';
        mr=new MediaRecorder(stream);
        mr.ondataavailable=ev=>{if(ev&&ev.data&&ev.data.size>0)chunks.push(ev.data)};
        mr.onerror=()=>{cleanup();res({error:'failed'})};
        mr.onstop=async()=>{
         const dur=startedAt?Math.max(100,Date.now()-startedAt):0;
         const type=(chunks[0]&&chunks[0].type)||'audio/webm';
         cleanup();
         if(cancelled||!chunks.length)return res(null);
         const rawBlob=new Blob(chunks,{type});
         const out=await trimSilenceBlob(rawBlob,dur);
         res({blob:out.blob,durationMs:out.durationMs||dur,trimmed:!!out.trimmed});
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
