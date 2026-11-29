const signupForm = document.getElementById("signup-form");
const passwordInput = document.getElementById("password");
const confirmInput = document.getElementById("confirm-password");
const strengthMeter = document.getElementById("strength-meter");
const strengthFill = document.getElementById("strength-bar-fill");
const strengthText = document.getElementById("strength-text");
const strengthFeedback = document.getElementById("strength-feedback");
const formMessage = document.getElementById("form-message");

function showMessage(text, type) {
  formMessage.textContent = text;
  formMessage.className = "form-message " + type;
}

function evaluatePassword(password) {
  const feedback = [];
  let score = 0;

  if (typeof password !== "string" || password.trim().length === 0) {
    return {
      score: 0,
      percent: 0,
      strength: "weak",
      feedback: ["Password cannot be empty"]
    };
  }

  if (password.length >= 8) {
    score += 1;
  } else {
    feedback.push("Use at least 8 characters");
  }

  if (/[a-z]/.test(password)) {
    score += 1;
  } else {
    feedback.push("Include at least one lowercase letter");
  }

  if (/[A-Z]/.test(password)) {
    score += 1;
  } else {
    feedback.push("Include at least one uppercase letter");
  }

  if (/[0-9]/.test(password)) {
    score += 1;
  } else {
    feedback.push("Include at least one number");
  }

  if (/[^A-Za-z0-9]/.test(password)) {
    score += 1;
  } else {
    feedback.push("Include at least one special character (e.g. !@#$%^&*)");
  }

  let strength = "weak";
  if (score >= 4 && password.length >= 8) {
    strength = "strong";
  } else if (score >= 2) {
    strength = "medium";
  }

  const percent = (score / 5) * 100;

  return {
    score,
    percent,
    strength,
    feedback
  };
}

function renderStrengthMeter(password) {
  const result = evaluatePassword(password);

  strengthFill.style.width = result.percent + "%";
  strengthMeter.className = "strength-meter " + result.strength;

  const label =
    result.strength.charAt(0).toUpperCase() + result.strength.slice(1);
  strengthText.textContent = "Strength: " + label;

  strengthFeedback.replaceChildren();
  result.feedback.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    strengthFeedback.appendChild(li);
  });
}

passwordInput.addEventListener("input", () => {
  renderStrengthMeter(passwordInput.value);
});

signupForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = document.getElementById("username").value.trim();
  const password = passwordInput.value;
  const confirmPassword = confirmInput.value;

  if (username === "" || password === "" || confirmPassword === "") {
    showMessage("Please fill in all fields.", "error");
    return;
  }

  if (password !== confirmPassword) {
    showMessage("Passwords do not match.", "error");
    return;
  }

  const check = evaluatePassword(password);
  if (check.strength !== "strong") {
    showMessage("Please choose a stronger password before signing up.", "error");
    return;
  }

  try {
    const response = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });

    const data = await response.json();

    if (!response.ok) {
      showMessage(data.error || "Sign up failed.", "error");
      return;
    }

    showMessage("Account created! Redirecting to login...", "success");
    setTimeout(() => {
      window.location.href = "index.html";
    }, 1000);
  } catch (err) {
    showMessage("Could not connect to the server.", "error");
  }
});