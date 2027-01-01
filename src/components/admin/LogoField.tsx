"use client";

import { useState } from "react";
import { Loader2, Trash2, Upload } from "lucide-react";
import { logoBounds } from "@/lib/logo-image";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { FieldError } from "./forms";

const TYPES = ["image/svg+xml", "image/png", "image/jpeg", "image/webp", "image/avif"];
const MAX_BYTES = 5 * 1024 * 1024;

class LogoError extends Error {}

/**
 * Any logo file -> PNG without its empty margins, at most 800x400.
 * SVGs are drawn rather than stored: a raw SVG can carry scripts, and the storage bucket refuses them.
 */
async function toLogoPng(file: File) {
  const src = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = src;
    await img.decode().catch(() => { throw new LogoError("That file can't be read as an image."); });
    const svg = file.type === "image/svg+xml";
    const nw = img.naturalWidth || 300;
    const nh = img.naturalHeight || 150;
    const scale = svg ? 1600 / Math.max(nw, nh) : Math.min(1, 1600 / Math.max(nw, nh));
    const draw = (w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) => {
      const cv = document.createElement("canvas");
      cv.width = Math.max(1, Math.round(w));
      cv.height = Math.max(1, Math.round(h));
      const c = cv.getContext("2d", { willReadFrequently: true })!;
      c.imageSmoothingQuality = "high";
      paint(c);
      return cv;
    };
    const full = draw(nw * scale, nh * scale, (c) => c.drawImage(img, 0, 0, c.canvas.width, c.canvas.height));
    const box = logoBounds(full.getContext("2d")!.getImageData(0, 0, full.width, full.height).data, full.width, full.height);
    if (box === "invisible") throw new LogoError("This logo is white, so it won't show on the site's white cards. Use the coloured or dark version.");
    const s = Math.min(1, 800 / box.w, 400 / box.h);
    const out = draw(box.w * s, box.h * s, (c) => c.drawImage(full, box.x, box.y, box.w, box.h, 0, 0, c.canvas.width, c.canvas.height));
    const blob = await new Promise<Blob | null>((ok) => out.toBlob(ok, "image/png"));
    if (!blob) throw new LogoError("That image couldn't be processed. Try a PNG.");
    return { blob, width: out.width, height: out.height };
  } finally {
    URL.revokeObjectURL(src);
  }
}

/** Logo picker for the brand form. `builtIn` = logo shipped with the site, used while none is uploaded. */
export function LogoField({ initial, builtIn, onBusy }: { initial: string | null; builtIn?: string; onBusy: (busy: boolean) => void }) {
  const [url, setUrl] = useState(initial ?? "");
  const [busy, setBusyState] = useState(false);
  const [err, setErr] = useState("");
  const shown = url || builtIn;
  const setBusy = (b: boolean) => { setBusyState(b); onBusy(b); };

  async function upload(f: File | undefined) {
    if (!f) return;
    setErr("");
    if (!TYPES.includes(f.type)) return setErr("Use SVG, PNG, JPG, WebP or AVIF.");
    if (f.size > MAX_BYTES) return setErr("Max 5 MB.");
    setBusy(true);
    try {
      const { blob, width, height } = await toLogoPng(f);
      const bucket = supabaseBrowser().storage.from("product-images");
      // size in the name lets the site lay the logo out without loading it first
      const path = `brands/${crypto.randomUUID()}-${width}x${height}.png`;
      const { error } = await bucket.upload(path, blob, { contentType: "image/png", cacheControl: "31536000" });
      if (error) throw new LogoError(error.message);
      setUrl(bucket.getPublicUrl(path).data.publicUrl);
    } catch (e) {
      setErr(e instanceof LogoError ? e.message : "Upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium text-slate-700">Logo</legend>
      <input type="hidden" name="logo_url" value={url} />
      <div className="flex items-center gap-4">
        <div className="grid h-24 w-40 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white p-4">
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element -- admin preview
            <img src={shown} alt="Logo preview" className="max-h-full max-w-full object-contain" />
          ) : (
            <span className="text-center text-xs text-slate-600">No logo: the name is shown</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <label className={`btn-outline h-10 cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-600 ${busy ? "pointer-events-none opacity-60" : ""}`}>
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Upload className="size-4" aria-hidden />}
            {busy ? "Uploading…" : shown ? "Replace" : "Upload"}
            <input type="file" accept={TYPES.join(",")} disabled={busy} className="sr-only" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} aria-label="Upload logo" />
          </label>
          {url && (
            <button type="button" disabled={busy} onClick={() => { setUrl(""); setErr(""); }} className="btn-outline h-10" aria-label={builtIn ? "Use original logo" : "Remove logo"}>
              <Trash2 className="size-4" aria-hidden /> {builtIn ? "Use original" : "Remove"}
            </button>
          )}
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-600">SVG, PNG, JPG, WebP or AVIF, max 5 MB. Empty margins are trimmed for you.</p>
      {err && <p role="alert" className="mt-1 text-sm text-red-600">{err}</p>}
      <FieldError name="logo_url" />
    </fieldset>
  );
}
