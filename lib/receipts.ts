"use client";

import { createClient } from "@/lib/supabase/client";

export const RECEIPT_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const RECEIPT_MAX_BYTES = 5 * 1024 * 1024;
const MAX_SIDE = 1600;

export function receiptFileError(file: File) {
  if (!RECEIPT_TYPES.includes(file.type)) return "Foto struk harus JPG, PNG, atau WebP";
  if (file.size > RECEIPT_MAX_BYTES) return "Foto struk maksimal 5 MB";
  return null;
}

/** Perkecil (sisi terpanjang ≤ 1600px) menjadi WebP, atau JPEG bila browser tidak bisa membuat WebP. */
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas tidak tersedia");
  context.fillStyle = "#fff"; // PNG transparan tidak menjadi hitam saat jadi JPEG
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const toBlob = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.8));
  let blob = await toBlob("image/webp");
  if (blob?.type !== "image/webp") blob = await toBlob("image/jpeg");
  if (!blob) throw new Error("gagal mengompres foto");
  return blob;
}

/** Unggah struk ke bucket privat; mengembalikan path `{family_id}/{nama}`. */
export async function uploadReceipt(familyId: string, file: File) {
  const blob = await compress(file);
  // randomUUID hanya ada di konteks aman (HTTPS/localhost).
  const name = globalThis.crypto.randomUUID?.() ?? `${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
  const path = `${familyId}/${name}.${blob.type === "image/webp" ? "webp" : "jpg"}`;
  const { error } = await createClient().storage.from("receipts").upload(path, blob, { contentType: blob.type });
  if (error) throw error;
  return path;
}

export async function removeReceipt(path: string) {
  await createClient().storage.from("receipts").remove([path]);
}
