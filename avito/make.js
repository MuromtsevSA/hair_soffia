const fs = require("fs");
const path = require("path");
const { createCanvas, loadImage, GlobalFonts } = require("@napi-rs/canvas");

const fonts = "C:/Windows/Fonts";
GlobalFonts.registerFromPath(path.join(fonts, "georgia.ttf"), "Georgia");
GlobalFonts.registerFromPath(path.join(fonts, "georgiab.ttf"), "Georgia Bold");
GlobalFonts.registerFromPath(path.join(fonts, "segoeui.ttf"), "Segoe");
GlobalFonts.registerFromPath(path.join(fonts, "segoeuib.ttf"), "Segoe Bold");

const W = 1080;
const H = 1440;
const BG = "#0e0d0c";
const IVORY = "#f4eee7";
const MUTED = "#b7aea3";
const PINK = "#ff4d8d";
const GOLD = "#d7b48a";
const LINE = "rgba(244,238,231,0.16)";
const outDir = __dirname;
const imgDir = path.join(__dirname, "..", "public", "images");

function canvas() {
  const c = createCanvas(W, H);
  const g = c.getContext("2d");
  g.fillStyle = BG;
  g.fillRect(0, 0, W, H);
  return { c, g };
}

function save(c, name) {
  const file = path.join(outDir, name);
  fs.writeFileSync(file, c.toBuffer("image/jpeg", 90));
  console.log(name);
}

function coverCrop(im, w, h, ax, ay) {
  const scale = Math.max(w / im.width, h / im.height);
  const nw = im.width * scale;
  const nh = im.height * scale;
  const c = createCanvas(w, h);
  const g = c.getContext("2d");
  const x = (w - nw) * ax;
  const y = (h - nh) * ay;
  g.drawImage(im, x, y, nw, nh);
  return c;
}

function roundedImage(im, w, h, r, ax, ay) {
  const shot = coverCrop(im, w, h, ax, ay);
  const c = createCanvas(w, h);
  const g = c.getContext("2d");
  g.beginPath();
  g.roundRect(0, 0, w, h, r);
  g.clip();
  g.drawImage(shot, 0, 0);
  return c;
}

function wrap(g, text, font, max) {
  const words = text.split(" ");
  const lines = [];
  let cur = "";
  g.font = font;
  for (const word of words) {
    const trial = cur ? cur + " " + word : word;
    if (g.measureText(trial).width <= max) cur = trial;
    else {
      if (cur) lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawLines(g, lines, x, y, font, color, gap) {
  g.font = font;
  g.fillStyle = color;
  const size = Number(font.match(/(\d+)px/)[1]);
  for (const line of lines) {
    g.fillText(line, x, y);
    y += size + gap;
  }
  return y;
}

function tracked(g, text, x, y, font, color, spacing) {
  g.font = font;
  g.fillStyle = color;
  let cx = x;
  for (const ch of text) {
    g.fillText(ch, cx, y);
    cx += g.measureText(ch).width + spacing;
  }
}

function glow(g) {
  const wash = g.createLinearGradient(0, 0, 0, H * 0.55);
  wash.addColorStop(0, "rgba(78, 32, 46, 0.55)");
  wash.addColorStop(1, "rgba(14,13,12,0)");
  g.fillStyle = wash;
  g.fillRect(0, 0, W, H);
}

function frame(g) {
  g.strokeStyle = "rgba(215,180,138,0.5)";
  g.lineWidth = 2;
  g.strokeRect(36, 36, W - 72, H - 72);
}

async function cover(hair, detail) {
  const { c, g } = canvas();
  g.drawImage(coverCrop(hair, W, H, 0.5, 0.08), 0, 0);

  const fade = g.createLinearGradient(0, 620, 0, H);
  fade.addColorStop(0, "rgba(6,5,4,0)");
  fade.addColorStop(0.28, "rgba(6,5,4,0.35)");
  fade.addColorStop(0.55, "rgba(6,5,4,0.82)");
  fade.addColorStop(1, "rgba(6,5,4,0.94)");
  g.fillStyle = fade;
  g.fillRect(0, 620, W, H - 620);

  const x = 80;
  tracked(g, "МАСТЕР СОФИЯ", x, 1048, "600 22px Segoe", PINK, 6);
  g.fillStyle = GOLD;
  g.fillRect(x, 1076, 88, 3);
  g.fillStyle = IVORY;
  g.font = "84px Georgia";
  g.fillText("Кератин", x, 1180);
  g.fillText("и ботокс", x, 1272);
  g.font = "32px Georgia";
  g.fillStyle = GOLD;
  g.fillText("Холодное восстановление", x, 1336);
  tracked(g, "САМАРА", x, 1392, "600 20px Segoe", MUTED, 5);

  const d = 230;
  const cx = 800;
  const cy = 990;
  g.drawImage(circleImage(detail, d, 0.68, 0.22), cx, cy);
  g.beginPath();
  g.arc(cx + d / 2, cy + d / 2, d / 2 - 3, 0, Math.PI * 2);
  g.strokeStyle = GOLD;
  g.lineWidth = 5;
  g.stroke();

  frame(g);
  save(c, "01-oblozhka.jpg");
}

async function works(photos) {
  const { c, g } = canvas();
  frame(g);
  tracked(g, "ПРИМЕРЫ РАБОТ", 80, 118, "600 22px Segoe", PINK, 5);
  g.fillStyle = IVORY;
  g.font = "58px Georgia";
  g.fillText("Гладкие волосы", 80, 186);
  g.fillStyle = GOLD;
  g.fillRect(80, 210, 88, 3);

  const shots = [
    roundedImage(photos[0], 920, 680, 26, 0.5, 0.12),
    roundedImage(photos[1], 448, 430, 22, 0.5, 0.18),
    roundedImage(photos[2], 448, 430, 22, 0.45, 0.16),
  ];
  g.drawImage(shots[0], 80, 244);
  g.drawImage(shots[1], 80, 948);
  g.drawImage(shots[2], 552, 948);
  save(c, "02-raboty.jpg");
}

function priceCard(title, rows, note, file) {
  const { c, g } = canvas();
  glow(g);
  frame(g);
  const x = 80;
  tracked(g, "ПРАЙС", x, 118, "600 22px Segoe", PINK, 6);
  const titleLines = wrap(g, title, "58px Georgia", 900);
  let y = drawLines(g, titleLines, x, 196, "58px Georgia", IVORY, 6);
  g.fillStyle = GOLD;
  g.fillRect(x, y + 6, 88, 3);

  const noteFont = "28px Segoe";
  const notes = wrap(g, note, noteFont, 880);
  const noteTop = 1296;
  const areaTop = y + 48;
  const areaBot = noteTop - 28;
  const slot = (areaBot - areaTop) / rows.length;
  const cardH = slot - 16;

  rows.forEach(([len, price], i) => {
    const ry = areaTop + i * slot;
    g.fillStyle = "rgba(244,238,231,0.06)";
    g.beginPath();
    g.roundRect(x, ry, 920, cardH, 18);
    g.fill();
    const baseline = ry + cardH / 2 + 13;
    g.font = "34px Segoe";
    g.fillStyle = IVORY;
    g.fillText(len, x + 32, baseline);
    g.font = "600 36px Segoe";
    g.fillStyle = GOLD;
    const pw = g.measureText(price).width;
    g.fillText(price, x + 920 - 32 - pw, baseline);
  });

  drawLines(g, notes, x, noteTop, noteFont, MUTED, 10);
  save(c, file);
}

function extras() {
  const { c, g } = canvas();
  glow(g);
  frame(g);
  const x = 80;
  tracked(g, "ПРАЙС", x, 118, "600 22px Segoe", PINK, 6);
  g.fillStyle = IVORY;
  g.font = "64px Georgia";
  g.fillText("Доплаты", x, 204);
  g.fillStyle = GOLD;
  g.fillRect(x, 232, 88, 3);
  const intro = wrap(
    g,
    "Густоту меряют по окружности хвоста. Длину — от самой верхней точки роста волос.",
    "28px Segoe",
    900
  );
  let y = drawLines(g, intro, x, 286, "28px Segoe", MUTED, 8);

  const rows = [
    ["Хвост 6–8 см, негустые", "без доплаты"],
    ["Хвост 9–10 см", "500 ₽"],
    ["Хвост 11–13 см", "1 000 ₽"],
    ["Густота больше 13 см", "1 500 ₽"],
    ["Тугой завиток или афро", "500–2 000 ₽"],
    ["Подложка перед реконструкцией", "+1 000 ₽"],
  ];
  const areaTop = y + 28;
  const slot = (1320 - areaTop) / rows.length;
  const cardH = slot - 16;
  for (const [name, price] of rows) {
    g.fillStyle = "rgba(244,238,231,0.06)";
    g.beginPath();
    g.roundRect(x, y + 28, 920, cardH, 18);
    g.fill();
    const baseline = y + 28 + cardH / 2 + 12;
    g.font = "30px Segoe";
    g.fillStyle = IVORY;
    g.fillText(name, x + 28, baseline);
    g.font = "600 32px Segoe";
    g.fillStyle = GOLD;
    const pw = g.measureText(price).width;
    g.fillText(price, x + 920 - 28 - pw, baseline);
    y += slot;
  }
  save(c, "05-doplaty.jpg");
}

function archImage(im, w, h, ax, ay) {
  const shot = coverCrop(im, w, h, ax, ay);
  const c = createCanvas(w, h);
  const g = c.getContext("2d");
  const r = w / 2;
  g.beginPath();
  g.moveTo(0, r);
  g.arc(r, r, r, Math.PI, 0);
  g.lineTo(w, h);
  g.lineTo(0, h);
  g.closePath();
  g.clip();
  g.drawImage(shot, 0, 0);
  return c;
}

function circleImage(im, d, ax, ay) {
  const shot = coverCrop(im, d, d, ax, ay);
  const c = createCanvas(d, d);
  const g = c.getContext("2d");
  g.beginPath();
  g.arc(d / 2, d / 2, d / 2, 0, Math.PI * 2);
  g.clip();
  g.drawImage(shot, 0, 0);
  return c;
}

function strokeArch(g, x, y, w, h) {
  const r = w / 2;
  g.beginPath();
  g.moveTo(x, y + r);
  g.arc(x + r, y + r, r, Math.PI, 0);
  g.lineTo(x + w, y + h);
  g.lineTo(x, y + h);
  g.closePath();
  g.strokeStyle = "rgba(215,180,138,0.75)";
  g.lineWidth = 3;
  g.stroke();
}

function zalomy(photo) {
  const { c, g } = canvas();
  glow(g);
  frame(g);

  const archW = 470;
  const archH = 820;
  const archX = 560;
  const archY = 88;
  g.drawImage(archImage(photo, archW, archH, 0.72, 0.08), archX, archY);
  strokeArch(g, archX, archY, archW, archH);

  const x = 78;
  tracked(g, "МАСТЕР СОФИЯ", x, 130, "600 20px Segoe", PINK, 4);
  g.fillStyle = IVORY;
  g.font = "78px Georgia";
  g.fillText("Заломы", x, 220);
  g.font = "28px Georgia";
  g.fillStyle = GOLD;
  const sub = wrap(g, "После сна, косы или хвоста", "28px Georgia", 450);
  let y = drawLines(g, sub, x, 272, "28px Georgia", GOLD, 6);

  y += 28;
  const boxH = 196;
  g.fillStyle = "rgba(244,238,231,0.06)";
  g.beginPath();
  g.roundRect(x, y, 450, boxH, 18);
  g.fill();
  const lead = wrap(
    g,
    "Состав не склеивает волосы. Он выпрямляет и питает длину, пряди остаются подвижными.",
    "26px Segoe",
    390
  );
  drawLines(g, lead, x + 28, y + 48, "26px Segoe", IVORY, 8);

  y += boxH + 48;
  tracked(g, "ВОЛОСЫ СТАНОВЯТСЯ", x, y, "600 20px Segoe", GOLD, 3);
  y += 46;
  for (const item of ["гладкими", "блестящими", "мягкими", "послушными"]) {
    g.fillStyle = PINK;
    g.beginPath();
    g.arc(x + 10, y - 8, 5, 0, Math.PI * 2);
    g.fill();
    g.font = "32px Georgia";
    g.fillStyle = IVORY;
    g.fillText(item, x + 32, y);
    y += 52;
  }

  const notes = [
    ["Это нормально", "Залом после хвоста, косы или сна обычно расходится сам за 20–40 минут."],
    ["Если нужно быстрее", "Слегка намочите место залома и просушите тёплым феном."],
  ];
  let ny = 990;
  for (const [title, body] of notes) {
    g.fillStyle = "rgba(244,238,231,0.06)";
    g.beginPath();
    g.roundRect(72, ny, 936, 168, 20);
    g.fill();
    g.font = "600 24px Segoe";
    g.fillStyle = PINK;
    g.fillText(title, 104, ny + 48);
    const lines = wrap(g, body, "28px Segoe", 860);
    drawLines(g, lines, 104, ny + 96, "28px Segoe", IVORY, 8);
    ny += 186;
  }
  save(c, "08-zalomy.jpg");
}

function helps(bg, closeup) {
  const { c, g } = canvas();
  g.drawImage(coverCrop(bg, W, H, 0.55, 0.2), 0, 0);
  g.fillStyle = "rgba(8,7,6,0.82)";
  g.fillRect(0, 0, W, H);
  frame(g);

  tracked(g, "КЕРАТИН", 90, 140, "600 22px Segoe", PINK, 6);
  g.fillStyle = IVORY;
  g.font = "64px Georgia";
  g.fillText("Что убирает", 90, 230);
  g.fillText("кератин", 90, 310);
  g.fillStyle = GOLD;
  g.fillRect(90, 344, 96, 3);

  const items = [
    "Пушистость",
    "Волны и завиток",
    "Тусклость",
    "Спутанность",
    "Сухость по длине",
    "Пористость",
    "Непослушность",
    "Ломкость длины",
  ];
  items.forEach((item, i) => {
    const col = i < 4 ? 0 : 1;
    const row = i % 4;
    const x = col === 0 ? 90 : 560;
    const y = 460 + row * 118;
    g.font = "600 28px Segoe";
    g.fillStyle = PINK;
    g.fillText(String(i + 1), x, y);
    g.font = "34px Georgia";
    g.fillStyle = IVORY;
    g.fillText(item, x + 52, y);
  });

  const d = 300;
  const cx = 700;
  const cy = 1040;
  g.drawImage(circleImage(closeup, d, 0.62, 0.35), cx, cy);
  g.beginPath();
  g.arc(cx + d / 2, cy + d / 2, d / 2 - 2, 0, Math.PI * 2);
  g.strokeStyle = GOLD;
  g.lineWidth = 4;
  g.stroke();

  tracked(g, "МАСТЕР СОФИЯ", 90, 1348, "600 22px Segoe", GOLD, 4);
  save(c, "09-keratin.jpg");
}

function review(kicker, text, file) {
  const { c, g } = canvas();
  glow(g);
  frame(g);
  tracked(g, "ОТЗЫВ", 96, 150, "600 22px Segoe", PINK, 6);
  g.fillStyle = GOLD;
  g.fillRect(96, 184, 72, 3);

  const font = "44px Georgia";
  const lines = wrap(g, text, font, 860);
  const size = 44;
  const gap = 20;
  const block = lines.length * (size + gap);
  const y = Math.max(300, (H - block) / 2 + 10);
  drawLines(g, lines, 100, y, font, IVORY, gap);

  tracked(g, kicker.toUpperCase(), 96, 1328, "600 22px Segoe", GOLD, 3);
  save(c, file);
}

async function main() {
  const sofia = await loadImage(path.join(imgDir, "sofia.jpg"));
  const worksIm = await Promise.all(
    ["work-01.jpg", "work-02.jpg", "work-03.jpg"].map((name) =>
      loadImage(path.join(imgDir, name))
    )
  );
  await cover(worksIm[1], worksIm[2]);
  await works(worksIm);
  priceCard(
    "Кератин и ботокс",
    [
      ["30–35 см", "3 500 ₽"],
      ["40–45 см", "4 000 ₽"],
      ["50–55 см", "4 500 ₽"],
      ["60–65 см", "5 500 ₽"],
      ["70–75 см", "6 500 ₽"],
      ["Ниже 80 см", "6 500 ₽ и выше"],
    ],
    "В процедуру входит долговременное выпрямление, SPA-уход после и подравнивание кончиков.",
    "03-prajs-keratin.jpg"
  );
  priceCard(
    "Холодное восстановление",
    [
      ["30–35 см", "2 000 ₽"],
      ["40–45 см", "2 500 ₽"],
      ["50–55 см", "3 000 ₽"],
      ["60–65 см", "3 500 ₽"],
      ["70–75 см", "4 000 ₽"],
      ["Ниже 80 см", "4 500 ₽ и выше"],
    ],
    "В процедуру входит глубокое восстановление на молекулярном уровне и подравнивание кончиков.",
    "04-prajs-holodnoe.jpg"
  );
  extras();
  review(
    "Кератиновое выпрямление",
    "Месяц назад была моделью у Софии на кератиновом выпрямлении. Всё делает чётко, уверенно и с заботой. Волосы гладкие, блестящие и ухоженные. Приятная атмосфера, было комфортно. Видно, что она разбирается в том, что делает.",
    "06-otzyv-1.jpg"
  );
  review(
    "После процедуры",
    "Всё супер! Процедура прошла комфортно, результат держится отлично. Волосы выглядят идеально ровными и блестящими. Спасибо огромное Софии за такой результат.",
    "07-otzyv-2.jpg"
  );
  zalomy(worksIm[2]);
  helps(worksIm[0], worksIm[2]);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
