// Genera favicon, icone PWA e immagine Open Graph in assets/img/.
// Uso: npm run build:icons
import sharp from "sharp";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const out = (p) => new URL(p, root);
const units = JSON.parse(await readFile(out("data/units.json"), "utf8"));

await mkdir(out("assets/img/icons/"), { recursive: true });

// --- Icona: quadrato scuro arrotondato con "HP" (Hidden Potential) ---
const iconSvg = (size, rounded = true) => Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FDE047"/>
      <stop offset="1" stop-color="#F97316"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="${rounded ? 96 : 0}" fill="#1F2937"/>
  <text x="256" y="338" text-anchor="middle" font-family="Arial Black, Arial, sans-serif"
        font-weight="900" font-size="250" fill="url(#g)" stroke="#111827" stroke-width="10"
        paint-order="stroke">HP</text>
</svg>`);

const png = (size, rounded) => sharp(iconSvg(size, rounded)).png().toBuffer();

await writeFile(out("assets/img/icons/favicon.svg"), iconSvg(512));
// Icone PWA e Apple senza angoli arrotondati: li applica il sistema operativo
await writeFile(out("assets/img/icons/icon-192x192.png"), await png(192, false));
await writeFile(out("assets/img/icons/icon-512x512.png"), await png(512, false));
await writeFile(out("assets/img/icons/apple-touch-icon.png"), await png(180, false));

// favicon.ico con PNG incorporati (16, 32, 48)
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((s) => png(s, true)));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((s, i) => {
    const e = 6 + 16 * i;
    header.writeUInt8(s, e);
    header.writeUInt8(s, e + 1);
    header.writeUInt16LE(1, e + 4);
    header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(images[i].length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += images[i].length;
});
await writeFile(out("assets/img/icons/favicon.ico"), Buffer.concat([header, ...images]));

// --- Immagine Open Graph 1200x630: titolo + ritratti delle unità SEZA ---
const W = 1200, H = 630, TILE = 200, GAP = 20;
const featured = units.filter((u) => u.seza).slice(0, 5);
const rowWidth = featured.length * TILE + (featured.length - 1) * GAP;
const startX = Math.round((W - rowWidth) / 2);

const tiles = await Promise.all(featured.map(async (u, i) => ({
    input: await sharp(await readFile(out(`img/Units/${u.category}/${u.type}/${u.image}`)))
        .resize(TILE, TILE, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png().toBuffer(),
    left: startX + i * (TILE + GAP),
    top: 330,
})));

const ogBackground = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#111827"/>
      <stop offset="1" stop-color="#374151"/>
    </linearGradient>
    <linearGradient id="t" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FDE047"/>
      <stop offset="1" stop-color="#F97316"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <text x="${W / 2}" y="150" text-anchor="middle" font-family="Arial Black, Arial, sans-serif"
        font-weight="900" font-size="76" fill="url(#t)">Dokkan Battle Builds</text>
  <text x="${W / 2}" y="230" text-anchor="middle" font-family="Arial, sans-serif"
        font-size="40" fill="#E5E7EB">Hidden Potential Database</text>
  <text x="${W / 2}" y="285" text-anchor="middle" font-family="Arial, sans-serif"
        font-size="26" fill="#9CA3AF">${units.length} characters · Critical · Additional · Dodge</text>
</svg>`);

await sharp(ogBackground).composite(tiles).jpeg({ quality: 85, mozjpeg: true }).toFile(out("assets/img/og-image.jpg").pathname.replace(/^\/([A-Za-z]:)/, "$1"));

console.log("Icone e og-image generate in assets/img/");
