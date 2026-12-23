const fs = require("fs");
const path = require("path");
const http = require("http");
const os = require("os");
const config = require("./config");

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, "public");
const CLICKS = path.join(ROOT, "data", "clicks.txt");
const INDEX = path.join(PUBLIC, "index.html");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".ico": "image/x-icon",
};

const events = [];
let writeChain = Promise.resolve();

function siteUrl() {
  return String(config.siteUrl || "").replace(/\/$/, "");
}

function safeUrl(value) {
  const v = String(value || "").trim();
  if (/^https?:\/\/[^\s"'<>]+$/i.test(v)) return v;
  return "#";
}

function stamp(date) {
  const d = date || new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function renderClicks() {
  const ig = events.filter((e) => e.where === "Инстаграм").length;
  const tg = events.filter((e) => e.where === "Телеграм").length;
  const journal = events.length
    ? [...events].reverse().map((e) => `${e.at} | ${e.where}`).join("\n")
    : "пока нажатий нет";
  return (
    "\uFEFF" +
    "Счётчик переходов — сайт Софии\r\n" +
    "Каждая строка журнала — нажатие кнопки и переход в соцсеть.\r\n" +
    `Обновлено: ${stamp()}\r\n` +
    "\r\n" +
    `Инстаграм: ${ig}\r\n` +
    `Телеграм: ${tg}\r\n` +
    `Всего: ${ig + tg}\r\n` +
    "\r\n" +
    "Журнал\r\n" +
    "------\r\n" +
    journal +
    "\r\n"
  );
}

function loadClicks() {
  fs.mkdirSync(path.dirname(CLICKS), { recursive: true });
  if (!fs.existsSync(CLICKS)) {
    fs.writeFileSync(CLICKS, renderClicks(), "utf8");
    return;
  }
  const raw = fs.readFileSync(CLICKS, "utf8").replace(/^\uFEFF/, "");
  const found = [];
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^(\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}:\d{2}) \| (Инстаграм|Телеграм)$/);
    if (m) found.push({ at: m[1], where: m[2] });
  }
  found.reverse();
  events.push(...found);
}

function recordClick(where) {
  writeChain = writeChain.then(async () => {
    events.push({ at: stamp(), where });
    const tmp = CLICKS + ".tmp";
    await fs.promises.writeFile(tmp, renderClicks(), "utf8");
    await fs.promises.rm(CLICKS, { force: true });
    await fs.promises.rename(tmp, CLICKS);
  });
  return writeChain;
}

function fill(template) {
  return template
    .split("__INSTAGRAM__").join(safeUrl(config.instagram))
    .split("__TELEGRAM__").join(safeUrl(config.telegram))
    .split("__SITE_URL__").join(siteUrl());
}

function send(res, status, body, headers) {
  const data = Buffer.from(body);
  res.writeHead(status, Object.assign({ "Content-Length": data.length }, headers));
  res.end(data);
}

function robots() {
  return `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl()}/sitemap.xml\n`;
}

function sitemap() {
  const lastmod = new Date().toISOString().slice(0, 10);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${siteUrl()}/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
}

function serveStatic(req, res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const type = MIME[ext] || "application/octet-stream";
  const stat = fs.statSync(filePath);
  const range = req.headers.range;

  if (range && (ext === ".mp4" || ext === ".webm")) {
    const match = /bytes=(\d*)-(\d*)/.exec(range);
    if (!match) {
      res.writeHead(416);
      res.end();
      return;
    }
    const start = match[1] ? parseInt(match[1], 10) : 0;
    const end = match[2] ? parseInt(match[2], 10) : stat.size - 1;
    if (start >= stat.size || end >= stat.size || start > end) {
      res.writeHead(416, { "Content-Range": `bytes */${stat.size}` });
      res.end();
      return;
    }
    res.writeHead(206, {
      "Content-Type": type,
      "Content-Length": end - start + 1,
      "Content-Range": `bytes ${start}-${end}/${stat.size}`,
      "Accept-Ranges": "bytes",
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, {
    "Content-Type": type,
    "Content-Length": stat.size,
    "Cache-Control": ext === ".jpg" || ext === ".jpeg" || ext === ".png" || ext === ".webp" ? "public, max-age=86400" : "no-cache",
    "X-Content-Type-Options": "nosniff",
  });
  fs.createReadStream(filePath).pipe(res);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 2048) {
        reject(new Error("too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

const recent = new Map();

const server = http.createServer(async (req, res) => {
  const host = req.headers.host || `localhost:${config.port}`;
  const url = new URL(req.url, `http://${host}`);
  const pathname = decodeURIComponent(url.pathname);

  if (req.method === "POST" && (pathname === "/api/click" || pathname === "/click.php")) {
    try {
      const data = JSON.parse(await readBody(req) || "{}");
      const map = { instagram: "Инстаграм", telegram: "Телеграм" };
      const where = map[data.target];
      if (!where) {
        send(res, 400, JSON.stringify({ ok: false }), { "Content-Type": "application/json" });
        return;
      }
      const ip = req.socket.remoteAddress || "";
      const key = ip + where;
      const now = Date.now();
      if (recent.get(key) && now - recent.get(key) < 1200) {
        send(res, 200, JSON.stringify({ ok: true, skipped: true }), { "Content-Type": "application/json" });
        return;
      }
      recent.set(key, now);
      await recordClick(where);
      send(res, 200, JSON.stringify({ ok: true }), { "Content-Type": "application/json" });
    } catch {
      send(res, 400, JSON.stringify({ ok: false }), { "Content-Type": "application/json" });
    }
    return;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    send(res, 405, "Method not allowed", { "Content-Type": "text/plain; charset=utf-8" });
    return;
  }

  if (pathname === "/robots.txt") {
    send(res, 200, robots(), { "Content-Type": "text/plain; charset=utf-8" });
    return;
  }

  if (pathname === "/sitemap.xml") {
    send(res, 200, sitemap(), { "Content-Type": "application/xml; charset=utf-8" });
    return;
  }

  if (pathname === "/" || pathname === "/index.html") {
    const html = fill(fs.readFileSync(INDEX, "utf8"));
    send(res, 200, html, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
    });
    return;
  }

  const filePath = path.normalize(path.join(PUBLIC, pathname));
  const rel = path.relative(PUBLIC, filePath);
  if (rel.startsWith("..") || path.isAbsolute(rel)) {
    send(res, 403, "Forbidden", { "Content-Type": "text/plain; charset=utf-8" });
    return;
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    serveStatic(req, res, filePath);
    return;
  }

  send(res, 404, "Страница не найдена", { "Content-Type": "text/plain; charset=utf-8" });
});

loadClicks();

server.listen(config.port, "0.0.0.0", () => {
  console.log(`Сайт Софии: http://localhost:${config.port}`);
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) {
    for (const n of list || []) {
      if (n.family === "IPv4" && !n.internal) {
        console.log(`С телефона в той же сети: http://${n.address}:${config.port}`);
      }
    }
  }
  console.log(`Счётчик нажатий: ${CLICKS}`);
});
