import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { Platform, StyleSheet, View } from "react-native";
import WebView, { type WebViewMessageEvent } from "react-native-webview";
import { z } from "zod";

import {
  isOcriaLocalServerAvailable,
  registerOcriaLocalFile,
  startOcriaLocalServer,
  stopOcriaLocalServer,
  unregisterOcriaLocalFile,
} from "@/modules/ocria-local-server/src";
import { OCRIA_WEBVIEW_HTML } from "@/utils/ocria-webview";

export type OcrTextItemPayload = {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  words?: { text: string; x: number; width: number }[];
};

export type OcrParseResult = {
  text: string;
  textItems: OcrTextItemPayload[];
};

export type OcriaRuntimeStatus = "idle" | "loading" | "ready" | "error";

type OcriaContextValue = {
  status: OcriaRuntimeStatus;
  statusMessage: string;
  parseTimetableFile: (fileUri: string) => Promise<OcrParseResult>;
};

const OcriaContext = createContext<OcriaContextValue | null>(null);

const LOCALHOST_ORIGIN_WHITELIST = ["http://127.0.0.1:*"];

const OcrTextItemSchema = z.object({
  text: z.string(),
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
  words: z
    .array(
      z.object({
        text: z.string(),
        x: z.number(),
        width: z.number(),
      }),
    )
    .optional(),
});

const OcriaBridgeMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("status"),
    message: z.string().optional(),
  }),
  z.object({
    type: z.literal("ready"),
  }),
  z.object({
    type: z.literal("result"),
    requestId: z.string().min(1).optional(),
    text: z.string().optional(),
    textItems: z.array(OcrTextItemSchema).optional(),
  }),
  z.object({
    type: z.literal("error"),
    requestId: z.string().min(1).optional(),
    message: z.string().optional(),
  }),
]);

export function OcriaProvider({ children }: PropsWithChildren) {
  const isNative = Platform.OS !== "web";
  const webViewRef = useRef<WebView<{}>>(null);
  const statusRef = useRef<OcriaRuntimeStatus>("idle");
  const requestSeq = useRef(0);
  const bootGeneration = useRef(0);

  const readyWaiters = useRef<Array<{ resolve: () => void; reject: (error: Error) => void }>>([]);
  const pendingRequests = useRef(
    new Map<
      string,
      {
        resolve: (result: OcrParseResult) => void;
        reject: (error: Error) => void;
      }
    >(),
  );

  const [serverBaseUrl, setServerBaseUrl] = useState<string | null>(null);
  const [webViewKey, setWebViewKey] = useState(0);
  const [status, setStatus] = useState<OcriaRuntimeStatus>("idle");
  const [statusMessage, setStatusMessage] = useState("Preparing offline OCR…");

  const updateStatus = useCallback((next: OcriaRuntimeStatus, message?: string) => {
    statusRef.current = next;
    setStatus(next);
    if (message !== undefined) setStatusMessage(message);
  }, []);

  const rejectAllPending = useCallback((error: Error) => {
    for (const waiter of readyWaiters.current.splice(0)) {
      waiter.reject(error);
    }
    for (const [, pending] of pendingRequests.current) {
      pending.reject(error);
    }
    pendingRequests.current.clear();
  }, []);

  const startBoot = useCallback(async () => {
    if (!isNative) return;
    if (!isOcriaLocalServerAvailable()) {
      const error = new Error(
        "Offline OCR native server is unavailable. Rebuild the app to enable timetable parsing.",
      );
      updateStatus("error", error.message);
      rejectAllPending(error);
      return;
    }

    const currentGeneration = ++bootGeneration.current;
    updateStatus("loading", "Starting offline OCR runtime…");

    try {
      const { baseUrl } = await startOcriaLocalServer(OCRIA_WEBVIEW_HTML);
      if (bootGeneration.current !== currentGeneration) return;
      setServerBaseUrl(baseUrl);
      setWebViewKey((value) => value + 1);
    } catch (error) {
      if (bootGeneration.current !== currentGeneration) return;
      const normalized =
        error instanceof Error ? error : new Error("Failed to start offline OCR runtime.");
      updateStatus("error", normalized.message);
      rejectAllPending(normalized);
    }
  }, [isNative, rejectAllPending, updateStatus]);

  useEffect(() => {
    if (!isNative) return;
    // Defer slightly so the initial splash/UI render frame settles before loading WASM.
    const timer = setTimeout(() => {
      void startBoot();
    }, 200);

    return () => {
      clearTimeout(timer);
      bootGeneration.current += 1;
      rejectAllPending(new Error("OCR runtime unmounted."));
      void stopOcriaLocalServer();
    };
  }, [isNative, rejectAllPending, startBoot]);

  const ensureReady = useCallback(() => {
    if (statusRef.current === "ready") {
      return Promise.resolve();
    }

    return new Promise<void>((resolve, reject) => {
      readyWaiters.current.push({ resolve, reject });
      if (statusRef.current === "idle" || statusRef.current === "error") {
        void startBoot();
      }
    });
  }, [startBoot]);

  const handleRuntimeFailure = useCallback(
    (message: string) => {
      const error = new Error(message);
      updateStatus("error", message);
      rejectAllPending(error);
    },
    [rejectAllPending, updateStatus],
  );

  const handleMessage = useCallback(
    (event: WebViewMessageEvent) => {
      let raw: unknown;
      try {
        raw = JSON.parse(event.nativeEvent.data);
      } catch {
        return;
      }

      const parsed = OcriaBridgeMessageSchema.safeParse(raw);
      if (!parsed.success) {
        return;
      }

      const message = parsed.data;
      if (message.type === "status") {
        if (statusRef.current !== "ready") {
          updateStatus("loading", message.message ?? "Preparing offline OCR…");
        }
        return;
      }

      if (message.type === "ready") {
        updateStatus("ready", "");
        for (const waiter of readyWaiters.current.splice(0)) {
          waiter.resolve();
        }
        return;
      }

      if (message.type === "result" && message.requestId) {
        const pending = pendingRequests.current.get(message.requestId);
        if (!pending) return;
        pendingRequests.current.delete(message.requestId);
        pending.resolve({
          text: message.text ?? "",
          textItems: message.textItems ?? [],
        });
        return;
      }

      if (message.type === "error") {
        const errorMessage = message.message || "OCR processing failed.";
        if (message.requestId) {
          const pending = pendingRequests.current.get(message.requestId);
          if (!pending) return;
          pendingRequests.current.delete(message.requestId);
          pending.reject(new Error(errorMessage));
        } else {
          handleRuntimeFailure(errorMessage);
        }
      }
    },
    [handleRuntimeFailure, updateStatus],
  );

  const parseTimetableFile = useCallback(
    async (fileUri: string): Promise<OcrParseResult> => {
      if (!isNative) {
        throw new Error("On-device timetable OCR is only supported on mobile builds.");
      }

      await ensureReady();

      const requestId = `req-${++requestSeq.current}`;
      const fileUrl = await registerOcriaLocalFile(fileUri);

      try {
        return await new Promise<OcrParseResult>((resolve, reject) => {
          pendingRequests.current.set(requestId, { resolve, reject });
          if (!webViewRef.current) {
            pendingRequests.current.delete(requestId);
            reject(new Error("OCR WebView is not mounted."));
            return;
          }
          webViewRef.current.injectJavaScript(
            `window.parseTimetableUrl(${JSON.stringify(requestId)}, ${JSON.stringify(fileUrl)}); true;`,
          );
        });
      } finally {
        void unregisterOcriaLocalFile(fileUrl);
      }
    },
    [ensureReady, isNative],
  );

  const value = useMemo<OcriaContextValue>(
    () => ({
      status,
      statusMessage,
      parseTimetableFile,
    }),
    [parseTimetableFile, status, statusMessage],
  );

  return (
    <OcriaContext.Provider value={value}>
      {children}
      {isNative && serverBaseUrl ? (
        <View pointerEvents="none" style={styles.hiddenHost}>
          <WebView<{}>
            key={webViewKey}
            ref={webViewRef}
            source={{ uri: `${serverBaseUrl}/index.html` }}
            originWhitelist={LOCALHOST_ORIGIN_WHITELIST}
            javaScriptEnabled
            onMessage={handleMessage}
            onError={() => handleRuntimeFailure("Could not load the offline OCR runtime.")}
            onHttpError={() => handleRuntimeFailure("Offline OCR server returned an HTTP error.")}
            onRenderProcessGone={() =>
              handleRuntimeFailure("The offline OCR process restarted. Try uploading again.")
            }
            onContentProcessDidTerminate={() =>
              handleRuntimeFailure("The offline OCR process terminated. Try uploading again.")
            }
          />
        </View>
      ) : null}
    </OcriaContext.Provider>
  );
}

export function useOcria(): OcriaContextValue {
  const context = useContext(OcriaContext);
  if (!context) {
    throw new Error("useOcria must be used inside OcriaProvider.");
  }
  return context;
}

const styles = StyleSheet.create({
  hiddenHost: {
    position: "absolute",
    width: 1,
    height: 1,
    opacity: 0,
    overflow: "hidden",
  },
});
