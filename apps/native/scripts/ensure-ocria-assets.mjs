import { mkdir, stat, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const revision = "ed2c3847a05b3e3294244d3efa2b027dcdae8c02";
const outputDirectory = fileURLToPath(new URL("../assets/ocria/", import.meta.url));
const files = [
  ["det.onnx", "det.onnx", 1841590],
  ["det.meta.json", "det.meta.asset", 17],
  ["router.onnx", "router.onnx", 159029],
  ["rec_latin.onnx", "rec_latin.onnx", 4923509],
  ["rec_latin.charset.json", "rec_latin.charset.asset", 5106],
  ["rec_latin.meta.json", "rec_latin.meta.asset", 36],
  ["LICENSE", "LICENSE.asset", 18383],
];

await mkdir(outputDirectory, { recursive: true });

for (const [source, destination, expectedSize] of files) {
  const outputPath = path.join(outputDirectory, destination);
  try {
    if ((await stat(outputPath)).size === expectedSize) continue;
  } catch {
    // Missing generated assets are downloaded below.
  }

  const url = `https://huggingface.co/llamaindex/OCRia-nano-1/resolve/${revision}/${source}?download=true`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not download OCRia asset ${source}: HTTP ${response.status}`);
  }

  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.byteLength !== expectedSize) {
    throw new Error(`OCRia asset ${source} has unexpected size ${bytes.byteLength}`);
  }
  await writeFile(outputPath, bytes);
  console.log(`Downloaded OCRia asset ${source}`);
}
