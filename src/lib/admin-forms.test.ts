import { describe, expect, it } from "vitest";
import {
  parseBrand,
  parseCategory,
  parseLeadUpdate,
  parsePassword,
  parseProduct,
  safeFilterTerm,
  safeNext,
  slugify,
  toCsv,
} from "./admin-forms";

const fd = (o: Record<string, string | string[]>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) for (const x of [v].flat()) f.append(k, x);
  return f;
};

describe("slugify", () => {
  it.each([
    ["Dell Latitude 5440", "dell-latitude-5440"],
    ['  HP 24" Monitor (FHD) ', "hp-24-monitor-fhd"],
    ["Café — Über", "cafe-uber"],
    ["---", ""],
    ["x".repeat(120), "x".repeat(80)],
  ])("%s", (a, b) => expect(slugify(a)).toBe(b));
});

describe("parseProduct", () => {
  const base = { name: "Dell Latitude 5440", category_id: "1", in_stock: "on", is_active: "on" };

  it("auto-slugs, zips specs, dedupes images, reads checkboxes", () => {
    const r = parseProduct(
      fd({
        ...base,
        brand_id: "",
        specKey: ["RAM", "", "CPU"],
        specValue: ["16GB", "ignored", "i5"],
        images: ["https://res.cloudinary.com/a.jpg", "https://res.cloudinary.com/a.jpg", ""],
      }),
    );
    expect(r.errors).toBeUndefined();
    expect(r.data).toMatchObject({
      slug: "dell-latitude-5440",
      brand_id: null,
      sku: null,
      specs: { RAM: "16GB", CPU: "i5" },
      images: ["https://res.cloudinary.com/a.jpg"],
      in_stock: true,
      featured: false,
      is_active: true,
    });
  });

  it.each([
    [{ name: "" }, "name"],
    [{ category_id: "" }, "category_id"],
    [{ category_id: "abc" }, "category_id"],
    [{ slug: "Bad Slug!" }, "slug"],
    [{ slug: "a--b" }, "slug"],
    [{ images: "javascript:alert(1)" }, "images"],
    [{ images: "not a url" }, "images"],
    [{ short_description: "x".repeat(301) }, "short_description"],
  ])("rejects %o", (patch, field) => {
    expect(parseProduct(fd({ ...base, ...patch })).errors).toHaveProperty(field);
  });

  it("rejects too many images", () => {
    const images = Array.from({ length: 13 }, (_, i) => `https://x.test/${i}.jpg`);
    expect(parseProduct(fd({ ...base, images })).errors).toHaveProperty("images");
  });

  it("explicit slug is lowercased", () => {
    expect(parseProduct(fd({ ...base, slug: "My-Slug" })).data?.slug).toBe("my-slug");
  });
});

describe("parseCategory / parseBrand", () => {
  it("category defaults", () => {
    expect(parseCategory(fd({ name: "Networking" })).data).toEqual({
      name: "Networking",
      slug: "networking",
      description: null,
      intro: null,
      sort_order: 0,
    });
  });
  it("category bad sort order", () => {
    expect(parseCategory(fd({ name: "Net", sort_order: "1.5" })).errors).toHaveProperty("sort_order");
  });
  it("brand", () => {
    expect(parseBrand(fd({ name: "TP-Link" })).data).toEqual({ name: "TP-Link", slug: "tp-link", logo_url: null });
    const logo_url = "https://abc.supabase.co/storage/v1/object/public/product-images/brands/1b2c-600x150.png";
    expect(parseBrand(fd({ name: "TP-Link", logo_url })).data?.logo_url).toBe(logo_url);
    for (const bad of ["https://evil.test/x.png", "javascript:alert(1)", logo_url.replace(".png", ".svg"), logo_url + "?x"])
      expect(parseBrand(fd({ name: "TP-Link", logo_url: bad })).errors).toHaveProperty("logo_url");
    expect(parseBrand(fd({ name: "" })).errors).toHaveProperty("name");
  });
});

describe("parseLeadUpdate", () => {
  it("valid", () => expect(parseLeadUpdate(fd({ status: "won", notes: " paid " })).data).toEqual({ status: "won", notes: "paid" }));
  it("invalid status", () => expect(parseLeadUpdate(fd({ status: "deleted" })).errors).toHaveProperty("status"));
});

describe("parsePassword", () => {
  it.each([
    [{ password: "short", confirm: "short" }, "password"],
    [{ password: "longenough1", confirm: "different1" }, "confirm"],
  ])("rejects %o", (o, k) => expect(parsePassword(fd(o)).errors).toHaveProperty(k));
  it("accepts", () => expect(parsePassword(fd({ password: "longenough1", confirm: "longenough1" })).data).toBe("longenough1"));
});

describe("safeFilterTerm", () => {
  it("strips PostgREST delimiters", () => {
    expect(safeFilterTerm("ali,phone.eq.1)(*")).toBe("ali phone eq 1");
    expect(safeFilterTerm("+92 300")).toBe("+92 300");
    expect(safeFilterTerm(undefined)).toBe("");
  });
});

describe("toCsv", () => {
  it("quotes and guards formulas but keeps phone numbers", () => {
    const csv = toCsv(
      [{ a: 'say "hi", ok', b: "=HYPERLINK(1)", c: "+923001234567", d: "-cmd", e: null }],
      ["a", "b", "c", "d", "e"],
    );
    expect(csv).toBe('a,b,c,d,e\r\n"say ""hi"", ok",\'=HYPERLINK(1),+923001234567,\'-cmd,\r\n');
  });
});

describe("safeNext", () => {
  it.each([
    ["/admin/leads", "/admin/leads"],
    ["/admin", "/admin"],
    ["/admin?x=1", "/admin?x=1"],
    ["https://evil.test", "/admin"],
    ["//evil.test/admin", "/admin"],
    ["/administrator", "/admin"],
    [null, "/admin"],
  ])("%s", (a, b) => expect(safeNext(a)).toBe(b));
});
