import { requireOptionalNativeModule } from "expo";

export type OcriaLocalServerStartResult = {
  baseUrl: string;
};

type NativeOcriaLocalServerModule = {
  startServer(html: string): Promise<OcriaLocalServerStartResult>;
  registerFile(uri: string): Promise<string>;
  unregisterFile(fileUrlOrId: string): Promise<void>;
  stopServer(): Promise<void>;
};

const NativeModule = requireOptionalNativeModule<NativeOcriaLocalServerModule>("OcriaLocalServer");

export function isOcriaLocalServerAvailable(): boolean {
  return NativeModule !== null;
}

export async function startOcriaLocalServer(html: string): Promise<OcriaLocalServerStartResult> {
  if (!NativeModule) {
    throw new Error(
      "OcriaLocalServer native module is unavailable. Rebuild the native app to enable offline OCR.",
    );
  }
  return NativeModule.startServer(html);
}

export async function registerOcriaLocalFile(uri: string): Promise<string> {
  if (!NativeModule) {
    throw new Error(
      "OcriaLocalServer native module is unavailable. Rebuild the native app to enable offline OCR.",
    );
  }
  return NativeModule.registerFile(uri);
}

export async function unregisterOcriaLocalFile(fileUrlOrId: string): Promise<void> {
  if (!NativeModule) return;
  await NativeModule.unregisterFile(fileUrlOrId);
}

export async function stopOcriaLocalServer(): Promise<void> {
  if (!NativeModule) return;
  await NativeModule.stopServer();
}
