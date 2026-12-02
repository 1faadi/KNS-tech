// Single place for branding/contact. Env vars override the defaults (from the business card).
export const site = {
  name: process.env.NEXT_PUBLIC_SITE_NAME ?? "KNS Technologies",
  company: "Kethwaal & Sons",
  slogan: "Smart IT & Seamless Procurement",
  // SEO line used in the default <title>
  tagline: "Computers, networking & IT equipment supplier in Pakistan",
  description:
    "KNS Technologies (Kethwaal & Sons): laptops, desktops, networking, printers, CCTV and IT accessories for businesses across Pakistan. Get the latest price and bulk discounts on WhatsApp.",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  // International format, digits only
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "923271488331",
  phone: process.env.NEXT_PUBLIC_PHONE ?? "0327-1488331",
  phone2: process.env.NEXT_PUBLIC_PHONE_2 ?? "0336-5488431",
  email: process.env.NEXT_PUBLIC_EMAIL ?? "rajasohaibjaved94@gmail.com",
  address:
    process.env.NEXT_PUBLIC_ADDRESS ??
    "Office # 5 (Ground Floor), Plot # 3, Raja Arshad Arcade, Block D, Pak PWD, Lohi Bher, Islamabad",
  city: "Islamabad",
  pageSize: 24,
} as const;
