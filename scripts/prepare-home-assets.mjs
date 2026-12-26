// Run with Node after replacing a source sheet, job icon or monitor screenshot.
import { readFile } from "node:fs/promises";
import sharp from "sharp";

// Keep the original atlas geometry and exact alpha for every animation frame.
await sharp("public/game/sprites/boy-v2.png")
  .webp({ quality: 92, alphaQuality: 100, effort: 6 })
  .toFile("public/game/sprites/boy-room.webp");
await sharp("public/images/projects/blitzit/board-clean.webp")
  .resize(360)
  .webp({ quality: 85 })
  .toFile("public/game/monitor.webp");

// The second icon entry is the high resolution PNG.
const ico = await readFile("public/icons/maddycustom.ico");
const png = ico.subarray(ico.readUInt32LE(6 + 16 + 12));
for (const [name, source] of [["blitzit", "public/icons/blitzit.png"], ["maddycustom", png]]) {
  await sharp(source).resize(96).webp({ lossless: true }).toFile(`public/icons/${name}-job.webp`);
}

// Same opening panels as Journal/Panel. The homepage shows these at 124px or less.
for (const [name, left, top, width, height] of [
  ["blitzit", 9, 8, 610, 420],
  ["journey", 11, 10, 608, 400],
  ["ai", 10, 8, 607, 399],
]) {
  await sharp(`public/images/notes/${name}-anime.webp`)
    .extract({ left, top, width, height })
    .resize(372)
    .webp({ quality: 85 })
    .toFile(`public/images/notes/${name}-cover.webp`);
}
