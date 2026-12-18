// Subscription layer. Native: RevenueCat (@revenuecat/purchases-capacitor). Web preview: local stub (no real payments).
// Web testing: set localStorage.fakeCI to a RevenueCat-like customerInfo JSON, localStorage.fakeOffline='1' to simulate offline.
const DAY=864e5,OFFLINE_GRACE=3*DAY;
const SUB={
 REVENUECAT_IOS_KEY:'appl_yZBRCZLFSJBTVLLgKqqyjgAHVxj',REVENUECAT_ANDROID_KEY:'goog_YSsLelfhcPZEMuptEgGjoOsbjLS',
 ENTITLEMENT:'digimaa_pro',PRODUCTS:{monthly:'digimaa_pro_monthly',yearly:'digimaa_pro_yearly'},
 TRIAL_DAYS:7, // web preview only; native trial = 7-day free intro offer on both products
 // Prices (set in the stores, not here): monthly $7.99, yearly $59.99, 7-day free trial. Both are standard Apple & Google price points.
 status:null,   // {active,willRenew,exp,billingIssue,product,managementURL,source:'live'|'cache'}
 offline:false,_cbs:[],
 prices:{monthly:null,yearly:null}, // localized priceString from the store, when offerings are loaded
 // paywall buttons: say the 7-day trial length and the price after it (store price if known, else USD fallback)
 paintPrices(){const g=id=>document.getElementById(id);const S=(typeof I18N!=='undefined'&&(I18N[typeof L!=='undefined'?L:'en']||I18N.en))||{};const E=(typeof I18N!=='undefined'&&I18N.en)||{};
  const pm=this.prices.monthly||S.priceM||'$7.99',py=this.prices.yearly||S.priceY||'$59.99';
  const tm=(S.trialM||E.trialM||'Start 7-day free trial, then {p}/month').split('{p}').join(pm);
  const ty=(S.trialY||E.trialY||'Start 7-day free trial, then {p}/year').split('{p}').join(py);
  if(g('buyM'))g('buyM').textContent=tm;if(g('buyY'))g('buyY').textContent=ty;if(g('trial'))g('trial').textContent=ty},
 // find a package: exact product id (iOS), Play id "subscriptionId:basePlanId" prefix, the $rc_monthly/$rc_annual package id, or the package type
 _findPkg(current,which){const list=current&&current.availablePackages;if(!list)return null;const id=this.PRODUCTS[which],pid=which==='monthly'?'$rc_monthly':'$rc_annual',pt=which==='monthly'?'MONTHLY':'ANNUAL';
  return list.find(p=>p.product&&p.product.identifier===id)||list.find(p=>p.product&&typeof p.product.identifier==='string'&&p.product.identifier.split(':')[0]===id)||list.find(p=>p.identifier===pid)||list.find(p=>p.packageType===pt)||null},
 async loadPrices(){const P=this.native();if(!P){this.paintPrices();return}
  try{const {current}=await P.getOfferings();
   for(const which of ['monthly','yearly']){const pkg=this._findPkg(current,which);
    if(pkg&&pkg.product&&pkg.product.priceString)this.prices[which]=pkg.product.priceString}}catch(e){console.warn('RevenueCat prices unavailable',e)}
  this.paintPrices()},
 // paywall fine print: name only this platform's store
 finePrint(){const el=document.getElementById('payFine');if(!el)return;const P=window.Capacitor&&Capacitor.getPlatform?Capacitor.getPlatform():'web';
  if(P==='ios')el.textContent='Subscriptions renew automatically until cancelled in your App Store account settings (Apple ID). Payment is charged to your Apple ID at confirmation.';
  else if(P==='android')el.textContent='Subscriptions renew automatically until cancelled in your Google Play account settings. Payment is charged to your Google Play account at confirmation.'},
 native(){return window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform()&&Capacitor.Plugins.Purchases},
 fake(){try{return localStorage.fakeCI?JSON.parse(localStorage.fakeCI):null}catch(e){return null}},
 onChange(cb){this._cbs.push(cb)},
 _emit(){this._cbs.forEach(f=>{try{f(this.status)}catch(e){}})},
 // RevenueCat keeps the entitlement in entitlements.active during store billing grace periods, so "active" already covers grace.
 _apply(ci){const e=ci&&ci.entitlements&&ci.entitlements.active&&ci.entitlements.active[this.ENTITLEMENT];
  const ms=v=>v==null?null:(typeof v==='number'?v:Date.parse(v));
  this.status={active:!!e,willRenew:e?e.willRenew!==false:false,exp:e?ms(e.expirationDateMillis??e.expirationDate):null,
   billingIssue:e?ms(e.billingIssueDetectedAtMillis??e.billingIssueDetectedAt):null,product:e?e.productIdentifier:null,
   managementURL:ci&&ci.managementURL||null,source:'live',checkedAt:Date.now()};
  this.offline=false;try{localStorage.subCache=JSON.stringify(this.status)}catch(x){}this._emit()},
 _useCache(){this.offline=true;let c=null;try{c=JSON.parse(localStorage.subCache||'null')}catch(e){}
  this.status=c?Object.assign(c,{source:'cache'}):null;this._emit()},
 async init(){this.finePrint();this.paintPrices();const P=this.native();
  if(P){try{const ios=Capacitor.getPlatform()==='ios';await P.configure({apiKey:ios?this.REVENUECAT_IOS_KEY:this.REVENUECAT_ANDROID_KEY});
    await P.addCustomerInfoUpdateListener(ci=>this._apply(ci&&ci.customerInfo||ci))}catch(e){console.warn('RevenueCat init failed',e)}
   const A=Capacitor.Plugins.App;if(A)A.addListener('resume',()=>this.refresh())}
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')this.refresh()});
  window.addEventListener('online',()=>this.refresh());
  await this.refresh()},
 async refresh(){const P=this.native();
  try{if(P){const r=await P.getCustomerInfo();this._apply(r.customerInfo||r)}
   else{if(localStorage.fakeOffline==='1')throw new Error('offline');const f=this.fake();
    if(f)this._apply(f);else if(localStorage.devPro==='1')this._apply({entitlements:{active:{[this.ENTITLEMENT]:{willRenew:true,expirationDate:new Date(Date.now()+30*DAY).toISOString(),productIdentifier:this.PRODUCTS.monthly}}}});
    else this._apply({entitlements:{active:{}}})}}
  catch(e){this._useCache()}return this.hasPro()},
 hasPro(){const s=this.status;if(!s)return false;
  if(s.source==='cache'){if(s.active&&s.exp==null)return true;return !!(s.exp&&Date.now()<s.exp+OFFLINE_GRACE)} // offline: allow until cached expiry + 3 days
  return s.active},
 trialLeft(){let s=+localStorage.firstRun;if(!s){s=Date.now();localStorage.firstRun=s}return Math.max(0,this.TRIAL_DAYS-(Date.now()-s)/DAY)},
 hasAccess(){return this.hasPro()||(!this.native()&&this.trialLeft()>0)},
 // banners for the parent
 warning(){const s=this.status;if(!s||!s.active)return null;
  if(s.billingIssue)return 'billing';
  if(s.willRenew===false&&s.exp&&s.exp-Date.now()<3*DAY)return 'expiring';return null},
 manageURL(){const s=this.status;if(s&&s.managementURL)return s.managementURL;
  const plat=window.Capacitor&&Capacitor.getPlatform?Capacitor.getPlatform():(/Android/i.test(navigator.userAgent)?'android':'ios');
  return plat==='android'?'https://play.google.com/store/account/subscriptions?package=com.netzerostrategic.digimaa':'https://apps.apple.com/account/subscriptions'},
 storeName(){const a=(window.Capacitor&&Capacitor.getPlatform&&Capacitor.getPlatform()==='android')||/Android/i.test(navigator.userAgent);return a?'Google Play':'App Store'},
 async buy(which){const P=this.native();
  if(!P){if(confirm('Web preview: no real payment. Simulate an active subscription?')){localStorage.devPro='1';localStorage.removeItem('fakeCI');await this.refresh()}return this.hasPro()}
  try{const {current}=await P.getOfferings();
   const pkg=this._findPkg(current,which);
   if(!pkg)throw new Error('Product not found: '+id);const r=await P.purchasePackage({aPackage:pkg});this._apply(r.customerInfo)}catch(e){if(!e.userCancelled)alert(e.message||e)}return this.hasPro()},
 async restore(){const P=this.native();if(!P)return this.refresh();try{const r=await P.restorePurchases();this._apply(r.customerInfo||r)}catch(e){}return this.hasPro()}
};
