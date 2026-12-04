
import { db, auth } from "./firebase-config.js";

import {
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

const ADMIN_UID = "DqxXLvI8xUbSvJ06V6rLtbj90xK2";

const Admin = {
  async logout() {
    await signOut(auth);
    window.location.href = "admin-login.html";
  },

  async loadDashboard() {
    try {
      const [ordersSnapshot, productsSnapshot] = await Promise.all([
        getDocs(collection(db, "orders")),
        getDocs(collection(db, "products"))
      ]);

      const orders = ordersSnapshot.docs.map(doc => doc.data());

      const totalOrders = orders.length;

      const pendingOrders = orders.filter(
        order => order.status === "Pending"
      ).length;

      const totalProducts = productsSnapshot.size;

      const totalOrdersElement = document.getElementById("total-orders");
      const pendingElement = document.getElementById("pending-orders");
      const productsElement = document.getElementById("total-products");

      if (totalOrdersElement) {
        totalOrdersElement.textContent = totalOrders;
      }

      if (pendingElement) {
        pendingElement.textContent = pendingOrders;
      }

      if (productsElement) {
        productsElement.textContent = totalProducts;
      }

    } catch (error) {
      console.error("Dashboard error:", error);
      alert("Unable to load dashboard data. Please check your database rules.");
    }
  }
};

onAuthStateChanged(auth, async (user) => {
  if (!user || user.uid !== ADMIN_UID) {
    if (user) await signOut(auth);

    window.location.replace("admin-login.html");
    return;
  }

  const dashboard = document.getElementById("admin-dashboard");

  if (dashboard) {
    dashboard.hidden = false;
  }

  await Admin.loadDashboard();
});

window.Admin = Admin;
