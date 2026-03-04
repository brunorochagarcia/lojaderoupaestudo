import { unlink } from "fs/promises";
import path from "path";

export async function deleteImage(publicId: string) {
  // publicId format: "uploads/<filename>"
  const filePath = path.join(process.cwd(), "public", publicId);
  try {
    await unlink(filePath);
  } catch {
    // File may not exist (already deleted or never saved locally) — ignore
  }
}
