import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, onValue, set, get } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
const firebaseConfig = { apiKey: "AIzaSyC5bh1f-penMYUkTHX70YC60onGhxJDxok", authDomain: "suoqna-a45d3.firebaseapp.com", databaseURL: "https://suoqna-a45d3-default-rtdb.firebaseio.com", projectId: "suoqna-a45d3", storageBucket: "suoqna-a45d3.firebasestorage.app", messagingSenderId: "625555499147", appId: "1:625555499147:web:76cdbea310e2dc9b260c8e" };
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
function toArr(v){ if(Array.isArray(v)) return v.filter(Boolean); if(v&&typeof v==='object') return Object.values(v).filter(Boolean); return []; }
function normPhone(p){ p=String(p||'').replace(/\D/g,''); if(p.startsWith('967'))p=p.slice(3); if(p.startsWith('0'))p=p.slice(1); return p; }
function keyOf(sec,it){
  if(!it) return Math.random()+'';
  if(sec==='stores') return normPhone(it.phone)||it.name||JSON.stringify(it);
  if(sec==='returnRequests') return normPhone(it.phone)||JSON.stringify(it);
  if(it.id) return String(it.id);
  if(sec==='products') return (it.store||'')+'|'+(it.name||'')+'|'+(it.price||'');
  return JSON.stringify(it);
}
/* دمج ثلاثي: إضافاتي الجديدة تبقى، حذفي الحقيقي يبقى، وحذف غيري ما يرجع */
function merge3(sec,server,local,base){
  server=toArr(server); local=toArr(local);
  if(!base) return server;
  base=toArr(base);
  let result=new Map(), baseMap=new Map(), localMap=new Map();
  server.forEach(it=>result.set(keyOf(sec,it),it));
  base.forEach(it=>baseMap.set(keyOf(sec,it),it));
  local.forEach(it=>localMap.set(keyOf(sec,it),it));
  localMap.forEach((it,k)=>{
    if(!baseMap.has(k)||JSON.stringify(baseMap.get(k))!==JSON.stringify(it)) result.set(k,it);
  });
  baseMap.forEach((it,k)=>{ if(!localMap.has(k)) result.delete(k); });
  return [...result.values()];
}
function mergeOrders(a,b){ return [...toArr(a),...toArr(b)].filter((v,i,arr)=>arr.findIndex(x=>JSON.stringify(x)===JSON.stringify(v))===i); }
function localData(){ return {stores:JSON.parse(localStorage.getItem('suqna_stores')||'[]'),products:JSON.parse(localStorage.getItem('suqna_products')||'[]'),orders:JSON.parse(localStorage.getItem('suqna_orders')||'[]'),ads:JSON.parse(localStorage.getItem('suqna_ads')||'[]'),returnRequests:JSON.parse(localStorage.getItem('suqna_return_requests')||'[]')}; }
function saveLocal(d){ try{ localStorage.setItem('suqna_stores',JSON.stringify(d.stores||[])); localStorage.setItem('suqna_products',JSON.stringify(d.products||[])); localStorage.setItem('suqna_orders',JSON.stringify(d.orders||[])); localStorage.setItem('suqna_ads',JSON.stringify(d.ads||[])); localStorage.setItem('suqna_return_requests',JSON.stringify(d.returnRequests||[])); }catch(e){} }
function shrink(src){ return new Promise(res=>{ if(!src||typeof src!=='string'||!src.startsWith('data:image')||src.length<120000) return res(src); let img=new Image(); img.onload=()=>{ let max=700,w=img.width,h=img.height; if(w>max){h=h*max/w;w=max;} let c=document.createElement('canvas'); c.width=w; c.height=h; c.getContext('2d').drawImage(img,0,0,w,h); res(c.toDataURL('image/jpeg',0.65)); }; img.onerror=()=>res(src); img.src=src; }); }
async function cleanList(list){ await Promise.all((list||[]).map(async it=>{ if(!it) return; for(let f of ['img','cover','image']) if(it[f]) it[f]=await shrink(it[f]); if(Array.isArray(it.images)){ it.images=await Promise.all(it.images.map(shrink)); if(it.images[0]&&!it.img) it.img=it.images[0]; } if(it.img&&it.cover===it.img) delete it.cover; })); return list; }
let dataLoaded=false, isPushing=false, pendingPull=false, lastSynced='', lastData=null;
function applyData(data){
  let local=localData(), base=lastData;
  let server={stores:toArr(data.stores),products:toArr(data.products),orders:toArr(data.orders),ads:toArr(data.ads),returnRequests:toArr(data.returnRequests)};
  let merged={
    stores:merge3('stores',server.stores,local.stores,base?base.stores:null),
    products:merge3('products',server.products,local.products,base?base.products:null),
    orders:mergeOrders(server.orders,local.orders),
    ads:merge3('ads',server.ads,local.ads,base?base.ads:null),
    returnRequests:merge3('returnRequests',server.returnRequests,local.returnRequests,base?base.returnRequests:null)
  };
  saveLocal(merged);
  lastData=server;
  lastSynced=JSON.stringify(lastData);
  window.suQnaLastData=lastSynced;
  window.dispatchEvent(new Event('suqnaDataUpdated'));
  window.dispatchEvent(new Event('suqnaSync'));
  if(typeof window.load==='function'){ try{window.load();}catch(e){} }
}
onValue(ref(db,'suqna'), (snap)=>{
  let data=snap.val()||{}; dataLoaded=true;
  if(isPushing){ pendingPull=true; return; }
  applyData(data);
});
window.suQnaPush=async function(){
  if(!dataLoaded){ await new Promise(r=>setTimeout(r,800)); return window.suQnaPush(); }
  if(isPushing) return;
  isPushing=true;
  try{
    let base=lastData?JSON.parse(JSON.stringify(lastData)):null;
    let local=localData();
    let localEmpty=local.stores.length===0&&local.products.length===0&&local.returnRequests.length===0;
    let serverEmpty=!lastData||(lastData.stores.length===0&&lastData.products.length===0&&lastData.returnRequests.length===0);
    if(localEmpty&&serverEmpty){ isPushing=false; return; }
    for(let sec of ['stores','products','orders','ads','returnRequests']){
      if(JSON.stringify(local[sec])!==JSON.stringify(lastData?lastData[sec]:null)){
        if(sec==='stores'||sec==='products'||sec==='ads') local[sec]=await cleanList(local[sec]);
        await set(ref(db,'suqna/'+sec),local[sec]);
        if(lastData) lastData[sec]=JSON.parse(JSON.stringify(local[sec]));
      }
    }
    /* لا نكتب النسخة القديمة فوق الجوال، ندمج أي شي انضاف أثناء الحفظ */
    let current=localData(), finalLocal={};
    for(let sec of ['stores','products','ads','returnRequests']){
      finalLocal[sec]=merge3(sec,local[sec],current[sec],base?base[sec]:null);
    }
    finalLocal.orders=mergeOrders(local.orders,current.orders);
    saveLocal(finalLocal);
    lastSynced=JSON.stringify(lastData);
  }catch(e){ console.log(e); alert('فشل الحفظ في السيرفر: '+e.message); }
  isPushing=false;
  if(pendingPull){ pendingPull=false; try{ await window.suQnaPull(); }catch(e){} }
};
window.suqnaPush=window.suQnaPush;
window.syncSuqnaData=window.suQnaPush;
window.suQnaPull=async function(){
  let snap=await get(ref(db,'suqna')); let data=snap.val()||{};
  dataLoaded=true;
  applyData(data);
};
setInterval(()=>{
  if(!dataLoaded||isPushing||!lastSynced) return;
  if(JSON.stringify(localData())!==lastSynced){ window.suQnaPush(); }
},2000);
