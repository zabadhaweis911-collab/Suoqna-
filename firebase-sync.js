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
onValue(ref(db, 'suqna'), (snap) => {
  let data = snap.val();
  if (!data) return;
  if (data.stores) localStorage.setItem('suqna_stores', JSON.stringify(data.stores));
  if (data.products) localStorage.setItem('suqna_products', JSON.stringify(data.products));
  if (data.orders) localStorage.setItem('suqna_orders', JSON.stringify(data.orders));
  if (data.ads) localStorage.setItem('suqna_ads', JSON.stringify(data.ads));
  let my = JSON.parse(localStorage.getItem('suqna_my_store') || 'null');
  if (my && data.stores) {
    let found = data.stores.find(s => s.name === my.name);
    if (!found) {
      localStorage.removeItem('suqna_my_store');
      if (location.pathname.includes('my-store')) location.reload();
    }
  }
  if (window.suQnaLastData && JSON.stringify(data) !== window.suQnaLastData) {
    if (location.pathname.includes('index') || location.pathname.includes('owner') || location.pathname.includes('stores')) {
      location.reload();
    }
  }
  window.suQnaLastData = JSON.stringify(data);
});
window.suQnaPush = function() {
  let stores = JSON.parse(localStorage.getItem('suqna_stores') || '[]');
  let products = JSON.parse(localStorage.getItem('suqna_products') || '[]');
  let orders = JSON.parse(localStorage.getItem('suqna_orders') || '[]');
  let ads = JSON.parse(localStorage.getItem('suqna_ads') || '[]');
  set(ref(db, 'suqna'), { stores, products, orders, ads });
};
window.suqnaPush = window.suQnaPush;
let lastPush = '';
setInterval(() => {
  let cur = localStorage.getItem('suqna_stores') + '|' + localStorage.getItem('suqna_products') + '|' + localStorage.getItem('suqna_orders') + '|' + localStorage.getItem('suqna_ads');
  if (cur !== lastPush) { lastPush = cur; window.suQnaPush(); }
}, 2000);
