
import { db } from "./firebase-config.js";
import {
  collection,
  getDocs,
  query,
  where,
  orderBy
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const CakeWorld = {
  cart: [],

  async loadProducts() {
    const container = document.getElementById("products-container");
    if (!container) return;

    container.innerHTML = "<p>Loading products...</p>";

    try {
      const snapshot = await getDocs(
        query(
          collection(db, "products"),
          where("available", "==", true)
        )
      );

      if (snapshot.empty) {
        container.innerHTML =
          "<p>Our products will be available soon. Please visit us again!</p>";
        return;
      }

      container.innerHTML = "";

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
        button.addEventListener("click", () => {
          this.addToCart({
            id: doc.id,
            name: product.name,
            price: Number(product.price || 0)
          });
        });

        card.append(name, description, price, button);
        container.appendChild(card);
      });
    } catch (error) {
      console.error("Product loading error:", error);
      container.textContent =
        "Products could not be loaded. Please try again later.";
    }
  },

  addToCart(product) {
    const existing = this.cart.find(item => item.id === product.id);

    if (existing) {
      existing.quantity += 1;
    } else {
      this.cart.push({ ...product, quantity: 1 });
    }

    this.saveCart();
    this.updateCartCount();
    alert(`${product.name} added to your cart.`);
  },

  saveCart() {
    sessionStorage.setItem("cakeWorldCart", JSON.stringify(this.cart));
  },

  loadCart() {
    try {
      this.cart = JSON.parse(
        sessionStorage.getItem("cakeWorldCart") || "[]"
      );
    } catch {
      this.cart = [];
    }

    this.updateCartCount();
  },

  updateCartCount() {
    const count = this.cart.reduce(
      (total, item) => total + item.quantity, 0
    );

    const counter = document.getElementById("cart-count");
    if (counter) counter.textContent = count;
  },

  getTotal() {
    return this.cart.reduce(
      (total, item) => total + item.price * item.quantity, 0
    );
  }
};

document.addEventListener("DOMContentLoaded", () => {
  CakeWorld.loadCart();
  CakeWorld.loadProducts();
});

window.CakeWorld = CakeWorld;
