
import { db } from "./firebase-config.js";

import {
  collection,
  getDocs,
  query,
  where
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const CakeWorld = {
  cart: [],

  async loadProducts() {
    const container = document.getElementById("products-container");
    if (!container) return;

    container.textContent = "Loading products...";

    try {
      const productsQuery = query(
        collection(db, "products"),
        where("available", "==", true)
      );

      const snapshot = await getDocs(productsQuery);
      container.replaceChildren();

      if (snapshot.empty) {
        container.textContent = "Our products will be available soon!";
        return;
      }

      snapshot.forEach((doc) => {
        const product = doc.data();

        const card = document.createElement("article");
        card.className = "product-card";

        const name = document.createElement("h3");
        name.textContent = product.name || "Product";

        const description = document.createElement("p");
        description.textContent = product.description || "";

        const price = document.createElement("p");
        price.textContent = `₹${Number(product.price || 0).toFixed(2)}`;

        const button = document.createElement("button");
        button.textContent = "Add to Cart";
        button.type = "button";

        button.addEventListener("click", () => {
          this.addToCart({
            id: doc.id,
            name: product.name || "Product",
            price: Number(product.price || 0)
          });
        });

        card.append(name, description, price, button);
        container.appendChild(card);
      });

    } catch (error) {
      console.error("Product loading error:", error);
      container.textContent =
        "Unable to load products. Please try again later.";
    }
  },

  addToCart(product) {
    const existing = this.cart.find(item => item.id === product.id);

    if (existing) {
      existing.quantity++;
    } else {
      this.cart.push({ ...product, quantity: 1 });
    }

    this.saveCart();
    this.renderCart();
  },

  changeQuantity(productId, change) {
    const item = this.cart.find(product => product.id === productId);
    if (!item) return;

    item.quantity += change;

    if (item.quantity <= 0) {
      this.removeFromCart(productId);
      return;
    }

    this.saveCart();
    this.renderCart();
  },

  removeFromCart(productId) {
    this.cart = this.cart.filter(item => item.id !== productId);
    this.saveCart();
    this.renderCart();
  },

  saveCart() {
    sessionStorage.setItem(
      "cakeWorldCart",
      JSON.stringify(this.cart)
    );
  },

  loadCart() {
    try {
      this.cart = JSON.parse(
        sessionStorage.getItem("cakeWorldCart") || "[]"
      );

      if (!Array.isArray(this.cart)) this.cart = [];
    } catch {
      this.cart = [];
    }

    this.renderCart();
  },

  getTotal() {
    return this.cart.reduce(
      (total, item) => total + item.price * item.quantity,
      0
    );
  },

  renderCart() {
    const container = document.getElementById("cart-items");
    const totalElement = document.getElementById("cart-total");
    const countElement = document.getElementById("cart-count");

    const count = this.cart.reduce(
      (total, item) => total + item.quantity,
      0
    );

    if (countElement) countElement.textContent = count;

    if (totalElement) {
      totalElement.textContent = this.getTotal().toFixed(2);
    }

    if (!container) return;

    container.replaceChildren();

    if (this.cart.length === 0) {
      container.textContent = "Your cart is currently empty.";
      return;
    }

    this.cart.forEach(item => {
      const row = document.createElement("div");
      row.className = "product-card";

      const name = document.createElement("h3");
      name.textContent = item.name;

      const quantity = document.createElement("p");
      quantity.textContent =
        `Quantity: ${item.quantity} | ₹${(item.price * item.quantity).toFixed(2)}`;

      const decrease = document.createElement("button");
      decrease.textContent = "−";
      decrease.type = "button";
      decrease.addEventListener("click", () => {
        this.changeQuantity(item.id, -1);
      });

      const increase = document.createElement("button");
      increase.textContent = "+";
      increase.type = "button";
      increase.addEventListener("click", () => {
        this.changeQuantity(item.id, 1);
      });

      const remove = document.createElement("button");
      remove.textContent = "Remove";
      remove.type = "button";
      remove.addEventListener("click", () => {
        this.removeFromCart(item.id);
      });

      row.append(name, quantity, decrease, increase, remove);
      container.appendChild(row);
    });
  }
};

document.addEventListener("DOMContentLoaded", () => {
  CakeWorld.loadCart();
  CakeWorld.loadProducts();

  const checkoutButton = document.getElementById("checkout-button");

  if (checkoutButton) {
    checkoutButton.addEventListener("click", () => {
      const message = document.getElementById("cart-message");

      if (CakeWorld.cart.length === 0) {
        message.textContent = "Please add products before checkout.";
        return;
      }

      message.textContent =
        "Your cart is ready! Secure checkout will be enabled after order validation is configured.";
    });
  }
});

window.CakeWorld = CakeWorld;
