// DigiMaa – onboarding wizard, multi-routine home, per-routine launch, runner, editor. © DigiMaa, LLC
const APP_VER='1.3.7';
// v1.2.17 (COSD-14): v1.0 is English-only. Set ENABLE_MULTI_LANG=true to bring back all 16 languages in v1.1.
// All language packs, translations, TTS/voice maps stay in the i18n*.js files untouched.
const ENABLE_MULTI_LANG=false;
const $=id=>document.getElementById(id),clone=o=>JSON.parse(JSON.stringify(o)),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const reEsc=s=>s.replace(/[.*+?^$()|[\]\\{}]/g,'\\$&');
function capFirst(s){s=String(s||'');return s?s.charAt(0).toUpperCase()+s.slice(1):s}
function isDefaultPersonName(n){const v=String(n||'').trim();if(!v)return true;if(/^person\s+\d+$/i.test(v))return true;const tpl=String(t('personDef',{n:'__N__'})||'');if(tpl&&tpl.includes('__N__')){const re=new RegExp('^'+reEsc(tpl).replace('__N__','\\d+')+'$','i');if(re.test(v))return true}return false}
function spokenKidName(id){const v=String(kidName(id)||'').trim();return isDefaultPersonName(v)?'':v}
function validatePersonName(raw){const v=String(raw||'').trim();if(!v)return{ok:true,value:''};if(!/^[\p{L}\p{M}\s'\u2019-]+$/u.test(v)||!/\p{L}/u.test(v))return{ok:false,error:'Please use only letters, spaces, hyphens, or apostrophes.'};return{ok:true,value:v.replace(/\s+/g,' ')}}
function isDuplicateRoutineName(name,kidId,excludeId){const n=String(name||'').trim().toLowerCase();if(!n)return false;return Object.values(allR()).some(r=>r&&r.id!==excludeId&&r.kid===kidId&&String(r.name||'').trim().toLowerCase()===n)}
const DUP_ROUTINE_MSG='A routine with this name already exists for this person. Please enter a different name.';
function validateCaregiverName(raw){const v=String(raw||'').trim();if(!v)return{ok:true,value:''};if(!/^[\p{L}\p{M}\s'\u2019-]+$/u.test(v)||!/\p{L}/u.test(v))return{ok:false,error:'Please use only letters, spaces, hyphens, or apostrophes.'};return{ok:true,value:v.replace(/\s+/g,' ')}}
const CAREGIVER_CODES=['+1','+91','+44','+61','+49','+33','+81','+86','+52','+971','+65','+34','+39','+55','+82','+27'];
function validateCaregiverPhone(raw,countryCode){const v=String(raw||'').trim();if(!v)return{ok:true,value:''};
 const cc=CAREGIVER_CODES.includes(countryCode)?countryCode:'+1';
 if(!/^[\d\s().-]+$/.test(v))return{ok:false,error:'Please enter a valid phone number.'};
 const digits=v.replace(/\D/g,'');
 if((cc==='+1'||cc==='+91')){
  if(digits.length!==10)return{ok:false,error:'Please enter a 10-digit phone number for '+cc+'.'};
 }else if(digits.length<7||digits.length>15){
  return{ok:false,error:'Please enter a valid phone number (7–15 digits).'};
 }
 return{ok:true,value:v}}
function validateCaregiverEmail(raw){const v=String(raw||'').trim();if(!v)return{ok:true,value:''};
 const isEmail=/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(v);
 if(isEmail)return{ok:true,value:v};
 return{ok:false,error:'Please enter a valid email address.'}}
const isInAppBrowser=()=>!NATIVE&&/FBAN|FBAV|Instagram|WhatsApp|Line\/|MicroMessenger|wv\)/i.test(navigator.userAgent||'');
const androidChromeIntent=url=>'intent://'+String(url||'').replace(/^https?:\/\//,'')+'#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent(url)+';end';
let SINGLE_RID=null,SINGLE_ROUTINE=null;
const LS={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const nav2=(navigator.language||'en').slice(0,2);
const langOK=l=>!!l&&!!I18N[l]&&(ENABLE_MULTI_LANG||l==='en'); // unknown codes or hidden languages fall back to English
let L=LS.get('lang',null)||(I18N[nav2]?nav2:'en');if(!langOK(L))L='en';const S=()=>I18N[L]||I18N.en,SL=l=>langOK(l)?I18N[l]:I18N.en;
const EMOJIS=['☀️','🌙','📚','🪥','🚿','🧸','🎒','⭐','🌈','🦖','⚽','🎨'],COLORS=['#f97316','#1e3a8a','#16a34a','#db2777','#7c3aed','#0891b2','#ca8a04','#dc2626'];
const IOS_UA=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const PLATFORM=NATIVE?Capacitor.getPlatform():null; // 'ios' | 'android' | null (web)
const isStandalone=()=>!NATIVE&&(window.matchMedia('(display-mode: standalone)').matches||!!navigator.standalone);
const isIOSSafari=()=>{const ua=navigator.userAgent;return IOS_UA&&/Safari/i.test(ua)&&!/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua)};
let deferredPrompt=null,_manifestMode='default',_hsModalCtx=null;
if(!NATIVE)window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;if($('hsModal')&&_hsModalCtx)openHomeScreenModal(_hsModalCtx.r,_hsModalCtx.opts)});
// iOS Safari: <link rel=manifest> start_url overrides the current URL on Add to Home Screen — remove it so ?r=…#d=… is what gets pinned.
// v1.2.5: keep a manifest WITHOUT start_url on iOS → Safari pins the CURRENT URL (with ?child=1&share=1&r=&d=) and opens standalone.
function ensureStaticManifest(){let m=$('manifest');if(!m){m=document.createElement('link');m.rel='manifest';m.id='manifest';document.head.appendChild(m)}if(m.getAttribute('href')!=='manifest.webmanifest')m.href='manifest.webmanifest'}
(function(){if(IOS_UA)ensureStaticManifest()})();
let _syncT=null;function queueSyncUrl(r){if(NATIVE||isStandalone())return;clearTimeout(_syncT);_syncT=setTimeout(()=>syncHomeUrl(r),0)}
// ---------- storage ----------
const allR=()=>LS.get('routines',{});
function saveR(r){LS.set('routines',r);queueSyncUrl()}
const setting=(k,d)=>LS.get(k,d);
// ---------- v1.3.0: Haptics, Schedule Notifications, Loved-One Voice UI, Caregiver Check-In & Local Log ----------
function haptic(kind){
 try{
  const H=NP('Haptics');
  if(H){
   if(kind==='success')return H.notification({type:'SUCCESS'}).catch(()=>{});
   if(kind==='medium')return H.impact({style:'MEDIUM'}).catch(()=>{});
   return H.impact({style:'LIGHT'}).catch(()=>{});
  }
  if(navigator&&typeof navigator.vibrate==='function'){
   navigator.vibrate(kind==='success'?[20,40,20]:15);
  }
 }catch(e){}
}
function setStepText(txt,isFinish){
 const el=$('step');if(!el)return;
 el.textContent=txt;
 el.classList.remove('stepEnter','finishPop');
 void el.offsetWidth;
 el.classList.add(isFinish?'finishPop':'stepEnter');
}
function fmtTime12(hhmm){
 if(!hhmm||!/^\d{2}:\d{2}$/.test(hhmm))return '';
 const [h,m]=hhmm.split(':').map(Number);
 const ap=h>=12?'PM':'AM',h12=(h%12)||12;
 return h12+':'+String(m).padStart(2,'0')+' '+ap;
}
function schedBaseId(rid){
 let h=2166136261;const s=String(rid||'');
 for(let k=0;k<s.length;k++){h^=s.charCodeAt(k);h=Math.imul(h,16777619)}
 return (((h>>>0)%890000)+10000)*10;
}
async function syncAllSchedules(requestPerm){
 const LN=NP('LocalNotifications');
 if(!LN)return;
 try{
  const rs=Object.values(allR()).filter(r=>r&&r.id&&r.sched&&r.sched.on&&/^\d{2}:\d{2}$/.test(r.sched.time||''));
  if(requestPerm&&rs.length){
   let p=await LN.checkPermissions();
   if(!p||p.display!=='granted')p=await LN.requestPermissions();
   if(!p||p.display!=='granted')return;
  }
  try{
   const pend=await LN.getPending();
   const drop=(pend&&pend.notifications||[]).filter(n=>n&&+n.id>=100000).map(n=>({id:+n.id}));
   if(drop.length)await LN.cancel({notifications:drop});
  }catch(e){}
  const notifs=[];
  rs.forEach(r=>{
   const [hour,minute]=r.sched.time.split(':').map(Number);
   const days=(r.sched.days&&r.sched.days.length)?r.sched.days:[0,1,2,3,4,5,6];
   const base=schedBaseId(r.id);
   days.forEach(d=>{
    notifs.push({
     id:base+d,
     title:'Time for '+r.name,
     body:'Tap to start your routine with DigiMaa.',
     schedule:{on:{weekday:d+1,hour,minute},allowWhileIdle:true},
     extra:{routineId:r.id}
    });
   });
  });
  if(notifs.length)await LN.schedule({notifications:notifs});
 }catch(e){}
}
window._syncSchedules=syncAllSchedules;

const allCaregivers=()=>LS.get('caregivers',{})||{};
function migrateLegacyContact(raw){
 const v=String(raw||'').trim();
 if(!v)return {countryCode:'+1',phone:'',email:''};
 if(v.includes('@'))return {countryCode:'+1',phone:'',email:v};
 let cc='+1',rest=v;
 const sorted=[...CAREGIVER_CODES].sort((a,b)=>b.length-a.length);
 for(const code of sorted){
  if(v.startsWith(code)){cc=code;rest=v.slice(code.length).trim();break}
 }
 return {countryCode:cc,phone:rest,email:''};
}
function getCaregiver(id){
 if(!id)return {name:'',countryCode:'+1',phone:'',email:''};
 const c=allCaregivers()[id];
 if(!c)return {name:'',countryCode:'+1',phone:'',email:''};
 if(c.phone!==undefined||c.email!==undefined){
  const cc=CAREGIVER_CODES.includes(c.countryCode)?c.countryCode:'+1';
  return {name:String(c.name||''),countryCode:cc,phone:String(c.phone||''),email:String(c.email||'')};
 }
 const mig=migrateLegacyContact(c.contact||'');
 return {name:String(c.name||''),countryCode:mig.countryCode,phone:mig.phone,email:mig.email};
}
function saveCaregiver(id,cg){
 if(!id)return;
 const m=allCaregivers();
 const n=String((cg&&cg.name)||'').trim();
 const cc=CAREGIVER_CODES.includes(cg&&cg.countryCode)?cg.countryCode:'+1';
 const p=String((cg&&cg.phone)||'').trim();
 const e=String((cg&&cg.email)||'').trim();
 if(!n&&!p&&!e)delete m[id];
 else m[id]={name:n,countryCode:cc,phone:p,email:e};
 LS.set('caregivers',m);
}
const allHistory=()=>LS.get('history',{})||{};
function recordCompletion(r,stepsCount){
 if(!r||!r.id)return;
 const kidId=r.kid||activeKid()||'default';
 const h=allHistory();
 const arr=Array.isArray(h[kidId])?h[kidId]:[];
 arr.unshift({routineId:r.id,routineName:r.name,emoji:r.emoji||'⭐',finishedAt:Date.now(),stepsCount:stepsCount||0});
 h[kidId]=arr.slice(0,60);
 LS.set('history',h);
}
function fmtShortWhen(ts){
 try{
  const d=new Date(ts),now=new Date();
  const sameDay=d.getFullYear()===now.getFullYear()&&d.getMonth()===now.getMonth()&&d.getDate()===now.getDate();
  const tm=new Intl.DateTimeFormat(L,{hour:'numeric',minute:'2-digit'}).format(d);
  if(sameDay)return 'Today, '+tm;
  const dt=new Intl.DateTimeFormat(L,{month:'short',day:'numeric'}).format(d);
  return dt+', '+tm;
 }catch(e){return ''}
}
function renderRecentCompletions(){
 const card=$('recentCard'),ul=$('recentList');if(!card||!ul)return;
 const kAll=kids();if(!kAll.length){card.hidden=true;ul.innerHTML='';return}
 const arr=(allHistory()[activeKid()]||[]).slice(0,5);
 if(!arr.length){card.hidden=true;ul.innerHTML='';return}
 card.hidden=false;
 ul.innerHTML=arr.map(x=>`<li class="recentItem"><span class="recentName">${esc(x.emoji||'⭐')} ${esc(x.routineName)}</span><span class="recentTime">${esc(fmtShortWhen(x.finishedAt))}</span></li>`).join('');
}
function buildCaregiverLinks(cg,r){
 if(!cg||!r)return {sms:'',email:''};
 const person=spokenKidName(r.kid||activeKid());
 const cgName=(cg.name||'').trim()||'there';
 const tm=new Intl.DateTimeFormat(L,{hour:'numeric',minute:'2-digit'}).format(new Date());
 const msg=`Hi ${cgName}, ${person?person:'I'} finished ${r.name} at ${tm} with DigiMaa!`;
 const phoneDigits=String(cg.phone||'').replace(/\D/g,'');
 const cc=CAREGIVER_CODES.includes(cg.countryCode)?cg.countryCode:'+1';
 const sms=phoneDigits?('sms:'+cc+phoneDigits+'?body='+encodeURIComponent(msg)):'';
 const em=String(cg.email||'').trim();
 const email=em?('mailto:'+encodeURIComponent(em)+'?subject='+encodeURIComponent('DigiMaa: '+r.name+' finished')+'&body='+encodeURIComponent(msg)):'';
 return {sms,email};
}
let _activeRec=null,_lastPraiseClip='';
function isFamilyVoiceEnabled(){return LS.get('fvEnabled',true)!==false}
function praiseSlotIds(kidId){return ['praise:'+kidId,'praise:'+kidId+':2','praise:'+kidId+':3','praise:'+kidId+':4','praise:'+kidId+':5']}
async function recordedPraiseIds(kidId){
 if(!kidId||!window.VoiceClips||!isFamilyVoiceEnabled())return [];
 const out=[];
 for(const id of praiseSlotIds(kidId)){
  if(window.VoiceClips.hasCached(id)||await window.VoiceClips.has(id))out.push(id);
 }
 return out;
}
async function pickPraiseClipId(kidId){
 const ids=await recordedPraiseIds(kidId);
 if(!ids.length)return '';
 const pool=ids.length>1?ids.filter(x=>x!==_lastPraiseClip):ids;
 const chosen=pool[Math.floor(Math.random()*pool.length)]||ids[0];
 _lastPraiseClip=chosen;
 return chosen;
}
function renderVoiceControl(box,clipId,label,opts){
 if(!box)return;
 opts=opts||{};
 const compact=!!opts.compact;
 let pending=null;
 const draw=async()=>{
  const has=!!(window.VoiceClips&&clipId&&await window.VoiceClips.has(clipId));
  if(pending){
   box.innerHTML=(compact?'':`<div class="vcMeta"><span class="vcLabel">${esc(label)}</span><span class="vcBadge">Unsaved take</span></div>`)+
    `<div class="vcBtns"><button type="button" class="vcPlayBtn">▶ Play</button><button type="button" class="vcSaveBtn">✓ Save</button><button type="button" class="vcCancelBtn">✕ Cancel</button></div>`;
   const playBtn=box.querySelector('.vcPlayBtn');
   playBtn.onclick=async()=>{
    if(window.VoiceClips.isPlaying('__preview__')){window.VoiceClips.stop();playBtn.textContent='▶ Play';playBtn.classList.remove('playing');return}
    playBtn.textContent='⏸ Pause';playBtn.classList.add('playing');
    try{await window.VoiceClips.playBlob(pending.blob,pending.durationMs)}catch(e){}
    playBtn.textContent='▶ Play';playBtn.classList.remove('playing');
   };
   box.querySelector('.vcSaveBtn').onclick=async()=>{
    if(!pending)return;
    window.VoiceClips.stop();
    await window.VoiceClips.save(pending.cid,pending.blob,pending.durationMs);
    clipId=pending.cid;pending=null;haptic('light');
    if(typeof opts.onSave==='function')opts.onSave(clipId);
    draw();
   };
   box.querySelector('.vcCancelBtn').onclick=()=>{
    window.VoiceClips.stop();pending=null;draw();
   };
   return;
  }
  const playingNow=!!(window.VoiceClips&&clipId&&window.VoiceClips.isPlaying(clipId));
  box.innerHTML=(compact?'':`<div class="vcMeta"><span class="vcLabel">${esc(label)}</span>${has?'<span class="vcBadge">Recorded</span>':''}</div>`)+
   `<div class="vcBtns">${compact&&has?'<span class="vcBadge">Recorded</span>':''}<button type="button" class="vcRecBtn">🎙 ${has?'Re-record':(compact?'Record voice':'Record')}</button>${has?`<button type="button" class="vcPlayBtn${playingNow?' playing':''}">${playingNow?'⏸ Pause':'▶ Play'}</button><button type="button" class="vcDelBtn" aria-label="Delete recording">🗑</button>`:''}</div>`;
  const recBtn=box.querySelector('.vcRecBtn');
  recBtn.onclick=async()=>{
   if(_activeRec&&_activeRec.btn===recBtn){_activeRec.ctrl.stop();return}
   if(_activeRec){_activeRec.ctrl.cancel();_activeRec=null}
   if(!window.VoiceClips||!window.VoiceClips.supported()){toast('Microphone recording is not available in this browser.');return}
   window.VoiceClips.stop();
   const cid=typeof opts.ensureClipId==='function'?opts.ensureClipId():clipId;
   if(!cid)return;
   recBtn.classList.add('recording');
   recBtn.textContent='⏹ Stop (0s)';
   const cancelRecBtn=document.createElement('button');
   cancelRecBtn.type='button';cancelRecBtn.className='vcCancelBtn';cancelRecBtn.textContent='✕ Cancel';
   recBtn.after(cancelRecBtn);
   const ctrl=window.VoiceClips.record(15000,(ms)=>{recBtn.textContent='⏹ Stop ('+Math.floor(ms/1000)+'s)'});
   _activeRec={btn:recBtn,ctrl};
   cancelRecBtn.onclick=()=>{ctrl.cancel()};
   const res=await ctrl.promise;
   if(_activeRec&&_activeRec.ctrl===ctrl)_activeRec=null;
   recBtn.classList.remove('recording');
   if(cancelRecBtn.parentNode)cancelRecBtn.remove();
   if(res&&res.blob){
    pending={blob:res.blob,durationMs:res.durationMs,cid};
   }else if(res&&res.error){
    toast(res.error==='permission'?'Please allow microphone access to record voice.':'Could not start voice recording on this device.');
   }
   draw();
  };
  const playBtn=box.querySelector('.vcPlayBtn');
  if(playBtn)playBtn.onclick=async()=>{
   if(window.VoiceClips.isPlaying(clipId)){
    window.VoiceClips.stop();
    playBtn.textContent='▶ Play';playBtn.classList.remove('playing');
    return;
   }
   playBtn.textContent='⏸ Pause';playBtn.classList.add('playing');
   try{await window.VoiceClips.play(clipId)}catch(e){}
   playBtn.textContent='▶ Play';playBtn.classList.remove('playing');
  };
  const delBtn=box.querySelector('.vcDelBtn');
  if(delBtn)delBtn.onclick=async()=>{
   window.VoiceClips.stop();
   await window.VoiceClips.del(clipId);
   if(typeof opts.onDelete==='function')opts.onDelete();
   draw();
  };
 };
 draw();
}
async function renderFamilyVoice(hasKids){
 const card=$('familyVoiceCard');if(!card)return;
 if(!hasKids){card.hidden=true;return}
 card.hidden=false;
 const kidId=activeKid();
 const en=isFamilyVoiceEnabled();
 const tog=$('fvEnabled'),body=$('fvBody');
 if(tog){
  tog.checked=en;
  const sp=tog.nextElementSibling;if(sp)sp.textContent=en?'On':'Off';
  tog.onchange=()=>{const on=tog.checked;LS.set('fvEnabled',on);if(sp)sp.textContent=on?'On':'Off';if(body)body.classList.toggle('fvOff',!on)};
 }
 if(body)body.classList.toggle('fvOff',!en);
 renderVoiceControl($('fvGreetRow'),'greet:'+kidId,'Greeting');
 const pBox=$('fvPraiseList');
 if(pBox){
  const slots=praiseSlotIds(kidId);
  let visible=1;
  if(window.VoiceClips){
   for(let idx=slots.length-1;idx>=1;idx--){
    if(await window.VoiceClips.has(slots[idx])){visible=idx+1;break}
   }
  }
  const drawPraise=(count)=>{
   pBox.innerHTML='';
   for(let idx=0;idx<count;idx++){
    const row=document.createElement('div');row.className='vcRow';
    pBox.appendChild(row);
    const lbl=count===1&&idx===0?'Encouragement':'Encouragement '+(idx+1);
    renderVoiceControl(row,slots[idx],lbl);
   }
   if(count<slots.length){
    const addB=document.createElement('button');addB.type='button';addB.className='fvAddBtn';
    addB.textContent='＋ Add another encouragement ('+(count+1)+'/5)';
    addB.onclick=()=>drawPraise(count+1);
    pBox.appendChild(addB);
   }
  };
  drawPraise(visible);
 }
 renderVoiceControl($('fvFinishRow'),'finish:'+kidId,'Completion message');
}
function setFieldErr(el,errEl,showErr,msg){
 if(el)el.classList.toggle('inputErr',!!showErr);
 if(errEl){errEl.textContent=showErr?msg:'';errEl.hidden=!showErr}
}
function handleCaregiverInputs(field,showErrors){
 const nEl=$('cgName'),ccEl=$('cgCountryCode'),pEl=$('cgPhone'),eEl=$('cgEmail');
 const nErr=$('cgNameErr'),pErr=$('cgPhoneErr'),eErr=$('cgEmailErr');
 if(!nEl||!pEl||!eEl)return;
 const cc=(ccEl&&ccEl.value)||'+1';
 const nr=validateCaregiverName(nEl.value);
 const pr=validateCaregiverPhone(pEl.value,cc);
 const er=validateCaregiverEmail(eEl.value);
 // v1.3.7 (#9/#10): Never show premature errors while typing! On input, only clear existing error once valid; show inline error on blur/change, with zero duplicate toast.
 if(!field||field==='name'){
  if(nr.ok)setFieldErr(nEl,nErr,false,'');
  else if(showErrors)setFieldErr(nEl,nErr,true,nr.error);
 }
 if(!field||field==='phone'){
  if(pr.ok)setFieldErr(pEl,pErr,false,'');
  else if(showErrors)setFieldErr(pEl,pErr,true,pr.error);
 }
 if(!field||field==='email'){
  if(er.ok)setFieldErr(eEl,eErr,false,'');
  else if(showErrors)setFieldErr(eEl,eErr,true,er.error);
 }
 if(nr.ok&&pr.ok&&er.ok){
  saveCaregiver(activeKid(),{name:nr.value,countryCode:cc,phone:pr.value,email:er.value});
 }
}
function renderCaregiverSettings(hasKids){
 const card=$('caregiverCard');if(!card)return;
 if(!hasKids){card.hidden=true;if($('cgName'))$('cgName').value='';if($('cgPhone'))$('cgPhone').value='';if($('cgEmail'))$('cgEmail').value='';return}
 card.hidden=false;
 const kidId=activeKid(),cg=getCaregiver(kidId);
 if($('cgName')){$('cgName').value=cg.name;$('cgName').classList.remove('inputErr')}
 if($('cgCountryCode')){$('cgCountryCode').value=cg.countryCode||'+1'}
 if($('cgPhone')){$('cgPhone').value=cg.phone;$('cgPhone').classList.remove('inputErr')}
 if($('cgEmail')){$('cgEmail').value=cg.email;$('cgEmail').classList.remove('inputErr')}
 if($('cgNameErr')){$('cgNameErr').hidden=true;$('cgNameErr').textContent=''}
 if($('cgPhoneErr')){$('cgPhoneErr').hidden=true;$('cgPhoneErr').textContent=''}
 if($('cgEmailErr')){$('cgEmailErr').hidden=true;$('cgEmailErr').textContent=''}
}

// ---------- child mode (device that received a Send-to-child link) ----------
function isChildMode(){return LS.get('childMode',null)===true}
function enableChildMode(){LS.set('childMode',true);LS.set('seenShare',true)}
function disableChildMode(){LS.set('childMode',false);LS.set('parentDevice',true)}
function markParentDevice(){LS.set('parentDevice',true)}
function scrubSendButtons(){ // never show Send-to-child chrome in child mode
  ['sendChildBtn','sendChildHS','copyCodeHome','copyCodeBtn'].forEach(id=>{const e=$(id);if(e)e.remove()});
  const box=$('shareBox');if(box)box.remove();
  document.querySelectorAll('#sendChildHS,#sendChildBtn,.shareBox').forEach(e=>e.remove())}
function migrateChildMode(){
  // URL flags always win (re-enable after parent unlock when a fresh share/child link opens)
  try{const u=new URL(location.href);if(u.searchParams.get('child')==='1'||u.searchParams.get('share')==='1'){LS.set('seenShare',true);enableChildMode();return}}catch(e){}
  if(LS.get('childMode',null)!=null)return; // already decided (true or false)
  let hit=false;
  try{hit=Object.values(allR()).some(r=>r&&r.fromShare)}catch(e){}
  if(!hit)hit=!!LS.get('seenShare',false);
  // Packed start URL left on an old home-screen pin (?r=&d=) — treat as share origin
  if(!hit){try{const u=new URL(location.href);if(u.searchParams.get('d')){LS.set('seenShare',true);hit=true}}catch(e){}}
  if(hit)LS.set('childMode',true)}
function kidHi(){const nm=spokenKidName(activeKid())||'',p=dayPart(),EN=I18N.en,RS=S();
  const k={M:'todM',A:'todA',E:'todE'}[p];
  const tod=RS[k]||RS.todHi||EN[k]||EN.todHi||'Hi';
  return nm?(tod+', '+nm+'!'):(tod+'!')}
function childHome(){migrateChildMode();applyLang();scrubSendButtons();paintVer();
  // v1.3.4 (#5/#6): bind multi-routine shared page to the all-routines manifest so "Add all routines" never installs a single routine
  if(!NATIVE&&!/[?&]install=1(?:&|$)/.test(location.search))setHeadFor(null,{all:true});
  $('childGreet').textContent=kidHi();
  const box=$('childList');box.innerHTML='';
  const list=sharedList();
  if(!list.length){box.innerHTML='<p class="muted">…</p>'}
  list.forEach(r=>{const row=document.createElement('div');row.className='childRow';
    const b=document.createElement('button');b.className='big childStart';
    b.style.background=r.color||'#4f46e5';b.innerHTML=`<span>${esc(r.emoji||'⭐')} ${esc(r.name||'')}</span>`+(r.sched&&r.sched.on&&r.sched.time?`<span class="schedBadge">⏰ ${esc(fmtTime12(r.sched.time))}</span>`:'');
    b.onclick=()=>start(r.id,'childHome');row.appendChild(b);
    // v1.3.5 (#7): hide browser install buttons inside the installed standalone Child app
    if(!NATIVE&&!isStandalone()){const hs=document.createElement('button');hs.type='button';hs.className='childHsBtn';
      hs.textContent='📲';hs.title=t('pin')||'Add to home screen';hs.setAttribute('aria-label','Add '+(r.name||'routine')+' to home screen');
      hs.onclick=()=>triggerAddToHomeScreen(r);row.appendChild(hs)}
    box.appendChild(row)});
  if(list.length&&!NATIVE&&!isStandalone()){const wrap=document.createElement('div');wrap.className='childHsAllWrap';
    const allB=document.createElement('button');allB.type='button';allB.id='addAllHsBtn';allB.className='childHsAllBtn';
    allB.textContent='📲 Add all routines to home screen';
    allB.onclick=()=>triggerAddToHomeScreen(null,{all:true});wrap.appendChild(allB);box.appendChild(wrap)}
  if(list.length&&!NATIVE&&isStandalone()){const wrap=document.createElement('div');wrap.className='childHsAllWrap';
    const shB=document.createElement('button');shB.type='button';shB.id='standaloneShortcutsBtn';shB.className='childHsStandaloneBtn';
    shB.textContent='📲 Add individual routine shortcuts in Chrome';
    shB.onclick=()=>openHomeScreenModal(list[0],{all:false,standaloneGuide:true});wrap.appendChild(shB);box.appendChild(wrap)}
  if($('trialTag'))$('trialTag').textContent='';
  show('childHome')}
// v1.3.5 (#8): dedicated landing page for an individually installed routine (Start / Restart, never dumps to all-routines)
function showSingleLanding(r,restarted){
 r=r||SINGLE_ROUTINE||(SINGLE_RID&&allR()[SINGLE_RID]);
 if(!r)return home();
 SINGLE_RID=r.id;SINGLE_ROUTINE=r;
 applyLang();scrubSendButtons();paintVer();setHeadFor(r,{single:true});
 $('lIcon').style.background=r.color||'#4f46e5';$('lIcon').textContent=r.emoji||'⭐';
 $('lName').textContent=r.name||'Routine';
 const sub=$('lSub');if(sub){sub.textContent=restarted?'Ready to run again whenever you are.':'';sub.hidden=!restarted}
 $('lStart').textContent=restarted?'🔄 Restart routine':(t('tapStart')||'▶ Start routine');
 $('lStart').onclick=()=>start(r.id,'single');
 const allLnk=$('lAllLink');if(allLnk)allLnk.hidden=true;
 show('launch');
}
function askParentGate(){const a=2+Math.floor(Math.random()*8),b=2+Math.floor(Math.random()*8);
  const ans=prompt(t('parentGate',{a,b})||('Parent: what is '+a+' + '+b+'?'));
  if(ans==null)return false;
  if(String(ans).trim()===String(a+b)){disableChildMode();home();return true}
  alert(t('parentGateWrong')||'Try again');return false}
// v1.2.15: tapping "DigiMaa" at the top goes to the home page (asks first if a routine is running)
function goHome(){if(!$('run').hidden){if(active||finished)return askStop();return leaveRun()}
 if(!$('edit').hidden)return editBack();
 if(SINGLE_RID)return showSingleLanding(SINGLE_ROUTINE,true);
 if(!$('ob').hidden&&!Object.keys(allR()).length)return; // first-time setup: nothing to go back to yet
 home()}
(function(){const lg=$('appLogo');if(!lg||lg._homeWired)return;lg._homeWired=true;lg.setAttribute('role','link');lg.tabIndex=0;lg.style.cursor='pointer';
 lg.addEventListener('click',()=>goHome());lg.addEventListener('keydown',e=>{if(e.key==='Enter')goHome()})})();
function wireParentEscape(){const logo=$('appLogo')||document.querySelector('header b');
  if(logo&&!logo._parentWired){logo._parentWired=true;let t0=0,tm=null;
    const down=()=>{t0=Date.now();tm=setTimeout(()=>{if(isChildMode())askParentGate()},3000)};
    const up=()=>{clearTimeout(tm)};
    logo.addEventListener('pointerdown',down);logo.addEventListener('pointerup',up);logo.addEventListener('pointerleave',up);
    logo.addEventListener('touchstart',down,{passive:true});logo.addEventListener('touchend',up)}
  const a=$('toParent');if(a&&!a._wired){a._wired=true;a.onclick=e=>{e.preventDefault();askParentGate()}}}
function t(k,v){let s=S()[k];if(s==null)s=I18N.en[k];if(v)for(const x in v)s=s.split('{'+x+'}').join(v[x]);return s}
function applyLang(){const s=S();document.documentElement.lang=L;document.documentElement.dir=s.rtl?'rtl':'ltr';Speech.lang=s.tts;
 document.querySelectorAll('[data-t]').forEach(e=>{const v=s[e.dataset.t]??I18N.en[e.dataset.t];if(v!=null)e.textContent=v});
 if(!ENABLE_MULTI_LANG)document.querySelectorAll('[data-t="subBody"]').forEach(e=>{e.textContent=e.textContent.replace(', all languages and', ' and')}); // v1.2.17: English-only v1.0
 const d=Math.ceil(SUB.trialLeft());$('trialTag').textContent=(SUB.native()||SUB.hasPro())?'':(d>0?t('trialLeft',{d}):'');if($('paywall')&&!$('paywall').hidden)SUB.paintPrices();if($('city'))$('city').placeholder=t('cityPh')||'';if($('ob')&&!$('ob').hidden)paintObNext()}
function show(id){['ob','home','childHome','launch','run','edit','paywall','about','bring'].forEach(s=>$(s).hidden=s!==id);if(id==='childHome'||isChildMode())scrubSendButtons();window.scrollTo(0,0)}
{const _show=show;show=function(id){_show(id);if(id==='paywall'){SUB.paintPrices();SUB.loadPrices()}}}
// ---------- access policy ----------
// 7-day trial from first launch unlocks everything. The FIRST routine can always be created (onboarding is never paywalled).
// After the trial: running any routine or creating a 2nd+ routine requires the subscription.
const canCreate=()=>Object.keys(allR()).length===0||SUB.hasAccess();
const canRun=()=>isChildMode()||SUB.hasAccess();
$('buyM').onclick=async()=>{if(await SUB.buy('monthly'))home()};$('buyY').onclick=async()=>{if(await SUB.buy('yearly'))home()};
$('restore').onclick=async()=>{if(await SUB.restore())home()};$('trial').onclick=()=>SUB.buy('yearly').then(ok=>ok&&home());
document.querySelectorAll('.toHome').forEach(a=>a.onclick=e=>{e.preventDefault();home()});
$('toAbout').onclick=e=>{e.preventDefault();show('about')};
// ---------- home ----------
function home(){if(isChildMode())return childHome();markParentDevice();syncHomeUrl();applyLang();
 if(ENABLE_MULTI_LANG){$('lang').innerHTML=Object.entries(I18N).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('');$('lang').value=L;$('lang').disabled=false;const nt=$('langSoon');if(nt)nt.remove()}
 else{$('lang').innerHTML='<option value="en">English</option>';$('lang').value='en';$('lang').disabled=true;if(!$('langSoon')){const nt=document.createElement('span');nt.id='langSoon';nt.className='muted small';nt.textContent=' (more languages coming soon)';$('lang').after(nt)}}
 const kAll=kids(),hasKids=kAll.length>0;
 if(hasKids&&Object.keys(allR()).length)ensureKidNamed(activeKid());
 $('mode').value=setting('mode','touch');
 const curKidNm=hasKids?kidName(activeKid()):'';
 $('kid').disabled=!hasKids;
 $('kid').value=(!hasKids||isDefaultPersonName(curKidNm))?'':curKidNm;
 $('kid').placeholder=hasKids?(curKidNm||t('personDef',{n:1})||'Person 1'):'Add a person first';
 $('kid').classList.remove('inputErr');if($('kidErr')){$('kidErr').hidden=true;$('kidErr').textContent=''}
 $('praiseSel').value=setting('praise','every');
 const ckVal=String(setting('checkin',120));$('checkSel').value=['0','60','120','180','240','300'].includes(ckVal)?ckVal:'120';
 $('tempSel').value=setting('tempUnit','auto');renderKids();renderCity();
 const R=allR();
 // v1.2.19: migrate any legacy routine without a kid owner to the first profile so it never leaks across profiles
 if(hasKids){let mig=false;const firstKid=kAll[0].id;Object.values(R).forEach(r=>{if(r&&!r.kid){r.kid=firstKid;mig=true}});if(mig)LS.set('routines',R)}
 const curR=hasKids?Object.values(R).filter(r=>r&&r.kid===activeKid()):[];
 $('rlist').innerHTML='';
 if(hasKids||Object.keys(R).length)LS.set('setupDone',true);
 if(!hasKids){
  $('newR').hidden=true;
  $('rlist').innerHTML=`<div class="emptyState" id="emptyProfiles"><p>No profiles created yet. Add a person to start creating routines.</p><button type="button" class="big" id="emptyAddKid">＋ ${esc(t('addKid'))}</button></div>`;
  $('emptyAddKid').onclick=()=>openAddPersonModal();
 }else{
  $('newR').hidden=false;
  curR.forEach(r=>{const d=document.createElement('div');d.className='rrow';
   const sb=r.sched&&r.sched.on&&r.sched.time?`<span class="schedBadge">⏰ ${esc(fmtTime12(r.sched.time))}</span>`:'';
   d.innerHTML=`<button class="rbtn" style="background:${r.color}"><span>${r.emoji} ${esc(r.name)}</span>${sb}</button><button class="s" title="edit" aria-label="Edit ${esc(r.name)}">✏️</button><button class="s shareR" title="Share routine" aria-label="Share ${esc(r.name)}">📤</button><button class="s" title="Add to home screen" aria-label="Add ${esc(r.name)} to home screen">📲</button><button class="s delR" title="Delete" aria-label="Delete ${esc(r.name)}">🗑</button>`;
   const b=d.querySelectorAll('button');b[0].onclick=()=>canRun()?start(r.id,'home'):show('paywall');b[1].onclick=()=>openEditor(r.id);b[2].onclick=()=>sendToChild(r,{single:true});b[3].onclick=()=>triggerAddToHomeScreen(r);b[4].onclick=()=>deleteRoutine(r);
   $('rlist').appendChild(d)});
 }
 renderRecentCompletions();renderFamilyVoice(hasKids);renderCaregiverSettings(hasKids);
 renderSub();show('home');
 // v1.2.19: Show "Send to their phone" ONLY when the currently selected profile has at least 1 routine
 if(hasKids&&curR.length>0&&!isChildMode()){let box=$('shareBox');if(!box){box=document.createElement('div');box.id='shareBox';box.className='shareBox';$('rlist').after(box)}
  box.innerHTML=`<button type="button" class="big" id="sendChildBtn">📤 ${esc(t('sendChild'))}</button>`+
   ((!NATIVE&&!isStandalone())?`<button type="button" id="copyCodeHome">📋 ${esc(t('copyCode'))}</button><p class="muted small">${esc(t('hsCheckUrl'))}</p>`:'');
  $('sendChildBtn').onclick=()=>sendToChild();const cc=$('copyCodeHome');if(cc)cc.onclick=copyRoutineCode}
 else{const box=$('shareBox');if(box)box.remove()}}
if($('cgName')){$('cgName').oninput=()=>handleCaregiverInputs('name',false);$('cgName').onblur=()=>handleCaregiverInputs('name',true)}
if($('cgCountryCode')){$('cgCountryCode').onchange=()=>{const hasVal=!!($('cgPhone')&&$('cgPhone').value.trim());handleCaregiverInputs('phone',hasVal)}}
if($('cgPhone')){$('cgPhone').oninput=()=>handleCaregiverInputs('phone',false);$('cgPhone').onblur=()=>handleCaregiverInputs('phone',true)}
if($('cgEmail')){$('cgEmail').oninput=()=>handleCaregiverInputs('email',false);$('cgEmail').onblur=()=>handleCaregiverInputs('email',true)}
async function deleteRoutine(r){if(!r||!r.id)return;
 const q=`Delete '${r.name}' and all its steps?`;
 if(!(await askYesNo(q,t('del'),t('noB'),true)))return;
 const R=allR();delete R[r.id];
 const sIds=LS.get('shareIds',null);if(Array.isArray(sIds))LS.set('shareIds',sIds.filter(x=>x!==r.id));
 try{localStorage.removeItem('pin_'+r.id)}catch(e){}
 saveR(R);
 if(window.VoiceClips){window.VoiceClips.deleteByPrefix('step:'+r.id+':');(r.steps||[]).forEach(x=>{if(x&&x.clipId)window.VoiceClips.del(x.clipId)})}
 syncAllSchedules(false);
 if(EDR&&EDR.id===r.id){EDR=null;EDR0=''}home()}

$('lang').onchange=()=>{const v=$('lang').value;if(!langOK(v))return home();L=v;LS.set('lang',L);home()};
$('mode').onchange=()=>{LS.set('mode',$('mode').value);queueSyncUrl()};
function handleHomeKidName(commit){const inp=$('kid'),err=$('kidErr');if(!inp||!kids().length)return;
 const res=validatePersonName(inp.value);
 if(!res.ok){inp.classList.add('inputErr');if(err){err.textContent=res.error;err.hidden=false}return}
 inp.classList.remove('inputErr');if(err){err.textContent='';err.hidden=true}
 if(commit){const id=activeKid();const others=kids().filter(x=>x.id!==id);const nm=res.value||nextPersonName(others);setKidName(nm);const ch=document.querySelector('#kidBar [data-kid="'+id+'"]');if(ch)ch.textContent='👤 '+nm;else renderKids();queueSyncUrl()}}
$('kid').oninput=()=>handleHomeKidName(false);
$('kid').onchange=()=>handleHomeKidName(true);
$('tempSel').onchange=()=>{LS.set('tempUnit',$('tempSel').value);queueSyncUrl()};$('praiseSel').onchange=()=>{LS.set('praise',$('praiseSel').value);queueSyncUrl()};$('checkSel').onchange=()=>{LS.set('checkin',+$('checkSel').value);queueSyncUrl()};
let _cityDeb=null,_cityReq=0,_citySugReq=0;
$('city').oninput=()=>{clearTimeout(_cityDeb);const v=($('city').value||'').trim();
 if(!v){hideCitySuggest();_cityDeb=setTimeout(()=>setCity(''),300);return}
 if(/^\d{5}$/.test(v)){hideCitySuggest();_cityDeb=setTimeout(()=>setCity(v),450);return}
 if(v.length>=2&&!/^\d{1,4}$/.test(v)){_cityDeb=setTimeout(()=>fetchCitySuggestions(v),300)}else{hideCitySuggest()}};
$('city').onchange=()=>{clearTimeout(_cityDeb);setTimeout(()=>{if(!$('citySuggest')||$('citySuggest').hidden)setCity($('city').value)},150)};
$('city').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(_cityDeb);hideCitySuggest();setCity($('city').value)}else if(e.key==='Escape'){hideCitySuggest()}};
document.addEventListener('click',e=>{const box=$('citySuggest'),inp=$('city');if(box&&!box.hidden&&e.target!==inp&&!box.contains(e.target))hideCitySuggest()});
$('newR').onclick=()=>{markParentDevice();canCreate()?startWizard(true):show('paywall')};
function nextPersonName(k){const used=new Set((k||[]).map(x=>(x.name||'').trim().toLowerCase()));let n=1;while(used.has(String(t('personDef',{n})||'Person '+n).toLowerCase()))n++;return t('personDef',{n})||('Person '+n)}
function ensureKidNamed(id){const k=kids();if(!k.length){const x={id:'k1',name:nextPersonName([])};LS.set('kids',[x]);LS.set('kidActive','k1');return x}const x=k.find(y=>y.id===id)||k[0];if(x&&!(x.name||'').trim()){x.name=nextPersonName(k);LS.set('kids',k)}return x}
function openAddPersonModal(){return new Promise(res=>{let m=$('addKidBox');if(m)m.remove();m=document.createElement('div');m.id='addKidBox';m.className='askBox';
 m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');
 const defN=nextPersonName(kids());
 m.innerHTML=`<div class="askIn"><p class="askQ">${esc(t('addKid'))}</p><label style="margin:6px 0">${esc(t('childQ'))}<input id="addKidIn" class="askInput" autocomplete="off" placeholder="${esc(defN)}"><span id="addKidErr" class="fieldErr" hidden></span></label><button type="button" class="big askYes" id="addKidSave">${esc(t('save')||'Save')}</button><button type="button" class="big askNo" id="addKidCancel">${esc(t('cancel')||'Cancel')}</button></div>`;
 document.body.appendChild(m);
 const inp=$('addKidIn'),err=$('addKidErr');
 const close=v=>{m.remove();res(v)};
 const check=()=>{const r=validatePersonName(inp.value);if(!r.ok){inp.classList.add('inputErr');err.textContent=r.error;err.hidden=false;return null}inp.classList.remove('inputErr');err.textContent='';err.hidden=true;return r};
 inp.oninput=check;
 const save=()=>{const r=check();if(!r)return inp.focus();const k2=kids();k2.forEach(x=>{if(!(x.name||'').trim())x.name=nextPersonName(k2)});const n=r.value||nextPersonName(k2);const id='k'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);k2.push({id,name:n});LS.set('kids',k2);LS.set('kidActive',id);close(true);home()};
 $('addKidSave').onclick=save;$('addKidCancel').onclick=()=>close(false);
 inp.onkeydown=e=>{if(e.key==='Enter')save();else if(e.key==='Escape')close(false)};
 m.onclick=e=>{if(e.target===m)close(false)};
 try{inp.focus()}catch(e){}})}
function renderKids(){const k=kids(),a=activeKid(),bar=$('kidBar'),hasR=Object.keys(allR()).length>0;
 if(hasR)k.forEach(x=>{if(!(x.name||'').trim())x.name=nextPersonName(k)});
 bar.innerHTML=(k.length>0&&(k.length>1||k[0].name||hasR)?k.map(x=>`<button class="chip${x.id===a?' on':''}" data-kid="${x.id}">👤 ${esc(x.name||nextPersonName(k))}</button>`).join(''):'')+`<button class="chip" id="addKid">＋ ${esc(t('addKid'))}</button>`;
 bar.querySelectorAll('[data-kid]').forEach(b=>b.onclick=()=>{LS.set('kidActive',b.dataset.kid);home()});
 // v1.2.18: allow deleting even the last remaining profile, with confirmation and clean empty state
 if(k.length>=1){const d=document.createElement('button');d.className='chip delKid';d.id='delKid';d.textContent='🗑 '+t('delKid');bar.appendChild(d);
  d.onclick=async()=>{const id=activeKid(),nm=kidName(id)||nextPersonName(k);
   if(!(await askYesNo(t('delKidQ',{n:nm}),t('del'),t('noB'),true)))return;
   const k2=kids().filter(x=>x.id!==id);LS.set('kids',k2);LS.set('kidActive',k2.length?k2[0].id:'');
   const R=allR();const removedIds=new Set();Object.keys(R).forEach(rid=>{if(R[rid]&&(R[rid].kid===id||(!k2.length&&!R[rid].kid))){removedIds.add(rid);if(window.VoiceClips)window.VoiceClips.deleteByPrefix('step:'+rid+':');try{localStorage.removeItem('pin_'+rid)}catch(e){}delete R[rid]}});
   const sIds=LS.get('shareIds',null);if(Array.isArray(sIds))LS.set('shareIds',sIds.filter(x=>!removedIds.has(x)));
   const cgMap=allCaregivers();delete cgMap[id];LS.set('caregivers',cgMap);
   const hiMap=allHistory();delete hiMap[id];LS.set('history',hiMap);
   if(window.VoiceClips){window.VoiceClips.del('greet:'+id);window.VoiceClips.deleteByPrefix('praise:'+id);window.VoiceClips.del('finish:'+id)}
   if(!k2.length){
    // v1.2.19 + v1.3.0: reset profile-related settings, caregiver contact, history & voice clips when the last remaining profile is deleted
    LS.set('mode','touch');LS.set('tempUnit','auto');LS.set('praise','every');LS.set('checkin',120);
    LS.set('weather',true);LS.set('city',null);LS.set('country',null);LS.set('shareIds',null);
    LS.set('caregivers',{});LS.set('history',{});
    if(window.VoiceClips)window.VoiceClips.clearAll();
    TEMP_C=null;WX=null;clearTimeout(_cityDeb);_cityReq++;
    if($('city'))$('city').value='';
    if($('cgName'))$('cgName').value='';
    if($('cgCountryCode'))$('cgCountryCode').value='+1';
    if($('cgPhone'))$('cgPhone').value='';
    if($('cgEmail'))$('cgEmail').value='';
    LS.set('setupDone',true); // v1.3.4 (#9): stay on Home after reopening when last profile is deleted
   }
   saveR(R);syncAllSchedules(false);home()}}
 $('addKid').onclick=()=>openAddPersonModal()}
// ---------- subscription status (home page only; never touches a running routine) ----------
const fmtD=ms=>new Intl.DateTimeFormat(L,{dateStyle:'medium'}).format(new Date(ms));
function renderSub(){const st=SUB.status,w=SUB.warning(),bn=$('subBanner');
 const key=w&&(w+':'+(st.exp||st.billingIssue));
 if(w&&LS.get('dismissed',null)!==key){bn.hidden=false;bn.className='banner'+(w==='billing'?' bad':'');
  bn.innerHTML=w==='billing'?`<span>⚠️ ${esc(t('bannerBill',{store:SUB.storeName()}))}</span><a class="primary" style="padding:8px 12px;border-radius:10px;text-decoration:none" href="${esc(SUB.manageURL())}" target="_blank" rel="noopener">${esc(t('manage'))}</a><button class="x">✕</button>`
   :`<span>⏳ ${esc(t('bannerExp',{d:fmtD(st.exp)}))}</span><button class="primary rn">${esc(t('renew'))}</button><button class="x">✕</button>`;
  bn.querySelector('.x').onclick=()=>{LS.set('dismissed',key);bn.hidden=true};const rn=bn.querySelector('.rn');if(rn)rn.onclick=()=>show('paywall')}
 else bn.hidden=true;
 let line;if(st&&SUB.hasPro()){const plan=/year|annual/i.test(st.product||'')?t('stYearly'):t('stMonthly');
  line=plan+(st.exp?' · '+(st.willRenew&&st.exp>Date.now()?t('stRenews',{d:fmtD(st.exp)}):t('stExpires',{d:fmtD(st.exp)})):'')}
 else{const d=Math.ceil(SUB.trialLeft());line=(!SUB.native()&&d>0)?t('trialLeft',{d}):t('stNone')}
 if(SUB.offline)line+=' · '+t('stOffline');$('subLine').textContent=line;$('manageSub').href=SUB.manageURL()}
SUB.onChange(()=>{applyLang();if(!$('home').hidden)renderSub()});
// ---------- routine builder (fast, tap-first) ----------
// First run: device → language → pick a routine → tap steps → name & look → child's name → voice/touch → all set.
// Later routines: pick → steps → look → all set. "⚡ School morning" makes the ready-made routine and starts it in one tap.
const FIRST=(ENABLE_MULTI_LANG?['device','lang','pick','steps','look','prefs','hs']:['device','pick','steps','look','prefs','hs']),LATER=['pick','steps','look','hs'];
function isCreatePage(p){return !!(wiz.pages&&wiz.pages[wiz.pages.indexOf(p)+1]==='hs')}
function paintObNext(){const b=$('obNext'),p=wiz&&wiz.page;if(!b||!p)return;b.hidden=p==='pick';
 b.textContent=p==='hs'?t('allSet')+' 🎉':isCreatePage(p)?t('makeR')+' ✨':t('next')}
const EMO={morning:['🚽','🧼','🚿','🧖','👕','🧥','💇','🥣','🍽️','🎒','👟'],bedtime:['🚽','🧼','🪥','💧','👚','🛏️'],homework:['📚','🧹','📖','✏️','🧃','✅','🎒']};
let wiz={},OB_R=null;
function startWizard(later){wiz={pages:later?LATER:FIRST,fromHome:!!later,type:null,items:[],device:setting('device',PLATFORM||(IOS_UA?'ios':/Android/i.test(navigator.userAgent)?'android':'ios'))};
 wiz.page=wiz.pages[0];OB_R=null;show('ob');renderOb()}
function template(type){const s=S();const mk=(arr,em,on)=>arr.map((x,n)=>x.weather?{weather:true,emoji:'🧥',on}:Object.assign({emoji:em[n]||'⭐',on},typeof x==='string'?{text:x}:clone(x)));
 if(type==='custom'){const seen=new Set();return [...mk(s.morning,EMO.morning,false),...mk(s.bedtime,EMO.bedtime,false),...mk(s.hwSteps,EMO.homework,false)].filter(x=>{const k=x.weather?'w':x.text;return !seen.has(k)&&seen.add(k)})}
 return mk({morning:s.morning,bedtime:s.bedtime,homework:s.hwSteps}[type],EMO[type],true)}
function makeRoutine(type,items){const s=S();return {id:'r'+Date.now().toString(36),kid:activeKid(),name:{morning:t('schoolM'),bedtime:s.bName,homework:t('afterSchool')}[type]||t('makeOwn'),
 emoji:{morning:'☀️',bedtime:'🌙',homework:'📚'}[type]||'⭐',color:{morning:'#f97316',bedtime:'#1e3a8a',homework:'#16a34a'}[type]||'#7c3aed',lang:L,calm:type==='bedtime',doneBy:'',
 steps:items.filter(x=>x.on&&(x.weather?setting('weather',true):true)).map(x=>{const y=clone(x);delete y.on;return y})}}
function quickStart(){LS.set('setupDone',true);const r=makeRoutine('morning',template('morning'));const R=allR();R[r.id]=r;saveR(R);if(!SUB.hasAccess()&&Object.keys(R).length>1)return show('paywall');start(r.id)}
function micBtn(input){if(!(NATIVE||window.SpeechRecognition||window.webkitSpeechRecognition))return '';return `<button class="mic" data-for="${input}">🎤</button>`}
function wireMics(){document.querySelectorAll('#obBody .mic').forEach(b=>b.onclick=async()=>{b.disabled=true;const v=await Speech.dictate(S().tts);b.disabled=false;if(v){const i=$(b.dataset.for);i.value=(b.dataset.for==='rnIn'||b.dataset.for==='ownIn')?capFirst(v.trim()):v;i.dispatchEvent(new Event('input'));if(b.dataset.for==='ownIn')$('ownAdd').click()}})}
const dayNames=()=>[...Array(7)].map((_,d)=>new Intl.DateTimeFormat(L,{weekday:'short'}).format(new Date(2024,0,7+d)));
const tag=x=>[x.wait?Math.round(x.wait/60)+' '+t('minutes')+(x.nag?' 🔔':''):'',x.days?x.days.map(d=>dayNames()[d]).join(' '):''].filter(Boolean).join(' · ');
function renderOb(){const B=$('obBody'),p=wiz.page,s=S();applyLang();
 const idx=wiz.pages?wiz.pages.indexOf(p):0,n=wiz.pages?wiz.pages.length:1;$('obProg').textContent=wiz.single?'':t('progress',{a:idx+1,b:n});$('obDots').innerHTML=`<i style="width:${(idx+1)/n*100}%"></i>`;
 const canReturnHome=!!(!wiz.single&&idx===0&&(wiz.fromHome||LS.get('setupDone',false)||Object.keys(allR()).length>0));
 const navEl=document.querySelector('#ob .nav'),hideBack=!!(wiz.single||(idx<=0&&!canReturnHome));
 if(navEl)navEl.hidden=(p==='pick'&&hideBack);
 $('obBack').style.visibility=hideBack?'hidden':'visible';
 $('obBack').classList.toggle('pickBack',p==='pick'&&!hideBack);
 $('obBack').textContent=(p==='pick'&&!hideBack)?'← Back':'←';
 paintObNext();
 const choice=(arr,cur,key)=>arr.map(([v,l])=>`<button class="choice${cur===v?' on':''}" data-v="${v}" data-k="${key}">${esc(l)}</button>`).join('');
 if(p==='device')B.innerHTML=`<div class="q">${esc(t('obDevice'))}</div>${choice([['ios','📱 '+t('iphone')],['android','🤖 '+t('android')]],wiz.device,'device')}<p class="muted">${esc(t('detected',{d:wiz.device==='ios'?'iPhone':'Android'}))}</p>`;
 else if(p==='lang')B.innerHTML=`<div class="q">${esc(t('obLang'))}</div>`+Object.entries(I18N).map(([k,v])=>`<button class="choice${k===L?' on':''}" data-v="${k}" data-k="lang">${v.name}</button>`).join('');
 else if(p==='pick'){B.innerHTML=`<div class="q">${esc(t('pickQ'))}</div><div class="cards">`+
   [['morning','☀️',t('schoolM')],['bedtime','🌙',s.bName],['homework','🎒',t('afterSchool')],['custom','✨',t('makeOwn')]].map(([v,e,l])=>`<button class="card" data-pick="${v}"><span class="e">${e}</span>${esc(l)}</button>`).join('')+'</div>';
  B.querySelectorAll('[data-pick]').forEach(c=>c.onclick=()=>{const v=c.dataset.pick;if(wiz.type!==v){wiz.type=v;wiz.items=template(v);wiz.draft=null;wiz.draftType=null;wiz.customName=false;wiz.customEmoji=false;wiz.customColor=false}wiz.page='steps';renderOb()})}
 else if(p==='steps'){const on=wiz.items.filter(x=>x.on).length;
  B.innerHTML=`<div class="q">${esc(t('stepsQ'))}</div><p class="muted small">${esc(t('dragHint'))} · ✓ ${on}</p><ul class="slist" id="slist">`+
   wiz.items.map((x,n)=>`<li class="srow ${x.on?'on':'off'}" data-n="${n}"><span class="h" aria-label="drag">☰</span><span class="e">${x.emoji}</span><button class="tx" data-tg="${n}">${esc(x.weather?t('weatherStep'):x.text)}<br><span class="tag">${esc(tag(x))}</span></button><button class="mv" data-ex="${n}" aria-label="more">⏱</button><span style="display:flex;flex-direction:column"><button class="mv" data-u="${n}" aria-label="up">↑</button><button class="mv" data-d="${n}" aria-label="down">↓</button></span><button class="ck" data-tg="${n}">${x.on?'✓':'+'}</button></li>`).join('')+
   `</ul><div class="inrow"><input id="ownIn" autocapitalize="sentences" placeholder="${esc(t('addOwn'))}"><button id="ownAdd">＋</button>${micBtn('ownIn')}</div>`;
  B.querySelectorAll('[data-tg]').forEach(b=>b.onclick=()=>{const x=wiz.items[b.dataset.tg];x.on=!x.on;renderOb()});
  B.querySelectorAll('[data-ex]').forEach(b=>b.onclick=()=>openSheet(wiz.items[b.dataset.ex]));
  const mv=(n,d)=>{const m=n+d;if(m<0||m>=wiz.items.length)return;[wiz.items[n],wiz.items[m]]=[wiz.items[m],wiz.items[n]];renderOb()};
  B.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>mv(+b.dataset.u,-1));B.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>mv(+b.dataset.d,1));
  const add=()=>{const v=capFirst($('ownIn').value.trim());if(v){wiz.items.push({text:v,emoji:'⭐',on:true});renderOb();$('ownIn').focus()}};$('ownAdd').onclick=add;$('ownIn').onkeydown=e=>{if(e.key==='Enter')add()};
  wireDrag($('slist'));wireMics()}
 else if(p==='look'){const r=wiz.draft;B.innerHTML=`<div class="q">${esc(t('lookQ'))}</div><div class="bigicon" style="background:${r.color}">${r.emoji}</div>
  <div class="inrow"><input id="rnIn" autocapitalize="sentences" value="${esc(r.name)}" aria-label="${esc(t('rName'))}">${micBtn('rnIn')}</div><span id="rnInErr" class="fieldErr" hidden></span>
  <div class="chips">${EMOJIS.map(e=>`<button class="chip emo${r.emoji===e?' on':''}" data-e="${e}">${e}</button>`).join('')}</div>
  <div class="chips">${COLORS.map(c=>`<button class="sw${r.color===c?' on':''}" data-c2="${c}" style="background:${c}"></button>`).join('')}</div>
  <label>⏰ ${esc(t('doneBy'))}<input type="time" id="dbIn" value="${r.doneBy||''}"></label>`;
  $('rnIn').oninput=e=>{const el=e.target;const pos=el.selectionStart;const cap=capFirst(el.value);if(cap!==el.value){el.value=cap;try{el.setSelectionRange(pos,pos)}catch(_){}}r.name=el.value;wiz.customName=true;el.classList.remove('inputErr');if($('rnInErr')){$('rnInErr').hidden=true;$('rnInErr').textContent=''}};
  $('dbIn').onchange=e=>r.doneBy=e.target.value;
  B.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{r.emoji=b.dataset.e;wiz.customEmoji=true;renderOb()});B.querySelectorAll('[data-c2]').forEach(b=>b.onclick=()=>{r.color=b.dataset.c2;wiz.customColor=true;renderOb()});wireMics()}
 else if(p==='prefs'){const m=setting('mode','touch'),kn=kidName(activeKid()),shownKn=isDefaultPersonName(kn)?'':kn;
  B.innerHTML=`<div class="q">${esc(t('childQ'))}</div><div class="inrow"><input id="kidIn" value="${esc(shownKn)}" placeholder="${esc(t('personDef',{n:1})||'Person 1')}">${micBtn('kidIn')}</div><span id="kidInErr" class="fieldErr" hidden></span>
   <div class="q" style="margin-top:20px">${esc(t('modeQ'))}</div>${choice([['touch','👆 '+t('touch')],['voice','🎤 '+t('voice')]],m,'mode')}`+(m==='voice'?`<p class="muted">${esc(wiz.device==='ios'?t('speechIOS'):t('speechAndroid'))}</p>`:'');
  $('kidIn').oninput=e=>{const r=validatePersonName(e.target.value),err=$('kidInErr');if(!r.ok){e.target.classList.add('inputErr');err.textContent=r.error;err.hidden=false;return}e.target.classList.remove('inputErr');err.textContent='';err.hidden=true;setKidName(r.value)};wireMics()}
 else if(p==='hs')renderHS(B,OB_R);
 B.querySelectorAll('.choice').forEach(b=>b.onclick=()=>{const k=b.dataset.k,v=b.dataset.v;
  if(k==='device'){wiz.device=v;LS.set('device',v)}else if(k==='lang'){if(langOK(v)){L=v;LS.set('lang',v);wiz.type=null}}else if(k==='mode')LS.set('mode',v);renderOb()})}
function openSheet(x){const dn=dayNames(),el=$('sheetIn');const draw=()=>{const mins=x.wait?x.wait/60:0;
 el.innerHTML=`<div class="q">${x.emoji} ${esc(x.weather?t('weatherStep'):x.text)}</div><b>⏱ ${esc(t('giveTime'))}</b><div class="chips">`+[0,1,2,5,10].map(m=>`<button class="chip${mins===m?' on':''}" data-m="${m}">${m?m+' '+esc(t('minutes')):esc(t('noTimer'))}</button>`).join('')+
  `</div>`+(mins?`<b>🔔 ${esc(t('nagWhen'))}</b><div class="chips"><button class="chip${x.nag?'':' on'}" data-ng="0">➡️ ${esc(t('nagMove'))}</button><button class="chip${x.nag?' on':''}" data-ng="1">🔔 ${esc(t('nagStep'))}</button></div>`:'')+`<b>📅 ${esc(t('someDays'))}</b><div class="chips">`+dn.map((d,j)=>`<button class="chip${!x.days||x.days.includes(j)?' on':''}" data-dd="${j}">${d}</button>`).join('')+`</div><button class="big" id="sheetOk">${esc(t('okB'))}</button>`;
 el.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{const m=+b.dataset.m;if(m){x.wait=m*60;if(!x.nag)x.auto=true}else{delete x.wait;delete x.auto;delete x.nag}draw()});
 el.querySelectorAll('[data-ng]').forEach(b=>b.onclick=()=>{if(b.dataset.ng==='1'){x.nag=true;delete x.auto}else{delete x.nag;x.auto=true}draw()});
 el.querySelectorAll('[data-dd]').forEach(b=>b.onclick=()=>{const j=+b.dataset.dd;let d=x.days||[0,1,2,3,4,5,6];d=d.includes(j)?d.filter(z=>z!==j):[...d,j].sort();if(!d.length)return;x.days=d.length===7?undefined:d;if(!x.days)delete x.days;draw()});
 $('sheetOk').onclick=()=>{$('sheet').hidden=true;renderOb()}};draw();$('sheet').hidden=false}
$('sheet').onclick=e=>{if(e.target.id==='sheet'){$('sheet').hidden=true;renderOb()}};
function wireDrag(list){list.querySelectorAll('.h').forEach(h=>h.onpointerdown=e=>{e.preventDefault();const li=h.closest('li');let from=+li.dataset.n;li.classList.add('drag');
 const mv=ev=>{ev.preventDefault();const over=document.elementFromPoint(ev.clientX,ev.clientY);const tli=over&&over.closest&&over.closest('#slist li');
  if(ev.clientY<60)window.scrollBy(0,-12);else if(ev.clientY>innerHeight-60)window.scrollBy(0,12); // auto-scroll on long lists
  if(!tli||tli===li)return;const to=+tli.dataset.n;const it=wiz.items.splice(from,1)[0];wiz.items.splice(to,0,it);(to>from?tli.after(li):tli.before(li));[...list.children].forEach((c,i)=>c.dataset.n=i);from=to};
 const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);li.classList.remove('drag');renderOb()};
 addEventListener('pointermove',mv,{passive:false});addEventListener('pointerup',up);addEventListener('pointercancel',up)})}
$('obBack').onclick=()=>{const i=wiz.pages.indexOf(wiz.page);if(i>0){wiz.page=wiz.pages[i-1];renderOb()}else if(!wiz.single&&(wiz.fromHome||LS.get('setupDone',false)||Object.keys(allR()).length>0)){wiz={};home()}};
$('obNext').onclick=()=>{const p=wiz.page;
 if(p==='hs'){wiz={};return home()}
 if(p==='steps'){if(!wiz.items.some(x=>x.on))return;const keep=(wiz.draft&&wiz.draftType===wiz.type)?wiz.draft:null;wiz.draft=makeRoutine(wiz.type,wiz.items);wiz.draftType=wiz.type;if(keep){wiz.draft.id=keep.id;if(wiz.customName)wiz.draft.name=keep.name;if(wiz.customEmoji)wiz.draft.emoji=keep.emoji;if(wiz.customColor)wiz.draft.color=keep.color;wiz.draft.doneBy=keep.doneBy}}
 if(p==='look'&&wiz.draft){
  const nm=capFirst((wiz.draft.name||'').trim())||t('makeOwn');
  if(isDuplicateRoutineName(nm,activeKid(),wiz.draft.id)){
   if($('rnIn')){$('rnIn').classList.add('inputErr');$('rnIn').focus()}
   if($('rnInErr')){$('rnInErr').textContent=DUP_ROUTINE_MSG;$('rnInErr').hidden=false}
   return;
  }
  wiz.draft.name=nm;
 }
 if(p==='prefs'&&$('kidIn')){const vr=validatePersonName($('kidIn').value),err=$('kidInErr');if(!vr.ok){$('kidIn').classList.add('inputErr');if(err){err.textContent=vr.error;err.hidden=false}$('kidIn').focus();return}setKidName(vr.value)}
 if(isCreatePage(p)&&wiz.draft){
  const nm=capFirst((wiz.draft.name||'').trim())||t('makeOwn');
  if(isDuplicateRoutineName(nm,activeKid(),wiz.draft.id)){
   if($('rnIn')){$('rnIn').classList.add('inputErr');$('rnIn').focus()}
   if($('rnInErr')){$('rnInErr').textContent=DUP_ROUTINE_MSG;$('rnInErr').hidden=false}
   return;
  }
  LS.set('setupDone',true);ensureKidNamed(activeKid());wiz.draft.kid=activeKid();const R=allR();wiz.draft.name=nm;R[wiz.draft.id]=wiz.draft;saveR(R);OB_R=wiz.draft;syncHomeUrl(wiz.draft)
 }
 wiz.page=wiz.pages[wiz.pages.indexOf(p)+1];renderOb()};
// ---------- children ----------
function kids(){let k=LS.get('kids',null);if(k===null){k=[{id:'k1',name:setting('kid','')}];LS.set('kids',k);LS.set('kidActive','k1')}return Array.isArray(k)?k:[]}
const activeKid=()=>{const k=kids();if(!k.length)return null;const a=setting('kidActive',k[0].id);return k.some(x=>x.id===a)?a:k[0].id};
const kidName=id=>id?((kids().find(x=>x.id===id)||{}).name||''):'';
function setKidName(n){const k=kids(),a=activeKid();k.forEach(x=>{if(x.id===a)x.name=n});LS.set('kids',k);queueSyncUrl()}
// ---------- home-screen entry per routine ----------
// Pack setup into the QUERY STRING (?share=1&r=&d=) — iMessage and many apps strip #hash.
// d= is compact JSON (short keys) + optional deflate-raw ('z' prefix), always base64url (no +/).
function b64str(s){return btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function b64(o){return b64str(typeof o==='string'?o:JSON.stringify(o))}
function unb64(s){try{s=String(s).replace(/ /g,'+').replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return JSON.parse(decodeURIComponent(escape(atob(s))))}catch(e){return null}}
function u8ToB64url(u8){let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,Math.min(i+0x8000,u8.length)));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function b64urlToU8(s){s=String(s).replace(/ /g,'+').replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const bin=atob(s),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);return u8}
function cStep(x){if(typeof x==='string')return x;if(x&&x.weather)return{w:1};const o={t:x.text};if(x.emoji&&x.emoji!=='⭐')o.e=x.emoji;if(x.wait)o.s=x.wait;if(x.auto!=null)o.a=x.auto===true?1:x.auto;if(x.days&&x.days.length)o.d=x.days;if(x.nag)o.g=1;return o}
function xStep(x){if(typeof x==='string')return{text:x};if(x&&x.w)return{weather:true};const o={text:x.t||x.text||''};if(x.e||x.emoji)o.emoji=x.e||x.emoji;if(x.s||x.wait)o.wait=x.s||x.wait;if(x.a!=null||x.auto!=null)o.auto=x.a!=null?(x.a===1?true:x.a):x.auto;if(x.d||x.days)o.days=x.d||x.days;if(x.g||x.nag)o.nag=true;return o}
function cRoutine(r){return{i:r.id,n:r.name,e:r.emoji,c:r.color,l:r.lang||L,k:r.kid,m:r.calm?1:0,b:r.doneBy||'',s:(r.steps||[]).map(cStep)}}
function xRoutine(o){if(!o)return null;if(o.id&&o.steps)return o;return{id:o.i||o.id,name:o.n||o.name,emoji:o.e||o.emoji||'⭐',color:o.c||o.color||'#4f46e5',lang:o.l||o.lang||L,kid:o.k||o.kid,calm:!!(o.m||o.calm),doneBy:o.b||o.doneBy||'',steps:(o.s||o.steps||[]).map(xStep)}}
// v1.2.19: a shared link carries ONLY the selected person's own routines (never leaking other profiles' routines)
function shareRoutines(r){const R=allR();let kid=null;try{kid=(r&&r.kid)||activeKid()}catch(e){}
 const list=Object.values(R).filter(x=>x&&x.steps&&x.steps.length&&(kid?x.kid===kid:!x.kid));
 if(r&&r.steps&&r.steps.length&&(!kid||!r.kid||r.kid===kid)&&!list.some(x=>x.id===r.id))list.unshift(r);
 const seen=new Set(),out=[];list.forEach(x=>{const k=(x.name||'')+'|'+JSON.stringify(x.steps);if(seen.has(k)||seen.has('#'+x.id))return;seen.add(k);seen.add('#'+x.id);out.push(x)});return out}
function packSetup(r,withList){let kn='';try{kn=kidName(r.kid||activeKid())}catch(e){}
 const o=packSetup0(r,kn);if(withList){const rs=shareRoutines(r);if(rs.length)o.rs=rs.map(cRoutine)}return o}
function packSetup0(r,kn){
 return{v:1,r:cRoutine(r),k:kn,m:setting('mode','touch'),l:L,u:setting('tempUnit','auto'),p:setting('praise','every'),c:setting('checkin',120),w:setting('weather',true)?1:0,d:setting('device',wiz.device||null),y:setting('country',null),ct:cityPack()}}
function unpackSetup(data){if(!data)return null;data=Object.assign({},data);if(data.r)data.r=xRoutine(data.r);if(Array.isArray(data.rs))data.rs=data.rs.map(xRoutine).filter(x=>x&&x.id);
 if(data.kidName==null&&data.k!=null)data.kidName=data.k;if(data.mode==null&&data.m!=null)data.mode=data.m;
 if(data.lang==null&&data.l!=null)data.lang=data.l;if(data.tempUnit==null&&data.u!=null)data.tempUnit=data.u;
 if(data.praise==null&&data.p!=null)data.praise=data.p;if(data.checkin==null&&data.c!=null)data.checkin=data.c;
 if(data.weather==null&&data.w!=null)data.weather=!!data.w;if(data.device==null&&data.d!=null)data.device=data.d;
 if(data.country==null&&data.y!=null)data.country=data.y;if(data.city==null&&data.ct!=null)data.city=data.ct;if(data.nagStyle==null&&data.g!=null)data.nagStyle=data.g;return data}
function encodePack(o){return b64(o)} // sync: compact JSON + base64url
async function encodePackZ(o){const json=JSON.stringify(o);try{if(typeof CompressionStream!=='undefined'){
  const ab=await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();
  const z='z'+u8ToB64url(new Uint8Array(ab));if(z.length<b64str(json).length)return z}}catch(e){}return b64str(json)}
function decodePack(s){if(!s)return null;if(s.charAt(0)==='z')return null; // needs async inflate
 return unpackSetup(unb64(s))}
async function decodePackAny(s){if(!s)return null;if(s.charAt(0)==='z'){try{
  const u8=b64urlToU8(s.slice(1));const ab=await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
  return unpackSetup(JSON.parse(new TextDecoder().decode(ab)))}catch(e){return null}}
 return unpackSetup(unb64(s))}
async function extractPack(url){try{const u=new URL(url,location.origin);let data=null,id=u.searchParams.get('r');
  let share=u.searchParams.get('share')==='1';
  const child=u.searchParams.get('child')==='1';
  const single=u.searchParams.get('single')==='1';
  const dq=u.searchParams.get('d');if(dq)data=await decodePackAny(dq);
  // Legacy: packed payload in #d= / #r= (iMessage strips hash — kept for Safari / in-place open)
  if(!data&&u.hash){const h=u.hash.charAt(0)==='#'?u.hash.slice(1):u.hash;let dv=null,hv=null;
   try{const sp=new URLSearchParams(h.charAt(0)==='/'?h.slice(1):h);dv=sp.get('d');hv=sp.get('r')}catch(e){}
   if(!dv){const m=/(?:^|[?&#/])d=([\s\S]*)/.exec(h);if(m)dv=m[1]}
   if(!id&&hv)id=hv;
   if(!id){const m=/(?:^|[?&#/])r=([^&]+)/.exec(h);if(m)id=decodeURIComponent(m[1])}
   if(dv){try{data=await decodePackAny(decodeURIComponent(dv))}catch(e){data=await decodePackAny(dv)}}}
  if(!id&&data&&data.r)id=data.r.id;
  if(data&&data.r)share=true; // any packed routine → force-import path
  return{id,data,share,child,single}}catch(e){return{id:null,data:null,share:false,child:false,single:false}}}
function launchUrl(r){const d=encodePack(packSetup(r)),id=encodeURIComponent(r.id);
  return location.origin+location.pathname+'?r='+id+'&d='+d}
// child=1 FIRST so truncated iOS home-screen URLs still force child mode in that storage
function childPinUrl(r,packed){r=r||primaryRoutine();const base=location.origin+location.pathname;
  if(!r)return base+'?child=1';
  // Prefer the parent's compressed pack (short URL → iOS pins it intact)
  const d=packed||LS.get('pin_'+r.id,null)||encodePack(packSetup(r,true));
  return base+'?child=1&share=1&r='+encodeURIComponent(r.id)+'&d='+encodeURIComponent(d)}
// v1.2.19 + v1.3.4: individual routine home-screen install URL targets ONLY that single routine (never opens all routines)
function singlePinUrl(r){const base=location.origin+location.pathname;
  if(!r)return base;
  const d=encodePack(packSetup(r,false));
  const pre=(isChildMode()||LS.get('seenShare',false))?'child=1&share=1&':'';
  return base+'?'+pre+'single=1&r='+encodeURIComponent(r.id)+'&d='+encodeURIComponent(d)}
function singleInstallUrl(r){const u=singlePinUrl(r);return u+(u.includes('?')?'&':'?')+'install=1'}
function allInstallUrl(){const first=sharedList()[0]||primaryRoutine();const u=childPinUrl(first);return u+(u.includes('?')?'&':'?')+'install=all'}
const PUBLIC_BASE='https://digimaa.app/';
function shareChildUrl(r,packed){r=r||primaryRoutine();if(!r)return PUBLIC_BASE+'?child=1';
  const d=packed||encodePack(packSetup(r));
  // child=1 first (short); then share + pack. iMessage-safe query only.
  return PUBLIC_BASE+'?child=1&share=1&r='+encodeURIComponent(r.id)+'&d='+encodeURIComponent(d)}
function toast(msg){let el=$('toast');if(!el){el=document.createElement('div');el.id='toast';el.className='toast';document.body.appendChild(el)}
 el.textContent=msg;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('on'),2200)}
function resolveShareRoutine(r){r=r||OB_R||primaryRoutine();if(!r)return null;
  try{const live=allR()[r.id];if(live)r=live}catch(e){}
  if(!r.steps||!r.steps.length)return null;return r}
async function sendToChild(r,opts){markParentDevice();opts=opts||{};const singleOnly=!!opts.single;
  r=resolveShareRoutine(r);if(!r){toast(t('bringHelp'));return}
  // v1.3.4 (#3/#11): single-routine share packs ONLY that routine; profile-level share packs all routines for that profile
  const packed=await encodePackZ(packSetup(r,!singleOnly));
  const url=shareChildUrl(r,packed);
  if(/#d=/.test(url)){toast('Update DigiMaa (v'+APP_VER+') — old link format');return}
  if(url.length>2200)console.warn('DigiMaa share URL long',url.length);
  const nm=kidName(r.kid||activeKid())||'…';
  const title=r.name||'DigiMaa',text=t('sendChildText',{r:r.name,n:nm})+'\n'+url;
  if(navigator.share){try{await navigator.share({title,text,url});toast('v'+APP_VER);return}catch(e){if(e&&e.name==='AbortError')return}}
  const done=()=>toast(t('linkCopied')+' · v'+APP_VER);
  if(navigator.clipboard&&navigator.clipboard.writeText){try{await navigator.clipboard.writeText(url);done();return}catch(e){}}
  const ta=document.createElement('textarea');ta.value=url;document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch(e){}ta.remove();done()}
function primaryRoutine(){const R=allR();let kid=null;try{kid=activeKid()}catch(e){}
  const list=Object.values(R).filter(r=>r&&(kid?r.kid===kid:!r.kid));return list[0]||null}
function pinUrlKeep(r){try{const u=new URL(location.href);return !!r&&u.searchParams.get('child')==='1'&&u.searchParams.get('r')===r.id&&!!u.searchParams.get('d')}catch(e){return false}}
function syncHomeUrl(r){if(NATIVE||isStandalone())return;
 // v1.3.4 (#5/#6): never let a queued saveR()->syncHomeUrl() clobber a dedicated single-routine or all-routines install manifest/URL!
 if(/[?&](?:install=(?:1|all)|single=1)(?:&|$)/.test(location.search))return;
 r=r||primaryRoutine();
 if(!r){if(!/\?r=/.test(location.search)&&!/#d=/.test(location.hash))return;history.replaceState(null,'',location.pathname);setHeadFor(null);return}
 // Never strip child=1/share=1 — iOS Add-to-Home-Screen pins whatever URL is showing
 const pinChild=isChildMode()||!!LS.get('seenShare',false)||/[?&](child|share)=1/.test(location.search);
 if(pinChild){
  if(!pinUrlKeep(r)){const url=childPinUrl(r);if(location.href!==url)history.replaceState(null,'',url)}
  setHeadFor(null,{all:true});return
 }
 const url=launchUrl(r);
 if(location.href!==url)history.replaceState(null,'',url);setHeadFor(r)}
function iconDataUrl(r,size=180){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');g.fillStyle=r.color||'#4f46e5';g.fillRect(0,0,size,size);
 g.font=`${size*.6}px serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(r.emoji||'⭐',size/2,size*.55);return c.toDataURL('image/png')}
function setHeadFor(r,opts){opts=opts||{};const isAll=!!opts.all,isSingle=!!opts.single;
 const title=isAll?'DigiMaa Routines':(r?r.name:'DigiMaa');
 document.title=title;if($('appTitle'))$('appTitle').content=title;
 if($('touchIcon'))$('touchIcon').href=isAll?'child-icon-192.png':(r?iconDataUrl(r,180):'icon-192.png');
 _manifestMode=isAll?'all':(r&&isSingle?'single:'+r.id:(r?'routine:'+r.id:'default'));
 if(IOS_UA){ensureStaticManifest();return}
 let man=$('manifest');if(!man){man=document.createElement('link');man.rel='manifest';man.id='manifest';document.head.appendChild(man)}
 if(isAll){const first=sharedList()[0]||primaryRoutine();
  if(!first){man.href='manifest.webmanifest';return}
  const d=LS.get('pin_'+first.id,null)||encodePack(packSetup(first,true));
  man.href=`manifest.webmanifest?all=1&ch=1&r=${encodeURIComponent(first.id)}&d=${encodeURIComponent(d)}`;return}
 if(!r){man.href='manifest.webmanifest';return}
 const d=encodePack(packSetup(r,false));
 man.href=`manifest.webmanifest?${(isChildMode()||LS.get('seenShare',false))?'ch=1&':''}${isSingle?'single=1&':''}r=${encodeURIComponent(r.id)}&n=${encodeURIComponent(r.name)}&e=${encodeURIComponent(r.emoji||'⭐')}&c=${encodeURIComponent(r.color||'#4f46e5')}&d=${encodeURIComponent(d)}`}
function importSetup(data,id,asChild,opts){opts=opts||{};if(!data||!data.r)return false;data=unpackSetup(data);const rid=id||data.r.id;if(!rid)return false;
  if(data.lang&&langOK(data.lang)){L=data.lang;LS.set('lang',L)} // hidden/unknown language codes in shared links: stay in English
  if(data.mode)LS.set('mode',data.mode);if(data.tempUnit)LS.set('tempUnit',data.tempUnit);if(data.praise)LS.set('praise',data.praise);
  if(data.checkin!=null)LS.set('checkin',data.checkin);if(data.weather!=null)LS.set('weather',!!data.weather);
  if(data.device)LS.set('device',data.device);if(data.country)LS.set('country',data.country);if(data.city){const c=cityUnpack(data.city);if(c)LS.set('city',c)} // old share links may still carry nagStyle; ignore it
  const R=allR();const prev=R[rid];R[rid]=data.r;
  if(asChild||(prev&&prev.fromShare)){R[rid].fromShare=true;enableChildMode()}
  if(data.kidName){const k=kids();let c=k.find(x=>x.name===data.kidName);if(!c){if(k.length===1&&!k[0].name){k[0].name=data.kidName;c=k[0]}else{c={id:'k'+Date.now().toString(36),name:data.kidName};k.push(c)}LS.set('kids',k)}
   R[rid].kid=c.id;LS.set('kidActive',c.id)}
  // v1.2.15: the link's list replaces every routine that came from an earlier link (deleted or duplicate ones disappear).
  // Routines this device made itself are never touched.
  if(Array.isArray(data.rs)&&data.rs.length&&R[rid]&&R[rid].fromShare){
   // v1.3.4 (#10): preserve the exact routine order from data.rs instead of forcing rid to index 0
   const orderedIds=[],idSet=new Set(),kidId=R[rid].kid;
   data.rs.forEach(x=>{if(!x||!x.id||idSet.has(x.id))return;idSet.add(x.id);orderedIds.push(x.id);if(x.id===rid)return;const y=clone(x);y.fromShare=true;if(data.kidName)y.kid=kidId;R[x.id]=y});
   if(!idSet.has(rid)){idSet.add(rid);orderedIds.push(rid)}
   Object.keys(R).forEach(k=>{if(!idSet.has(k)&&R[k]&&R[k].fromShare)delete R[k]});
   LS.set('shareIds',orderedIds)}
  else if(R[rid]&&R[rid].fromShare&&!opts.single){
   Object.keys(R).forEach(k=>{if(k!==rid&&R[k]&&R[k].fromShare)delete R[k]});
   LS.set('shareIds',[rid])}
  else if(R[rid]&&R[rid].fromShare&&opts.single){/* v1.3.5 (#9): single-routine shortcut never pollutes the all-routines shareIds list */}
  saveR(R);return true}
function sharedList(){const R=allR(),s=LS.get('shareIds',null);let list=Object.values(R).filter(Boolean);
 if(Array.isArray(s)&&s.length){const f=s.map(id=>R[id]).filter(Boolean);if(f.length)list=f}
 const seen=new Set();return list.filter(x=>{const k=(x.name||'')+'|'+JSON.stringify(x.steps||[]);if(seen.has(k))return false;seen.add(k);return true})}
function routineCode(r){r=resolveShareRoutine(r);return r?encodePack(packSetup(r,true)):''}
function copyRoutineCode(){const code=routineCode();if(!code)return;const done=()=>{[$('copyCodeBtn'),$('copyCodeHome')].forEach(b=>{if(b)b.textContent=t('codeCopied')})};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(code).then(done).catch(fallback);else fallback();
  function fallback(){const ta=document.createElement('textarea');ta.value=code;document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch(e){}ta.remove();done()}}
function showAskResend(){applyLang();show('bring');const sec=$('bring');
  sec.innerHTML='<div class="childGreet">👋</div><h2 style="text-align:center">'+esc(t('askResendT'))+'</h2><p style="text-align:center;font-size:1.2em">'+esc(t('askResendB'))+'</p>'}
function showBringOver(){applyLang();show('bring');$('bringIn').value='';$('bringGo').onclick=async()=>{const raw=($('bringIn').value||'').trim();
  let data=await decodePackAny(raw);if(!data){const ex=await extractPack(raw.startsWith('http')?raw:PUBLIC_BASE+'?'+raw);data=ex.data;if(data&&ex.id&&data.r&&!data.r.id)data.r.id=ex.id}
  if(!data||!data.r){alert(t('bringHelp'));return}
  importSetup(data,data.r.id);home();if(canRun())start(data.r.id)}}
function showHSAfterSave(r){if(!r)return home();if(NATIVE||isStandalone())return home();OB_R=r;wiz={page:'hs',single:true};show('ob');renderOb()}
function openHomeScreenModal(r,opts){opts=opts||{};const isAll=!!opts.all;_hsModalCtx={r,opts};
 let m=$('hsModal');if(m)m.remove();m=document.createElement('div');m.id='hsModal';m.className='askBox';
 m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');
 const title=isAll?'Add all routines to home screen':t('homeTitle',{r:(r&&r.name)||'DigiMaa'});
 const iconHtml=isAll?'<div class="bigicon" style="background:linear-gradient(135deg,#06b6d4,#0284c7)">⭐</div>':`<div class="bigicon" style="background:${(r&&r.color)||'#4f46e5'}">${(r&&r.emoji)||'⭐'}</div>`;
 const expectedMode=isAll?'all':(r?'single:'+r.id:'default');
 const canPrompt=!NATIVE&&!isStandalone()&&!isInAppBrowser()&&deferredPrompt&&_manifestMode===expectedMode;
 const cleanTarget=isAll?childPinUrl(sharedList()[0]||primaryRoutine()):singlePinUrl(r);
 let body='';
 if(PLATFORM==='android'&&!isAll&&r&&NP('RoutineShortcuts')){
  body=`<p>${esc(t('hsNativeA',{r:r.name}))}</p><button type="button" class="big" id="hsModalPin">📲 ${esc(t('pin'))}</button>`;
 }else if(PLATFORM==='ios'&&!isAll&&r){
  body=`<p>${esc(t('hsNativeI',{r:r.name}))}</p><code id="hsModalLnk">digimaa://run?r=${r.id}</code><button type="button" id="hsModalCp">${esc(t('copyLink'))}</button>`;
 }else if(isInAppBrowser()||isStandalone()||opts.standaloneGuide){
  const targetUrl=opts.standaloneGuide?childPinUrl(sharedList()[0]||primaryRoutine()):cleanTarget;
  const openHref=(!IOS_UA&&/Android/i.test(navigator.userAgent||''))?androidChromeIntent(targetUrl):targetUrl;
  const guideMsg=opts.standaloneGuide
   ?'DigiMaa is already installed on this device. Open your routines link in Chrome and tap Chrome’s menu (⋮) → “Add to Home screen” → “Create shortcut” to add extra home-screen icons for individual routines.'
   :(isAll?'Open this link in Chrome or Safari, then tap “Add to Home screen” to install DigiMaa Routines.':'Open this link in Chrome or Safari, then tap “Add to Home screen” to add a shortcut for '+((r&&r.name)||'this routine')+'.');
  body=`<p>${esc(guideMsg)}</p><a class="big" id="hsModalBrowser" style="text-align:center;text-decoration:none" href="${esc(openHref)}" target="_blank" rel="noopener">🌐 Open in Chrome</a><button type="button" id="hsModalCopyUrl" style="width:100%;margin-top:6px">📋 Copy link for Chrome</button>`;
 }else if(IOS_UA){
  const lead=isAll?'Add all your DigiMaa routines to your Home Screen:':t('hsIOSTitle',{r:(r&&r.name)||'DigiMaa'});
  body=`<div class="hsGuide"><p class="hsLead">${esc(lead)}</p><ol class="hsSteps"><li><div class="hsIcon share" aria-hidden="true"><svg viewBox="0 0 24 24" width="36" height="36"><path fill="#4f46e5" d="M12 3l4 4h-3v8h-2V7H8l4-4zm-7 14h14v2H5v-2z"/></svg></div><div>${esc(t('hsIOS1'))}</div></li><li><div class="hsIcon">＋⬜</div><div>${esc(t('hsIOS2'))}</div></li><li><div class="hsIcon">✓</div><div>${esc(t('hsIOS3'))}</div></li></ol></div>`;
 }else if(canPrompt){
  body=`<p>${esc(title)}</p><button type="button" class="big" id="hsModalInstall">📲 ${esc(t('hsAdd'))}</button>`;
 }else{
  body=`<p>${esc(isAll?'If DigiMaa is already installed, Chrome only allows one installed app per site — tap Chrome’s menu (⋮) → “Add to Home screen” → “Create shortcut” to add DigiMaa Routines to your home screen.':'Android Chrome allows one direct app install per site. To add an icon for '+((r&&r.name)||'this routine')+', tap Chrome’s menu (⋮) → “Add to Home screen” → “Create shortcut”.')}</p>`;
 }
 m.innerHTML=`<div class="askIn hsModalIn"><div class="hsModalHead"><h3>${esc(title)}</h3><button type="button" class="hsCloseBtn" id="hsModalX" aria-label="Close">✕</button></div>${iconHtml}${body}<button type="button" class="big askNo" id="hsModalClose">Close</button></div>`;
 document.body.appendChild(m);
 const close=()=>{_hsModalCtx=null;m.remove();
  // When leaving an ?install=1 or ?install=all URL, restore the clean child/home URL
  if(!NATIVE&&/[?&]install=(?:1|all)(?:&|$)/.test(location.search)){
   const first=sharedList()[0]||primaryRoutine();
   if(isChildMode()&&first){history.replaceState(null,'',childPinUrl(first));setHeadFor(null,{all:true})}
   else if(first){history.replaceState(null,'',launchUrl(first));setHeadFor(first)}
  }};
 $('hsModalX').onclick=close;$('hsModalClose').onclick=close;
 m.onclick=e=>{if(e.target===m)close()};
 if($('hsModalPin'))$('hsModalPin').onclick=()=>{NP('RoutineShortcuts').pin({id:r.id,label:r.name,emoji:r.emoji,color:r.color}).then(()=>{close();toast('Added to home screen!')}).catch(e=>alert(e.message||e))};
 if($('hsModalCp'))$('hsModalCp').onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText($('hsModalLnk').textContent);$('hsModalCp').textContent=t('copied')};
 if($('hsModalCopyUrl'))$('hsModalCopyUrl').onclick=()=>{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(cleanTarget).then(()=>toast(t('linkCopied')||'Link copied!')).catch(()=>{});else toast(t('linkCopied')||'Link copied!')};
 if($('hsModalInstall'))$('hsModalInstall').onclick=async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();try{await deferredPrompt.userChoice}catch(e){}deferredPrompt=null;close()}}
async function triggerAddToHomeScreen(r,opts){opts=opts||{};const isAll=!!opts.all;
 if(!isAll&&r){
  if(PLATFORM==='android'&&NP('RoutineShortcuts')){
   try{await NP('RoutineShortcuts').pin({id:r.id,label:r.name,emoji:r.emoji,color:r.color});return}
   catch(e){openHomeScreenModal(r,{all:false});return}}
  if(!NATIVE&&!IOS_UA&&!isStandalone()){
   // v1.3.4 (#5): Chrome binds beforeinstallprompt to the manifest present at initial page load.
   // Navigate to a dedicated single-routine install URL so Chrome loads ONLY this routine's manifest!
   const expected='single:'+r.id;
   if(_manifestMode!==expected||!deferredPrompt){
    if(!/[?&]install=1(?:&|$)/.test(location.search)||new URLSearchParams(location.search).get('r')!==r.id){
     location.assign(singleInstallUrl(r));return
    }
   }
  }
  setHeadFor(r,{single:true});
  if(!NATIVE&&!isStandalone()&&deferredPrompt&&_manifestMode==='single:'+r.id){
   try{deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;return}catch(e){deferredPrompt=null}}
  openHomeScreenModal(r,{all:false});return
 }
 // All routines install (#6)
 if(!NATIVE&&!IOS_UA&&!isStandalone()){
  if(_manifestMode==='all'&&deferredPrompt){
   try{deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;return}catch(e){deferredPrompt=null}}
  if(!/[?&]install=all(?:&|$)/.test(location.search)){
   location.assign(allInstallUrl());return
  }
 }
 setHeadFor(null,{all:true});
 openHomeScreenModal(null,{all:true})}
function renderHS(B,r){const dev=setting('device',wiz.device||(IOS_UA?'ios':'android'));setHeadFor(r);
 // Keep child=1(+pack) in the URL so iOS Add-to-Home-Screen pins child mode into standalone storage
 const pinChild=!!(isChildMode()||wiz.child||wiz.share||/[?&](child|share)=1/.test(location.search));
 if(!NATIVE&&!(pinChild&&pinUrlKeep(r)))history.replaceState(null,'',pinChild?childPinUrl(r):launchUrl(r));
 let body='';
 if(PLATFORM==='android')body=`<p>${esc(t('hsNativeA',{r:r.name}))}</p><button class="big" id="pinBtn">📲 ${esc(t('pin'))}</button>`;
 else if(PLATFORM==='ios')body=`<p>${esc(t('hsNativeI',{r:r.name}))}</p><code id="lnk">digimaa://run?r=${r.id}</code><button id="cpBtn">${esc(t('copyLink'))}</button>`;
 else if(isStandalone())body=`<p class="muted">${esc(t('hsAlready'))}</p>`;
 else if(IOS_UA){
  body=`<p class="muted small">${esc(t('hsCheckUrl'))}</p>`;
  if(isIOSSafari())body+=`<div class="hsGuide"><p class="hsLead">${esc(t('hsIOSTitle',{r:r.name}))}</p>
   <ol class="hsSteps"><li><div class="hsIcon share" aria-hidden="true"><svg viewBox="0 0 24 24" width="36" height="36"><path fill="#4f46e5" d="M12 3l4 4h-3v8h-2V7H8l4-4zm-7 14h14v2H5v-2z"/></svg></div><div>${esc(t('hsIOS1'))}</div></li>
   <li><div class="hsIcon">＋⬜</div><div>${esc(t('hsIOS2'))}</div></li>
   <li><div class="hsIcon">✓</div><div>${esc(t('hsIOS3'))}</div></li></ol>
   <div class="hsArrow" aria-hidden="true"><span>${esc(t('hsIOSShare'))}</span><div class="hsShareBtn">□↑</div></div></div>`;
  else body+=`<p>${esc(t('hsIOSOther'))}</p><div class="hsGuide"><ol class="hsSteps"><li><div class="hsIcon share">□↑</div><div>${esc(t('hsIOS1'))}</div></li><li><div class="hsIcon">＋⬜</div><div>${esc(t('hsIOS2'))}</div></li><li><div class="hsIcon">✓</div><div>${esc(t('hsIOS3'))}</div></li></ol></div>`;
  body+=`<button class="big" id="copyCodeBtn">📋 ${esc(t('copyCode'))}</button>`}
 else{
  if(deferredPrompt)body=`<p>${esc(t('homeTitle',{r:r.name}))}</p><button class="big" id="installBtn">📲 ${esc(t('hsAdd'))}</button>`;
  else body=`<p>${esc(t('hsAndroidGuide',{r:r.name}))}</p>`;
  body+=`<button id="copyCodeBtn">📋 ${esc(t('copyCode'))}</button>`}
 B.innerHTML=`<div class="q">${esc(t('homeTitle',{r:r.name}))}</div><div class="bigicon" style="background:${r.color}">${r.emoji}</div><h3 style="text-align:center">${esc(r.name)}</h3>${body}
  ${(!NATIVE&&!isStandalone())?`<button class="ghost" id="notNow">${esc(t('later'))}</button>`:''}
  <button class="big" id="openR">${esc(t('openR'))}</button>`+(isChildMode()?'':`<button id="sendChildHS">📤 ${esc(t('sendChild'))}</button>`)+(setting('mode','touch')==='voice'?`<p class="muted">${esc(dev==='ios'?t('speechIOS'):t('speechAndroid'))}</p>`:'');
 // v1.2.15: a link with several routines shows all of them here (and Open routine shows exactly these)
 if(wiz.child||wiz.share||isChildMode()){const L2=sharedList();if(L2.length>1){const h=B.querySelector('h3'),box=document.createElement('div');box.className='shareList';
  const p=document.createElement('p');p.className='muted';p.textContent=t('shareList')+':';box.appendChild(p);
  L2.forEach(x=>{const d=document.createElement('div');d.className='shareItem';d.style.background=x.color||'#4f46e5';d.textContent=(x.emoji||'⭐')+' '+(x.name||'');box.appendChild(d)});
  if(h)h.after(box)}}
 if($('pinBtn')){if(!NP('RoutineShortcuts'))$('pinBtn').remove();else $('pinBtn').onclick=()=>NP('RoutineShortcuts').pin({id:r.id,label:r.name,emoji:r.emoji,color:r.color}).catch(e=>alert(e.message||e))}
 if($('cpBtn'))$('cpBtn').onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText($('lnk').textContent);$('cpBtn').textContent=t('copied')};
 if($('installBtn'))$('installBtn').onclick=async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();try{await deferredPrompt.userChoice}catch(e){}deferredPrompt=null;$('installBtn').hidden=true};
 if($('copyCodeBtn'))$('copyCodeBtn').onclick=copyRoutineCode;
 if($('notNow'))$('notNow').onclick=()=>{wiz={};home()};
 if($('sendChildHS'))$('sendChildHS').onclick=()=>sendToChild(r,{single:true});
 $('openR').onclick=()=>{if(!canRun())return show('paywall');if(isChildMode())return childHome();start(r.id,'ob')}}
// ---------- launching straight into a routine ----------
async function routeLaunch(url){const{id,data,share,child,single}=await extractPack(url);
 const installMode=(()=>{try{return new URL(url,location.origin).searchParams.get('install')||''}catch(e){return ''}})();
 try{const dq=new URL(url,location.origin).searchParams.get('d');const pid=id||(data&&data.r&&data.r.id);if(!single&&dq&&pid&&data&&data.r&&dq.length<4000)LS.set('pin_'+pid,dq)}catch(e){}
 // Standalone child icon whose link carried nothing usable → friendly message, never paste
 if((child||share)&&!(data&&data.r)&&!Object.keys(allR()).length&&(NATIVE||isStandalone())){enableChildMode();showAskResend();return true}
 // child=1 alone (e.g. truncated pin) still forces child mode in THIS storage profile
 if(child||share){LS.set('seenShare',true);enableChildMode()}
 if(!id&&!(data&&data.r)){if(child&&isChildMode()){childHome();return true}return false}
 const rid=id||(data&&data.r&&data.r.id);const empty=!Object.keys(allR()).length;
 let imported=false;
 const wantChild=!!(share||child);
 if(data&&data.r){
  if(share||child){ // parent→child / packed link: auto-sync cleanly in standalone Child app; otherwise import (confirm only if steps differ)
   const ex=allR()[rid];const different=ex&&JSON.stringify(ex.steps)!==JSON.stringify((data.r.steps||[]));
   if(isStandalone()&&!single){
    imported=!!importSetup(data,rid,wantChild,{single:false});
   }else if(ex&&different&&!confirm(t('loadFromParent'))){
    if(wantChild){enableChildMode();if(ex){ex.fromShare=true;const R=allR();R[rid]=ex;saveR(R)}}
   }else{
    imported=!!importSetup(data,rid,wantChild,{single});
   }
  }else if(empty||!allR()[rid])imported=!!importSetup(data,rid,false,{single})}
 if(wantChild)enableChildMode();
 const r=allR()[rid];if(!r)return false;
 if(imported||share)try{sessionStorage.setItem('dmShareImport',rid)}catch(e){}
 if(!canRun()){show('paywall');return true}
 // v1.3.5 (#6): strip install=1/all from URL after reading installMode so Chrome "Create shortcut" NEVER bookmarks the install modal!
 if(installMode==='1'&&single){
  if(wantChild)enableChildMode();
  if(!NATIVE){try{history.replaceState(null,'',singlePinUrl(r))}catch(e){}}
  setHeadFor(r,{single:true});
  if(isChildMode())childHome();else home();
  setHeadFor(r,{single:true});
  openHomeScreenModal(r,{all:false});return true}
 if(installMode==='all'){
  if(wantChild)enableChildMode();
  if(!NATIVE){try{history.replaceState(null,'',childPinUrl(r))}catch(e){}}
  setHeadFor(null,{all:true});
  childHome();
  openHomeScreenModal(null,{all:true});return true}
 // v1.3.7 (#5): Individual routine Home Screen icon (?single=1) ALWAYS opens that routine directly, even if another session was open
 if(single){
  if(active){active=false;paused=false;greetingPhase=false;run++;clr();Speech.stopSpeaking();Speech.pauseListening();releaseWake()}
  SINGLE_RID=rid;SINGLE_ROUTINE=r;
  if(wantChild)enableChildMode();
  setHeadFor(r,{single:true});
  start(rid,'single');return true}
 SINGLE_RID=null;SINGLE_ROUTINE=null;
 // v1.2.18+ & v1.3.7 (#4): Shared links open Simple mode and auto-sync updated routines in standalone Child app
 if(share||child||imported||!!data||isChildMode()){
  enableChildMode();
  if(!NATIVE&&!pinUrlKeep(r))history.replaceState(null,'',childPinUrl(r));
  setHeadFor(null,{all:true});
  childHome();
  if(imported&&isStandalone())toast('Routines updated!');
  return true}
 // Standalone / native parent pin → start directly
 if(NATIVE||isStandalone()){start(rid);return true}
 setHeadFor(r);$('lIcon').style.background=r.color;$('lIcon').textContent=r.emoji;$('lName').textContent=r.name;$('lStart').onclick=()=>start(rid);show('launch');return true}
// ---------- weather (optional, city typed by a parent; no GPS / location permission anywhere, v1.2.14) ----------
// The parent types a city once. Open-Meteo geocoding turns the NAME into the city's coordinates + country; the forecast then uses
// those city coordinates. Nothing about the device's location is read or sent. Decisions are made in °C; °F only for speaking.
const F_COUNTRIES=['US','PR','GU','VI','AS','MP','UM','LR','BS','BZ','KY','PW','FM','MH'];
let TEMP_C=null;
function regionFromDevice(){for(const l of [...(navigator.languages||[]),navigator.language,Intl.DateTimeFormat().resolvedOptions().locale]){try{const r=new Intl.Locale(l).maximize().region;if(r&&/^[A-Z]{2}$/.test(r))return r}catch(e){}}return null}
function useF(){const o=setting('tempUnit','auto');if(o==='F')return true;if(o==='C')return false;const ci=setting('city',null);const c=(ci&&ci.cc)||setting('country',null)||regionFromDevice();return F_COUNTRIES.includes(c)}
function timeoutFetch(url,ms){const c=new AbortController();const t=setTimeout(()=>c.abort(),ms);return fetch(url,{signal:c.signal,cache:'no-store',credentials:'omit'}).finally(()=>clearTimeout(t))}
// v1.3.7 (DM-079): on native Capacitor (Android/iOS), prefer CapacitorHttp with explicit Accept & User-Agent headers and responseType:'json' (handles both parsed object & JSON string), with fetch fallback
async function fetchJson(url,ms){
 const cap=window.Capacitor,isNat=!!(cap&&cap.isNativePlatform&&cap.isNativePlatform()),CH=isNat&&((cap.Plugins&&cap.Plugins.CapacitorHttp)||cap.CapacitorHttp);
 const hdrs={'Accept':'application/json','User-Agent':'DigiMaa/1.3.7 (https://digimaa.app)'};
 if(CH){
  try{
   const reqOpts={url,connectTimeout:ms,readTimeout:ms,responseType:'json',headers:hdrs};
   const r=typeof CH.get==='function'
    ?await CH.get(reqOpts)
    :(typeof CH.request==='function'?await CH.request(Object.assign({method:'GET'},reqOpts)):null);
   if(r&&r.status>=200&&r.status<300&&r.data!=null){
    const data=typeof r.data==='string'?JSON.parse(r.data):r.data;
    if(data&&typeof data==='object')return data;
   }
  }catch(e){}
 }
 const r=await timeoutFetch(url,ms);
 if(r&&r.ok)return await r.json();
 throw new Error('fetch-failed');
}
const okCity=c=>c&&typeof c.name==='string'&&isFinite(c.lat)&&isFinite(c.lon)&&Math.abs(c.lat)<=90&&Math.abs(c.lon)<=180;
function cityPack(){const c=setting('city',null);return okCity(c)?{n:c.label||c.name,a:c.lat,o:c.lon,c:c.cc||''}:null}
function cityUnpack(p){const c=p&&{name:String(p.n||p.name||'').slice(0,80),label:String(p.n||p.name||'').slice(0,80),lat:+(p.a??p.lat),lon:+(p.o??p.lon),cc:/^[A-Z]{2}$/.test(p.c||p.cc||'')?(p.c||p.cc):''};return okCity(c)?c:null}
function mapGeoResult(r){
 const label=[r.name,r.admin1,r.country].filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join(', ');
 return {name:label||r.name,label,lat:Math.round(r.latitude*100)/100,lon:Math.round(r.longitude*100)/100,cc:/^[A-Z]{2}$/.test(r.country_code||'')?r.country_code:''};
}
async function searchCities(query,count=6){
 const q=String(query||'').trim().slice(0,80);if(q.length<2)return [];
 const d=await fetchJson('https://geocoding-api.open-meteo.com/v1/search?count='+count+'&format=json&language='+encodeURIComponent(L)+'&name='+encodeURIComponent(q),6000);
 let arr=(d&&Array.isArray(d.results))?d.results:[];
 if(!arr.length&&q.includes(',')){
  const parts=q.split(',').map(s=>s.trim()).filter(Boolean);
  if(parts[0]&&parts[0].length>=2){
   const d2=await fetchJson('https://geocoding-api.open-meteo.com/v1/search?count=10&format=json&language='+encodeURIComponent(L)+'&name='+encodeURIComponent(parts[0]),6000);
   arr=(d2&&Array.isArray(d2.results))?d2.results:[];
   if(parts[1]){
    const hint=parts[1].toLowerCase();
    const filt=arr.filter(r=>[r.admin1,r.country,r.country_code].some(x=>x&&String(x).toLowerCase().includes(hint)));
    if(filt.length)arr=filt;
   }
  }
 }
 const seen=new Set();
 return arr.map(mapGeoResult).filter(c=>{if(!okCity(c)||seen.has(c.label))return false;seen.add(c.label);return true}).slice(0,count);
}
async function findCity(name){const list=await searchCities(name,1);return list[0]||null}
function hideCitySuggest(){const box=$('citySuggest');if(box){box.hidden=true;box.innerHTML=''}}
function selectCityObj(c){
 hideCitySuggest();
 if(!okCity(c))return;
 LS.set('city',c);if(c.cc)LS.set('country',c.cc);
 TEMP_C=null;WX=null;
 if($('city'))$('city').value=c.label||c.name;
 renderCity();queueSyncUrl();getWeather(true);
}
async function fetchCitySuggestions(q){
 const reqId=++_citySugReq;
 const box=$('citySuggest');if(!box)return;
 try{
  const list=await searchCities(q,6);
  if(reqId!==_citySugReq)return;
  if(!list.length){hideCitySuggest();return}
  box.innerHTML='';
  list.forEach(c=>{
   const li=document.createElement('li');li.setAttribute('role','option');li.textContent=c.label;
   li.onmousedown=e=>{e.preventDefault();selectCityObj(c)};
   li.onclick=()=>selectCityObj(c);
   box.appendChild(li);
  });
  box.hidden=false;
 }catch(e){if(reqId===_citySugReq)hideCitySuggest()}
}
function renderCity(msg){const c=setting('city',null),inp=$('city'),info=$('cityInfo');if(!inp||!info)return;if(document.activeElement!==inp)inp.value=okCity(c)?(c.label||c.name):'';
 info.textContent=msg||(okCity(c)?t('cityFound',{c:c.label||c.name}):t('cityHelp'))}
async function setCity(v){v=String(v||'').trim();const reqId=++_cityReq;hideCitySuggest();
 if(!v){LS.set('city',null);TEMP_C=null;WX=null;renderCity();queueSyncUrl();return}
 const cur=setting('city',null);if(okCity(cur)&&(cur.name.toLowerCase()===v.toLowerCase()||(cur.label||'').toLowerCase()===v.toLowerCase())){renderCity();return}
 renderCity('…');let c=null;try{c=await findCity(v)}catch(e){if(reqId!==_cityReq)return;return renderCity(t('cityErr'))}
 if(reqId!==_cityReq)return;
 if(!c)return renderCity(t('cityNone'));LS.set('city',c);if(c.cc)LS.set('country',c.cc);TEMP_C=null;WX=null;renderCity();queueSyncUrl();getWeather(true)}
// Forecast for the parent's city (cached 1 h). Cold → jacket, rain → raincoat/umbrella, hot → light clothes, sunscreen, water.
let WX=null,_wxFlight=null,_wxFlightKey='';
const RAIN_CODES=[51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99];
function parseWx(d){const c=d&&d.current,y=d&&d.daily;const tNow=c&&c.temperature_2m!=null?Number(c.temperature_2m):NaN;if(!Number.isFinite(tNow))return null;
 const ppRaw=y&&y.precipitation_probability_max&&y.precipitation_probability_max[0],tmRaw=y&&y.temperature_2m_max&&y.temperature_2m_max[0];
 const pp=ppRaw!=null?Number(ppRaw):NaN,tm=tmRaw!=null?Number(tmRaw):NaN;
 return {t:tNow,tmax:Number.isFinite(tm)?tm:tNow,rain:(Number.isFinite(pp)&&pp>=50)||(Number(c.precipitation)>0.1)||RAIN_CODES.includes(Number(c.weather_code))}}
function parseMetNoWx(d){
 const ts=d&&d.properties&&Array.isArray(d.properties.timeseries)?d.properties.timeseries:null;
 if(!ts||!ts.length)return null;
 const cur=ts[0]&&ts[0].data,inst=cur&&cur.instant&&cur.instant.details;
 const tNow=inst&&inst.air_temperature!=null?Number(inst.air_temperature):NaN;
 if(!Number.isFinite(tNow))return null;
 let tmax=tNow,rain=false;
 for(let k=0;k<Math.min(12,ts.length);k++){
  const row=ts[k]&&ts[k].data;
  const rt=row&&row.instant&&row.instant.details&&row.instant.details.air_temperature;
  if(rt!=null&&Number.isFinite(Number(rt))&&Number(rt)>tmax)tmax=Number(rt);
  const n1=row&&(row.next_1_hours||row.next_6_hours);
  const sym=String((n1&&n1.summary&&n1.summary.symbol_code)||'').toLowerCase();
  const prec=Number((n1&&n1.details&&n1.details.precipitation_amount)||0);
  if(prec>0.2||/rain|sleet|snow|thunder|drizzle|shower/.test(sym))rain=true;
 }
 return {t:tNow,tmax,rain};
}
function getWeather(force){
 if(typeof navigator!=='undefined'&&navigator.onLine===false){WX=null;TEMP_C=null;return Promise.resolve(null)}
 const c=setting('city',null);if(!okCity(c)){WX=null;TEMP_C=null;return Promise.resolve(null)}
 const lat=(+c.lat).toFixed(2),lon=(+c.lon).toFixed(2),key=lat+','+lon;
 if(!force&&WX&&WX.key===key&&Date.now()-WX.at<36e5)return Promise.resolve(WX);
 if(_wxFlight&&_wxFlightKey===key)return _wxFlight;
 const omUrl=`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,precipitation,weather_code&daily=temperature_2m_max,precipitation_probability_max&forecast_days=1&timezone=auto`;
 const metUrl=`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat}&lon=${lon}`;
 _wxFlightKey=key;
 _wxFlight=(async()=>{
  for(let attempt=0;attempt<2;attempt++){
   try{
    const d=await fetchJson(omUrl,5500);
    const w=parseWx(d);
    if(w){WX=Object.assign(w,{at:Date.now(),key});TEMP_C=w.t;return WX}
   }catch(e){}
   try{
    const d2=await fetchJson(metUrl,5500);
    const w2=parseMetNoWx(d2);
    if(w2){WX=Object.assign(w2,{at:Date.now(),key});TEMP_C=w2.t;return WX}
   }catch(e){}
   if(attempt===0&&!(typeof navigator!=='undefined'&&navigator.onLine===false))await new Promise(r=>setTimeout(r,350));
  }
  return null;
 })().finally(()=>{if(_wxFlightKey===key){_wxFlight=null;_wxFlightKey=''}});
 return _wxFlight}
window.addEventListener('online',()=>{getWeather(true)});
window.addEventListener('offline',()=>{WX=null;TEMP_C=null});
// ---------- runner ----------
let R=null,RS=null,steps=[],i=0,active=false,paused=false,voice=false,tm=[],check,run=0;
function weatherText(){if(!RS)return '';const w=WX;
 if(!w)return RS.wNone||I18N.en.wNone||"Check the weather outside — grab a jacket if it's cool!";
 const f=useF(),unit=f?'Fahrenheit':'Celsius',deg=c=>Math.round(f?c*9/5+32:c),parts=[];
 const fmt=(tpl,c)=>String(tpl||'').replace('{t}',String(deg(c))).replace(/\bdegrees\b(?!\s+(?:Fahrenheit|Celsius)\b)/i,'degrees '+unit);
 if(w.t<10)parts.push(fmt(RS.wCold,w.t));else if(w.t<18.3)parts.push(fmt(RS.wMild,w.t));else if(w.tmax>=28)parts.push(fmt(RS.wHot,w.tmax));
 if(w.rain)parts.push(RS.wRain);
 if(!parts.length)return fmt(RS.wNice||"It's {t} degrees outside — pleasant weather, no jacket needed!",w.t);
 return parts.join(' ')} // cold < 10 °C (50 °F), light jacket < 18.3 °C (65 °F), hot ≥ 28 °C (82 °F)
const T=x=>typeof x==='string'?x:x.weather?weatherText():x.text;
const later=(ms,f)=>{const r=run;tm.push(setTimeout(()=>{if(active&&!paused&&r===run)f()},ms))};
const clr=()=>{tm.forEach(clearTimeout);tm=[];clearTimeout(check);if(typeof Chime!=='undefined')Chime.stop()};
// Shower reminders keep the microphone listening like every other step so iPhone stays at the same (louder) volume level;
// anything heard in the shower is ignored by heard()/userDone(), so Done still can't be triggered there (v1.2.10)
async function shSay(x){const my=run;if(voice&&(Speech._listening||Speech._starting||Speech._on))await Speech.pauseListening();if(my!==run||!active||paused)return;await Speech.speak(x,{noCue:true});if(voice&&active&&!paused&&my===run)Speech.listen()}
async function say(x,o,autoListen=true){const my=run;if(voice&&(Speech._listening||Speech._starting||Speech._on))await Speech.pauseListening();if(my!==run||!active||paused)return;await Speech.speak(x,o);if(autoListen&&voice&&active&&!paused&&!greetingPhase&&my===run)Speech.listen()}
async function sayClip(clipId,fallbackText,o,autoListen=true){const my=run;if(voice&&(Speech._listening||Speech._starting||Speech._on))await Speech.pauseListening();if(my!==run||!active||paused)return;await Speech.playClipOrSpeak(clipId,fallbackText,o);if(autoListen&&voice&&active&&!paused&&!greetingPhase&&my===run)Speech.listen()}
const pick=a=>a[Math.floor(Math.random()*a.length)];

// Local-time greeting: morning <12, afternoon <17, evening otherwise. Falls back to greetHi / en.
function dayPart(){const h=new Date().getHours();return h<12?'M':h<17?'A':'E'}
function routineGreeting(r,nm){const RS=SL(r.lang||L),EN=I18N.en,n=nm?', '+nm:'',p=dayPart();
 if(r.calm){const tod=RS['tod'+p]||RS.todHi||EN['tod'+p]||EN.todHi||'Hi';
  return (RS.greetB||EN.greetB||'Hi{n}!').replace(/\{tod\}/g,tod).replace(/\{n\}/g,n)}
 const k={M:'greetM',A:'greetA',E:'greetE'}[p];
 return (RS[k]||RS.greetHi||EN[k]||EN.greetHi||EN.greetM||'Hi{n}!').replace(/\{n\}/g,n)}

let greetingPhase=false,runFrom='home'; // greetingPhase = Screen 1 before step 1; runFrom = screen that opened the routine
function exitRunBack(){_lastNegAt=0;finished=false;finishUI(false);setPausedUI(false);active=false;paused=false;greetingPhase=false;run++;clr();Speech.stopSpeaking();Speech.pauseListening();releaseWake();scrubSendButtons();
 if(SINGLE_RID)return showSingleLanding(SINGLE_ROUTINE,true);
 if(runFrom==='ob'&&wiz&&wiz.page){show('ob');renderOb();return}
 if(isChildMode()||runFrom==='childHome'){childHome();return}
 home()}
async function showGreeting(autoAdv){clr();Speech.stopSpeaking();greetingPhase=true;i=0;paused=false;finished=false;finishUI(false);setPausedUI(false);run++;$('status').textContent='';$('bar').style.width='0%';
 const kidId=R.kid||activeKid();
 const nm=spokenKidName(kidId);
 const greet=routineGreeting(R,nm)||(RS.greetHi||I18N.en.greetHi||'Hi!').replace(/\{n\}/g,nm?', '+nm:'');
 const gClip=isFamilyVoiceEnabled()?('greet:'+kidId):'';
 const hasGreetClip=!!(gClip&&window.VoiceClips&&(window.VoiceClips.hasCached(gClip)||await window.VoiceClips.has(gClip)));
 setStepText(hasGreetClip?'Personalized greeting':greet,false);resetStepTimer();
 const my=run,go=()=>{if(active&&!paused&&run===my&&i===0&&greetingPhase){greetingPhase=false;Speech.stopSpeaking();step(RS.first)}};
 if(autoAdv)later(Math.min(16000,6000+greet.length*90),go);
 if(!hasGreetClip){try{await Speech.ready()}catch(e){}}
 if(!(active&&run===my&&greetingPhase))return;
 try{if(hasGreetClip)await sayClip(gClip,greet,null,false);else await say(greet,null,false)}catch(e){}
 if(autoAdv&&active&&!paused&&run===my&&greetingPhase)later(200,go)}
async function start(id,from){const r=(SINGLE_ROUTINE&&SINGLE_ROUTINE.id===id)?SINGLE_ROUTINE:allR()[id];if(!r)return SINGLE_RID?showSingleLanding(SINGLE_ROUTINE,false):home();
 const cityInp=$('city');
 if(cityInp&&cityInp.value&&cityInp.value.trim()){
  const typed=cityInp.value.trim(),curC=setting('city',null);
  if(!okCity(curC)||(curC.name.toLowerCase()!==typed.toLowerCase()&&(curC.label||'').toLowerCase()!==typed.toLowerCase())){try{clearTimeout(_cityDeb);await Promise.race([setCity(typed),new Promise(res=>setTimeout(res,2500))])}catch(e){}}
 }
 runFrom=from||(SINGLE_RID?'single':(!$('ob').hidden?'ob':!$('childHome').hidden?'childHome':'home'));
 R=r;RS=SL(r.lang||L);Speech.lang=RS.tts;voice=setting('mode','touch')==='voice';
 document.documentElement.dir=RS.rtl?'rtl':'ltr';Speech.unlock();if(typeof Chime!=='undefined')Chime.unlock();getWeather();show('run');$('rname').textContent=r.emoji+' '+r.name;$('status').textContent='';
 ['done','back','repeat','pause','stop'].forEach(k=>document.querySelectorAll(`#run [data-t=${k}]`).forEach(e=>e.textContent=RS[k]));
 if(voice){const ok=await Speech.micAvailable();if(!ok){voice=false;$('status').textContent=RS.micNo}}
 const d=new Date().getDay();Speech.onHeard=heard;
 steps=(r.steps||[]).filter(x=>!(x&&x.days&&x.days.length&&!x.days.includes(d)))
  .map(x=>typeof x==='string'?{text:x}:x).filter(x=>x&&(x.weather||String(x.text||'').trim()));
 steps=prepShower(steps);shPos=null;adaptRK='u:'+String(r.kid||activeKid()||'')+'|r:'+String(r.id);if(typeof Adapt!=='undefined'){Adapt.abandon();Adapt.resume()}
 if(!steps.length){$('step').textContent='…';active=false;return SINGLE_RID?showSingleLanding(SINGLE_ROUTINE,false):home()}
 if(window.VoiceClips&&isFamilyVoiceEnabled()){
  const kidId=r.kid||activeKid();
  const ids=['greet:'+kidId,'finish:'+kidId,...praiseSlotIds(kidId),...steps.map(x=>x&&x.clipId).filter(Boolean)];
  try{await Promise.race([window.VoiceClips.preload(ids),new Promise(res=>setTimeout(res,400))])}catch(e){}
 }
 active=true;keepAwake();await showGreeting(true)}
// "Out the door by": gentle pace cues. Behind = less than ~1.5 min per remaining step (or past the time).
function pace(){if(!R.doneBy)return '';const [h,m]=R.doneBy.split(':').map(Number),d=new Date();d.setHours(h,m,0,0);const left=Math.round((d-Date.now())/6e4),rem=steps.length-i;
 if(left<-60||left>240)return '';if(left<=0||left<rem*1.5){if(i-(R._lastBehind??-9)>=2){R._lastBehind=i;return ' '+RS.behind}return ''}
 if(i%3===0)return ' '+RS.minsLeft.replace('{m}',left);return ''}
function bar(){$('bar').style.width=(i/steps.length*100)+'%'}
// ---------- Shower safety (all users, all routines) ----------
// The phone stays OUTSIDE the shower. Steps inside the shower are timed, repeated, loud spoken reminders:
// no "Press done" / "Say done" while in the shower, Done/voice "done" is ignored there, and the step never jumps
// to drying early. A single all-in-one shower step is expanded into timed soap → rinse → face → water-off reminders
// (at least SH_MIN seconds). Done comes back only on the "step out of the shower" step, once the user is out.
const SHOWER_RE=/shower|ducha|douche|dusch|chuveiro|doccia|शावर|नहा|स्नान|ஷவர|குளி|షవర్|స్నాన|ಶವರ್|ಸ್ನಾನ|ഷവ|കുളി|淋浴|洗澡|シャワー|샤워|الدش|استحم|душ/i;
const SH_CONT_RE=/\b(soap|rinse|shampoo|conditioner|scrub|wash (your |my )?(hair|body|face)|turn (off )?the water|turn off the (water|shower))\b/i;
const SH_OUT_RE=/\b(get|step|come|climb) out\b/i;
const SH_MIN=450,SH_GAP=30,SH_OUT_GAP=60;
const SH_EN={shSoap:"Put soap all over your body.",shRinse:"Rinse off all the soap.",shFace:"Wash your face.",shOff:"Turn the water all the way off.",shOut:"Step out of the shower carefully.",shNote:"🚿 Shower steps are timed automatically. Tap Done to move ahead, or Skip shower if already done."};
const shT=k=>(RS&&RS[k])||SH_EN[k];
function prepShower(list){const out=[];let inBlock=false;
 for(let k=0;k<list.length;k++){const x=list[k],tx=String((x&&x.text)||'');
  const isSh=!!(x&&!x.weather&&(x.shower===true||(SHOWER_RE.test(tx)&&!SH_OUT_RE.test(tx))||(inBlock&&SH_CONT_RE.test(tx))));
  if(isSh){out.push(Object.assign({},x,{_sh:true}));inBlock=true;continue}
  if(inBlock){inBlock=false;
   // Close the block with the Done step "out of the shower" (reuse the user's own "get out" step if it is next)
   if(x&&!x.weather&&SH_OUT_RE.test(tx)){out.push(Object.assign({},x,{_shExit:true,auto:false,wait:0}));continue}
   out.push({text:shT('shOut'),_shExit:true})}
  out.push(x)}
 if(inBlock)out.push({text:shT('shOut'),_shExit:true});
 // Expand a lone all-in-one shower step into timed phases
 for(let k=0;k<out.length;k++){const x=out[k];if(!x._sh)continue;const alone=!(out[k-1]&&out[k-1]._sh)&&!(out[k+1]&&out[k+1]._sh);
  // v1.3.1: an explicit timer the user set (wait > 0) is always respected; defaults apply only when no timer is set
  const wSet=+x.wait>0?+x.wait:0;
  if(alone&&wSet>0&&wSet<120){x._phases=[[T(x),wSet]]} // short explicit timer: run exactly that long, then "Step out of the shower carefully."
  else if(alone){const tot=wSet||SH_MIN,w=[45,180,120,60,45],sum=w.reduce((a,b)=>a+b,0);
   x._phases=[[T(x),w[0]],[shT('shSoap'),w[1]],[shT('shRinse'),w[2]],[shT('shFace'),w[3]],[shT('shOff'),w[4]]].map(([t,d])=>[t,Math.round(d*tot/sum)]);
   const diff=tot-x._phases.reduce((a,p)=>a+p[1],0);x._phases[x._phases.length-1][1]+=diff} // last phase absorbs rounding so phases sum to exactly tot
  else x._phases=[[T(x),wSet||90]]}
 return out}
let shPos=null,shTok=0; // {i,ph} so Pause/Repeat resume the same shower phase instead of skipping ahead
function doneUI(x){const b=$('doneBtn');if(!b)return;const off=!!(x&&x._sh);
 // v1.3.6: touch Done stays enabled during timed shower steps (voice "done" is still ignored in heard()); Skip shower only inside the timed block
 if(!finished){b.disabled=false;b.style.opacity=''}
 const sk=$('skipShowerBtn');if(sk)sk.hidden=!off;
 if(off)$('status').textContent=shT('shNote');else if($('status').textContent===shT('shNote'))$('status').textContent=''}
function runShower(me,r,intro){const x=steps[me],P=x._phases,tok=++shTok,live=()=>i===me&&r===run&&tok===shTok;if(!shPos||shPos.i!==me)shPos={i:me,ph:0};
 const phase=async(first)=>{if(!live())return;const ph=shPos.ph;if(ph>=P.length){shPos=null;return next()}
  const [txt,dur]=P[ph];let left=dur;
  await shSay((first&&intro?intro+' ':'')+txt);if(!live())return; // never append Press done / Say done here
  const tick=()=>{if(!live())return;const g=Math.min(SH_GAP,left);left-=g;
   later(g*1000,async()=>{if(!live())return;if(left<=0){shPos.ph++;return phase(false)}await shSay(txt);if(live())tick()})};tick()};
 phase(true)}
function shExitLoop(me,r){const x=steps[me],tok=++shTok,live=()=>i===me&&r===run&&tok===shTok,again=()=>later(SH_OUT_GAP*1000,async()=>{if(!live())return;await say(stepPrompt(T(x)));if(live())again()});again()}
function userDone(){if(finished)return;if(active&&paused){Speech.speak(pausedMsg());const bn=$('pausedBanner');if(bn){bn.classList.remove('pulse');void bn.offsetWidth;bn.classList.add('pulse')}return}
 if(active&&!paused&&!greetingPhase&&steps[i]&&steps[i]._sh){ // v1.3.6: touch Done moves ahead one shower phase (voice never gets here: heard() ignores _sh)
  const x=steps[i],P=x._phases||[];shTok++;clr();Speech.stopSpeaking();haptic('light');
  if(!shPos||shPos.i!==i)shPos={i,ph:0};
  shPos.ph++;
  if(shPos.ph>=P.length){shPos=null;return next()}
  return runShower(i,run,'')}
 _lastNegAt=0;Speech._consumed='';Speech._negSeenAt=0; // v1.3.3: next step starts fresh
 haptic('light');$('status').textContent='';if(voice)Speech.pauseListening();
 if(typeof Adapt!=='undefined'){if(active&&!paused&&!greetingPhase&&adaptable(steps[i]))Adapt.done();else if(!paused)Adapt.abandon()}
 next()}
// ---------- Adaptive reminder timing (adapt.js, v1.2.7) ----------
// Learns per child + routine id + step from the time between a step appearing and the existing Done (touch or voice),
// and gently stretches/compresses that step's "Still on…" reminder interval (0.4×–2.5× of the parent's setting).
// No new buttons, words unchanged, never skips or completes a step. Shower steps and the shower exit are excluded.
let adaptRK='';
function adaptable(x){return !!(x&&!x._sh&&!x._shExit)}
function adaptKey(){return Adapt.stepKey(steps,i,y=>y&&y.weather?'__weather__':String((y&&y.text)||''))}
function adaptStart(x){if(typeof Adapt==='undefined')return;if(adaptable(x))Adapt.start(adaptRK,adaptKey(),(+setting('checkin',120))*1000);else Adapt.abandon()}
function checkMs(){const base=(+setting('checkin',120))*1000;if(!base||typeof Adapt==='undefined'||!adaptable(steps[i]))return base;return Adapt.interval(adaptRK,adaptKey(),base)}
// ---------- Attention chime + name, and time-up reminders ("nag mode", v1.2.12) ----------
// Every spoken reminder starts with a short chime, then the child's name (if set). A step's time limit can either move on by
// itself (as before) or "Remind until Done": when time is up, reminders repeat until Done (touch or voice) — Done stops them at once.
// Reminders are deliberately unpredictable so they don't fade into background noise: random sound, volume, 10–20 s gaps,
// and non-repeating wording, in one steady default voice. Shower steps never use any of this (timed shower reminders stay as they are).
const Chime={a:null,urls:{},last:'',
 // Tiny generated WAVs (no downloads). Volume is baked into the samples because iPhone ignores <audio>.volume.
 SOUNDS:{
  // v1.3.5 (#2/#3): warm, consistent dual-tone listening cue (440→554 Hz, 140ms) with smooth cosine fade-in/fade-out
  listen:[0.14,t=>{const fi=t<0.012?0.5*(1-Math.cos(Math.PI*t/0.012)):1;const fo=t>0.115?0.5*(1+Math.cos(Math.PI*(t-0.115)/0.025)):1;return (Math.sin(2*Math.PI*440*t)*Math.exp(-t*12)+0.65*Math.sin(2*Math.PI*554.37*t)*Math.exp(-Math.max(0,t-0.03)*16))*fi*fo}],
  soft:[1.1,t=>Chime.notes(t,[880,1175])],
  strong:[1.4,t=>Chime.notes(t,[784,988,1319])],
  bell:[1.6,t=>[1,2.76,5.4].reduce((x,m,j)=>x+Math.sin(2*Math.PI*660*m*t)*Math.exp(-t*(2+j*2))/(j+1),0)],
  whistle:[0.9,t=>Math.sin(2*Math.PI*(1200*t+900*t*t*2))*Math.min(1,t*20)*Math.max(0,1-t/0.9)],
  drum:[0.8,t=>[0,0.2].reduce((x,s0)=>x+(t>=s0?Math.sin(2*Math.PI*(110-40*(t-s0))*(t-s0))*Math.exp(-(t-s0)*9):0),0)*1.6],
  ding:[1.0,t=>[0,0.18,0.36].reduce((x,s0)=>x+(t>=s0?Math.sin(2*Math.PI*1568*(t-s0))*Math.exp(-(t-s0)*7):0),0)],
  boing:[0.9,t=>Math.sin(2*Math.PI*(300+120*Math.sin(t*28))*t)*Math.exp(-t*3)]},
 notes(t,f){return f.reduce((x,hz,j)=>{const s0=j*0.28;if(t<s0)return x;const d=t-s0;return x+Math.sin(2*Math.PI*hz*d)*Math.exp(-d*4)*(d<0.01?d/0.01:1)},0)},
 wav(kind,vol){const [len,fn]=this.SOUNDS[kind],sr=44100,n=Math.floor(sr*len),b=new ArrayBuffer(44+n*2),v=new DataView(b);
  const w=(o,t)=>{for(let k=0;k<t.length;k++)v.setUint8(o+k,t.charCodeAt(k))};
  w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
  const fadeN=Math.min(Math.floor(sr*0.015),Math.floor(n/4));
  for(let k=0;k<n;k++){
   const env=k<fadeN?(k/fadeN):(k>n-fadeN?(n-k)/fadeN:1);
   v.setInt16(44+k*2,Math.max(-1,Math.min(1,fn(k/sr)*0.45*vol*env))*32767,true);
  }
  return URL.createObjectURL(new Blob([b],{type:'audio/wav'}))},
 url(kind,vol){const q=Math.round(Math.max(.2,Math.min(1,vol))*20)/20,key=kind+'@'+q;return this.urls[key]||(this.urls[key]=this.wav(kind,q))},
 el(){if(!this.a){this.a=new Audio();this.a.preload='auto'}return this.a},
 unlock(){if(!NATIVE)return;try{const a=this.el();a.src=this.url('listen',.2);a.muted=true;const p=a.play();p&&p.then(()=>{a.pause();a.currentTime=0;a.muted=false}).catch(()=>{a.muted=false})}catch(e){}},
 play(kind,vol){try{const a=this.el();a.pause();a.currentTime=0;a.muted=false;a.src=this.url(kind,vol==null?1:vol);const p=a.play();p&&p.catch(()=>{})}catch(e){}},
 playListenCue(){try{this.play('listen',.7)}catch(e){}},
 stop(){try{if(this.a){this.a.pause();this.a.currentTime=0}}catch(e){}},
 random(){const ks=['soft','strong','bell','whistle','drum','ding','boing'].filter(k=>k!==this.last);const k=ks[Math.floor(Math.random()*ks.length)];this.last=k;
  this.play(k,.35+Math.random()*.65);return k}};
Speech.onListenReady=(info)=>{
 if(active&&!paused&&!finished&&!greetingPhase&&voice&&!(steps[i]&&steps[i]._sh)){
  const st=$('status');
  if(st&&!st.textContent)st.textContent='🎤 Listening…';
 }
 if(!(info&&info.nativeCuePlayed))Chime.playListenCue();
};
const nagLang=()=>String((RS&&RS.tts)||'en').slice(0,2).toLowerCase();
const NS=k=>(RS&&RS[k]!=null)?RS[k]:(typeof I18N!=='undefined'&&I18N.en[k]!=null?I18N.en[k]:null);
function nagWho(){try{return String(spokenKidName((R&&R.kid)||activeKid())||'').trim()}catch(e){return''}}
// "Name, reminder" — first letter lower-cased only where the language allows it (never German nouns, never English "I")
function withName(m){const n=nagWho();if(!n)return m;const lc=nagLang();
 if(/^(en|es|fr|pt|it|ru)$/.test(lc)&&!(lc==='en'&&/^I\b/.test(m)))m=m.replace(/^([¡¿"«“]*)(\p{Lu})(?!\p{Lu})/u,(a,p,c)=>p+c.toLowerCase());
 return String(NS('nagName')||'{n}, {m}').split('{n}').join(n).split('{m}').join(m)}
function nagFill(p,x){const s=String(T(x)||'').trim().replace(/[\s.!?。！？।…]+$/u,''),d=voice?RS.sayDone:RS.pressDone;
 return String(p).split('{s}').join(s).split('{w}').join(s.charAt(0).toLowerCase()+s.slice(1)).split('{d}').join(d||'').replace(/\s+/g,' ').trim()}
// Chime first, then (1.1 s later, only if still on the same step) the name + reminder. Cleared by Done/Back/Pause/Stop.
function nudge(text,kind){const me=i,r=run;try{if(kind==='nag')Chime.random();else Chime.play('soft',R&&R.calm?.6:.85)}catch(e){}
 later(1100,()=>{if(i===me&&r===run)say(withName(text))})}
const nagOn=x=>!!(x&&typeof x==='object'&&+x.wait>0&&x.nag&&!x._sh&&!x._shExit);
const NAG_GAP=[10000,20000];
const RING_C=2*Math.PI*52;
let stepTimer={idx:-1,totalMs:0,startedAt:0,remainingMs:0,nagActive:false},_ringIv=null;
function fmtClock(ms){const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function stopTimerVisual(){clearInterval(_ringIv);_ringIv=null}
function renderTimerRing(){
 const wrap=$('timerWrap'),prog=$('timerProg'),tx=$('timerText'),sub=$('timerSub');
 if(!wrap||!prog||!tx)return;
 if(!active||finished||greetingPhase||!stepTimer.totalMs||stepTimer.idx!==i||(steps[i]&&steps[i]._sh)){
  wrap.hidden=true;wrap.classList.remove('isNag');return;
 }
 wrap.hidden=false;
 const rem=stepTimer.nagActive?0:(stepTimer.startedAt>0&&!paused?Math.max(0,stepTimer.remainingMs-(Date.now()-stepTimer.startedAt)):stepTimer.remainingMs);
 const frac=stepTimer.totalMs>0?Math.max(0,Math.min(1,rem/stepTimer.totalMs)):0;
 prog.style.strokeDasharray=RING_C.toFixed(2);
 prog.style.strokeDashoffset=(RING_C*(1-frac)).toFixed(2);
 tx.textContent=fmtClock(rem);
 if(sub)sub.textContent=stepTimer.nagActive?"Time's up":(paused?'Paused':'');
 wrap.classList.toggle('isNag',!!stepTimer.nagActive);
}
function startTimerVisual(){stopTimerVisual();renderTimerRing();_ringIv=setInterval(()=>{if(!active||paused||finished){stopTimerVisual();renderTimerRing();return}renderTimerRing()},250)}
function resetStepTimer(){stopTimerVisual();stepTimer={idx:-1,totalMs:0,startedAt:0,remainingMs:0,nagActive:false};renderTimerRing()}
function pauseStepTimer(){stopTimerVisual();if(stepTimer.idx===i&&!stepTimer.nagActive&&stepTimer.startedAt>0){
 stepTimer.remainingMs=Math.max(0,stepTimer.remainingMs-(Date.now()-stepTimer.startedAt));
 stepTimer.startedAt=0;
 if(stepTimer.remainingMs===0&&nagOn(steps[i]))stepTimer.nagActive=true}renderTimerRing()}
function startNag(me,r,delayFirst){clearTimeout(check);stepTimer.idx=me;stepTimer.remainingMs=0;stepTimer.nagActive=true;stepTimer.startedAt=0;stopTimerVisual();renderTimerRing();
 const x=steps[me];let lastJ=-1;
 const gap=()=>NAG_GAP[0]+Math.floor(Math.random()*(NAG_GAP[1]-NAG_GAP[0]+1));
 const over=()=>{if(i!==me||r!==run||!active||paused)return;
  const V=NS('nNag')||[];let j=0;do{j=Math.floor(Math.random()*V.length)}while(V.length>1&&j===lastJ);lastJ=j;
  nudge(nagFill(V[j],x),'nag');
  later(gap(),over)};
 if(delayFirst)later(gap(),over);else over()}
async function step(intro,isResume,opts){clr();Speech.stopSpeaking();run++;_lastNegAt=0;greetingPhase=false;if(i>=steps.length)return finish();
 const x=steps[i],me=i,r=run;opts=opts||{};
 if(!isResume||stepTimer.idx!==me){const wMs=(typeof x==='object'&&+x.wait>0)?(+x.wait)*1000:0;stepTimer={idx:me,totalMs:wMs,startedAt:0,remainingMs:wMs,nagActive:false}}
 if(x&&x.weather&&okCity(setting('city',null))){
  if(typeof navigator!=='undefined'&&navigator.onLine===false){WX=null;TEMP_C=null}
  else if(!WX){try{await Promise.race([getWeather(true),new Promise(res=>setTimeout(res,5500))])}catch(e){}if(i!==me||r!==run||!active||paused)return}
 }
 const txt=T(x)||'…',ad=typeof x==='object'&&x.auto===true&&!nagOn(x);setStepText(txt,false);$('status').textContent='';bar();doneUI(x);renderTimerRing();adaptStart(x);
 if(x._sh)return runShower(me,r,intro);
 const stepText=ad?txt:stepPrompt(txt);
 const fvOn=isFamilyVoiceEnabled();
 const hasPraiseClip=!!(fvOn&&opts.praiseClipId&&window.VoiceClips&&(window.VoiceClips.hasCached(opts.praiseClipId)||await window.VoiceClips.has(opts.praiseClipId)));
 if(i!==me||r!==run||!active||paused)return;
 const hasStepClip=!!(fvOn&&x&&x.clipId&&window.VoiceClips&&(window.VoiceClips.hasCached(x.clipId)||await window.VoiceClips.has(x.clipId)));
 if(i!==me||r!==run||!active||paused)return;
 if(hasPraiseClip){
  await sayClip(opts.praiseClipId,'',null,false);
  if(i!==me||r!==run||!active||paused)return;
  if(hasStepClip){
   if(opts.tail){await say(opts.tail,null,false);if(i!==me||r!==run||!active||paused)return}
   await sayClip(x.clipId,stepText,null,true);
  }else{
   await say(((opts.tail?opts.tail+' ':'')+stepText).trim());
  }
 }else if(hasStepClip){
  if(intro){await say(intro,null,false);if(i!==me||r!==run||!active||paused)return}
  await sayClip(x.clipId,stepText,null,true);
 }else{
  await say((intro?intro+' ':'')+stepText);
 }
 if(i!==me||r!==run||!active||paused)return;
 if(x._shExit)return shExitLoop(me,r);
 if(nagOn(x)){
  // v1.2.19: if resuming after timer elapsed / nag was active, re-arm the reminder loop immediately!
  if(isResume&&(stepTimer.nagActive||stepTimer.remainingMs<=0)){startNag(me,r,true)}
  else{stepTimer.startedAt=Date.now();startTimerVisual();later(stepTimer.remainingMs,()=>{if(i===me&&r===run&&active&&!paused){stepTimer.remainingMs=0;stepTimer.nagActive=true;startNag(me,r,false)}})}
 }else if(typeof x==='object'&&x.wait>0&&x.auto){
  stepTimer.startedAt=Date.now();startTimerVisual();later(Math.max(1000,stepTimer.remainingMs),()=>{if(i===me&&r===run&&active&&!paused)next()});
 }else if(typeof x==='object'&&x.wait>0){
  stepTimer.startedAt=Date.now();startTimerVisual();
 }
 arm()}
// v1.2.15: clearer step wording. Voice: "Clear your desk, and once you are done, say 'I am done'." Touch: "…, and then press Done."
function stepPrompt(s){s=String(s||'').trim().replace(/[\s.!?。！？।…]+$/u,'');const tpl=voice?RS.vStep:RS.tStep;
 if(!tpl)return s+'. '+(voice?RS.sayDone:RS.pressDone);
 return tpl.split('{s}').join(s).split('{b}').join(RS.done||'Done')}
function arm(){clearTimeout(check);const ms=checkMs();if(!ms)return;check=setTimeout(()=>{if(active&&!paused&&i<steps.length){nudge(RS.still.replace('{s}',T(steps[i]))+' '+(voice?RS.sayDone:RS.pressDone));arm()}},ms)}
async function next(){if(!active||paused)return;clr();Speech.stopSpeaking();resetStepTimer();
 if(greetingPhase){greetingPhase=false;i=0;return step(RS.first)}
 i++;if(i>=steps.length)return finish();
 const pm=setting('praise','every'),give=pm==='every'||(pm==='some'&&i%3===0);const p=give?pick(R.calm?RS.calm:RS.praise):'';
 const tail=((i===steps.length-1&&pm!=='end'?RS.last:'')+pace()).trim();
 const pClip=(give&&isFamilyVoiceEnabled())?(await pickPraiseClipId(R.kid||activeKid())):'';
 step((p+(tail?' '+tail:'')).trim(),false,{praiseClipId:pClip,tail})}
async function finish(){clr();Speech.stopSpeaking();resetStepTimer();$('bar').style.width='100%';setStepText(R.calm?'🌙':'🎉',true);active=false;finished=true;haptic('success');recordCompletion(R,steps.length);finishUI(true);await Speech.pauseListening();const fClip=isFamilyVoiceEnabled()?('finish:'+(R.kid||activeKid())):'';await Speech.playClipOrSpeak(fClip,R.calm?RS.night:RS.finish,{noCue:true});releaseWake()}
async function stop(){_lastNegAt=0;if(typeof Adapt!=='undefined')Adapt.abandon();active=false;run++;clr();resetStepTimer();await Speech.pauseListening();Speech.stopSpeaking();await Speech.speak(RS.stopped,{noCue:true});releaseWake();scrubSendButtons();if(SINGLE_RID)return showSingleLanding(SINGLE_ROUTINE,true);home()}
// v1.2.15: "I am not done" must never count as done. A "not / not yet" word anywhere wins; otherwise a done phrase must be heard.
function normHeard(x){return ' '+String(x||'').toLowerCase().replace(/[’‘´]/g,"'").replace(/[.,!?¿¡;:"“”«»„。！？、，]/g,' ').replace(/\s+/g,' ').trim()+' '}
function hasPhrase(x,p,inword){p=String(p||'').toLowerCase().replace(/[’‘´]/g,"'").trim();if(!p)return false;
 if(inword&&/[^\x00-\x7f]/.test(p))return x.includes(p);
 return new RegExp('(?:^|[^\\p{L}\\p{M}\\p{N}\'])'+reEsc(p)+(/'$/.test(p)?'':'(?=$|[^\\p{L}\\p{M}\\p{N}])'),'u').test(x)}
// v1.2.16: reject transcripts that are DigiMaa's own spoken prompt / praise / step text (speaker echo)
function isPromptEcho(raw,rs){rs=rs||RS||I18N.en;const x=normHeard(raw),tr=x.trim();if(!tr)return false;
 // Common English prompt echo fragments
 const enEcho=['once you are done','when you are done','say i am done','say done','press done','tap resume','routine is paused',"here's your first step",'heres your first step','are you sure you want to stop'];
 if(enEcho.some(p=>x.includes(' '+p+' ')))return true;
 // Localized prompt / praise fragments
 const frags=[];
 ['sayDone','pressDone','first','last'].forEach(k=>{if(rs[k])frags.push(rs[k])});
 (rs.praise||[]).forEach(p=>frags.push(p));(rs.calm||[]).forEach(p=>frags.push(p));
 if(rs.vStep){const tail=String(rs.vStep).replace(/\{s\}/g,'').trim();if(tail)frags.push(tail)}
 if(frags.some(f=>{const nf=normHeard(f).trim();return nf.length>=6&&x.includes(' '+nf+' ')}))return true;
 // Compare against last spoken TTS text or current step text
 const last=normHeard(Speech._lastText||'').trim();
 if(tr.length>=12&&last&&(last.includes(tr)||tr.includes(last)))return true;
 const cur=(typeof steps!=='undefined'&&steps[i])?normHeard(T(steps[i])||'').trim():'';
 if(cur.length>=8&&x.includes(' '+cur+' '))return true;
 return false}
// v1.3.2: same negation check as saidDone(), reusable by the speech layer (window.hasNegation)
function hasNegation(raw,rs){rs=rs||RS||I18N.en;const lc=String(rs.tts||'en').slice(0,2).toLowerCase(),inw=typeof NEG_INWORD!=='undefined'&&!!NEG_INWORD[lc],x=normHeard(raw);
 const neg=(typeof NEG_ALL!=='undefined'?NEG_ALL:[]).concat((typeof NEG!=='undefined'&&NEG[lc])||[]);
 return neg.some(p=>hasPhrase(x,p,inw))}
window.hasNegation=hasNegation;
let _lastNegAt=0; // v1.3.2: when a "not / not yet" was last heard
const NEG_HOLD_MS=3500,NEG_HOLD_PHRASE_MS=1500;
function saidDone(raw,rs){rs=rs||RS||I18N.en;const x=normHeard(raw),tr=x.trim();
 if(!tr||isPromptEcho(raw,rs))return false;
 if(hasNegation(raw,rs))return false;
 const lc=String(rs.tts||'en').slice(0,2).toLowerCase(),inw=typeof NEG_INWORD!=='undefined'&&!!NEG_INWORD[lc];
 const exact=(typeof DW_EXACT!=='undefined'&&DW_EXACT[lc])||[];
 if(exact.some(p=>tr===normHeard(p).trim()))return true;
 const phrases=(typeof DW_PHRASE!=='undefined'&&DW_PHRASE[lc])||(rs.dw||[]);
 const words=tr.split(' ').filter(Boolean);
 return phrases.some(p=>{const np=normHeard(p).trim();if(!np)return false;
  if(tr===np)return true;
  if(!hasPhrase(x,np,inw))return false;
  if(/^(zh|ja)$/.test(lc))return tr.length<=np.length+5;
  const pw=np.split(' ').filter(Boolean).length;
  return words.length<=pw+2})}
function heard(x,gen){x=(x||'').trim();if(!active||paused||greetingPhase)return;
 if(Speech._speaking||Date.now()<Speech._cooldownUntil)return;
 if(gen!=null&&gen!==Speech._gen)return;
 if(steps[i]&&steps[i]._sh)return;
 if(isPromptEcho(x))return;
 // v1.3.2: a negation ("I am not…") blocks advancing, and so does a lone "done" heard within 3.5 s after one
 // (iOS can split "I am not" / "done" across partials or segments)
 if(hasNegation(x)){_lastNegAt=Date.now();$('status').textContent='🎤 '+x;return}
 $('status').textContent='🎤 '+x;
 if(saidDone(x)){
  const recentNeg=Math.max(_lastNegAt,Speech._negSeenAt||0);
  // v1.3.3: a bare "done"/"finished" is held 3.5 s after a negation (split "I am not" -> "done");
  // an explicit multi-word phrase ("I am done", "I'm done", "all done") is held only 1.5 s so it works naturally soon after "I'm not done"
  const age=Date.now()-recentNeg,bare=normHeard(x).trim().split(' ').filter(Boolean).length===1;
  if(age<(bare?NEG_HOLD_MS:NEG_HOLD_PHRASE_MS))return;
  userDone()}}
$('doneBtn').onclick=()=>userDone();
// v1.3.6: Skip shower — leave the timed shower block and go straight to "Step out of the shower carefully." (or the next step after it)
function skipShower(){if(finished||!active||greetingPhase)return;
 if(paused){Speech.speak(pausedMsg());const bn=$('pausedBanner');if(bn){bn.classList.remove('pulse');void bn.offsetWidth;bn.classList.add('pulse')}return}
 if(!(steps[i]&&steps[i]._sh))return;
 shTok++;shPos=null;clr();Speech.stopSpeaking();haptic('light');
 while(i+1<steps.length&&steps[i+1]&&steps[i+1]._sh)i++; // also pass any further contiguous timed shower steps
 next()}
if($('skipShowerBtn'))$('skipShowerBtn').onclick=()=>skipShower();
// v1.2.15: completion screen (Completed + Home, Back/Repeat work), clear paused state, and "Are you sure?" before Stop
let finished=false;
const pausedMsg=()=>String(RS.pausedSay||'').split('{r}').join(RS.resume||'');
function setPausedUI(on){const p=$('pauseBtn');if(p){p.textContent=on?'▶ '+RS.resume:RS.pause;p.classList.toggle('resumeOn',!!on)}
 let bn=$('pausedBanner');if(!bn){bn=document.createElement('div');bn.id='pausedBanner';bn.className='pausedBanner';$('step').before(bn)}
 bn.textContent='⏸ '+(RS.paused||'Paused');bn.hidden=!on;$('run').classList.toggle('isPaused',!!on)}
function finishUI(on){const b=$('doneBtn');if(b){b.textContent=on?'✓ '+(RS.completed||'Completed'):RS.done;b.classList.toggle('completed',!!on);b.disabled=!!on;b.style.opacity=''}
 const h=$('homeBtn');if(h){h.hidden=!on;h.textContent='🏠 '+(RS.homeB||'Home')}
 const ck=$('caregiverCheckinBtn'),ckEm=$('caregiverEmailBtn');
 if(ck||ckEm){
  if(on&&R){
   const cg=getCaregiver(R.kid||activeKid());
   const links=buildCaregiverLinks(cg,R);
   const who=cg.name||'caregiver';
   if(ck){
    if(links.sms){
     ck.hidden=false;ck.href=links.sms;ck.dataset.href=links.sms;
     ck.textContent=links.email?('💬 Text '+who):('💬 Let '+who+' know I finished');
    }else{ck.hidden=true;ck.removeAttribute('href');delete ck.dataset.href}
   }
   if(ckEm){
    if(links.email){
     ckEm.hidden=false;ckEm.href=links.email;ckEm.dataset.href=links.email;
     ckEm.textContent=links.sms?('✉️ Email '+who):('✉️ Let '+who+' know I finished');
    }else{ckEm.hidden=true;ckEm.removeAttribute('href');delete ckEm.dataset.href}
   }
  }else{
   if(ck){ck.hidden=true;ck.removeAttribute('href');delete ck.dataset.href}
   if(ckEm){ckEm.hidden=true;ckEm.removeAttribute('href');delete ckEm.dataset.href}
  }
 }
 const p=$('pauseBtn');if(p)p.disabled=!!on;if(on)setPausedUI(false)}
function askYesNo(q,yes,no,danger){return new Promise(res=>{let m=$('askBox');if(m)m.remove();m=document.createElement('div');m.id='askBox';m.className='askBox';
 m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');
 m.innerHTML='<div class="askIn"><p class="askQ"></p><button type="button" class="big askYes'+(danger?' danger':'')+'"></button><button type="button" class="big askNo"></button></div>';
 m.querySelector('.askQ').textContent=q;m.querySelector('.askYes').textContent=yes;m.querySelector('.askNo').textContent=no;
 document.body.appendChild(m);const done=v=>{m.remove();res(v)};m.querySelector('.askYes').onclick=()=>done(true);m.querySelector('.askNo').onclick=()=>done(false);
 try{m.querySelector('.askNo').focus()}catch(e){}})}
function leaveRun(){finished=false;finishUI(false);active=false;run++;clr();resetStepTimer();Speech.stopSpeaking();Speech.pauseListening();releaseWake();scrubSendButtons();if(SINGLE_RID)return showSingleLanding(SINGLE_ROUTINE,true);home()}
let asking=false;
async function askStop(){if(finished)return leaveRun();if(!active)return stop();if(asking)return;asking=true;
 const wasPaused=paused;if(!wasPaused){paused=true;pauseStepTimer();clr();Speech.stopSpeaking();if(typeof Adapt!=='undefined')Adapt.pause()}
 await Speech.pauseListening();const q=RS.stopQ||'Are you sure you want to stop this routine?';Speech.speak(q);
 const yes=await askYesNo(q,RS.yesStop||'Yes, stop',RS.noGo||'No, keep going',true);asking=false;
 if(yes){paused=false;setPausedUI(false);return stop()}
 Speech.stopSpeaking();if(!active)return;
 if(!wasPaused){paused=false;if(typeof Adapt!=='undefined')Adapt.resume();run++;step('',true)}}
function backFromFinish(){if(!finished||!steps.length)return;finished=false;finishUI(false);active=true;paused=false;run++;i=steps.length-1;shPos=null;keepAwake();step('')}
document.querySelectorAll('[data-c]').forEach(b=>b.onclick=async()=>{const c=b.dataset.c;
 if(c==='stop')return askStop();
 if(finished){if(c==='repeat'){Speech.stopSpeaking();return Speech.speak(R.calm?RS.night:RS.finish)}if(c==='back')return backFromFinish();return}
 if(!active)return;
 if(c==='repeat'){if(paused)return Speech.speak(pausedMsg());if(greetingPhase)return showGreeting(false);return step('')}
 if(c==='back'){if(paused)return Speech.speak(pausedMsg());if(greetingPhase)return exitRunBack();if(i===0)return showGreeting(false);
  // v1.3.6: inside a timed shower step, Back goes back one shower phase at a time; only from phase 0 does it leave to the previous step
  if(steps[i]&&steps[i]._sh&&shPos&&shPos.i===i&&shPos.ph>0){shTok++;clr();Speech.stopSpeaking();shPos.ph--;return runShower(i,run,'')}
  i=Math.max(0,i-1);shPos=null;return step('')}
 if(c==='pause'){paused=!paused;setPausedUI(paused);if(paused){pauseStepTimer();clr();Speech.stopSpeaking();await Speech.pauseListening();if(typeof Adapt!=='undefined')Adapt.pause();const my=run;setTimeout(()=>{if(paused&&active&&run===my)Speech.speak(pausedMsg())},200)}else{if(typeof Adapt!=='undefined')Adapt.resume();run++;step('',true)}}});
$('homeBtn').onclick=()=>leaveRun();
let wake;async function keepAwake(){try{if(NP('KeepAwake'))return NP('KeepAwake').keepAwake();if('wakeLock'in navigator)wake=await navigator.wakeLock.request('screen')}catch(e){}}
function releaseWake(){try{if(NP('KeepAwake'))return NP('KeepAwake').allowSleep();wake&&wake.release()}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&active)keepAwake()});
document.addEventListener('visibilitychange',()=>{if(typeof Adapt!=='undefined')Adapt.hidden(document.visibilityState==='hidden')}); // time outside the app is not learned
// ---------- step editor (used by review page and ✏️) ----------
function renderSteps(box,r){const dn=dayNames();box.innerHTML='<ol class="tl" style="padding:0"></ol><div class="row"><button class="as">'+esc(t('add'))+'</button><button class="aw">'+esc(t('weatherStep'))+'</button></div><p class="muted small">⏱ '+esc(t('timerEdit')||t('timer'))+'</p>';
 const ol=box.querySelector('ol');r.steps=r.steps.map(x=>typeof x==='string'?{text:x}:x);
 r.steps.forEach((x,n)=>{const li=document.createElement('li');li.style.display='block';
  li.innerHTML=(x.weather?`<b>🌦 ${esc(t('weatherStep'))}</b>`:`<input type="text" class="tx" autocapitalize="sentences" style="width:100%;font-size:1em;padding:6px">`)+`<div class="opts row small">⏱ <input type="number" min="0" step="1" class="wt" style="width:64px" placeholder="0" inputmode="numeric"> <span class="muted">${esc(t('minutes'))}</span> <label class="row" style="margin:0" title="${esc(t('nagWhen'))}"><input type="checkbox" class="ng">🔔 ${esc(t('nagStep'))}</label> `+
   dn.map((d,j)=>`<label class="row" style="margin:0"><input type="checkbox" class="dy" data-d="${j}">${d}</label>`).join('')+`<button class="up">↑</button><button class="dn">↓</button><button class="rm">✕</button></div>`+(r&&r.id&&!x.weather?'<div class="stepVoice"></div>':'');
  if(!x.weather){const tx=li.querySelector('.tx');tx.value=x.text||'';tx.onchange=()=>{tx.value=capFirst(tx.value.trim())}}li.querySelector('.wt').value=x.wait?Math.round(x.wait/60):'';li.querySelector('.ng').checked=!!x.nag;
  li.querySelectorAll('.dy').forEach(c=>c.checked=!x.days||!x.days.length||x.days.includes(+c.dataset.d));
  const re=f=>()=>{collectSteps(box,r);f();renderSteps(box,r)};
  li.querySelector('.up').onclick=re(()=>{if(n>0)[r.steps[n-1],r.steps[n]]=[r.steps[n],r.steps[n-1]]});
  li.querySelector('.dn').onclick=re(()=>{if(n<r.steps.length-1)[r.steps[n+1],r.steps[n]]=[r.steps[n],r.steps[n+1]]});
  const sv=li.querySelector('.stepVoice');
  if(sv&&r&&r.id&&!x.weather){
   renderVoiceControl(sv,x.clipId||'','Step voice',{
    compact:true,
    ensureClipId:()=>{if(!x.clipId)x.clipId='step:'+r.id+':'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);return x.clipId},
    onDelete:()=>{delete x.clipId}
   });
  }
  li.querySelector('.rm').onclick=re(()=>r.steps.splice(n,1));ol.appendChild(li)});
 box.querySelector('.as').onclick=()=>{collectSteps(box,r);r.steps.push({text:''});renderSteps(box,r)};
 box.querySelector('.aw').onclick=()=>{collectSteps(box,r);r.steps.push({weather:true});renderSteps(box,r)}}
function collectSteps(box,r){[...box.querySelectorAll('ol>li')].forEach((li,n)=>{const x=r.steps[n];if(!x)return;
 if(!x.weather)x.text=capFirst(li.querySelector('.tx').value.trim());const mins=+li.querySelector('.wt').value||0,ng=li.querySelector('.ng').checked;if(mins>0){x.wait=mins*60;if(ng){x.nag=true;delete x.auto}else{delete x.nag;x.auto=x.auto||true}}else{delete x.wait;delete x.auto;delete x.nag} // minutes in UI, seconds stored (same as wizard)
 const d=[...li.querySelectorAll('.dy')].filter(c=>c.checked).map(c=>+c.dataset.d);if(d.length===7||!d.length)delete x.days;else x.days=d});
 r.steps=r.steps.filter(x=>x.weather||(x.text||'').trim()!==''||!box.isConnected)}
let EDR=null;
function renderSchedEditor(r){
 const onEl=$('erSchedOn'),tmEl=$('erSchedTime'),dyBox=$('erSchedDays'),opts=$('erSchedOpts'),wn=$('erSchedWebNote');
 if(!onEl||!tmEl||!dyBox||!opts)return;
 const sc=r.sched||{on:false,time:'07:00',days:[0,1,2,3,4,5,6]};
 onEl.checked=!!sc.on;
 tmEl.value=sc.time||'07:00';
 opts.hidden=!onEl.checked;
 if(wn)wn.hidden=NATIVE;
 const dn=dayNames(),activeDays=(sc.days&&sc.days.length)?sc.days:[0,1,2,3,4,5,6];
 dyBox.innerHTML=dn.map((d,j)=>`<label><input type="checkbox" class="sdy" data-d="${j}"${activeDays.includes(j)?' checked':''}> ${esc(d)}</label>`).join('');
 onEl.onchange=()=>{opts.hidden=!onEl.checked};
}
function readSchedEditor(){
 const onEl=$('erSchedOn'),tmEl=$('erSchedTime'),dyBox=$('erSchedDays');
 if(!onEl||!tmEl||!dyBox)return null;
 const days=[...dyBox.querySelectorAll('.sdy')].filter(c=>c.checked).map(c=>+c.dataset.d);
 return {on:!!onEl.checked,time:tmEl.value||'07:00',days:days.length?days:[0,1,2,3,4,5,6]};
}
function openEditor(id){markParentDevice();EDR=clone(allR()[id]);show('edit');applyLang();$('erName').value=EDR.name;$('erDoneBy').value=EDR.doneBy||'';renderSchedEditor(EDR);renderSteps($('erSteps'),EDR);EDR0=editSnap()}
// v1.2.15: Cancel throws away changes; Back asks first if something was changed
let EDR0='';
function editSnap(){if(!EDR)return '';try{const tmp=clone(EDR);collectSteps($('erSteps'),tmp);return JSON.stringify({n:$('erName').value.trim(),b:$('erDoneBy').value,sc:readSchedEditor(),s:tmp.steps})}catch(e){return ''}}
function editDirty(){return !!EDR&&editSnap()!==EDR0}
function editCancel(){EDR=null;EDR0='';home()}
async function editBack(){if(editDirty()&&!(await askYesNo(t('discardQ'),t('yesB'),t('noB'))))return;editCancel()}
$('erCancel').onclick=()=>editCancel();
document.querySelectorAll('.erBack').forEach(b=>b.onclick=e=>{e.preventDefault();editBack()});
if($('erName'))$('erName').oninput=()=>{$('erName').classList.remove('inputErr');if($('erNameErr')){$('erNameErr').hidden=true;$('erNameErr').textContent=''}};
$('erSave').onclick=()=>{collectSteps($('erSteps'),EDR);const nm=capFirst($('erName').value.trim())||EDR.name;
 if(isDuplicateRoutineName(nm,EDR.kid||activeKid(),EDR.id)){
  $('erName').classList.add('inputErr');$('erName').focus();
  if($('erNameErr')){$('erNameErr').textContent=DUP_ROUTINE_MSG;$('erNameErr').hidden=false}
  return;
 }
 EDR.name=nm;EDR.doneBy=$('erDoneBy').value;const sc=readSchedEditor();if(sc)EDR.sched=sc;const R=allR();R[EDR.id]=EDR;saveR(R);syncAllSchedules(!!(sc&&sc.on));showHSAfterSave(allR()[EDR.id])};
$('erHS').onclick=()=>$('erSave').onclick();
$('erDel').onclick=()=>deleteRoutine(EDR);
// ---------- self-update (critical for iOS home-screen / standalone) ----------
function paintVer(){const a=$('aboutVer'),f=$('appVerLabel');if(a)a.textContent=APP_VER;if(f)f.textContent='v'+APP_VER+(isChildMode()?' · Simple mode':'')}
async function nukeShellAndReload(){
  try{if('caches'in window){const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)))}}catch(e){}
  try{const regs=await navigator.serviceWorker.getRegistrations();await Promise.all(regs.map(r=>r.unregister()))}catch(e){}
  try{sessionStorage.setItem('dmReloaded',APP_VER)}catch(e){}
  location.reload()
}
async function ensureFreshShell(){
  paintVer();
  if(NATIVE||!('serviceWorker'in navigator)) { try{localStorage.setItem('appShellVer',APP_VER)}catch(e){} return false; }
  try{
    let refreshing=false;
    navigator.serviceWorker.addEventListener('controllerchange',()=>{if(refreshing)return;refreshing=true;location.reload()});
    const reg=await navigator.serviceWorker.register('sw.js?v='+APP_VER,{updateViaCache:'none'});
    if(reg.waiting)reg.waiting.postMessage({type:'SKIP_WAITING'});
    reg.addEventListener('updatefound',()=>{const w=reg.installing;if(!w)return;w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)w.postMessage({type:'SKIP_WAITING'})})});
    try{await reg.update()}catch(e){}
  }catch(e){}
  try{
    const prev=sessionStorage.getItem('dmReloaded');
    const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});
    if(r.ok){const j=await r.json();
      if(j&&j.v&&j.v!==APP_VER){
        if(prev===j.v)return false;
        await nukeShellAndReload();return true}}
  }catch(e){}
  try{localStorage.setItem('appShellVer',APP_VER)}catch(e){}
  return false
}
function armStandaloneUpdateChecks(){
  if(NATIVE||!('serviceWorker'in navigator))return;
  const poke=()=>navigator.serviceWorker.getRegistration().then(reg=>reg&&reg.update()).catch(()=>{});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){poke();queueSyncUrl()}});
  if(isStandalone()){poke();setInterval(poke,60e3)}
}
// ---------- boot ----------
(async()=>{
 if(await ensureFreshShell())return;
 armStandaloneUpdateChecks();
 migrateChildMode();wireParentEscape();
 let _lastRoutedHref=location.href;
 const _checkUrlRoute=()=>{if(location.href!==_lastRoutedHref){_lastRoutedHref=location.href;routeLaunch(location.href)}};
 window.addEventListener('hashchange',_checkUrlRoute);
 window.addEventListener('popstate',_checkUrlRoute);
 window.addEventListener('focus',_checkUrlRoute);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')_checkUrlRoute()});
 if(window.launchQueue&&typeof window.launchQueue.setConsumer==='function'){
  try{window.launchQueue.setConsumer(lp=>{if(lp&&lp.targetURL){_lastRoutedHref=lp.targetURL;routeLaunch(lp.targetURL)}})}catch(e){}
 }
 const launched=await routeLaunch(location.href);
 migrateChildMode(); // again after import flags
 await SUB.init();applyLang();paintVer();wireParentEscape();getWeather();
 if(isChildMode())scrubSendButtons();
 if(NATIVE&&NP('App')){NP('App').addListener('appUrlOpen',e=>routeLaunch(e.url));NP('App').addListener('appStateChange',st=>{if(st&&st.isActive)getWeather(true)});try{const u=await NP('App').getLaunchUrl();if(u&&u.url&&await routeLaunch(u.url))return}catch(e){}}
 if(NATIVE&&NP('LocalNotifications')){
  try{
   NP('LocalNotifications').addListener('localNotificationActionPerformed',ev=>{
    const rid=ev&&ev.notification&&ev.notification.extra&&ev.notification.extra.routineId;
    if(rid&&allR()[rid])start(rid,isChildMode()?'childHome':'home');
   });
   syncAllSchedules(false);
  }catch(e){}
 }
 if(launched)return;
 if(!Object.keys(allR()).length){
  if(isStandalone()&&isChildMode())return showAskResend();
  if(!LS.get('setupDone',false))return startWizard(false)} 
 home();
})();
window._dmTest={fetchJson,parseWx,parseMetNoWx,getWeather,validateCaregiverName,validateCaregiverPhone,validateCaregiverEmail,getCaregiver,saveCaregiver,buildCaregiverLinks,routeLaunch};
