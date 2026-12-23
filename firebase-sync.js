// firebase-sync.js - FIXED - لا يمسح بيانات السحابة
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

function getLocal(){ return { stores: JSON.parse(localStorage.getItem('suqna_stores')||'[]'), products: JSON.parse(localStorage.getItem('suqna_products')||'[]'), ads: JSON.parse(localStorage.getItem('suqna_ads')||'[]') }; }

function mergeByKey(local, cloud, keyFn){
  let m=new Map();
  cloud.forEach(x=>{ try{ m.set(keyFn(x),x); }catch(e){} });
  local.forEach(x=>{ try{ let k=keyFn(x); if(!m.has(k)) m.set(k,x); }catch(e){} });
  return [...m.values()];
}

let isPushing=false, cloudData=null, firstLoad=true;

async function pushMerged(){
  if(!DOC) return;
  let l=getLocal();
  let c=cloudData||{stores:[],products:[],ads:[]};
  // دمج قبل الرفع، عشان ما نمسح حق غيرنا
  let mergedStores=mergeByKey(l.stores, c.stores||[], s=>s.name||'');
  let mergedProducts=mergeByKey(l.products, c.products||[], p=>(p.id||'')+'|'+(p.name||'')+'|'+(p.store||'')+'|'+(p.date||0));
  let mergedAds = l.ads.length>0 ? l.ads : (c.ads||[]);
  // إذا المحلي فاضي والسحابة فيها بيانات، لا ترفع الفاضي
  if(l.stores.length===0 && l.products.length===0 && (c.stores||[]).length>0){
    console.log('⏸️ محلي فاضي، ما نرفع عشان ما نمسح السحابة');
    return;
  }
  isPushing=true;
  try{ await setDoc(DOC, {stores:mergedStores, products:mergedProducts, ads:mergedAds}); console.log('✅ تم الرفع مدموج'); }catch(e){ console.log('push err',e); }
  setTimeout(()=>{ isPushing=false; },2000);
}

if(DOC){
  onSnapshot(DOC,(snap)=>{
    if(!snap.exists()){
      if(firstLoad){ firstLoad=false; pushMerged(); }
      return;
    }
    cloudData=snap.data()||{};
    if(isPushing) return;
    let l=getLocal();
    let mergedProducts=mergeByKey(l.products, cloudData.products||[], p=>(p.id||'')+'|'+(p.name||'')+'|'+(p.store||'')+'|'+(p.date||0));
    let mergedStores=mergeByKey(l.stores, cloudData.stores||[], s=>s.name||'');
    let changed=false;
    if(JSON.stringify(mergedProducts)!==JSON.stringify(l.products)){ localStorage.setItem('suqna_products',JSON.stringify(mergedProducts)); changed=true; }
    if(JSON.stringify(mergedStores)!==JSON.stringify(l.stores)){ localStorage.setItem('suqna_stores',JSON.stringify(mergedStores)); changed=true; }
    if((cloudData.ads||[]).length>0 && JSON.stringify(cloudData.ads)!==JSON.stringify(l.ads)){ localStorage.setItem('suqna_ads',JSON.stringify(cloudData.ads)); changed=true; }
    firstLoad=false;
    if(changed){ window.dispatchEvent(new Event('suqnaSync')); window.dispatchEvent(new Event('suqnaDataUpdated')); }
  });
  window.addEventListener('suqnaDataUpdated',()=>{ setTimeout(pushMerged,500); });
}
window.suqnaPush=pushMerged;
