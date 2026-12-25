// Speech layer: native Capacitor plugins when running as an app, Web Speech API in the browser.
const Cap=window.Capacitor,NATIVE=!!(Cap&&Cap.isNativePlatform&&Cap.isNativePlatform());
const NP=n=>NATIVE&&Cap.Plugins&&Cap.Plugins[n];
const Speech={lang:'en-US',onHeard:null,onListenReady:null,_rec:null,_on:false,_say:0,_speaking:false,_ttsActive:false,_gen:0,_cooldownUntil:0,_lastText:'',_cueNeeded:false,_cueFallbackT:null,_readyWatchT:null,_readyReceived:false,_startToken:0,_preReadyRetries:0,
 // o (optional): {voice, pitch, rate, noCue}.
 async speak(text,o){const id=++this._say;o=o||{};
  // v1.3.5 (#10): always stop any playing Family Voice clip immediately so audio can never overlap
  if(window.VoiceClips){try{window.VoiceClips.stop()}catch(e){}}
  this._speaking=true;this._lastText=String(text||'');clearTimeout(this._pt);clearTimeout(this._cueFallbackT);clearTimeout(this._readyWatchT);this._lastPartial=null;this._negSeenAt=0;this._consumed='';this._cueNeeded=false;this._readyReceived=false;
  if(NP('SpeechRecognition')&&(this._listening||this._starting)){try{await this._stopNative(NP('SpeechRecognition'))}catch(e){}}
  else if(!NATIVE&&this._rec&&this._on){try{this._rec.abort()}catch(e){}await this._sleep(80);if(id!==this._say)return}
  const cap=ms=>new Promise(res=>{setTimeout(res,ms)});
  try{
   if(NP('TextToSpeech')){
    // v1.3.5 (#1/#11): only stop TTS if a previous TTS utterance was active (avoids unnecessary 800ms IPC stall)
    if(this._ttsActive){try{await Promise.race([NP('TextToSpeech').stop(),cap(350)])}catch(e){}}
    if(id!==this._say)return;
    this._ttsActive=true;
    const a={text,lang:this.lang,rate:o.rate||.9};if(o.pitch)a.pitch=Math.max(.5,Math.min(2,o.pitch));
    try{await Promise.race([NP('TextToSpeech').speak(a),cap(Math.min(20000,Math.max(8000,3000+String(text).length*90)))])}catch(e){}
    finally{this._ttsActive=false}
    return}
   if(!window.speechSynthesis)return;
   if(speechSynthesis.speaking||speechSynthesis.pending){speechSynthesis.cancel();await new Promise(r=>setTimeout(r,80));if(id!==this._say)return}
   await new Promise(res=>{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=this.lang;u.rate=o.rate||.9;if(o.pitch)u.pitch=Math.max(.1,Math.min(2,o.pitch));
    const v=o.voice||speechSynthesis.getVoices().find(v=>v.lang&&v.lang.replace('_','-').toLowerCase().startsWith(this.lang.slice(0,2).toLowerCase()));if(v)u.voice=v;
    window._u=u;let f=false;const fin=()=>{if(!f&&id===this._say){f=true;res()}};u.onend=fin;u.onerror=fin;
    setTimeout(fin,Math.min(15000,2500+String(text).length*75));
    try{speechSynthesis.speak(u)}catch(e){fin()}});
  }finally{
   // v1.3.7 (DM-083): 110ms post-TTS settle gives Android TTS time to release audio focus cleanly before SpeechRecognizer starts
   if(id===this._say){this._speaking=false;this._cooldownUntil=Date.now()+110;this._cueNeeded=!o.noCue;this._preReadyRetries=0}}},
 stopSpeaking(){this._say++;this._speaking=false;this._cueNeeded=false;clearTimeout(this._cueFallbackT);clearTimeout(this._readyWatchT);if(window.VoiceClips){try{window.VoiceClips.stop()}catch(e){}}if(NP('TextToSpeech')){this._ttsActive=false;try{NP('TextToSpeech').stop().catch(()=>{})}catch(e){}}else if(window.speechSynthesis)speechSynthesis.cancel()},
 // v1.3.5 (#10/#11): play an on-device loved-one voice clip (fast preloaded cache, zero overlap)
 async playClipOrSpeak(clipId,fallbackText,o){
  if(!clipId||!window.VoiceClips)return this.speak(fallbackText,o);
  const has=window.VoiceClips.hasCached(clipId)||await window.VoiceClips.has(clipId);
  if(!has)return this.speak(fallbackText,o);
  const id=++this._say;o=o||{};
  if(window.VoiceClips){try{window.VoiceClips.stop()}catch(e){}}
  if(NP('TextToSpeech')&&this._ttsActive){this._ttsActive=false;try{NP('TextToSpeech').stop().catch(()=>{})}catch(e){}}
  else if(!NATIVE&&window.speechSynthesis&&(speechSynthesis.speaking||speechSynthesis.pending))speechSynthesis.cancel();
  this._speaking=true;this._lastText=String(fallbackText||'');clearTimeout(this._pt);clearTimeout(this._cueFallbackT);clearTimeout(this._readyWatchT);this._lastPartial=null;this._negSeenAt=0;this._consumed='';this._cueNeeded=false;this._readyReceived=false;
  if(NP('SpeechRecognition')&&(this._listening||this._starting)){try{await this._stopNative(NP('SpeechRecognition'))}catch(e){}}
  let played=false;
  try{
   if(id!==this._say)return;
   played=await window.VoiceClips.play(clipId);
  }catch(e){played=false}
  finally{
   if(id===this._say){this._speaking=false;this._cooldownUntil=Date.now()+110;this._cueNeeded=!o.noCue;this._preReadyRetries=0}
  }
  if(!played&&id===this._say)return this.speak(fallbackText,o);
 },
 async ready(){const w=ms=>new Promise(r=>setTimeout(r,ms));
  if(NATIVE){await w(this._warm?120:400);this._warm=true;return}
  if(window.speechSynthesis&&!speechSynthesis.getVoices().length)await new Promise(r=>{let d=false;const f=()=>{if(!d){d=true;r()}};
   try{speechSynthesis.addEventListener('voiceschanged',f,{once:true})}catch(e){}setTimeout(f,1000)});
  await w(this._warm?80:200);this._warm=true},
 unlock(){try{if(!NATIVE&&window.speechSynthesis){const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}}catch(e){}},
 async micAvailable(){
  if(NP('SpeechRecognition')){const p=NP('SpeechRecognition');try{const a=await p.available();if(!a.available)return false;let s=await p.checkPermissions();
    if(s.speechRecognition!=='granted')s=await p.requestPermissions();return s.speechRecognition==='granted'}catch(e){return false}}
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return false;
  // v1.3.5 (#3): NEVER call getUserMedia({audio:true}) on Web/Android Chrome PWA — opening WebRTC mic forces Android into
  // MODE_IN_COMMUNICATION / SCO low-bitrate voice-call audio, causing heavy crackling during TTS & chimes!
  try{
   if(navigator.permissions&&typeof navigator.permissions.query==='function'){
    const perm=await navigator.permissions.query({name:'microphone'});
    if(perm&&perm.state==='denied')return false;
   }
  }catch(e){}
  const r=new SR();r.lang=this.lang;r.continuous=!/iPad|iPhone|iPod/.test(navigator.userAgent);r.interimResults=false;
  r.onstart=()=>{if(this._on&&!this._speaking)this._fireListenCue({nativeCuePlayed:false})};
  r.onresult=e=>{if(!this._on||this._speaking||Date.now()<this._cooldownUntil)return;const g=this._gen;const t=e.results[e.results.length-1][0].transcript;this.onHeard&&this.onHeard(t,g)};
  r.onend=()=>{if(this._on&&!this._speaking)setTimeout(()=>{try{this._on&&!this._speaking&&r.start()}catch(e){}},180)};
  r.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed')this._on=false};
  this._rec=r;return true},
  _fireListenCue(info){
   if(!this._cueNeeded)return;
   this._cueNeeded=false;
   clearTimeout(this._cueFallbackT);
   clearTimeout(this._readyWatchT);
   if(typeof this.onListenReady==='function'){
    try{this.onListenReady(info||{nativeCuePlayed:false})}catch(e){}
   }
  },
  // ---- native (app) listening: serialized restarts + strict echo/stale-session gating (v1.2.16 -> v1.3.7) ----
  _consumed:'',
  _q:Promise.resolve(),_want:false,_listening:false,_starting:false,_fails:0,_silenceFails:0,_rt:null,_dictating:false,_lastPartial:null,_negSeenAt:0,_stoppedDuringStart:false,
  _sleep(ms){return new Promise(r=>setTimeout(r,ms))},
  _chain(fn){const run=this._q.then(fn,fn);this._q=run.catch(()=>{});return run},
  _tm(pr,ms,v){return Promise.race([Promise.resolve(pr).catch(()=>v),new Promise(r=>setTimeout(()=>r(v),ms))])},
  async _isListening(p){try{const s=await this._tm(p.isListening(),600,null);return !!(s&&s.listening)}catch(e){return false}},
  async _stopNative(p){clearTimeout(this._readyWatchT);clearTimeout(this._cueFallbackT);
   try{await this._tm(p.stop(),800,null)}catch(e){}
   for(let k=0;k<6&&await this._isListening(p);k++)await this._sleep(35);
   this._listening=false;this._readyReceived=false},
  _later(ms){clearTimeout(this._rt);this._rt=setTimeout(()=>{this._rt=null;if(this._want&&!this._dictating&&!this._speaking)this.listen()},ms)},
  _backoff(){this._fails=Math.min(this._fails+1,5);return Math.min(3000,300*Math.pow(2,this._fails-1))},
  _silenceBackoff(){this._silenceFails=Math.min(this._silenceFails+1,4);return 180},
  _words(s){return String(s||'').trim().split(/\s+/).filter(Boolean)},
  _normW(w){return w.toLowerCase().replace(/[’‘´]/g,"'").replace(/[^a-z0-9'\u00c0-\u024f\u0400-\u04ff\u0600-\u06ff\u0900-\u0d7f\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/g,'')},
  _delta(full,prev){
   const fw=this._words(full),pw=this._words(prev);
   if(!pw.length)return fw.join(' ');
   let k=0;while(k<pw.length&&k<fw.length&&this._normW(fw[k])===this._normW(pw[k]))k++;
   if(k<pw.length&&fw.length>pw.length&&k>=Math.max(1,pw.length-2))k=pw.length;
   return fw.slice(k).join(' ').trim()},
  _flushPartial(){const lp=this._lastPartial;this._lastPartial=null;clearTimeout(this._pt);
   if(!lp||lp.g!==this._gen||!this._want||!this._on||this._speaking||this._dictating||Date.now()<this._cooldownUntil)return;
   if(Date.now()-lp.at>1500)return;
   this._consumed='';
   this.onHeard&&this.onHeard(lp.delta!=null?lp.delta:lp.m,lp.g)},
  _wire(p){if(this._l)return;this._l=true;
   p.addListener('partialResults',d=>{
    if(!this._want||!this._on||this._speaking||this._dictating||Date.now()<this._cooldownUntil)return;
    const m=d.matches&&d.matches[0];if(!m||!/\S/.test(m))return;
    const g=this._gen;this._fails=0;this._silenceFails=0;
    const delta=this._delta(m,this._consumed);
    if(!delta){if(d.final===true){clearTimeout(this._pt);this._lastPartial=null;this._consumed=''}return}
    clearTimeout(this._pt);
    try{const neg=window.hasNegation?window.hasNegation(delta):/\b(not|no|nope|nah|never|don't|dont|haven't|havent|isn't|isnt|ain't|aint|wait|almost|knot|naught)\b/i.test(delta);if(neg)this._negSeenAt=Date.now()}catch(e){}
    if(d.final===true){this._lastPartial=null;this._consumed='';this.onHeard&&this.onHeard(delta,g);return}
    this._lastPartial={m,delta,g,at:Date.now()};
    this._pt=setTimeout(()=>{
     if(g!==this._gen||!this._want||!this._on||this._speaking||this._dictating||Date.now()<this._cooldownUntil)return;
     this._consumed=m;this._lastPartial=null;
     this.onHeard&&this.onHeard(delta,g)},850)});
   p.addListener('listeningState',d=>{
    // v1.3.7 (DM-083): fire icon + cue synchronously when Android onReadyForSpeech ('ready') or iOS ('started') opens the mic
    if(d.status==='ready'){this._listening=true;this._readyReceived=true;this._preReadyRetries=0;clearTimeout(this._readyWatchT);if(this._want&&!this._speaking)this._fireListenCue({nativeCuePlayed:!!d.nativeCuePlayed});return}
    if(d.status==='started'){this._listening=true;this._readyReceived=true;this._preReadyRetries=0;clearTimeout(this._readyWatchT);if(this._want&&!this._speaking)this._fireListenCue({nativeCuePlayed:!!d.nativeCuePlayed});return}
    if(d.status==='stopped'){this._listening=false;this._readyReceived=false;clearTimeout(this._readyWatchT);
     if(this._starting)this._stoppedDuringStart=true;
     if(this._lastPartial)this._flushPartial();
     this._consumed='';
     if(this._want&&!this._dictating&&!this._speaking){
      const err=String(d.error||'');
      const isSilence=/no speech|no match|timeout/i.test(err);
      this._later(isSilence?this._silenceBackoff():220)}}})},
  async _startNative(myGen){
   const p=NP('SpeechRecognition');if(!p||!this._want||this._dictating||this._speaking||myGen!==this._gen)return;
   this._wire(p);
   if(this._starting||this._listening)return;
   const cool=this._cooldownUntil-Date.now();
   if(cool>0)await this._sleep(cool);
   if(!this._want||this._dictating||this._speaking||myGen!==this._gen)return;
   this._starting=true;this._stoppedDuringStart=false;this._readyReceived=false;this._consumed='';
   const tok=++this._startToken;
   const isAndroid=!!(Cap&&Cap.getPlatform&&Cap.getPlatform()==='android');
   const wantCue=!!this._cueNeeded;
   try{
    await p.start({language:this.lang,partialResults:true,popup:false,maxResults:1,playCue:isAndroid&&wantCue});
    // v1.3.7 (DM-083): never overwrite _listening=true if 'stopped' already arrived during start()!
    if(this._stoppedDuringStart||tok!==this._startToken||!this._want||this._speaking||myGen!==this._gen){
     this._listening=false;
     if(this._want&&!this._speaking&&myGen===this._gen)this._later(220);
     return;
    }
    this._listening=true;
    // Pre-ready watchdog on Android: if 'ready' never arrives within 900ms, cancel & retry up to 3x so mic never drops silently
    if(isAndroid&&!this._readyReceived){
     clearTimeout(this._readyWatchT);
     this._readyWatchT=setTimeout(()=>{
      if(tok!==this._startToken||this._readyReceived||!this._want||this._speaking||myGen!==this._gen)return;
      if(this._preReadyRetries<3){
       this._preReadyRetries++;
       const delay=this._preReadyRetries===1?200:(this._preReadyRetries===2?350:500);
       this._chain(()=>this._stopNative(p)).then(()=>{if(this._want&&!this._speaking&&myGen===this._gen)this._later(delay)});
      }
     },900);
    }
    // Safety fallback for platforms that don't emit 'ready' (e.g. iOS where start() opens mic directly)
    if(this._cueNeeded&&Cap&&Cap.getPlatform&&Cap.getPlatform()==='ios'){
     this._cueFallbackT=setTimeout(()=>{if(this._want&&!this._speaking&&myGen===this._gen)this._fireListenCue({nativeCuePlayed:false})},120);
    }
   }
   catch(e){this._listening=false;const msg=String(e&&(e.message||e)||'');
    if(/Missing permission|denied|restricted/i.test(msg)){this._want=false;return}
    if(this._want&&!this._speaking&&myGen===this._gen)this._later(this._backoff())}
   finally{this._starting=false}},
  async listen(){
   const p=NP('SpeechRecognition');
   const myGen=this._gen;
   if(p){this._want=true;this._on=true;clearTimeout(this._rt);this._rt=null;return this._chain(()=>this._startNative(myGen))}
   if(this._on)return;this._on=true;
   const cool=this._cooldownUntil-Date.now();
   if(cool>0)await this._sleep(cool);
   if(!this._on||this._speaking||myGen!==this._gen)return;
   try{this._rec&&this._rec.start()}catch(e){}},
  async pauseListening(){this._gen++;this._startToken++;this._on=false;this._silenceFails=0;this._preReadyRetries=0;this._readyReceived=false;this._lastPartial=null;this._negSeenAt=0;this._consumed='';this._cueNeeded=false;clearTimeout(this._pt);clearTimeout(this._cueFallbackT);clearTimeout(this._readyWatchT);
   const p=NP('SpeechRecognition');
   if(p){this._want=false;clearTimeout(this._rt);this._rt=null;if(!this._listening&&!this._starting)return;await this._chain(()=>this._stopNative(p));return}
   try{this._rec&&this._rec.abort()}catch(e){}},
};
Speech.dictate=async function(lang){
 if(NP('SpeechRecognition')){const p=NP('SpeechRecognition');try{let s=await p.checkPermissions();if(s.speechRecognition!=='granted')s=await p.requestPermissions();
   const wasWanted=this._want;await this.pauseListening();this._dictating=true;
   try{const r=await this._chain(async()=>{if(await this._isListening(p)){await this._stopNative(p);await this._sleep(120)}
     return p.start({language:lang,partialResults:false,popup:true,maxResults:1})});return (r&&r.matches&&r.matches[0])||''}
   finally{this._dictating=false;if(wasWanted){this._want=true;this._on=true;this._later(250)}}}catch(e){this._dictating=false;return ''}}
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return '';
 return new Promise(res=>{const r=new SR();r.lang=lang;r.interimResults=false;r.maxAlternatives=1;let t='';
  r.onresult=e=>{t=e.results[0][0].transcript};r.onend=()=>res(t);r.onerror=()=>res('');try{r.start()}catch(e){res('')}setTimeout(()=>{try{r.stop()}catch(e){}},8000)})};
window.Speech=Speech;
