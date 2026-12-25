import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, onValue, set, get } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
const firebaseConfig = { apiKey: "AIzaSyC5bh1f-penMYUkTHX70YC60onGhxJDxok", authDomain: "suoqna-a45d3.firebaseapp.com", databaseURL: "https://suoqna-a45d3-default-rtdb.firebaseio.com", projectId: "suoqna-a45d3", storageBucket: "suoqna-a45d3.firebasestorage.app", messagingSenderId: "625555499147", appId: "1:625555499147:web:76cdbea310e2dc9b260c8e" };
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
function mergeOrders(a,b){ return [...(a||[]),...(b||[])].filter((v,i,arr)=>arr.findIndex(x=>JSON.stringify(x)===JSON.stringify(v))===i); }
function localData(){ return {stores:JSON.parse(localStorage.getItem('suqna_stores')||'[]'),products:JSON.parse(localStorage.getItem('suqna_products')||'[]'),orders:JSON.parse(localStorage.getItem('suqna_orders')||'[]'),ads:JSON.parse(localStorage.getItem('suqna_ads')||'[]'),returnRequests:JSON.parse(localStorage.getItem('suqna_return_requests')||'[]')}; }
function saveLocal(d){ try{ localStorage.setItem('suqna_stores',JSON.stringify(d.stores||[])); localStorage.setItem('suqna_products',JSON.stringify(d.products||[])); localStorage.setItem('suqna_orders',JSON.stringify(d.orders||[])); localStorage.setItem('suqna_ads',JSON.stringify(d.ads||[])); localStorage.setItem('suqna_return_requests',JSON.stringify(d.returnRequests||[])); }catch(e){} }
function shrink(src){ return new Promise(res=>{ if(!src||typeof src!=='string'||!src.startsWith('data:image')||src.length<120000) return res(src); let img=new Image(); img.onload=()=>{ let max=700,w=img.width,h=img.height; if(w>max){h=h*max/w;w=max;} let c=document.createElement('canvas'); c.width=w; c.height=h; c.getContext('2d').drawImage(img,0,0,w,h); res(c.toDataURL('image/jpeg',0.65)); }; img.onerror=()=>res(src); img.src=src; }); }
async function cleanList(list){ await Promise.all((list||[]).map(async it=>{ if(!it) return; for(let f of ['img','cover','image']) if(it[f]) it[f]=await shrink(it[f]); if(Array.isArray(it.images)){ it.images=await Promise.all(it.images.map(shrink)); if(it.images[0]&&!it.img) it.img=it.images[0]; } if(it.img&&it.cover===it.img) delete it.cover; })); return list; }
let dataLoaded=false, isPushing=false, lastSynced='', lastData=null;
function applyData(data){
  let local=localData();
  let merged={stores:data.stores||[],products:data.products||[],orders:mergeOrders(data.orders||[],local.orders),ads:data.ads||[],returnRequests:data.returnRequests||[]};
  saveLocal(merged);
  lastData={stores:data.stores||[],products:data.products||[],orders:data.orders||[],ads:data.ads||[],returnRequests:data.returnRequests||[]};
  lastSynced=JSON.stringify(lastData);
  window.suQnaLastData=lastSynced;
  window.dispatchEvent(new Event('suqnaDataUpdated'));
  window.dispatchEvent(new Event('suqnaSync'));
  if(typeof window.load==='function'){ try{window.load();}catch(e){} }
}
onValue(ref(db,'suqna'), (snap)=>{
  let data=snap.val()||{}; dataLoaded=true;
  if(isPushing) return;
  applyData(data);
});
window.suQnaPush=async function(){
  if(!dataLoaded){ await new Promise(r=>setTimeout(r,800)); return window.suQnaPush(); }
  if(isPushing) return;
  isPushing=true;
  try{
    let local=localData();
    let localEmpty=local.stores.length===0&&local.products.length===0&&local.returnRequests.length===0;
    let serverEmpty=!lastData||(lastData.stores.length===0&&lastData.products.length===0&&lastData.returnRequests.length===0);
    if(localEmpty&&serverEmpty){ isPushing=false; return; }
    for(let sec of ['stores','products','orders','ads','returnRequests']){
      if(JSON.stringify(local[sec])!==JSON.stringify(lastData?lastData[sec]:null)){
        if(sec==='stores'||sec==='products'||sec==='ads') local[sec]=await cleanList(local[sec]);
        await set(ref(db,'suqna/'+sec),local[sec]);
        if(lastData) lastData[sec]=local[sec];
      }
    }
    saveLocal(local);
    lastSynced=JSON.stringify(lastData);
  }catch(e){ console.log(e); alert('فشل الحفظ في السيرفر: '+e.message); }
  isPushing=false;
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
