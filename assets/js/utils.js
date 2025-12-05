// utils.js

// Email validation
export function isValidEmail(email) {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}

// Password validation
export function isValidPassword(password, minLength = 6) {
  return password.length >= minLength;
}

// Show error message
export function showError(inputElement, message) {
  inputElement.classList.add("error");

  let errorDiv = inputElement.parentElement.querySelector(".error-message");
  if (!errorDiv) {
    errorDiv = document.createElement("div");
    errorDiv.className = "error-message";
    inputElement.parentElement.appendChild(errorDiv);
  }
  errorDiv.textContent = message;
}

// Clear error
export function clearError(inputElement) {
  inputElement.classList.remove("error");
  const errorDiv = inputElement.parentElement.querySelector(".error-message");
  if (errorDiv) {
    errorDiv.remove();
  }
}

// Format date
export function formatDate(dateString) {
  const options = {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  };
  return new Date(dateString).toLocaleDateString("en-US", options);
}

// LocalStorage helpers [web:12][web:13]
export const storage = {
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error("Storage error:", e);
      return false;
    }
  },

  get(key) {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch (e) {
      console.error("Parse error:", e);
      return null;
    }
  },

  remove(key) {
    localStorage.removeItem(key);
  },

  clear() {
    localStorage.clear();
  },
};
