import "server-only";
import { createHash, randomUUID } from "node:crypto";

export const cloudinaryConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET,
);

/**
 * Signed upload of a remote image URL (Cloudinary fetches it). Fails for anything that
 * isn't a real image, so pasted page links / broken URLs never reach the catalogue.
 */
export async function uploadRemoteImage(url: string, folder = "kns/products"): Promise<{ url?: string; error?: string }> {
  if (!cloudinaryConfigured) return { error: "Image import is not configured (Cloudinary keys missing)." };
  const params: Record<string, string | number> = {
    folder,
    public_id: randomUUID(),
    timestamp: Math.floor(Date.now() / 1000),
    transformation: "c_limit,w_1600,h_1600",
  };
  const toSign = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  const signature = createHash("sha1").update(toSign + process.env.CLOUDINARY_API_SECRET).digest("hex");
  const form = new FormData();
  for (const [k, v] of Object.entries(params)) form.set(k, String(v));
  form.set("file", url);
  form.set("api_key", process.env.CLOUDINARY_API_KEY!);
  form.set("signature", signature);
  try {
    const res = await fetch(`https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload`, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(30_000),
    });
    const j = (await res.json().catch(() => ({}))) as { secure_url?: string; error?: { message?: string } };
    if (res.ok && j.secure_url) return { url: j.secure_url };
    const msg = j.error?.message ?? "";
    if (/invalid image|resource not found|file size|unsupported/i.test(msg) || res.status === 400)
      return { error: "That link isn't a direct image. Right-click the picture and use “Copy image address”." };
    return { error: "Couldn't import that image. Try again or upload the file instead." };
  } catch {
    return { error: "Couldn't reach that image (timed out)." };
  }
}
