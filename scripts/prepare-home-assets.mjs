// Run with Node after replacing a source sheet, job icon or monitor screenshot.
import { readFile } from "node:fs/promises";
import sharp from "sharp";

// Keep the original atlas geometry and exact alpha for every animation frame.
await sharp("public/game/sprites/boy-v2.png")
  .webp({ quality: 92, alphaQuality: 100, effort: 6 })
  .toFile("public/game/sprites/boy-room.webp");
// On phones the camera shows a ~700 CSS pixel wide world. Keep the
// 16:9 background and 8 × 5 sprite grid aligned to whole source pixels.
for (const period of ["day", "night"]) {
  await sharp(`public/game/room-${period}.webp`)
    .resize(1152)
    .webp({ quality: 80, effort: 6 })
    .toFile(`public/game/room-${period}-small.webp`);
}
await sharp("public/game/sprites/boy-v2.png")
  .resize(768, 680, { kernel: "nearest" })
  .webp({ quality: 87, alphaQuality: 100, effort: 5 })
  .toFile("public/game/sprites/boy-room-small.webp");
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

// The blog shelf uses the entire first panel. Home thumbnails are at most 124px.
for (const [name, left, top, width, height] of [
  ["blitzit", 9, 8, 610, 420],
  ["journey", 11, 10, 608, 400],
  ["ai", 10, 8, 607, 399],
]) {
  const panel = sharp(`public/images/notes/${name}-anime.webp`).extract({ left, top, width, height });
  await panel.clone().webp({ quality: 87 }).toFile(`public/images/notes/${name}-shelf.webp`);
  await panel
    .resize(372)
    .webp({ quality: 85 })
    .toFile(`public/images/notes/${name}-cover.webp`);
}
