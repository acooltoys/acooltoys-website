document.addEventListener("DOMContentLoaded", async () => {
  const section = document.querySelector("#product-catalog");
  const grid = document.querySelector("#product-grid");
  if (!section || !grid) return;

  try {
    const response = await fetch("/data/products.json", { cache: "no-cache" });
    if (!response.ok) return;
    const products = await response.json();
    if (!Array.isArray(products) || products.length === 0) return;

    const activeProducts = products.filter(product => product.active !== false);
    if (activeProducts.length === 0) return;

    grid.innerHTML = activeProducts.map(product => {
      const name = escapeHtml(product.name || "Product");
      const category = escapeHtml(product.category || "");
      const description = escapeHtml(product.description || "");
      const image = safeImagePath(product.image || "");
      return `<article class="product-card">
        ${image ? `<img src="${image}" alt="${name}" loading="lazy">` : ""}
        <div class="product-card-copy">
          <h3>${name}</h3>
          ${category ? `<p class="product-category">${category}</p>` : ""}
          ${description ? `<p>${description}</p>` : ""}
          ${product.code ? `<p class="product-code">${escapeHtml(product.code)}</p>` : ""}
        </div>
      </article>`;
    }).join("");
    section.hidden = false;
  } catch (error) {
    // Keep the static page usable if the optional JSON catalogue is unavailable.
  }
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

function safeImagePath(path) {
  const value = String(path).trim();
  if (!value || value.includes("..")) return "";
  const normalized = value.replace(/^(\.\/)+/, "").replace(/^\/+/, "");
  if (!normalized.startsWith("assets/")) return "";
  const resolved = typeof window.resolveImageUrl === "function"
    ? window.resolveImageUrl(normalized)
    : `/${normalized}`;
  return escapeHtml(resolved);
}
