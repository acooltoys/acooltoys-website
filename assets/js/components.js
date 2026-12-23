async function loadComponent(elementId, file) {
  const element = document.getElementById(elementId);

  if (!element) return;

  try {
    const response = await fetch(file);

    if (!response.ok) {
      throw new Error(`Cannot load ${file}`);
    }

    element.innerHTML = await response.text();
    if (typeof window.applyImageConfig === "function") {
      window.applyImageConfig(element);
    }
  } catch (error) {
    console.error(error);
    element.innerHTML =
      `<p>Unable to load website component.</p>`;
  }
}

async function loadPageComponents() {
  await Promise.all([
    loadComponent("header-placeholder", "/components/header.html"),
    loadComponent("footer-placeholder", "/components/footer.html")
  ]);

  // Mark the current page in the navigation.
  const currentPath = window.location.pathname.replace(/\/$/, "") || "/";

  document.querySelectorAll(".nav-link").forEach(link => {
    const linkPath = new URL(link.href).pathname.replace(/\/$/, "") || "/";

    if (linkPath === currentPath) {
      link.classList.add("active");
    }
  });

  // Activate the mobile menu after loading the header.
  const menuButton = document.querySelector(".menu-toggle");
  const navLinks = document.querySelector(".nav-links");

  if (menuButton && navLinks) {
    menuButton.addEventListener("click", () => {
      const expanded =
        menuButton.getAttribute("aria-expanded") === "true";

      menuButton.setAttribute("aria-expanded", String(!expanded));
      navLinks.classList.toggle("open");
    });
  }
}

document.addEventListener("DOMContentLoaded", loadPageComponents);
