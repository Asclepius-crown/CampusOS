import type { Asset } from "expo-asset";

export const ocriaModelAssets: Record<string, number> = {
  "det.onnx": require("../assets/ocria/det.onnx"),
  "det.meta.json": require("../assets/ocria/det.meta.asset"),
  "router.onnx": require("../assets/ocria/router.onnx"),
  "rec_latin.onnx": require("../assets/ocria/rec_latin.onnx"),
  "rec_latin.charset.json": require("../assets/ocria/rec_latin.charset.asset"),
  "rec_latin.meta.json": require("../assets/ocria/rec_latin.meta.asset"),
  LICENSE: require("../assets/ocria/LICENSE.asset"),
};

export async function readOcriaAsset(name: string) {
  const moduleId = ocriaModelAssets[name];
  if (moduleId === undefined) throw new Error(`Unknown OCRia asset: ${name}`);

  const { Asset } = await import("expo-asset");
  const asset: Asset = await Asset.fromModule(moduleId).downloadAsync();
  if (!asset.localUri) throw new Error(`OCRia asset ${name} is unavailable on this device.`);
  return asset.localUri;
}
