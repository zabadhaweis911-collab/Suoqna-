// firebase-sync.js - نسخة مصلحة: دمج بدون حذف
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, doc, getDoc, setDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDq6vK3bR5jQZ9vYQ8QZ9vYQ8QZ9vYQ8Q",
  authDomain: "suqna.firebaseapp.com",
  projectId: "suqna",
  storageBucket: "suqna.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
};
// ⚠️ إذا عندك config حقك القديم، خله هو، لا تغيره

let db=null;
try{ const app=initializeApp(firebaseConfig); db=getFirestore(app);}catch(e){ console.log('firebase off',e); }

const KEY='suqna_sync_data';
const DOC=doc(db, KEY, 'main');

function getLocal(){
  return {
    stores: JSON.parse(localStorage.getItem('suqna_stores')||'[]'),
    products: JSON.parse(localStorage.getItem('suqna_products')||'[]'),
    ads: JSON.parse(localStorage.getItem('suqna_ads')||'[]')
  };
}
function mergeProducts(local, cloud){
  let map=new Map();
  // نبدأ بالسحابة
  cloud.forEach(p=>{ let k=(p.name||'')+'|'+(p.store||'')+'|'+(p.date||0); map.set(k,p); });
  // بعدين ندمج المحلي، والمحلي الأجدد يفوز، وما نحذف شي
  local.forEach(p=>{ let k=(p.name||'')+'|'+(p.store||'')+'|'+(p.date||0); if(!map.has(k)) map.set(k,p); });
  return [...map.values()];
}
function mergeStores(local, cloud){
  let map=new Map();
  cloud.forEach(s=>map.set(s.name,s));
  local.forEach(s=>{ if(!map.has(s.name)) map.set(s.name,s); });
  return [...map.values()];
}
let isPushing=false;
let lastPush=0;

async function pushToCloud(){
  if(!db) return;
  isPushing=true; lastPush=Date.now();
  try{ await setDoc(DOC, getLocal(), {merge:true}); }catch(e){ console.log(e); }
  setTimeout(()=>{ isPushing=false; }, 1500);
}

// أول ما يفتح التطبيق، لا تمسح المحلي، ادمج فقط
if(db){
  onSnapshot(DOC, (snap)=>{
    if(!snap.exists()){ pushToCloud(); return; }
    if(isPushing) return;
    if(Date.now()-lastPush < 2000) return; // لا ترجع تمسح اللي توه انرسل
    let cloud=snap.data()||{};
    let local=getLocal();
    let mergedProducts=mergeProducts(local.products, cloud.products||[]);
    let mergedStores=mergeStores(local.stores, cloud.stores||[]);
    // إذا كان الدمج فيه منتجات أكثر من المحلي، يعني فيه جديد من السحابة، حدّث
    // إذا كان المحلي فيه أكثر، يعني المحلي أجدد، ارفعه هو للسحابة ولا تمسحه
    if(mergedProducts.length > local.products.length || mergedStores.length > local.stores.length){
      localStorage.setItem('suqna_products', JSON.stringify(mergedProducts));
      localStorage.setItem('suqna_stores', JSON.stringify(mergedStores));
      if(cloud.ads) localStorage.setItem('suqna_ads', JSON.stringify(cloud.ads));
      window.dispatchEvent(new Event('suqnaSync'));
    } else if(mergedProducts.length < local.products.length){
      pushToCloud();
    }
  });
  // أي تغيير محلي، ارفعه للسحابة
  window.addEventListener('suqnaDataUpdated', ()=>{ pushToCloud(); });
  setInterval(()=>{ pushToCloud(); }, 15000);
}
window.suqnaPush = pushToCloud;
