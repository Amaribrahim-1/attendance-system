// Animate Progress Ring
document.addEventListener("DOMContentLoaded", () => {
  const progressRing = document.querySelector(".progress-ring-fill");

  if (progressRing) {
    // Add gradient definition to SVG
    const svg = document.querySelector(".progress-ring");
    const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
    const gradient = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "linearGradient"
    );
    gradient.setAttribute("id", "gradient");
    gradient.setAttribute("x1", "0%");
    gradient.setAttribute("y1", "0%");
    gradient.setAttribute("x2", "100%");
    gradient.setAttribute("y2", "100%");

    const stop1 = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "stop"
    );
    stop1.setAttribute("offset", "0%");
    stop1.setAttribute("style", "stop-color:#10b981;stop-opacity:1");

    const stop2 = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "stop"
    );
    stop2.setAttribute("offset", "100%");
    stop2.setAttribute("style", "stop-color:#3b82f6;stop-opacity:1");

    gradient.appendChild(stop1);
    gradient.appendChild(stop2);
    defs.appendChild(gradient);
    svg.insertBefore(defs, svg.firstChild);

    // Animate on page load
    setTimeout(() => {
      progressRing.style.strokeDashoffset = `calc(534 - (534 * ${progressRing.style.getPropertyValue(
        "--progress"
      )}) / 100)`;
    }, 100);
  }
});

// Search Functionality
const searchInput = document.querySelector(".search-input");
if (searchInput) {
  searchInput.addEventListener("input", (e) => {
    const searchTerm = e.target.value.toLowerCase();
    const tableRows = document.querySelectorAll(".attendance-table tbody tr");

    tableRows.forEach((row) => {
      const text = row.textContent.toLowerCase();
      if (text.includes(searchTerm)) {
        row.style.display = "";
      } else {
        row.style.display = "none";
      }
    });
  });
}

// Mobile Menu Toggle
const createMobileToggle = () => {
  const toggle = document.createElement("button");
  toggle.className = "icon-btn mobile-menu-toggle";
  toggle.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
        </svg>
    `;

  toggle.addEventListener("click", () => {
    const sidebar = document.querySelector(".sidebar");
    sidebar.classList.toggle("active");
  });

  return toggle;
};

// Add mobile toggle on small screens
if (window.innerWidth <= 768) {
  const topBar = document.querySelector(".top-bar-actions");
  if (topBar) {
    topBar.insertBefore(createMobileToggle(), topBar.firstChild);
  }
}

// Handle window resize
window.addEventListener("resize", () => {
  const existingToggle = document.querySelector(".mobile-menu-toggle");

  if (window.innerWidth <= 768 && !existingToggle) {
    const topBar = document.querySelector(".top-bar-actions");
    if (topBar) {
      topBar.insertBefore(createMobileToggle(), topBar.firstChild);
    }
  } else if (window.innerWidth > 768 && existingToggle) {
    existingToggle.remove();
    const sidebar = document.querySelector(".sidebar");
    sidebar.classList.remove("active");
  }
});

// Close sidebar when clicking outside on mobile
document.addEventListener("click", (e) => {
  const sidebar = document.querySelector(".sidebar");
  const toggle = document.querySelector(".mobile-menu-toggle");

  if (
    window.innerWidth <= 768 &&
    sidebar &&
    sidebar.classList.contains("active") &&
    !sidebar.contains(e.target) &&
    !toggle?.contains(e.target)
  ) {
    sidebar.classList.remove("active");
  }
});

// Smooth scroll for internal links
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener("click", function (e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute("href"));
    if (target) {
      target.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  });
});
