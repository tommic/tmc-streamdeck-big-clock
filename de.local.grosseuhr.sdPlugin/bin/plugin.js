"use strict";
// Große Uhr: ein Teil der Uhrzeit pro Taste, ohne Abhängigkeiten (Node 24 bringt WebSocket mit).
require("../ui/designs.js");
const arg = (name) => process.argv[process.argv.indexOf(name) + 1];
const HEX = /^#[0-9a-f]{6}$/i;
const PARTS = { stunden: (d, s) => s?.format?.startsWith("12") ? (d.getHours() + 11) % 12 + 1 : d.getHours(), minuten: (d) => d.getMinutes(), sekunden: (d) => d.getSeconds(),
  ampm: (d) => d.getHours() < 12 ? "AM" : "PM",
  tag: (d) => d.getDate(), monat: (d) => d.getMonth() + 1, jahr: (d) => d.getFullYear(),
  jahrhundert: (d) => Math.floor(d.getFullYear() / 100), jahrkurz: (d) => d.getFullYear() % 100 };
const keys = new Map(); // context -> { device, settings, last }

const ws = new WebSocket(`ws://127.0.0.1:${arg("-port")}`);
const send = (msg) => ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify(msg));

const isWord = (text) => /[AMP]/.test(text); // AM/PM statt Ziffern
const digits = (text, color, size, stretch, bottom, x = 72) =>
  `<g transform="scale(1,${stretch})"><text x="${x}" y="${(bottom / stretch).toFixed(1)}" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="${size}" fill="${color}">${text}</text></g>`;

// Klassische 5x7-Matrixziffern, Zeilen von oben nach unten.
const FONT = [
  "01110 10001 10001 10001 10001 10001 01110", "00100 01100 00100 00100 00100 00100 01110",
  "01110 10001 00001 00110 01000 10000 11111", "01110 10001 00001 00110 00001 10001 01110",
  "00010 00110 01010 10010 11111 00010 00010", "11111 10000 11110 00001 00001 10001 01110",
  "00110 01000 10000 11110 10001 10001 01110", "11111 00001 00010 00100 01000 01000 01000",
  "01110 10001 10001 01110 10001 10001 01110", "01110 10001 10001 01111 00001 00010 01100",
].map((d) => d.split(" "));
FONT.A = "01110 10001 10001 11111 10001 10001 10001".split(" ");
FONT.P = "11110 10001 10001 11110 10000 10000 10000".split(" ");
FONT.M = "10001 11011 10101 10101 10001 10001 10001".split(" ");
const isLit = (text, col, row) => col >= 0 && col < text.length * 6 - 1 && FONT[text[Math.floor(col / 6)]][row]?.[col % 6] === "1";

// Runde Punkte über die ganze Taste, die Ziffern mittig darin.
function dots(text, color, offRadius, offFill) {
  const n = text.length > 2 ? 23 : 13, pitch = n > 13 ? 6.1 : 10.9, left = n > 13 ? 0 : 1, top = (n - 7) / 2;
  let on = "", off = "";
  for (let row = 0; row < n; row++) for (let col = 0; col < n; col++) {
    const lit = isLit(text, col - left, row - top), at = (i) => (72 + (i - (n - 1) / 2) * pitch).toFixed(1);
    const dot = `<circle cx="${at(col)}" cy="${at(row)}" r="${((lit ? 0.46 : offRadius) * pitch).toFixed(2)}"/>`;
    if (lit) on += dot; else off += dot;
  }
  return `<g ${offFill}>${off}</g><g fill="${color}">${on}</g>`;
}

// Rechteckige Felder innerhalb eines Rands; liefert [an, aus].
function tiles(text, marginX, marginY, gap, radius) {
  const cols = text.length * 6 - 1, w = (144 - 2 * marginX + gap) / cols, high = text.length > 2 ? 84 : 144 - 2 * marginY, h = (high + gap) / 7;
  let on = "", off = "";
  for (let row = 0; row < 7; row++) for (let col = 0; col < cols; col++) {
    const tile = `<rect x="${(marginX + col * w).toFixed(2)}" y="${(72 - high / 2 + row * h).toFixed(2)}" width="${(w - gap).toFixed(2)}" height="${(h - gap).toFixed(2)}" rx="${radius}"/>`;
    if (isLit(text, col, row)) on += tile; else off += tile;
  }
  return [on, off];
}

// Nixie-Ziffern als Linienzüge in einem 40x80-Feld.
const WIRE = [
  "M20 0C8 0 0 14 0 40C0 66 8 80 20 80C32 80 40 66 40 40C40 14 32 0 20 0Z",
  "M9 15L22 0V80",
  "M1 20C1 7 9 0 20 0C31 0 39 8 39 20C39 38 8 52 0 80H40",
  "M2 0H38L18 30C32 30 40 40 40 54C40 70 32 80 19 80C9 80 2 74 0 64",
  "M30 80V0L0 56H40",
  "M36 0H6L3 34C8 30 14 28 20 28C32 28 40 38 40 54C40 70 32 80 19 80C9 80 2 74 0 65",
  "M32 0C14 14 0 34 0 56C0 71 8 80 20 80C32 80 40 70 40 56C40 42 32 33 20 33C10 33 3 40 0 50",
  "M0 0H40C28 24 16 50 13 80",
  "M20 37C9 37 3 29 3 19C3 8 10 0 20 0C30 0 37 8 37 19C37 29 31 37 20 37C8 37 0 46 0 58C0 71 8 80 20 80C32 80 40 71 40 58C40 46 32 37 20 37Z",
  "M8 80C26 66 40 46 40 24C40 9 32 0 20 0C8 0 0 10 0 24C0 38 8 47 20 47C30 47 37 40 40 30",
];

WIRE.A = "M0 80L20 0L40 80M7 52H33";
WIRE.P = "M0 80V0H22C34 0 40 9 40 21C40 33 34 42 22 42H0";
WIRE.M = "M0 80V0L20 44L40 0V80";

// Umrisse der Ziffern und Buchstaben aus der installierten Arial Bold, damit sich eine Ziffer für die Klappen halbieren lässt.
const GLYPHS = (() => {
  try {
    const b = require("fs").readFileSync((process.env.WINDIR || "C:/Windows") + "/Fonts/arialbd.ttf");
    const table = {};
    for (let i = 0; i < b.readUInt16BE(4); i++) table[b.toString("latin1", 12 + i * 16, 16 + i * 16)] = b.readUInt32BE(20 + i * 16);
    const em = b.readUInt16BE(table.head + 18), long = b.readInt16BE(table.head + 50);
    let sub = 0;
    for (let i = 0; i < b.readUInt16BE(table.cmap + 2); i++) {
      const at = table.cmap + b.readUInt32BE(table.cmap + 8 + i * 8);
      if (b.readUInt16BE(at) === 4) sub = at;
    }
    const seg = b.readUInt16BE(sub + 6);
    const glyphId = (code) => {
      for (let i = 0; i < seg; i += 2) if (code <= b.readUInt16BE(sub + 14 + i)) {
        const start = b.readUInt16BE(sub + 16 + seg + i), delta = b.readInt16BE(sub + 16 + 2 * seg + i), at = sub + 16 + 3 * seg + i, range = b.readUInt16BE(at);
        return range ? (b.readUInt16BE(at + range + 2 * (code - start)) + delta) & 65535 : (code + delta) & 65535;
      }
    };
    const loca = (i) => table.glyf + (long ? b.readUInt32BE(table.loca + i * 4) : b.readUInt16BE(table.loca + i * 2) * 2);
    return Object.fromEntries([..."0123456789APM"].map((d) => {
      let p = loca(glyphId(d.charCodeAt(0)));
      const contours = b.readInt16BE(p);
      if (contours < 1) throw new Error("zusammengesetztes Zeichen");
      const ends = Array.from({ length: contours }, (_, i) => b.readUInt16BE(p + 10 + i * 2)), count = ends.at(-1) + 1;
      p += 10 + contours * 2; p += 2 + b.readUInt16BE(p);
      const flags = [];
      while (flags.length < count) { const flag = b[p++]; flags.push(flag); if (flag & 8) for (let n = b[p++]; n > 0; n--) flags.push(flag); }
      const axis = (short, same) => { let v = 0; return flags.map((flag) => { if (flag & short) v += flag & same ? b[p++] : -b[p++]; else if (!(flag & same)) { v += b.readInt16BE(p); p += 2; } return v / em; }); };
      const xs = axis(2, 16), ys = axis(4, 32);
      let first = 0;
      return [d, ends.map((end) => { // Kurven in kurze Geraden auflösen
        const pts = [];
        for (let i = first; i <= end; i++) {
          const next = i === end ? first : i + 1;
          pts.push([xs[i], ys[i], flags[i] & 1]);
          if (!(flags[i] & 1) && !(flags[next] & 1)) pts.push([(xs[i] + xs[next]) / 2, (ys[i] + ys[next]) / 2, 1]);
        }
        first = end + 1;
        while (!pts[0][2]) pts.push(pts.shift());
        const line = [];
        pts.forEach(([x, y, on], i) => {
          if (on) return line.push([x, y]);
          const a = pts[i - 1], c = pts[(i + 1) % pts.length];
          for (let t = 0.2; t < 0.95; t += 0.2) line.push([0, 1].map((k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * [x, y][k] + t * t * c[k]));
        });
        return line;
      })];
    }));
  } catch { return null; } // ohne Schriftdatei: Klappen ohne Animation
})();

// Obere oder untere Hälfte eines Textes als Pfad, an der Klappkante abgeschnitten.
const ADVANCE = { A: 0.722, P: 0.667, M: 0.833 }; // Zeichenbreiten in Arial Bold, Ziffern 0.556
function halfText(text, color, size, stretch, bottom, x, mid, upper) {
  const widths = [...text].map((d) => (ADVANCE[d] ?? 0.556) * size);
  let left = x - widths.reduce((a, b) => a + b) / 2;
  let path = "";
  [...text].forEach((d, i) => {
    for (const contour of GLYPHS[d]) {
      const pts = contour.map(([px, py]) => [left + px * size, bottom - py * size * stretch]), out = [];
      pts.forEach((b, k) => {
        const a = pts.at(k - 1), inA = upper ? a[1] <= mid : a[1] >= mid, inB = upper ? b[1] <= mid : b[1] >= mid;
        if (inA !== inB) out.push([a[0] + (b[0] - a[0]) * (mid - a[1]) / (b[1] - a[1]), mid]);
        if (inB) out.push(b);
      });
      if (out.length > 2) path += "M" + out.map(([px, py]) => px.toFixed(1) + " " + py.toFixed(1)).join("L") + "Z";
    }
    left += widths[i];
  });
  return `<path fill="${color}" d="${path}"/>`;
}

// Karte mitten im Umklappen: p läuft von 0 (alt) bis 1 (neu).
function flap(from, to, p, color, [size, stretch, bottom, x, mid], cardTop, cardBottom) {
  const half = (text, upper) => (upper ? cardTop : cardBottom) + halfText(text, color, size, stretch, bottom, x, mid, upper);
  const falling = p < 0.5, scale = Math.max(0.04, Math.abs(1 - 2 * p));
  return half(to, true) + half(from, false) +
    `<g transform="translate(0,${mid}) scale(1,${scale.toFixed(2)}) translate(0,${-mid})">${half(falling ? from : to, falling)}</g>`;
}

// Siebensegment-Ziffern für das VFD: Segmente a bis g in einem 50x100-Feld.
const SEGMENTS = [
  "M7 1H43L46 4L38 12H12L4 4Z", "M48 6L49 9V45L45 49L39 43V14Z", "M45 51L49 55V91L48 94L39 86V57Z", "M12 88H38L46 96L43 99H7L4 96Z",
  "M5 51L11 57V86L2 94L1 91V55Z", "M2 6L11 14V43L5 49L1 45V9Z", "M12 45H38L43 50L38 55H12L7 50Z",
  "M13 14H18L24 37V48L13 24Z", "M37 14H32L26 37V48L37 24Z", // Schrägen h und i, nur für das M
];
const SEVEN = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg"];
Object.assign(SEVEN, { A: "abcefg", P: "abefg", M: "bcefhi" });

const DRAW = {
  vfd: (text, color) => {
    const wide = text.length < 3, sx = wide ? 1.08 : 0.56, step = wide ? 67 : 34.5;
    const cells = [...text].map((d, i) => {
      const pick = (lit) => SEGMENTS.filter((_, k) => SEVEN[d].includes("abcdefghi"[k]) === lit && (lit || k < 7)).join("");
      const on = pick(true);
      return `<g transform="translate(${(wide ? 15 : 10) + i * step},${wide ? 14 : 24}) skewX(-4) scale(${sx},${wide ? 1.16 : 0.96})">` +
        `<path d="${pick(false)}" fill="${color}" fill-opacity="0.07"/>` +
        `<path d="${on}" fill="none" stroke="${color}" stroke-width="13" stroke-opacity="0.12" stroke-linejoin="round"/>` +
        `<path d="${on}" fill="none" stroke="${color}" stroke-width="6" stroke-opacity="0.22" stroke-linejoin="round"/>` +
        `<path d="${on}" fill="${color}"/></g>`;
    }).join("");
    let mesh = "";
    for (let i = 3; i < 144; i += 4) mesh += `M0 ${i}H144M${i} 0V144`;
    return cells + `<path d="${mesh}" stroke="#000" stroke-opacity="0.3" stroke-width="1" fill="none"/>`;
  },
  oszi: (text, color, frame = {}) => {
    let lines = "", ticks = "";
    for (let i = 0; i <= 8; i++) lines += `M${i * 18} 0V144M0 ${i * 18}H144`;
    for (let i = 3.6; i < 144; i += 3.6) ticks += `M${i.toFixed(1)} 70V74M70 ${i.toFixed(1)}H74`;
    const wide = text.length < 3;
    const beam = (value, strength) => [...value].map((d, i) => {
      const stroke = (w, c, o) => `<path d="${WIRE[d]}" fill="none" stroke="${c}" stroke-width="${w}" stroke-opacity="${(o * strength).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
      return `<g transform="translate(${wide ? 16 + i * 66 : 10 + i * 33.5},${wide ? 26 : 34}) scale(${wide ? 1.15 : 0.6},${wide ? 1.15 : 0.95})">` +
        stroke(14, color, 0.12) + stroke(8, color, 0.25) + stroke(4, color, 1) + (strength === 1 ? stroke(1.6, "#eafff0", 0.9) : "") + "</g>";
    }).join("");
    return `<path d="${lines}" stroke="${color}" stroke-opacity="0.16" stroke-width="1" fill="none"/><path d="${ticks}" stroke="${color}" stroke-opacity="0.28" stroke-width="1" fill="none"/>` +
      (frame.fade ? beam(frame.from, frame.fade) : "") + beam(text, 1);
  },
  tafel: (text, color, frame = {}) => {
    const wide = text.length < 3, w = wide ? 66 : 33, y = wide ? 12 : 24, high = 144 - 2 * y;
    const defs = '<defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3a3d"/><stop offset="1" stop-color="#29292b"/></linearGradient></defs>';
    return defs + [...text].map((d, i) => {
      const x = (wide ? 4 : 3) + i * (wide ? 70 : 35), r = wide ? 7 : 4, right = x + w;
      const top = `<path d="M${x} 72V${y + r}a${r} ${r} 0 0 1 ${r} ${-r}H${right - r}a${r} ${r} 0 0 1 ${r} ${r}V72Z" fill="url(#t)"/>`;
      const bottom = `<path d="M${x} 72V${y + high - r}a${r} ${r} 0 0 0 ${r} ${r}H${right - r}a${r} ${r} 0 0 0 ${r} ${-r}V72Z" fill="#1d1d1f"/>`;
      const spot = isWord(text) ? [74, 1.78, 119, x + w / 2, 72] : wide ? [100, 1.32, 119, x + w / 2, 72] : [52, 1.9, 107, x + w / 2, 72], cell = frame.cells?.[i];
      return (cell?.p ? flap(cell.from, cell.to, cell.p, color, spot, top, bottom) : top + bottom + digits(cell?.to ?? d, color, ...spot.slice(0, 4))) +
        `<rect x="${x}" y="70.5" width="${w}" height="3" fill="#000"/><rect x="${x}" y="65" width="3" height="14" fill="#000"/><rect x="${right - 3}" y="65" width="3" height="14" fill="#000"/>`;
    }).join("");
  },
  nixie: (text, color, frame = {}) => {
    const narrow = text.length > 2 ? 0.52 : 1; // vier schmale Röhren für die Jahreszahl
    const tube = (digit, x, light = 1) => {
      const wire = (d, stroke, width, opacity) => `<path d="${WIRE[d]}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-opacity="${opacity}" stroke-linecap="round" stroke-linejoin="round"/>`;
      let mesh = "";
      for (let i = 1; i < 6; i++) mesh += `M${i * 11} 14V120`;
      for (let i = 0; i < 10; i++) mesh += `M3 ${18 + i * 11}H63`;
      return `<g transform="translate(${x},3) scale(${narrow},1)">` +
        `<path d="M1 128V33a32 32 0 0 1 64 0v95z" fill="url(#g)" stroke="#6b5a4c" stroke-width="1.5"/>` +
        `<ellipse cx="33" cy="68" rx="31" ry="56" fill="url(#h)"/>` +
        `<path d="${mesh}" stroke="#000" stroke-opacity="0.28" stroke-width="1" fill="none"/>` +
        `<g transform="translate(13,28)">${wire(8, "#b98a68", 1.5, 0.22)}${wire(0, "#b98a68", 1.5, 0.16)}` +
        `${wire(digit, color, 17, 0.13 * light)}${wire(digit, color, 11, 0.28 * light)}${wire(digit, color, 6.5, light)}${wire(digit, "#fff1c9", 2.6, 0.95 * light * light)}</g>` +
        `<path d="M8 112V36a25 25 0 0 1 12-21" fill="none" stroke="#fff" stroke-opacity="0.3" stroke-width="3" stroke-linecap="round"/>` +
        `<rect x="0" y="123" width="66" height="15" rx="4" fill="#2a211c"/><rect x="0" y="123" width="66" height="3" rx="1.5" fill="#a9793f"/></g>`;
    };
    return `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#35241a"/><stop offset="0.5" stop-color="#160d08"/><stop offset="1" stop-color="#2d1e15"/></linearGradient>` +
      `<radialGradient id="h" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${color}" stop-opacity="0.38"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs>` +
      (narrow < 1 ? [...text].map((d, i) => tube(d, 1 + i * 36, frame.light?.[i])).join("") : tube(text[0], 4, frame.light?.[0]) + tube(text[1], 74, frame.light?.[1]));
  },
  schlicht: (text, color) => isWord(text) ? digits(text, color, 84, 1.826, 127) : text.length > 2 ? digits(text, color, 63, 1.9, 115) : digits(text, color, 118, 1.3, 127),
  flip: (text, color, frame = {}) =>
    `<defs><linearGradient id="o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4a4e"/><stop offset="1" stop-color="#2c2c2f"/></linearGradient>` +
    `<linearGradient id="u" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#202022"/><stop offset="1" stop-color="#323236"/></linearGradient></defs>` +
    `<rect x="5" y="9" width="134" height="130" rx="17" fill="#121213"/>` + // untere Kartenlage
    (() => {
      const top = '<path d="M5 72V22a17 17 0 0 1 17-17h100a17 17 0 0 1 17 17v50z" fill="url(#o)"/>', bottom = '<path d="M5 72v44a17 17 0 0 0 17 17h100a17 17 0 0 0 17-17V72z" fill="url(#u)"/>';
      const spot = isWord(text) ? [76, 1.81, 119, 72, 72] : text.length > 2 ? [56, 1.9, 110, 72, 72] : [106, 1.3, 119, 72, 72];
      return frame.p ? flap(frame.from, text, frame.p, color, spot, top, bottom) : top + bottom + digits(text, color, ...spot.slice(0, 4));
    })() +
    `<rect x="5" y="58" width="134" height="12" fill="#000" fill-opacity="0.16"/>` +
    `<rect x="5" y="69" width="134" height="4" fill="#000"/><rect x="5" y="73" width="134" height="1" fill="#fff" fill-opacity="0.14"/>` +
    `<rect x="3" y="61" width="7" height="20" rx="2.5" fill="#77777c"/><rect x="134" y="61" width="7" height="20" rx="2.5" fill="#77777c"/>`,
  punkte: (text, color) => dots(text, color, 0.19, `fill="${color}" fill-opacity="0.18"`),
  flipdot: (text, color) => dots(text, color, 0.46, 'fill="#fff" fill-opacity="0.1"'),
  kacheln: (text, color) => {
    const [on, off] = tiles(text, 15, 18, text.length > 2 ? 0.9 : 1.5, text.length > 2 ? 0.8 : 1.8);
    return `<g fill="${color}"><g fill-opacity="0.14">${off}</g>${on}</g>`;
  },
  lcd: (text, color) => {
    const [on] = tiles(text, 12, 14, text.length > 2 ? 0.5 : 0.8, 0), shift = text.length > 2 ? 1.8 : 3;
    return `<g fill="${color}"><g fill-opacity="0.2" transform="translate(${shift},${shift})">${on}</g>${on}</g>`;
  },
};

// Einzelbilder für den Wechsel von einem Wert zum nächsten.
const FRAME_MS = 100;
const MOTION = {
  flip: (from, to) => GLYPHS ? [0.15, 0.35, 0.6, 0.85].map((p) => ({ text: to, from, p })) : [],
  tafel: (from, to) => { // jede Ziffer blättert einzeln weiter, bis sie stimmt
    if (!GLYPHS) return [];
    if (isWord(to)) return [0.15, 0.35, 0.6, 0.85].map((p) => ({ text: to, cells: [...to].map((d, i) => d === from[i] ? { to: d } : { from: from[i], to: d, p }) }));
    const steps = [...to].map((d, i) => (+d - +from[i] + 10) % 10), most = Math.max(...steps), frames = [];
    for (let k = 0; k < most; k++) for (const p of most > 4 ? [0.3] : [0.25, 0.75])
      frames.push({ text: to, cells: steps.map((n, i) => k < n ? { from: String((+from[i] + k) % 10), to: String((+from[i] + k + 1) % 10), p } : { to: to[i] }) });
    return frames;
  },
  nixie: (from, to, part) => part === "sekunden" ? [] : Array.from({ length: 9 }, (_, k) => ({
    text: [...to].map((d, i) => k < 5 + i * 3 && k < 8 ? String(Math.floor(Math.random() * 10)) : d).join("") })),
  oszi: (from, to) => [0.6, 0.38, 0.2, 0.09].map((fade) => ({ text: to, from, fade })),
};

// Kleines AM/PM in dem freien Streifen unter den Ziffern: [Grundlinie, Größe, Unterlage].
const LABEL = { flip: [131, 14], tafel: [131, 14], nixie: [138, 13], oszi: [138, 17], vfd: [142, 13], kacheln: [140, 15], lcd: [141, 14], schlicht: [142, 15], punkte: [134, 20, true], flipdot: [134, 20, true] };
function label(design, text, color, background) {
  const [y, size, plate] = LABEL[design];
  return (plate ? `<rect x="48" y="${y - size + 1}" width="48" height="${size + 3}" fill="${background}"/>` : "") +
    `<text x="72" y="${y}" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="${size}" fill="${color}">${text}</text>`;
}

function look(key) {
  const part = PARTS[key.settings.teil] ? key.settings.teil : "stunden", design = DRAW[key.settings.design] ? key.settings.design : "schlicht";
  return { part, design, animated: key.settings.animation !== "aus" && Boolean(MOTION[design]) };
}

function show(context, key, frame) {
  const { part, design } = look(key), { farbe, hintergrund } = key.settings, fallback = designSettings(design, part);
  const color = HEX.test(farbe) ? farbe : fallback.farbe, background = HEX.test(hintergrund) ? hintergrund : fallback.hintergrund;
  const half = part === "stunden" && key.settings.format === "12ampm" ? label(design, new Date().getHours() < 12 ? "AM" : "PM", color, background) : "";
  const image = "data:image/svg+xml;base64," + Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144">` +
    `<rect width="144" height="144" fill="${background}"/>` +
    DRAW[design](frame.text, color, frame) + half + `</svg>`).toString("base64");
  if (image === key.last) return;
  key.last = image;
  send({ event: "setImage", context, payload: { image, target: 0 } });
}

function stop(key) { clearInterval(key?.timer); if (key) key.timer = null; }

function play(context, key, frames) {
  stop(key);
  const queue = [...frames, { text: key.text }];
  const next = () => {
    if (keys.get(context) !== key) return stop(key);
    show(context, key, queue.shift());
    if (!queue.length) stop(key);
  };
  key.timer = setInterval(next, FRAME_MS);
  next();
}

function draw(context, now = new Date()) {
  const key = keys.get(context);
  if (!key) return;
  const { part, design, animated } = look(key);
  const text = String(PARTS[part](now, key.settings)).padStart(2, "0"), before = key.text;
  key.text = text;
  if (animated && before && before !== text && before.length === text.length) play(context, key, MOTION[design](before, text, part));
  else if (!key.timer) show(context, key, { text });
}

// Nixie-Flackern: Muster, Stärke, Dauer, Röhre und Pause sind jedes Mal zufällig.
const between = (min, max) => min + Math.random() * (max - min);
const series = (min, max, make) => Array.from({ length: Math.round(between(min, max)) }, make);
const FLICKER = [
  () => series(1, 2, () => between(0.15, 0.6)), // kurzer Aussetzer
  () => series(5, 14, () => between(0.2, 1)), // nervöses Zittern
  () => { const low = between(0.2, 0.55); return [0.8, (0.8 + low) / 2, ...series(2, 6, () => low + between(-0.05, 0.05)), (0.8 + low) / 2, 0.85]; }, // langsam absacken
  () => [between(0.1, 0.4), ...series(2, 7, () => 1), between(0.1, 0.4), between(0.5, 0.9)], // zweimal zucken
];
function flickerFrames(text) {
  const all = Math.random() < 0.15, tube = Math.floor(Math.random() * text.length); // selten alle Röhren zugleich
  const frames = FLICKER[Math.floor(Math.random() * FLICKER.length)]().map((light) => ({ text, light: [...text].map((_, i) => all || i === tube ? light : 1) }));
  if (Math.random() < 0.12) { // ganz selten glimmt kurz die falsche Ziffer
    const k = Math.floor(Math.random() * frames.length), wrong = String(((+text[tube] || 0) + 1 + Math.floor(Math.random() * 9)) % 10);
    frames[k] = { ...frames[k], text: text.slice(0, tube) + wrong + text.slice(tube + 1) };
  }
  return frames;
}
// Meist 10 Sekunden bis 3 Minuten Ruhe, manchmal folgt gleich ein Nachzucken.
const flickerPause = () => 1000 * (Math.random() < 0.2 ? between(1, 5) : 10 + 170 * Math.random() ** 1.7);

function flicker(context, key, now) {
  const { design, animated } = look(key);
  if (design !== "nixie" || !animated) return;
  key.flickerAt ??= +now + flickerPause();
  if (key.timer || now < key.flickerAt) return;
  key.flickerAt = +now + flickerPause();
  play(context, key, flickerFrames(key.text));
}

// Nur wenn in den Einstellungen gewählt: Tastendruck schaltet alle sichtbaren Felder des Geräts weiter.
function nextDesign(context) {
  const pressed = keys.get(context);
  if (pressed?.settings.druck !== "design") return;
  const names = Object.keys(DESIGNS);
  const current = names.includes(pressed.settings.design) ? pressed.settings.design : "schlicht";
  const design = names[(names.indexOf(current) + 1) % names.length];
  for (const [ctx, key] of keys) {
    if (key.device !== pressed.device) continue;
    key.settings = { ...key.settings, ...designSettings(design, PARTS[key.settings.teil] ? key.settings.teil : "stunden") };
    stop(key);
    send({ event: "setSettings", context: ctx, payload: key.settings });
    draw(ctx);
  }
}

function tick() {
  const now = new Date();
  for (const [context, key] of keys) { draw(context, now); flicker(context, key, now); }
  setTimeout(tick, 1000 - (Date.now() % 1000) + 5); // knapp nach dem Sekundenwechsel
}

ws.addEventListener("open", () => { send({ event: arg("-registerEvent"), uuid: arg("-pluginUUID") }); tick(); });
ws.addEventListener("message", ({ data }) => {
  const { event, context, device, payload } = JSON.parse(data);
  if (event === "willAppear" || event === "didReceiveSettings") {
    const old = keys.get(context), key = { device, settings: payload.settings ?? {}, last: null, text: null, timer: null };
    stop(old);
    keys.set(context, key);
    // Neues Design gewählt: Animation gleich einmal vorführen.
    if (event === "didReceiveSettings" && old && (old.settings.design !== key.settings.design || old.settings.animation !== key.settings.animation)) {
      const { part } = look(key), value = PARTS[part](new Date(), key.settings);
      key.text = part === "ampm" ? (value === "AM" ? "PM" : "AM") : String(value ? value - 1 : value + 1).padStart(2, "0");
    }
    draw(context);
  } else if (event === "willDisappear") { stop(keys.get(context)); keys.delete(context); }
  else if (event === "keyDown") nextDesign(context);
});
ws.addEventListener("close", () => process.exit(0));
ws.addEventListener("error", () => process.exit(1));
