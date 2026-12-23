// Site configuration for Cloudflare Pages deployment.
// Update `imagesBaseUrl` to match your Cloudflare R2 / images bucket subdomain (no trailing slash).
// Leave it as an empty string ("") to serve images locally from /assets/images/.
window.SITE_CONFIG = {
  imagesBaseUrl: "https://images.acooltoys.com/images"
};

/**
 * Resolves an image path referencing `assets/images/...` to the configured bucket URL.
 * External URLs (http://, https://) and data URIs are returned unchanged.
 */
window.resolveImageUrl = function (path) {
  if (!path) return "";
  const raw = String(path).trim();
  if (/^(https?:)?\/\//i.test(raw) || raw.startsWith("data:")) {
    return raw;
  }

  // Normalize leading ./, ../, or /
  const normalized = raw.replace(/^(\.\.\/|\.\/|\/)+/, "");
  const baseUrl = (window.SITE_CONFIG && window.SITE_CONFIG.imagesBaseUrl || "").replace(/\/+$/, "");

  if (normalized.startsWith("assets/images/")) {
    const relativeToBucket = normalized.slice("assets/images/".length);
    if (baseUrl) {
      return `${baseUrl}/${relativeToBucket}`;
    }
    return `/assets/images/${relativeToBucket}`;
  }

  return `/${normalized}`;
};

/**
 * Populates `src` on all <img data-image-src="..."> elements within `root`.
 */
window.applyImageConfig = function (root = document) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll("img[data-image-src]").forEach(img => {
    const target = img.getAttribute("data-image-src");
    if (target) {
      img.setAttribute("src", window.resolveImageUrl(target));
    }
  });
};

document.addEventListener("DOMContentLoaded", () => {
  window.applyImageConfig(document);
});
