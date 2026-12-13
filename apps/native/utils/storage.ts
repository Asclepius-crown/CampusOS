import { File, Paths } from "expo-file-system";
import { Platform } from "react-native";

const writeQueues = new Map<string, Promise<void>>();
const trackedUserKeys = new Set<string>();

function safeSegment(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, "_") || "default";
}

export function buildScopedStorageKey(baseKey: string, ownerKey?: string): string {
  if (!ownerKey) return baseKey;
  const scoped = `${baseKey}.${safeSegment(ownerKey)}`;
  trackedUserKeys.add(scoped);
  return scoped;
}

export function buildScopedFilename(baseName: string, ownerKey?: string): string {
  if (!ownerKey) return baseName;
  const dotIdx = baseName.lastIndexOf(".");
  const safeOwner = safeSegment(ownerKey);
  if (dotIdx === -1) return `${baseName}-${safeOwner}`;
  return `${baseName.slice(0, dotIdx)}-${safeOwner}${baseName.slice(dotIdx)}`;
}

function enqueueWrite(key: string, task: () => Promise<void>): Promise<void> {
  const previous = writeQueues.get(key) ?? Promise.resolve();
  const next = previous.catch(() => {}).then(task);
  writeQueues.set(key, next);
  return next.finally(() => {
    if (writeQueues.get(key) === next) {
      writeQueues.delete(key);
    }
  });
}

export async function readStoredText(options: {
  fileName: string;
  webKey: string;
  ownerKey?: string;
}): Promise<string | null> {
  const scopedWebKey = buildScopedStorageKey(options.webKey, options.ownerKey);
  const scopedFileName = buildScopedFilename(options.fileName, options.ownerKey);

  try {
    if (Platform.OS === "web") {
      if (typeof localStorage === "undefined") return null;
      return localStorage.getItem(scopedWebKey);
    }
    const file = new File(Paths.document, scopedFileName);
    if (!file.exists) return null;
    return await file.text();
  } catch {
    return null;
  }
}

export function writeStoredText(options: {
  fileName: string;
  webKey: string;
  ownerKey?: string;
  value: string;
}): Promise<void> {
  const scopedWebKey = buildScopedStorageKey(options.webKey, options.ownerKey);
  const scopedFileName = buildScopedFilename(options.fileName, options.ownerKey);
  const queueKey = Platform.OS === "web" ? scopedWebKey : scopedFileName;

  return enqueueWrite(queueKey, async () => {
    try {
      if (Platform.OS === "web") {
        if (typeof localStorage !== "undefined") {
          localStorage.setItem(scopedWebKey, options.value);
        }
        return;
      }
      const file = new File(Paths.document, scopedFileName);
      file.create({ intermediates: true, overwrite: true });
      await file.write(options.value);
    } catch {
      // Ignore persistence write errors so offline usage remains uninterrupted.
    }
  });
}

export async function readStoredJson<T>(
  options: {
    fileName: string;
    webKey: string;
    ownerKey?: string;
  },
  parse: (raw: unknown) => T | null,
): Promise<T | null> {
  const text = await readStoredText(options);
  if (!text) return null;
  try {
    return parse(JSON.parse(text));
  } catch {
    return null;
  }
}

export function writeStoredJson(options: {
  fileName: string;
  webKey: string;
  ownerKey?: string;
  value: unknown;
}): Promise<void> {
  return writeStoredText({
    fileName: options.fileName,
    webKey: options.webKey,
    ownerKey: options.ownerKey,
    value: JSON.stringify(options.value),
  });
}

export async function clearUserScopedStorage(
  ownerKey: string,
  entries: readonly { fileName: string; webKey: string }[],
): Promise<void> {
  if (!ownerKey) return;
  await Promise.all(
    entries.map(async ({ fileName, webKey }) => {
      const scopedWebKey = buildScopedStorageKey(webKey, ownerKey);
      const scopedFileName = buildScopedFilename(fileName, ownerKey);
      try {
        if (Platform.OS === "web") {
          if (typeof localStorage !== "undefined") {
            localStorage.removeItem(scopedWebKey);
          }
          return;
        }
        const file = new File(Paths.document, scopedFileName);
        if (file.exists) {
          file.delete();
        }
      } catch {
        // Ignore cleanup errors on sign-out.
      }
    }),
  );
}
