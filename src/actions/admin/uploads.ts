"use server";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { ok, fail, type ActionResult } from "@/lib/action-result";
import { getAdminOrNull } from "@/lib/auth/session";

const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;

// File type comes from the file's magic bytes, never from the client-supplied name or MIME type.
function detectImageType(bytes: Uint8Array): "jpg" | "png" | "webp" | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  const isRiff = bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46;
  const isWebp = bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
  if (isRiff && isWebp) return "webp";
  return null;
}

export async function uploadProductImage(formData: FormData): Promise<ActionResult<{ url: string }>> {
  const admin = await getAdminOrNull();
  if (!admin) return fail("You are not authorised to do this.");

  // Vercel's filesystem is read-only, so the live site cannot store uploads yet. Admins paste a photo link instead.
  if (process.env.VERCEL) {
    return fail("Photo upload is not available on the live site yet. Paste a photo link (https://) instead.");
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return fail("Choose an image to upload.");
  if (file.size > MAX_UPLOAD_BYTES) return fail("Images must be 3 MB or smaller.");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectImageType(bytes);
  if (!type) return fail("Upload a JPG, PNG or WebP image.");

  const directory = path.join(process.cwd(), "public", "uploads");
  const fileName = `${randomUUID()}.${type}`;
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, fileName), bytes);

  return ok({ url: `/uploads/${fileName}` });
}
