# ACooLToy static website

This is a static HTML/CSS/JavaScript rebuild for Cloudflare Pages. It requires no WordPress, PHP, React, Node.js, or build step.

## Folder structure
- `index.html` — homepage (the original About ACoolToy content)
- `pages/` — Catalog, Train Sets, Blocks, Educational Toys, and Preschool Toys HTML pages
- `assets/css/`, `assets/js/`, `assets/fonts/`, `assets/images/` — site styling, scripts, local fonts, and the original uploaded media
- `data/products.json` — future product catalogue data
- `catalogs/` — downloadable PDF catalogues
- `_headers` — Cloudflare Pages response headers

## Pages
- `/` — About ACoolToy homepage
- `/pages/catalog.html` — 2025 and 2020 PDFs plus the four category cards
- `/pages/train-sets.html` — original 80 Pcs train set (AC7506)
- `/pages/blocks.html`, `/pages/educational-toys.html`, `/pages/preschool-toys.html` — intentionally retained as unfinished pages

## Original assets
All 207 uploaded media files are preserved under `assets/images/`, retaining their original year/month subfolders. Original font files are under `assets/fonts/`. The 2025 and both 2020 PDFs are under `catalogs/`; the public Catalog page links to the standard 2025 and 2020 PDFs. The smaller 2020 copy is retained but not linked.

## Add products later using JSON
Edit `data/products.json`. It is currently an empty array so no products are invented. The Catalog page includes a product-list area and JavaScript renderer. When active product records are added, product cards appear automatically. Use image paths such as `/assets/images/2020/01/ac7506.jpg`. The existing Train Sets page remains as recovered; no product has been preloaded into the JSON file.

The JSON catalogue uses `fetch()`, which browsers generally block when an HTML file is opened directly using `file://`. To test JSON-driven products locally, use VS Code Live Server or deploy to Cloudflare Pages. Ordinary page styling, images, and links work with relative paths.

For a larger catalogue or product administration later, the data source can be moved to Cloudflare D1 using Pages Functions. The page design does not depend on React.

## Deploy to Cloudflare Pages
Upload this folder to a Git repository or use Cloudflare Pages Direct Upload. Use no build command and set the output directory to the project root (`/` or `.` depending on the setup screen).

## Important
The WordPress theme screenshot in the backup is the theme vendor's generic demo, not a screenshot of the former ACooLToy website. This layout is a reconstruction based on the database settings, original page content, logo, header image, fonts, and media files. Review the visual design before connecting the production domain.
