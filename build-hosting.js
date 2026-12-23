const fs = require("fs");
const config = require("./config");
const site = String(config.siteUrl).replace(/\/$/, "");
let html = fs.readFileSync("public/index.html", "utf8");
html = html
  .split("__INSTAGRAM__").join(config.instagram)
  .split("__TELEGRAM__").join(config.telegram)
  .split("__SITE_URL__").join(site);
fs.mkdirSync("dist", { recursive: true });
fs.writeFileSync("dist/index.html", html);
const day = new Date().toISOString().slice(0, 10);
fs.writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);
fs.writeFileSync(
  "dist/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${site}/</loc><lastmod>${day}</lastmod></url>\n</urlset>\n`
);
console.log("built", site);
