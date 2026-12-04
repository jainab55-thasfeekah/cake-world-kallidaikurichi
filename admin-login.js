
import { auth } from "./firebase-config.js";

import {
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

const ADMIN_UID = "DqxXLvI8xUbSvJ06V6rLtbj90xK2";

const loginForm = document.getElementById("admin-login-form");
const message = document.getElementById("login-message");
const loginButton = document.getElementById("login-button");

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  message.textContent = "Verifying your login...";
  loginButton.disabled = true;

  try {
    const result = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    if (result.user.uid !== ADMIN_UID) {
      await signOut(auth);
      throw new Error("You are not authorized to access the admin dashboard.");
    }

    message.textContent = "Login successful! Opening dashboard...";
    window.location.replace("admin.html");

  } catch (error) {
    console.error("Admin login error:", error);

    message.textContent =
      error.code === "auth/invalid-credential"
        ? "Incorrect email or password."
        : error.message || "Login failed. Please try again.";

    loginButton.disabled = false;
  }
});
