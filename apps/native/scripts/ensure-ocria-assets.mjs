import { createHash } from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { gunzipSync } from "node:zlib";

const revision = "ed2c3847a05b3e3294244d3efa2b027dcdae8c02";
const liteparseWasmVersion = "2.23.3";
const liteparseWasmTarballUrl = `https://registry.npmjs.org/@llamaindex/liteparse-wasm/-/liteparse-wasm-${liteparseWasmVersion}.tgz`;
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

const runtimeFiles = [
  {
    tarPath: "package/pkg/liteparse_wasm.js",
    destination: "liteparse_wasm.js",
    expectedSize: 44916,
    expectedSha256: "bbec91cbcfcdcdcaf6b29fea28c0c2efe65ba97845899f2829cc91e298d7696f",
  },
  {
    tarPath: "package/pkg/liteparse_wasm_bg.wasm",
    destination: "liteparse_wasm_bg.wasm",
    expectedSize: 23166050,
    expectedSha256: "009c3137cd9474865c316263b66e80843d3dc7932e813d67b6860607fb26f985",
  },
];

function sha256Hex(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function extractTarEntries(tarBuffer, targets) {
  const wanted = new Set(targets);
  const extracted = new Map();
  let offset = 0;

  while (offset + 512 <= tarBuffer.length) {
    const header = tarBuffer.subarray(offset, offset + 512);
    if (header.every((byte) => byte === 0)) break;

    const nameRaw = header.subarray(0, 100).toString("utf8").replace(/\0.*$/, "");
    const prefixRaw = header.subarray(345, 500).toString("utf8").replace(/\0.*$/, "");
    const fullName = prefixRaw ? `${prefixRaw}/${nameRaw}` : nameRaw;
    const sizeOctal = header.subarray(124, 136).toString("utf8").replace(/\0.*$/, "").trim();
    const size = sizeOctal ? Number.parseInt(sizeOctal, 8) : 0;
    const dataStart = offset + 512;
    const dataEnd = dataStart + size;

    if (wanted.has(fullName) && dataEnd <= tarBuffer.length) {
      extracted.set(fullName, tarBuffer.subarray(dataStart, dataEnd));
      if (extracted.size === wanted.size) break;
    }

    offset = dataStart + Math.ceil(size / 512) * 512;
  }

  return extracted;
}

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

const missingRuntime = [];
for (const entry of runtimeFiles) {
  const outputPath = path.join(outputDirectory, entry.destination);
  try {
    const info = await stat(outputPath);
    if (info.size === entry.expectedSize) {
      const existingBytes = await readFile(outputPath);
      if (sha256Hex(existingBytes) === entry.expectedSha256) continue;
    }
  } catch {
    // Missing or mismatched runtime files are extracted below.
  }
  missingRuntime.push(entry);
}

if (missingRuntime.length > 0) {
  const response = await fetch(liteparseWasmTarballUrl);
  if (!response.ok) {
    throw new Error(
      `Could not download @llamaindex/liteparse-wasm@${liteparseWasmVersion}: HTTP ${response.status}`,
    );
  }
  const tarBytes = gunzipSync(new Uint8Array(await response.arrayBuffer()));
  const extracted = extractTarEntries(
    tarBytes,
    missingRuntime.map((entry) => entry.tarPath),
  );

  for (const entry of missingRuntime) {
    const bytes = extracted.get(entry.tarPath);
    if (!bytes) {
      throw new Error(`Missing ${entry.tarPath} inside @llamaindex/liteparse-wasm tarball.`);
    }
    if (bytes.byteLength !== entry.expectedSize || sha256Hex(bytes) !== entry.expectedSha256) {
      throw new Error(`Runtime asset ${entry.destination} failed integrity verification.`);
    }
    await writeFile(path.join(outputDirectory, entry.destination), bytes);
    console.log(`Bundled LiteParse WASM runtime asset ${entry.destination}`);
  }
}
