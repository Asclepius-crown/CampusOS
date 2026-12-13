import { Directory, File, Paths } from "expo-file-system";
import { Platform, Share } from "react-native";

export async function exportPdfToDevice(options: {
  filename: string;
  mimeType?: string;
  sourceFile?: File;
  bytes?: Uint8Array;
}): Promise<"saved" | "shared" | "cancelled"> {
  const { filename, mimeType = "application/pdf", sourceFile, bytes } = options;

  let workingFile = sourceFile;
  if (!workingFile) {
    if (!bytes) {
      throw new Error("No PDF file or bytes provided.");
    }
    workingFile = new File(Paths.cache, filename);
    workingFile.create({ intermediates: true, overwrite: true });
    await workingFile.write(bytes);
  }

  if (Platform.OS === "ios") {
    const namedFile = workingFile.name === filename ? workingFile : new File(Paths.cache, filename);
    if (namedFile !== workingFile) {
      await workingFile.copy(namedFile, { overwrite: true });
    }
    const res = await Share.share({
      url: namedFile.uri,
      title: filename,
    });
    return res.action === Share.dismissedAction ? "cancelled" : "shared";
  }

  try {
    const dir = await Directory.pickDirectoryAsync();
    const namedFile = workingFile.name === filename ? workingFile : new File(Paths.cache, filename);
    if (namedFile !== workingFile) {
      await workingFile.copy(namedFile, { overwrite: true });
    }
    try {
      await namedFile.copy(dir, { overwrite: true });
    } catch {
      const destFile = dir.createFile(filename, mimeType);
      const fileBytes = bytes ?? (await namedFile.bytes());
      await destFile.write(fileBytes);
    }
    return "saved";
  } catch (error) {
    const message = error instanceof Error ? error.message.toLowerCase() : "";
    if (message.includes("cancel") || message.includes("dismiss")) {
      return "cancelled";
    }
    throw error;
  }
}
