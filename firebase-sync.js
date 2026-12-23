import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, onValue, set } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
const firebaseConfig = { apiKey: "AIzaSyC5bh1f-penMYUkTHX70YC60onGhxJDxok", authDomain: "suoqna-a45d3.firebaseapp.com", databaseURL: "https://suoqna-a45d3-default-rtdb.firebaseio.com", projectId: "suoqna-a45d3", storageBucket: "suoqna-a45d3.firebasestorage.app", messagingSenderId: "625555499147", appId: "1:625555499147:web:76cdbea310e2dc9b260c8e" };
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
function mergeByName(a,b){ let m={}; [...a,...b].forEach(x=>{ if(x&&x.name) m[x.name]=x; }); return Object.values(m); }
function mergeProducts(a,b){ let m={}; [...a,...b].forEach(x=>{ if(!x) return; let k=(x.store||'')+'|'+(x.name||'')+'|'+(x.title||''); m[k]=x; }); return Object.values(m); }
function mergeAds(a,b){ let m={}; [...a,...b].forEach(x=>{ if(!x) return; let k=(x.title||'')+'|'+(x.img||'').slice(0,50); m[k]=x; }); return Object.values(m); }
let dataLoaded=false, isPushing=false;
onValue(ref(db,'suqna'), (snap)=>{
  let data=snap.val(); dataLoaded=true; if(!data) return;
  if(isPushing) return;
  let localStores=JSON.parse(localStorage.getItem('suqna_stores')||'[]');
  let localProducts=JSON.parse(localStorage.getItem('suqna_products')||'[]');
  let localOrders=JSON.parse(localStorage.getItem('suqna_orders')||'[]');
  let localAds=JSON.parse(localStorage.getItem('suqna_ads')||'[]');
  let mergedStores=mergeByName(localStores, data.stores||[]);
  let mergedProducts=mergeProducts(localProducts, data.products||[]);
  let mergedAds=mergeAds(localAds, data.ads||[]);
  let mergedOrders=[...localOrders, ...(data.orders||[])].filter((v,i,a)=>a.findIndex(x=>JSON.stringify(x)===JSON.stringify(v))===i);
  localStorage.setItem('suqna_stores', JSON.stringify(mergedStores));
  localStorage.setItem('suqna_products', JSON.stringify(mergedProducts));
  localStorage.setItem('suqna_orders', JSON.stringify(mergedOrders));
  localStorage.setItem('suqna_ads', JSON.stringify(mergedAds));
  window.suQnaLastData=JSON.stringify({stores:mergedStores,products:mergedProducts,orders:mergedOrders,ads:mergedAds});
  if(location.pathname.includes('index')||location.pathname.includes('owner')||location.pathname.includes('stores')){
    if(window.suQnaLastShown!==window.suQnaLastData){ window.suQnaLastShown=window.suQnaLastData; location.reload(); }
  }
});
window.suQnaPush=function(){
  let stores=JSON.parse(localStorage.getItem('suqna_stores')||'[]');
  let products=JSON.parse(localStorage.getItem('suqna_products')||'[]');
  let orders=JSON.parse(localStorage.getItem('suqna_orders')||'[]');
  let ads=JSON.parse(localStorage.getItem('suqna_ads')||'[]');
  if(stores.length===0&&products.length===0) return;
  isPushing=true; set(ref(db,'suqna'),{stores,products,orders,ads}).then(()=>{ setTimeout(()=>{isPushing=false;},1000); });
};
window.suqnaPush=window.suQnaPush;
let lastPush='';
setInterval(()=>{
  if(!dataLoaded) return;
  let cur=localStorage.getItem('suqna_stores')+'|'+localStorage.getItem('suqna_products')+'|'+localStorage.getItem('suqna_orders')+'|'+localStorage.getItem('suqna_ads');
  if(cur!==lastPush){ lastPush=cur; window.suQnaPush(); }
},2000);
