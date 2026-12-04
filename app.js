
/*
  CAKE WORLD
  Customer website functionality

  Firebase product loading and checkout will be
  connected in a later step.
*/

const CakeWorld = {
  cart: [],

  addToCart(product) {
    const existing = this.cart.find(
      item => item.id === product.id
    );

    if (existing) {
      existing.quantity += 1;
    } else {
      this.cart.push({
        ...product,
        quantity: 1
      });
    }

    this.saveCart();
    this.updateCartCount();
  },

  removeFromCart(productId) {
    this.cart = this.cart.filter(
      item => item.id !== productId
    );

    this.saveCart();
    this.updateCartCount();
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
    } catch {
      this.cart = [];
    }

    this.updateCartCount();
  },

  updateCartCount() {
    const count = this.cart.reduce(
      (total, item) => total + item.quantity,
      0
    );

    const counter = document.getElementById("cart-count");

    if (counter) {
      counter.textContent = count;
    }
  },

  getTotal() {
    return this.cart.reduce(
      (total, item) =>
        total + item.price * item.quantity,
      0
    );
  }
};

document.addEventListener("DOMContentLoaded", () => {
  CakeWorld.loadCart();
});

window.CakeWorld = CakeWorld;
