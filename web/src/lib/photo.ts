import { api } from "./api";

const MAX = 1280;

export const compress = (file: File) =>
  new Promise<Blob>((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, MAX / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not read photo"))), "image/jpeg", 0.8);
    };
    img.onerror = () => reject(new Error("Could not read photo"));
    img.src = url;
  });

export const uploadPhoto = async (blob: Blob) => {
  const { key, url, fields } = await api<{ key: string; url: string; fields: Record<string, string> }>("/uploads", {
    method: "POST",
    body: JSON.stringify({ contentType: "image/jpeg" }),
  });
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => form.append(k, v));
  form.append("file", blob);
  const res = await fetch(url, { method: "POST", body: form });
  if (!res.ok) throw new Error("Photo upload failed");
  return key;
};
