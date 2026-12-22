// firebase-sync.js - سوقنا - النسخة النهائية - الكونفيج الحقيقي مركب
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, doc, setDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyC5bh1f-penMYUkTHX70YC60onGhxJDxok",
  authDomain: "suoqna-a45d3.firebaseapp.com",
  databaseURL: "https://suoqna-a45d3-default-rtdb.firebaseio.com",
  projectId: "suoqna-a45d3",
  storageBucket: "suoqna-a45d3.firebasestorage.app",
  messagingSenderId: "625555499147",
  appId: "1:625555499147:web:2853a543400f6796260c8e",
  measurementId: "G-22XLQX2B9W"
};

let db=null;
try{ const app=initializeApp(firebaseConfig); db=getFirestore(app); }catch(e){ console.log('firebase off',e); }
const DOC = db ? doc(db,'suqna_sync_data','main') : null;

function getLocal(){
  return {
    stores: JSON.parse(localStorage.getItem('suqna_stores')||'[]'),
    products: JSON.parse(localStorage.getItem('suqna_products')||'[]'),
    ads: JSON.parse(localStorage.getItem('suqna_ads')||'[]')
  };
}
function mergeByKey(local, cloud, keyFn){
  let m=new Map();
  cloud.forEach(x=>{ try{ m.set(keyFn(x),x); }catch(e){} });
  local.forEach(x=>{ try{ let k=keyFn(x); if(!m.has(k)) m.set(k,x); }catch(e){} });
  return [...m.values()];
}
let isPushing=false, lastPush=0;
async function pushToCloud(){
  if(!DOC) return;
  isPushing=true; lastPush=Date.now();
  try{ await setDoc(DOC, getLocal(), {merge:true}); console.log('✅ تم الرفع للسحابة'); }catch(e){ console.log('push err',e); }
  setTimeout(()=>{ isPushing=false; },2500);
}
if(DOC){
  onSnapshot(DOC,(snap)=>{
    if(!snap.exists()){ pushToCloud(); return; }
    if(isPushing) return;
    if(Date.now()-lastPush < 3000) return;
    let c=snap.data()||{};
    let l=getLocal();
    let mergedProducts=mergeByKey(l.products, c.products||[], p=>(p.id||'')+'|'+(p.name||'')+'|'+(p.store||'')+'|'+(p.date||0));
    let mergedStores=mergeByKey(l.stores, c.stores||[], s=>s.name||'');
    let changed=false;
    if(mergedProducts.length!==l.products.length){ localStorage.setItem('suqna_products',JSON.stringify(mergedProducts)); changed=true; }
    if(mergedStores.length!==l.stores.length){ localStorage.setItem('suqna_stores',JSON.stringify(mergedStores)); changed=true; }
    if((c.ads||[]).length>0){
      if(JSON.stringify(c.ads)!==JSON.stringify(l.ads)){ localStorage.setItem('suqna_ads',JSON.stringify(c.ads)); changed=true; }
    } else if(l.ads.length>0){ pushToCloud(); }
    if(changed){ window.dispatchEvent(new Event('suqnaSync')); window.dispatchEvent(new Event('suqnaDataUpdated')); }
  });
  window.addEventListener('suqnaDataUpdated',()=>pushToCloud());
  setInterval(()=>pushToCloud(),20000);
}
window.suqnaPush=pushToCloud;
console.log('firebase-sync loaded ✅ - suoqna-a45d3');
