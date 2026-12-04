
import { auth, db } from "./firebase-config.js";

import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const ADMIN_UID = "DqxXLvI8xUbSvJ06V6rLtbj90xK2";

const $ = (id) => document.getElementById(id);

const productForm = $("product-form");
const productMessage = $("product-message");
const productsTable = $("products-table-body");

let products = [];

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function showMessage(message, isError = false) {
  if (!productMessage) return;
  productMessage.textContent = message;
  productMessage.style.color = isError ? "#d9534f" : "#2e8b57";
}

function resetProductForm() {
  productForm.reset();
  $("product-id").value = "";
  $("save-product-button").textContent = "Add Product";
  $("cancel-edit-button").hidden = true;
  showMessage("");
}

async function loadProducts() {
  const snapshot = await getDocs(collection(db, "products"));

  products = snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data()
  }));

  renderProducts();
  $("total-products").textContent = products.length;
}

function renderProducts() {
  if (!productsTable) return;

  if (products.length === 0) {
    productsTable.innerHTML =
      '<tr><td colspan="6">No products added yet.</td></tr>';
    return;
  }

  productsTable.innerHTML = products.map((product) => `
    <tr>
      <td>${escapeHTML(product.name)}</td>
      <td>${escapeHTML(product.category || "-")}</td>
      <td>₹${Number(product.price || 0).toFixed(2)}</td>
      <td>${Number(product.stock || 0)}</td>
      <td>${product.available ? "Available" : "Unavailable"}</td>
      <td>
        <button type="button" data-edit="${escapeHTML(product.id)}">Edit</button>
        <button type="button" data-delete="${escapeHTML(product.id)}">Delete</button>
      </td>
    </tr>
  `).join("");
}

productForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const id = $("product-id").value;
  const name = $("product-name").value.trim();
  const category = $("product-category").value;
  const description = $("product-description").value.trim();
  const price = Number($("product-price").value);
  const stock = Number($("product-stock").value);
  const imageUrl = $("product-image").value.trim();
  const available = $("product-available").checked;

  if (!name || !category || !description || price <= 0 ||
      !Number.isFinite(price) || stock < 0 || !Number.isInteger(stock)) {
    showMessage("Please enter valid product details.", true);
    return;
  }

  const button = $("save-product-button");
  button.disabled = true;
  showMessage("Saving product...");

  const productData = {
    name,
    category,
    description,
    price,
    stock,
    imageUrl,
    available,
    updatedAt: serverTimestamp()
  };

  try {
    if (id) {
      await updateDoc(doc(db, "products", id), productData);
      showMessage("Product updated successfully!");
    } else {
      await addDoc(collection(db, "products"), {
        ...productData,
        createdAt: serverTimestamp()
      });
      showMessage("Product added successfully!");
    }

    resetProductForm();
    await loadProducts();
    await loadDashboard();
  } catch (error) {
    console.error(error);
    showMessage(
      error.code === "permission-denied"
        ? "Permission denied. Firestore admin rules need to be corrected."
        : error.message || "Could not save product.",
      true
    );
  } finally {
    button.disabled = false;
  }
});

productsTable.addEventListener("click", async (event) => {
  const editButton = event.target.closest("[data-edit]");
  const deleteButton = event.target.closest("[data-delete]");

  if (editButton) {
    const product = products.find(
      (item) => item.id === editButton.dataset.edit
    );

    if (!product) return;

    $("product-id").value = product.id;
    $("product-name").value = product.name || "";
    $("product-category").value = product.category || "";
    $("product-description").value = product.description || "";
    $("product-price").value = product.price ?? "";
    $("product-stock").value = product.stock ?? 0;
    $("product-image").value = product.imageUrl || "";
    $("product-available").checked = product.available === true;

    $("save-product-button").textContent = "Update Product";
    $("cancel-edit-button").hidden = false;
    showMessage("Editing: " + product.name);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (deleteButton) {
    const id = deleteButton.dataset.delete;
    const product = products.find((item) => item.id === id);

    if (!product || !confirm(`Delete "${product.name}"?`)) return;

    try {
      await deleteDoc(doc(db, "products", id));
      showMessage("Product deleted successfully!");
      await loadProducts();
      await loadDashboard();
    } catch (error) {
      console.error(error);
      showMessage(
        error.code === "permission-denied"
          ? "Permission denied. Firestore admin rules need to be corrected."
          : error.message || "Could not delete product.",
        true
      );
    }
  }
});

$("cancel-edit-button").addEventListener("click", resetProductForm);

async function loadOrders() {
  const snapshot = await getDocs(collection(db, "orders"));
  const orders = snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data()
  }));

  $("total-orders").textContent = orders.length;

  const pending = orders.filter(
    (order) => order.status === "Pending"
  ).length;

  $("pending-orders").textContent = pending;

  const totalSales = orders
    .filter((order) => order.status !== "Rejected" &&
                       order.status !== "Cancelled")
    .reduce((sum, order) => sum + Number(order.total || 0), 0);

  $("total-sales").textContent = "₹" + totalSales.toFixed(2);

  const ordersTable = $("orders-table-body");

  if (!ordersTable) return;

  if (orders.length === 0) {
    ordersTable.innerHTML =
      '<tr><td colspan="5">No orders received yet.</td></tr>';
    return;
  }

  ordersTable.innerHTML = orders.map((order) => `
    <tr>
      <td>${escapeHTML(order.customerName || "Customer")}</td>
      <td>${escapeHTML(order.phone || "-")}</td>
      <td>₹${Number(order.total || 0).toFixed(2)}</td>
      <td>${escapeHTML(order.status || "Pending")}</td>
      <td>${escapeHTML(order.address || "-")}</td>
    </tr>
  `).join("");
}

async function loadDashboard() {
  await loadOrders();
}

onAuthStateChanged(auth, async (user) => {
  if (!user || user.uid !== ADMIN_UID) {
    await signOut(auth);
    window.location.replace("admin-login.html");
    return;
  }

  $("admin-dashboard").hidden = false;

  try {
    await loadProducts();
    await loadDashboard();
  } catch (error) {
    console.error("Dashboard loading error:", error);
    showMessage(
      error.code === "permission-denied"
        ? "Firestore permission denied. Admin database rules need fixing."
        : "Could not load dashboard data.",
      true
    );
  }
});

$("logout-button").addEventListener("click", async () => {
  await signOut(auth);
  window.location.replace("admin-login.html");
});
