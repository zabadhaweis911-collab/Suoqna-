import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, onValue, set, get } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
const firebaseConfig = { apiKey: "AIzaSyC5bh1f-penMYUkTHX70YC60onGhxJDxok", authDomain: "suoqna-a45d3.firebaseapp.com", databaseURL: "https://suoqna-a45d3-default-rtdb.firebaseio.com", projectId: "suoqna-a45d3", storageBucket: "suoqna-a45d3.firebasestorage.app", messagingSenderId: "625555499147", appId: "1:625555499147:web:76cdbea310e2dc9b260c8e" };
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
function mergeByName(a,b){ let m={}; [...(a||[]),...(b||[])].forEach(x=>{ if(x&&x.name) m[x.name]=x; }); return Object.values(m); }
function mergeProducts(a,b){ let m={}; [...(a||[]),...(b||[])].forEach(x=>{ if(!x) return; let k=(x.store||'')+'|'+(x.name||'')+'|'+(x.title||''); m[k]=x; }); return Object.values(m); }
function mergeAds(a,b){ let m={}; [...(a||[]),...(b||[])].forEach(x=>{ if(!x) return; let k=(x.title||'')+'|'+(x.img||'').slice(0,50); m[k]=x; }); return Object.values(m); }
function mergeOrders(a,b){ return [...(a||[]),...(b||[])].filter((v,i,arr)=>arr.findIndex(x=>JSON.stringify(x)===JSON.stringify(v))===i); }
function localData(){ return {stores:JSON.parse(localStorage.getItem('suqna_stores')||'[]'),products:JSON.parse(localStorage.getItem('suqna_products')||'[]'),orders:JSON.parse(localStorage.getItem('suqna_orders')||'[]'),ads:JSON.parse(localStorage.getItem('suqna_ads')||'[]')}; }
function saveLocal(d){ localStorage.setItem('suqna_stores',JSON.stringify(d.stores||[])); localStorage.setItem('suqna_products',JSON.stringify(d.products||[])); localStorage.setItem('suqna_orders',JSON.stringify(d.orders||[])); localStorage.setItem('suqna_ads',JSON.stringify(d.ads||[])); }
function keyOf(d){ return JSON.stringify(d); }
let dataLoaded=false, isPushing=false, lastSynced='';
onValue(ref(db,'suqna'), (snap)=>{
  let data=snap.val()||{}; dataLoaded=true;
  if(isPushing) return;
  let local=localData();
  // السيرفر هو الأساس، ونحتفظ بس بالجديد اللي عندك ولسه ما وصل السيرفر
  let remoteNames=new Set((data.stores||[]).map(s=>s&&s.name));
  let onlyLocalStores=local.stores.filter(s=>s&&!remoteNames.has(s.name));
  let merged={stores:mergeByName(data.stores||[],onlyLocalStores),products:mergeProducts(data.products||[],local.products.filter(p=>!(data.products||[]).some(x=>(x.store||'')+'|'+(x.name||'')===(p.store||'')+'|'+(p.name||'')))),orders:mergeOrders(data.orders||[],local.orders),ads:mergeAds(data.ads||[],local.ads)};
  saveLocal(merged);
  lastSynced=keyOf(merged);
  window.suQnaLastData=lastSynced;
  window.dispatchEvent(new Event('suqnaDataUpdated'));
  window.dispatchEvent(new Event('suqnaSync'));
  if(typeof window.load==='function'){ try{window.load();}catch(e){} }
});
window.suQnaPush=async function(){
  if(!dataLoaded){ setTimeout(()=>window.suQnaPush(),800); return; }
  if(isPushing) return;
  isPushing=true;
  try{
    let snap=await get(ref(db,'suqna'));
    let remote=snap.val()||{};
    let local=localData();
    if(local.stores.length===0&&local.products.length===0){ isPushing=false; return; }
    // دمج قبل الرفع: نسختك تغلب عشان القبول والحذف عندك يثبت، ومتاجر غيرك ما تنمسح
    let merged={stores:mergeByName(remote.stores||[],local.stores),products:mergeProducts(remote.products||[],local.products),orders:mergeOrders(remote.orders||[],local.orders),ads:mergeAds(remote.ads||[],local.ads)};
    saveLocal(merged);
    await set(ref(db,'suqna'),merged);
    lastSynced=keyOf(merged);
  }catch(e){ console.log(e); }
  setTimeout(()=>{isPushing=false;},500);
};
window.suqnaPush=window.suQnaPush;
window.syncSuqnaData=window.suQnaPush;
window.suQnaPull=async function(){
  let snap=await get(ref(db,'suqna')); let data=snap.val()||{};
  let local=localData();
  let remoteNames=new Set((data.stores||[]).map(s=>s&&s.name));
  let merged={stores:mergeByName(data.stores||[],local.stores.filter(s=>s&&!remoteNames.has(s.name))),products:mergeProducts(data.products||[],[]),orders:mergeOrders(data.orders||[],local.orders),ads:mergeAds(data.ads||[],[])};
  saveLocal(merged); lastSynced=keyOf(merged);
  window.dispatchEvent(new Event('suqnaDataUpdated'));
  if(typeof window.load==='function'){ try{window.load();}catch(e){} }
};
setInterval(()=>{
  if(!dataLoaded||isPushing||!lastSynced) return;
  let cur=keyOf(localData());
  if(cur!==lastSynced){ window.suQnaPush(); }
},2000);
