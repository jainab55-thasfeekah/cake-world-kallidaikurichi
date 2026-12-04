
import { db } from "./firebase-config.js";

import {
  collection,
  getDocs,
  addDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const productsContainer = document.getElementById("products-container");
const cartItemsContainer = document.getElementById("cart-items");
const cartTotalElement = document.getElementById("cart-total");
const checkoutForm = document.getElementById("checkout-form");
const checkoutMessage = document.getElementById("checkout-message");

let products = [];
let cart = JSON.parse(sessionStorage.getItem("cakeWorldCart") || "[]");

const money = amount =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(amount);

function saveCart() {
  sessionStorage.setItem("cakeWorldCart", JSON.stringify(cart));
}

function showMessage(message, isError = false) {
  if (!checkoutMessage) return;

  checkoutMessage.textContent = message;
  checkoutMessage.style.color = isError ? "#b42318" : "#176b42";
}

async function loadProducts() {
  if (!productsContainer) return;

  productsContainer.innerHTML = "<p>Loading our products...</p>";

  try {
    const snapshot = await getDocs(collection(db, "products"));

    products = snapshot.docs
      .map(document => ({
        id: document.id,
        ...document.data()
      }))
      .filter(product => product.available === true);

    renderProducts();
  } catch (error) {
    console.error("Product loading error:", error);
    productsContainer.innerHTML =
      "<p>Products could not be loaded. Please try again later.</p>";
  }
}

function renderProducts() {
  if (!productsContainer) return;

  if (products.length === 0) {
    productsContainer.innerHTML =
      "<p>Our products will be available here soon.</p>";
    return;
  }

  productsContainer.innerHTML = products.map(product => `
    <article class="product-card">
      ${
        product.imageUrl
          ? `<img src="${escapeAttribute(product.imageUrl)}"
                  alt="${escapeAttribute(product.name || "Cake World product")}"
                  class="product-image">`
          : ""
      }
      <div class="product-details">
        <h3>${escapeHTML(product.name || "Product")}</h3>
        <p>${escapeHTML(product.description || "")}</p>
        <p class="product-price">${money(Number(product.price) || 0)}</p>
        <button type="button" data-add="${escapeAttribute(product.id)}">
          Add to Cart
        </button>
      </div>
    </article>
  `).join("");

  productsContainer.querySelectorAll("[data-add]").forEach(button => {
    button.addEventListener("click", () => {
      addToCart(button.dataset.add);
    });
  });
}

function addToCart(productId) {
  const product = products.find(item => item.id === productId);

  if (!product) return;

  const existing = cart.find(item => item.id === productId);

  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name || "Product",
      price: Number(product.price) || 0,
      quantity: 1
    });
  }

  saveCart();
  renderCart();
}

function changeQuantity(productId, change) {
  const item = cart.find(product => product.id === productId);

  if (!item) return;

  item.quantity += change;

  if (item.quantity <= 0) {
    cart = cart.filter(product => product.id !== productId);
  }

  saveCart();
  renderCart();
}

function removeFromCart(productId) {
  cart = cart.filter(item => item.id !== productId);
  saveCart();
  renderCart();
}

function renderCart() {
  if (!cartItemsContainer || !cartTotalElement) return;

  if (cart.length === 0) {
    cartItemsContainer.innerHTML = "<p>Your cart is empty.</p>";
    cartTotalElement.textContent = money(0);
    return;
  }

  cartItemsContainer.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div>
        <strong>${escapeHTML(item.name)}</strong>
        <p>${money(item.price)} each</p>
      </div>

      <div class="cart-controls">
        <button type="button"
          data-minus="${escapeAttribute(item.id)}">−</button>

        <span>${item.quantity}</span>

        <button type="button"
          data-plus="${escapeAttribute(item.id)}">+</button>

        <button type="button"
          data-remove="${escapeAttribute(item.id)}">Remove</button>
      </div>

      <strong>${money(item.price * item.quantity)}</strong>
    </div>
  `).join("");

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  cartTotalElement.textContent = money(total);

  cartItemsContainer.querySelectorAll("[data-minus]").forEach(button => {
    button.addEventListener("click", () =>
      changeQuantity(button.dataset.minus, -1)
    );
  });

  cartItemsContainer.querySelectorAll("[data-plus]").forEach(button => {
    button.addEventListener("click", () =>
      changeQuantity(button.dataset.plus, 1)
    );
  });

  cartItemsContainer.querySelectorAll("[data-remove]").forEach(button => {
    button.addEventListener("click", () =>
      removeFromCart(button.dataset.remove)
    );
  });
}

async function submitOrder(event) {
  event.preventDefault();

  if (cart.length === 0) {
    showMessage("Please add products to your cart first.", true);
    return;
  }

  if (!checkoutForm) return;

  const submitButton = checkoutForm.querySelector(
    'button[type="submit"]'
  );

  const formData = new FormData(checkoutForm);

  const customerName = String(formData.get("customer-name") || "").trim();
  const phone = String(formData.get("customer-phone") || "").trim();
  const address = String(formData.get("customer-address") || "").trim();
  const pincode = String(formData.get("customer-pincode") || "").trim();
  const paymentMethod = String(formData.get("payment-method") || "");

  if (!customerName || !phone || !address || !pincode || !paymentMethod) {
    showMessage("Please complete all checkout fields.", true);
    return;
  }

  if (!/^[6-9]\d{9}$/.test(phone)) {
    showMessage("Enter a valid 10-digit Indian mobile number.", true);
    return;
  }

  if (!/^\d{6}$/.test(pincode)) {
    showMessage("Enter a valid 6-digit pincode.", true);
    return;
  }

  const orderItems = cart.map(item => ({
    productId: item.id,
    name: item.name,
    quantity: item.quantity,
    displayedPrice: item.price
  }));

  const displayedTotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  try {
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Submitting...";
    }

    const order = await addDoc(collection(db, "orders"), {
      customerName,
      phone,
      address,
      pincode,
      paymentMethod,
      items: orderItems,
      total: displayedTotal,
      status: "Pending",
      createdAt: serverTimestamp()
    });

    cart = [];
    saveCart();
    renderCart();
    checkoutForm.reset();

    showMessage(
      `Your order request has been received! Order ID: ${order.id}. Cake World will confirm your order after checking availability and prices.`
    );
  } catch (error) {
    console.error("Order submission error:", error);
    showMessage(
      "We could not submit your order. Please check your connection and try again.",
      true
    );
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = "Place Order";
    }
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function escapeAttribute(value) {
  return escapeHTML(value);
}

if (checkoutForm) {
  checkoutForm.addEventListener("submit", submitOrder);
}

loadProducts();
renderCart();

window.CakeWorld = {
  addToCart,
  changeQuantity,
  removeFromCart
};
