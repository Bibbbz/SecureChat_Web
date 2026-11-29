const loginForm = document.getElementById("login-form");
const formMessage = document.getElementById("form-message");

function showMessage(text, type) {
  formMessage.textContent = text;
  formMessage.className = "form-message " + type;
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value;

  if (username === "" || password === "") {
    showMessage("Please enter both username and password.", "error");
    return;
  }

  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });

    const data = await response.json();

    if (!response.ok) {
      showMessage(data.error || "Login failed.", "error");
      return;
    }

    localStorage.setItem("username", data.username);
    showMessage("Login successful! Redirecting...", "success");
    window.location.href = "chat.html";
  } catch (err) {
    showMessage("Could not connect to the server.", "error");
  }
});