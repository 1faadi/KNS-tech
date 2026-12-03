// Pure helpers shared by the server action and tests. No Next/Supabase imports here.

export type LeadInput = {
  name: string;
  phone: string;
  quantity: number;
  message: string;
  productId: number | null;
  productName: string;
  sourceUrl: string;
};

export type LeadErrors = Partial<Record<"name" | "phone" | "quantity" | "message", string>>;

const str = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim() : "");

/** "0300-123 4567" -> "03001234567", "+92 (300) 1234567" -> "+923001234567" */
export function normalizePhone(raw: string): string {
  const s = raw.trim();
  const digits = s.replace(/\D/g, "");
  if (s.startsWith("+")) return "+" + digits;
  if (digits.startsWith("00")) return "+" + digits.slice(2);
  return digits;
}

export function parseLead(fd: FormData): { data?: LeadInput; errors?: LeadErrors } {
  const errors: LeadErrors = {};
  const name = str(fd.get("name")).replace(/\s+/g, " ");
  const phone = normalizePhone(str(fd.get("phone")));
  const qtyRaw = str(fd.get("quantity"));
  const quantity = qtyRaw === "" ? 1 : Number(qtyRaw);
  const message = str(fd.get("message"));
  const pid = Number(str(fd.get("productId")));

  if (name.length < 2) errors.name = "Please enter your name.";
  else if (name.length > 80) errors.name = "Name is too long.";
  if (!/^\+?\d{10,15}$/.test(phone)) errors.phone = "Enter a valid phone number, e.g. 0300 1234567.";
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100000)
    errors.quantity = "Quantity must be a whole number between 1 and 100,000.";
  if (message.length > 1000) errors.message = "Message is too long (max 1000 characters).";

  if (Object.keys(errors).length) return { errors };
  return {
    data: {
      name,
      phone,
      quantity,
      message,
      productId: Number.isInteger(pid) && pid > 0 ? pid : null,
      productName: str(fd.get("productName")).slice(0, 200),
      sourceUrl: str(fd.get("sourceUrl")).slice(0, 500),
    },
  };
}

export function buildWhatsAppUrl(number: string, lead: LeadInput, ref?: string): string {
  const lines = [
    lead.productName
      ? `Hi, I'd like the latest price & availability for:\n*${lead.productName}*`
      : "Hi, I'd like a price quote.",
    `Quantity: ${lead.quantity}`,
    `Name: ${lead.name}`,
    `Phone: ${lead.phone}`,
    lead.message && `Note: ${lead.message}`,
    lead.sourceUrl && lead.sourceUrl,
    ref && `Ref: ${ref}`,
  ].filter(Boolean);
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(lines.join("\n"))}`;
}

/** Search words for ILIKE: lowercased, LIKE wildcards stripped, max 5 words. */
export function searchTerms(q: string | undefined): string[] {
  if (!q) return [];
  return q
    .toLowerCase()
    .replace(/[%_\\]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 5)
    .map((w) => singular(w.slice(0, 40)));
}

/** "laptops" -> "laptop", "switches" -> "switch", "batteries" -> "battery"; leaves short words / model codes alone. */
export function singular(w: string): string {
  if (w.length <= 3 || /\d/.test(w)) return w;
  if (/ies$/.test(w)) return w.slice(0, -3) + "y";
  if (/(ch|sh|ss|x)es$/.test(w)) return w.slice(0, -2);
  if (/[^s]s$/.test(w)) return w.slice(0, -1);
  return w;
}

/** Whole-word matcher for a (singular) search term, plurals allowed: "switch" hits "switches", "access" misses "accessories". */
export function wordRe(term: string): RegExp {
  const esc = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const stem = /y$/.test(term) ? `${esc.slice(0, -1)}(?:y|ies)` : `${esc}(?:e?s)?`;
  return new RegExp(`(?<![a-z0-9])${stem}(?![a-z0-9])`);
}

export function parsePage(v: string | string[] | undefined): number {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isInteger(n) && n > 0 && n < 10000 ? n : 1;
}
