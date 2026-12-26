// Run with Node after replacing a source sheet, job icon or monitor screenshot.
import { mkdir, readFile } from "node:fs/promises";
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

// Crop each panel once, excluding the print gutters used by the source sheets.
const sheets = {
  blitzit: { cols: [9, 619, 636, 1245], rows: [8, 428, 443, 821, 837, 1245] },
  journey: { cols: [11, 619, 636, 1242], rows: [10, 410, 427, 824, 842, 1243] },
  ai: { cols: [10, 617, 636, 1243], rows: [8, 407, 427, 823, 843, 1242] },
};
const dir = "public/images/notes";
await mkdir(`${dir}/panels`, { recursive: true });
for (const [issue, { cols, rows }] of Object.entries(sheets)) {
  for (let index = 0; index < 6; index++) {
    const col = index % 2 * 2, row = index - index % 2;
    const left = cols[col], top = rows[row];
    const panel = sharp(`${dir}/${issue}-anime.webp`).extract({
      left, top, width: cols[col + 1] - left, height: rows[row + 1] - top,
    });
    // The shelf and the first spread share the same opening panel.
    const target = index ? `panels/${issue}-${index}` : `${issue}-shelf`;
    await panel.clone().webp({ quality: 87 }).toFile(`${dir}/${target}.webp`);
    if (!index) await panel.resize(372).webp({ quality: 85 }).toFile(`${dir}/${issue}-cover.webp`);
  }
}
for (const [source, name, grid] of [["inserts", "insert", 4], ["reactions-anime", "reaction", 3]]) {
  const size = 1254 / grid;
  for (let index = 0; index < grid * grid; index++) {
    const left = Math.round((index % grid) * size + 9);
    const top = Math.round(Math.floor(index / grid) * size + 9);
    const width = Math.round(size - 18);
    await sharp(`${dir}/${source}.webp`).extract({ left, top, width, height: width })
      .webp({ quality: 87 }).toFile(`${dir}/panels/${name}-${index}.webp`);
  }
}
