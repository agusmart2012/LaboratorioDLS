import fs from "fs";
import path from "path";
import sharp from "sharp";

const dir = path.join(process.cwd(), "public", "icons");
fs.mkdirSync(dir, { recursive: true });

async function icon(size: number, file: string, bg = "#0d9488") {
  const svg = `
    <svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" rx="${Math.round(size * 0.18)}" fill="${bg}"/>
      <text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle"
        font-family="Arial, sans-serif" font-size="${Math.round(size * 0.42)}"
        font-weight="700" fill="white">L</text>
    </svg>`;
  await sharp(Buffer.from(svg)).png().toFile(path.join(dir, file));
}

async function main() {
  await icon(192, "icon-192.png");
  await icon(512, "icon-512.png");
  await icon(72, "badge-72.png", "#0f172a");
  console.log("Icons OK");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
