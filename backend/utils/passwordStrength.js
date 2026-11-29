function checkPasswordStrength(password) {
  const feedback = [];
  let score = 0;

  if (typeof password !== "string" || password.trim().length === 0) {
    return {
      score: 0,
      strength: "weak",
      feedback: ["Password cannot be empty"]
    };
  }

  let hasLower = false;
  let hasUpper = false;
  let hasDigit = false;
  let hasSpecial = false;

  for (let i = 0; i < password.length; i++) {
    const ch = password[i];

    if (ch >= "a" && ch <= "z") {
      hasLower = true;
    } else if (ch >= "A" && ch <= "Z") {
      hasUpper = true;
    } else if (ch >= "0" && ch <= "9") {
      hasDigit = true;
    } else {
      hasSpecial = true;
    }
  }

  if (password.length >= 8) {
    score += 1;
  } else {
    feedback.push("Use at least 8 characters");
  }

  if (hasLower) {
    score += 1;
  } else {
    feedback.push("Include at least one lowercase letter");
  }

  if (hasUpper) {
    score += 1;
  } else {
    feedback.push("Include at least one uppercase letter");
  }

  if (hasDigit) {
    score += 1;
  } else {
    feedback.push("Include at least one number");
  }

  if (hasSpecial) {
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

  return {
    score,
    strength,
    feedback
  };
}

module.exports = { checkPasswordStrength };