import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, onValue, set } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyC5bh1f-penMYUkTHX70YC60onGhxJDxok",
  authDomain: "suoqna-a45d3.firebaseapp.com",
  databaseURL: "https://suoqna-a45d3-default-rtdb.firebaseio.com",
  projectId: "suoqna-a45d3",
  storageBucket: "suoqna-a45d3.firebasestorage.app",
  messagingSenderId: "625555499147",
  appId: "1:625555499147:web:76cdbea310e2dc9b260c8e"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const suqnaRef = ref(db, 'suqna');

let firstLoad = true;
let lastServerJson = '';
let lastLocalJson = '';
let isPushing = false;

function getLocalJson(){
  return (localStorage.getItem('suqna_stores')||'[]') + '|' + (localStorage.getItem('suqna_products')||'[]') + '|' + (localStorage.getItem('suqna_orders')||'[]') + '|' + (localStorage.getItem('suqna_ads')||'[]');
}

function notify(){
  window.dispatchEvent(new Event('suqnaDataUpdated'));
  window.dispatchEvent(new Event('suqnaSync'));
}

onValue(suqnaRef, (snap) => {
  let data = snap.val();
  if (!data) {
    if (firstLoad) {
      firstLoad = false;
      lastLocalJson = getLocalJson();
      window.suQnaPush();
    }
    return;
  }

  let serverJson = JSON.stringify(data);
  if (serverJson === lastServerJson) return;
  lastServerJson = serverJson;

  if (firstLoad) {
    firstLoad = false;
    let hasServer = (data.stores && data.stores.length > 0) || (data.products && data.products.length > 0) || (data.ads && data.ads.length > 0);
    let hasLocal = false;
    try{
      let ls = JSON.parse(localStorage.getItem('suqna_stores')||'[]');
      let lp = JSON.parse(localStorage.getItem('suqna_products')||'[]');
      let la = JSON.parse(localStorage.getItem('suqna_ads')||'[]');
      hasLocal = ls.length > 0 || lp.length > 0 || la.length > 0;
    }catch(e){}
    if (hasServer) {
      if (data.stores) localStorage.setItem('suqna_stores', JSON.stringify(data.stores));
      if (data.products) localStorage.setItem('suqna_products', JSON.stringify(data.products));
      if (data.orders) localStorage.setItem('suqna_orders', JSON.stringify(data.orders));
      if (data.ads) localStorage.setItem('suqna_ads', JSON.stringify(data.ads));
      lastLocalJson = getLocalJson();
      notify();
    } else if (hasLocal) {
      window.suQnaPush();
    }
    return;
  }

  if (data.stores) localStorage.setItem('suqna_stores', JSON.stringify(data.stores));
  if (data.products) localStorage.setItem('suqna_products', JSON.stringify(data.products));
  if (data.orders) localStorage.setItem('suqna_orders', JSON.stringify(data.orders));
  if (data.ads) localStorage.setItem('suqna_ads', JSON.stringify(data.ads));
  lastLocalJson = getLocalJson();

  let my = null;
  try{ my = JSON.parse(localStorage.getItem('suqna_my_store') || 'null'); }catch(e){}
  if (my && data.stores) {
    let found = data.stores.find(s => s.name === my.name);
    if (!found) {
      localStorage.removeItem('suqna_my_store');
    }
  }
  notify();
});

window.suQnaPush = function() {
  if (!firstLoad) {
    let stores = JSON.parse(localStorage.getItem('suqna_stores') || '[]');
    let products = JSON.parse(localStorage.getItem('suqna_products') || '[]');
    let orders = JSON.parse(localStorage.getItem('suqna_orders') || '[]');
    let ads = JSON.parse(localStorage.getItem('suqna_ads') || '[]');
    let payload = { stores, products, orders, ads };
    lastServerJson = JSON.stringify(payload);
    lastLocalJson = getLocalJson();
    isPushing = true;
    set(suqnaRef, payload).finally(()=>{ setTimeout(()=>{ isPushing = false; }, 500); });
  } else {
    setTimeout(()=>{ window.suQnaPush(); }, 800);
  }
};

window.suQnaPull = function() {
  notify();
};

setInterval(() => {
  if (firstLoad || isPushing) return;
  let cur = getLocalJson();
  if (cur !== lastLocalJson) {
    lastLocalJson = cur;
    window.suQnaPush();
  }
}, 2000);
