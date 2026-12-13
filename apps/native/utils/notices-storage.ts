import { Directory, File, Paths } from "expo-file-system";
import { Linking, Platform, Share } from "react-native";

import { normalizeSafeHttpUrl } from "./safe-url";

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

const CACHE_FILE = new File(Paths.document, "notices-cache.json");
const SAVED_FILE = new File(Paths.document, "notices-saved.json");
const WEB_CACHE_KEY = "campusos.notices.cache";
const WEB_SAVED_KEY = "campusos.notices.saved";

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

export async function readNoticesCache(): Promise<NoticesCache | null> {
  try {
    let raw: string | null = null;
    if (Platform.OS === "web") {
      if (typeof localStorage === "undefined") return null;
      raw = localStorage.getItem(WEB_CACHE_KEY);
    } else {
      if (!CACHE_FILE.exists) return null;
      raw = await CACHE_FILE.text();
    }
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const obj = parsed as Record<string, unknown>;
    return {
      university: Array.isArray(obj.university) ? obj.university.filter(isNoticeItem) : [],
      college: Array.isArray(obj.college) ? obj.college.filter(isNoticeItem) : [],
      updatedAt:
        typeof obj.updatedAt === "number" && Number.isFinite(obj.updatedAt) ? obj.updatedAt : 0,
    };
  } catch {
    return null;
  }
}

export async function writeNoticesCache(cache: NoticesCache): Promise<void> {
  try {
    const serialized = JSON.stringify(cache);
    if (Platform.OS === "web") {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(WEB_CACHE_KEY, serialized);
      }
      return;
    }
    CACHE_FILE.create({ intermediates: true, overwrite: true });
    CACHE_FILE.write(serialized);
  } catch {
    // Ignore cache write failures
  }
}

export async function readSavedNoticeIds(): Promise<string[]> {
  try {
    let raw: string | null = null;
    if (Platform.OS === "web") {
      if (typeof localStorage === "undefined") return [];
      raw = localStorage.getItem(WEB_SAVED_KEY);
    } else {
      if (!SAVED_FILE.exists) return [];
      raw = await SAVED_FILE.text();
    }
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export async function writeSavedNoticeIds(ids: string[]): Promise<void> {
  try {
    const serialized = JSON.stringify(ids);
    if (Platform.OS === "web") {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(WEB_SAVED_KEY, serialized);
      }
      return;
    }
    SAVED_FILE.create({ intermediates: true, overwrite: true });
    SAVED_FILE.write(serialized);
  } catch {
    // Ignore saved-list write failures
  }
}

function hashUrl(url: string): string {
  let hash = 2166136261;
  for (let i = 0; i < url.length; i++) {
    hash ^= url.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

export async function downloadNoticePdfFile(url: string): Promise<File> {
  const safeUrl = normalizeSafeHttpUrl(url);
  if (!safeUrl) {
    throw new Error("Invalid PDF URL.");
  }
  const dest = new File(Paths.cache, `notice-${hashUrl(safeUrl)}.pdf`);
  if (!dest.exists || dest.size === 0) {
    await File.downloadFileAsync(safeUrl, dest, { idempotent: true });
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

  if (Platform.OS === "ios") {
    const namedFile = new File(Paths.cache, buildSafePdfFilename(title));
    await cachedFile.copy(namedFile, { overwrite: true });
    const result = await Share.share({
      url: namedFile.uri,
      title: buildSafePdfFilename(title),
    });
    return result.action === Share.dismissedAction ? "cancelled" : "shared";
  }

  try {
    const dir = await Directory.pickDirectoryAsync();
    const namedFile = new File(Paths.cache, buildSafePdfFilename(title));
    await cachedFile.copy(namedFile, { overwrite: true });
    await namedFile.copy(dir);
    return "saved";
  } catch (error) {
    const message = error instanceof Error ? error.message.toLowerCase() : "";
    if (message.includes("cancel") || message.includes("dismiss")) {
      return "cancelled";
    }
    throw error;
  }
}
