
import { db, auth } from "./firebase-config.js";

import {
  collection,
  getDocs,
  query,
  orderBy
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

const Admin = {
  async login(email, password) {
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      alert("Login failed: " + error.message);
    }
  },

  async logout() {
    await signOut(auth);
    window.location.href = "index.html";
  },

  async loadDashboard() {
    try {
      const ordersSnapshot = await getDocs(
        collection(db, "orders")
      );

      const productsSnapshot = await getDocs(
        collection(db, "products")
      );

      const orders = ordersSnapshot.docs.map(doc => doc.data());

      const totalOrders = orders.length;
      const pendingOrders = orders.filter(
        order => order.status === "Pending"
      ).length;

      const totalProducts = productsSnapshot.size;

      const ordersElement = document.getElementById("total-orders");
      const pendingElement = document.getElementById("pending-orders");
      const productsElement = document.getElementById("total-products");

      if (ordersElement) ordersElement.textContent = totalOrders;
      if (pendingElement) pendingElement.textContent = pendingOrders;
      if (productsElement) productsElement.textContent = totalProducts;

    } catch (error) {
      console.error("Dashboard loading error:", error);
    }
  }
};

onAuthStateChanged(auth, user => {
  const dashboard = document.getElementById("admin-dashboard");

  if (!user) {
    if (dashboard) dashboard.hidden = true;
    window.location.href = "admin-login.html";
    return;
  }

  if (dashboard) dashboard.hidden = false;
  Admin.loadDashboard();
});

window.Admin = Admin;
