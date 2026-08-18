import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const files = [];
async function visit(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name === '.git') continue;
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) await visit(fullPath);
    else files.push(fullPath);
  }
}
await visit(root);

const expected = { png: 54, jpg: 2, mp4: 12 };
const assets = Object.fromEntries(Object.keys(expected).map((extension) => [extension, []]));
for (const file of files) {
  const extension = path.extname(file).slice(1).toLowerCase();
  if (extension in assets) assets[extension].push(file);
}
for (const [extension, expectedCount] of Object.entries(expected)) {
  if (assets[extension].length !== expectedCount) {
    throw new Error(`${extension} 자산 수가 달라졌습니다: expected ${expectedCount}, got ${assets[extension].length}`);
  }
}
for (const file of assets.png) {
  const bytes = await readFile(file);
  if (!bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) throw new Error(`${file}: PNG 시그니처가 아닙니다.`);
}
for (const file of assets.jpg) {
  const bytes = await readFile(file);
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) throw new Error(`${file}: JPEG 시그니처가 아닙니다.`);
}
for (const file of assets.mp4) {
  const bytes = await readFile(file);
  if (bytes.subarray(4, 8).toString('ascii') !== 'ftyp') throw new Error(`${file}: MP4 ftyp 상자가 없습니다.`);
}
console.log('세일즈 자산 무결성 통과: PNG 54개, JPG 2개, MP4 12개');
