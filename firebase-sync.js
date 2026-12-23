import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, onValue, set } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
const firebaseConfig = { apiKey: "AIzaSyC5bh1f-penMYUkTHX70YC60onGhxJDxok", authDomain: "suoqna-a45d3.firebaseapp.com", databaseURL: "https://suoqna-a45d3-default-rtdb.firebaseio.com", projectId: "suoqna-a45d3", storageBucket: "suoqna-a45d3.firebasestorage.app", messagingSenderId: "625555499147", appId: "1:625555499147:web:76cdbea310e2dc9b260c8e" };
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
let dataLoaded = false;
onValue(ref(db, 'suqna'), (snap) => {
  let data = snap.val();
  dataLoaded = true;
  if (!data) return;
  if (data.stores) localStorage.setItem('suqna_stores', JSON.stringify(data.stores));
  if (data.products) localStorage.setItem('suqna_products', JSON.stringify(data.products));
  if (data.orders) localStorage.setItem('suqna_orders', JSON.stringify(data.orders));
  if (data.ads) localStorage.setItem('suqna_ads', JSON.stringify(data.ads));
  window.suQnaLastData = JSON.stringify(data);
});
window.suQnaPush = function() {
  let stores = JSON.parse(localStorage.getItem('suqna_stores') || '[]');
  let products = JSON.parse(localStorage.getItem('suqna_products') || '[]');
  let orders = JSON.parse(localStorage.getItem('suqna_orders') || '[]');
  let ads = JSON.parse(localStorage.getItem('suqna_ads') || '[]');
  if (stores.length === 0 && products.length === 0) return;
  set(ref(db, 'suqna'), { stores, products, orders, ads });
};
window.suqnaPush = window.suQnaPush;
let lastPush = '';
setInterval(() => {
  if (!dataLoaded) return;
  let cur = localStorage.getItem('suqna_stores') + '|' + localStorage.getItem('suqna_products') + '|' + localStorage.getItem('suqna_orders') + '|' + localStorage.getItem('suqna_ads');
  if (cur !== lastPush) { lastPush = cur; window.suQnaPush(); }
}, 2000);
