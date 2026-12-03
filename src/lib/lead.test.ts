import { describe, expect, it } from "vitest";
import { buildWhatsAppUrl, normalizePhone, parseLead, parsePage, searchTerms, singular, wordRe } from "./lead";

const fd = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};
const valid = { name: "Ali Khan", phone: "0300 1234567", quantity: "10", message: "", productId: "3", productName: "Dell Latitude 5440", sourceUrl: "/products/dell-latitude-5440" };

describe("normalizePhone", () => {
  it.each([
    ["0300-123 4567", "03001234567"],
    ["+92 (300) 1234567", "+923001234567"],
    ["0092 300 1234567", "+923001234567"],
    ["  923001234567 ", "923001234567"],
  ])("%s -> %s", (raw, out) => expect(normalizePhone(raw)).toBe(out));
});

describe("parseLead", () => {
  it("accepts a valid lead and normalises fields", () => {
    const { data, errors } = parseLead(fd({ ...valid, name: "  Ali   Khan " }));
    expect(errors).toBeUndefined();
    expect(data).toMatchObject({ name: "Ali Khan", phone: "03001234567", quantity: 10, productId: 3 });
  });
  it("defaults quantity to 1 when blank", () => {
    expect(parseLead(fd({ ...valid, quantity: "" })).data?.quantity).toBe(1);
  });
  it.each([
    [{ name: "" }, "name"],
    [{ name: "A" }, "name"],
    [{ name: "x".repeat(81) }, "name"],
    [{ phone: "" }, "phone"],
    [{ phone: "12345" }, "phone"],
    [{ phone: "abcdefghijkl" }, "phone"],
    [{ phone: "+1234567890123456" }, "phone"],
    [{ quantity: "0" }, "quantity"],
    [{ quantity: "-3" }, "quantity"],
    [{ quantity: "2.5" }, "quantity"],
    [{ quantity: "abc" }, "quantity"],
    [{ quantity: "100001" }, "quantity"],
    [{ message: "x".repeat(1001) }, "message"],
  ])("rejects %o", (patch, field) => {
    const { data, errors } = parseLead(fd({ ...valid, ...patch }));
    expect(data).toBeUndefined();
    expect(errors).toHaveProperty(field);
  });
  it("ignores bogus productId and truncates productName", () => {
    const { data } = parseLead(fd({ ...valid, productId: "1; drop table", productName: "p".repeat(500) }));
    expect(data?.productId).toBeNull();
    expect(data?.productName).toHaveLength(200);
  });
  it("handles missing fields entirely", () => {
    expect(parseLead(new FormData()).errors).toMatchObject({ name: expect.any(String), phone: expect.any(String) });
  });
});

describe("buildWhatsAppUrl", () => {
  it("builds a wa.me link with encoded, complete message", () => {
    const { data } = parseLead(fd({ ...valid, message: "Deliver to Karachi & invoice?" }));
    const url = new URL(buildWhatsAppUrl("+92 300-0000000", data!, "AB12CD34"));
    expect(url.origin + url.pathname).toBe("https://wa.me/923000000000");
    const text = url.searchParams.get("text")!;
    for (const s of ["Dell Latitude 5440", "Quantity: 10", "Name: Ali Khan", "Phone: 03001234567", "Deliver to Karachi & invoice?", "Ref: AB12CD34"])
      expect(text).toContain(s);
  });
  it("general enquiry without product or ref", () => {
    const { data } = parseLead(fd({ ...valid, productName: "", productId: "" }));
    const text = new URL(buildWhatsAppUrl("923000000000", data!)).searchParams.get("text")!;
    expect(text).toContain("price quote");
    expect(text).not.toContain("Ref:");
  });
});

describe("searchTerms", () => {
  it("splits, lowercases and strips LIKE wildcards", () => {
    expect(searchTerms("  Dell  5440% _x ")).toEqual(["dell", "5440", "x"]);
  });
  it("caps word count and length", () => {
    expect(searchTerms("a b c d e f g")).toHaveLength(5);
    expect(searchTerms("z".repeat(100))[0]).toHaveLength(40);
  });
  it("empty", () => {
    expect(searchTerms(undefined)).toEqual([]);
    expect(searchTerms("   ")).toEqual([]);
  });
});

describe("parsePage", () => {
  it.each([[undefined, 1], ["2", 2], ["0", 1], ["-1", 1], ["abc", 1], ["1.5", 1], ["99999", 1], [["3", "4"], 3]])(
    "%o -> %i",
    (v, n) => expect(parsePage(v as string)).toBe(n),
  );
});

describe("singular", () => {
  it.each([
    ["laptops", "laptop"],
    ["switches", "switch"],
    ["batteries", "battery"],
    ["printers", "printer"],
    ["boss", "boss"],
    ["hp", "hp"],
    ["5440s", "5440s"],
  ])("%s -> %s", (a, b) => expect(singular(a)).toBe(b));
  it("applies to search terms", () => expect(searchTerms("HP Laptops")).toEqual(["hp", "laptop"]));
});

describe("wordRe", () => {
  it.each([
    ["switch", "networking switches", true],
    ["laptop", "dell laptops", true],
    ["battery", "ups batteries", true],
    ["access", "dell accessories", false],
    ["hp", "hpe server", false],
    ["c1000-24t", "cisco c1000-24t-4g", true],
    ["tl-sg108", "tl-sg1080", false],
  ])("%s in %s -> %s", (t, s, hit) => expect(wordRe(t).test(s)).toBe(hit));
});
