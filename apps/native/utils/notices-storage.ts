import { File, Paths } from "expo-file-system";
import { Linking, Platform } from "react-native";

import { exportPdfToDevice } from "./file-export";
import { normalizeSafeHttpUrl } from "./safe-url";
import { readStoredJson, writeStoredJson } from "./storage";

export type NoticeBoard = "university" | "college";

export type NoticeCategoryStyle = {
  bg: string;
  text: string;
};

export type NoticeItem = {
  id: string;
  board: NoticeBoard;
  category: string;
  categoryStyle: NoticeCategoryStyle;
  date: string;
  title: string;
  summary: string;
  issuer: string;
  referenceNo: string;
  url: string;
};

export type NoticesCache = {
  university: NoticeItem[];
  college: NoticeItem[];
  updatedAt: number;
};

const CACHE_STORAGE = {
  fileName: "notices-cache.json",
  webKey: "campusos.notices.cache",
} as const;

const SAVED_STORAGE = {
  fileName: "notices-saved.json",
  webKey: "campusos.notices.saved",
} as const;

function isNoticeItem(value: unknown): value is NoticeItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  const categoryStyle = item.categoryStyle as Record<string, unknown> | undefined;
  return (
    typeof item.id === "string" &&
    (item.board === "university" || item.board === "college") &&
    typeof item.category === "string" &&
    !!categoryStyle &&
    typeof categoryStyle.bg === "string" &&
    typeof categoryStyle.text === "string" &&
    typeof item.date === "string" &&
    typeof item.title === "string" &&
    typeof item.summary === "string" &&
    typeof item.issuer === "string" &&
    typeof item.referenceNo === "string" &&
    typeof item.url === "string"
  );
}

export function readNoticesCache(): Promise<NoticesCache | null> {
  return readStoredJson(CACHE_STORAGE, (parsed) => {
    if (!parsed || typeof parsed !== "object") return null;
    const obj = parsed as Record<string, unknown>;
    return {
      university: Array.isArray(obj.university) ? obj.university.filter(isNoticeItem) : [],
      college: Array.isArray(obj.college) ? obj.college.filter(isNoticeItem) : [],
      updatedAt:
        typeof obj.updatedAt === "number" && Number.isFinite(obj.updatedAt) ? obj.updatedAt : 0,
    };
  });
}

export function writeNoticesCache(cache: NoticesCache): Promise<void> {
  return writeStoredJson({
    ...CACHE_STORAGE,
    value: cache,
  });
}

export async function readSavedNoticeIds(ownerKey?: string): Promise<string[]> {
  return (
    (await readStoredJson({ ...SAVED_STORAGE, ownerKey }, (parsed) =>
      Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : null,
    )) ?? []
  );
}

export function writeSavedNoticeIds(ids: string[], ownerKey?: string): Promise<void> {
  return writeStoredJson({
    ...SAVED_STORAGE,
    ownerKey,
    value: ids,
  });
}

function hashUrl(url: string): string {
  let hash = 2166136261;
  for (let i = 0; i < url.length; i++) {
    hash ^= url.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

async function hasPdfMagicHeader(file: File): Promise<boolean> {
  try {
    const bytes = await file.bytes();
    if (bytes.length < 5) return false;
    return (
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46 &&
      bytes[4] === 0x2d
    );
  } catch {
    return false;
  }
}

export async function downloadNoticePdfFile(url: string): Promise<File> {
  const safeUrl = normalizeSafeHttpUrl(url);
  if (!safeUrl) {
    throw new Error("Invalid PDF URL.");
  }
  const dest = new File(Paths.cache, `notice-${hashUrl(safeUrl)}.pdf`);
  if (dest.exists && dest.size > 0 && (await hasPdfMagicHeader(dest))) {
    return dest;
  }
  if (dest.exists) {
    dest.delete();
  }
  await File.downloadFileAsync(safeUrl, dest, { idempotent: true });
  if (!(await hasPdfMagicHeader(dest))) {
    if (dest.exists) dest.delete();
    throw new Error("Downloaded file is not a valid PDF.");
  }
  return dest;
}

export async function downloadNoticePdfBase64(url: string): Promise<string> {
  const dest = await downloadNoticePdfFile(url);
  return dest.base64();
}

function buildSafePdfFilename(title: string): string {
  const slug = title
    .replace(/[^a-zA-Z0-9\s-_]/g, "")
    .trim()
    .replace(/\s+/g, "_")
    .slice(0, 60);
  return `${slug || "CampusOS_Notice"}.pdf`;
}

export async function saveNoticePdfToDevice(
  url: string,
  title: string,
): Promise<"saved" | "shared" | "cancelled"> {
  const safeUrl = normalizeSafeHttpUrl(url);
  if (!safeUrl) {
    throw new Error("Invalid PDF URL.");
  }
  if (Platform.OS === "web") {
    await Linking.openURL(safeUrl);
    return "saved";
  }

  const cachedFile = await downloadNoticePdfFile(safeUrl);
  return exportPdfToDevice({
    filename: buildSafePdfFilename(title),
    sourceFile: cachedFile,
  });
}
