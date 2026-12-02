// Demo catalog used when Supabase env vars are not set (local dev, CI, e2e tests).
import type { Brand, Category, Product } from "./types";

export const sampleCategories: Category[] = [
  { slug: "laptops", name: "Laptops", description: "Business and consumer laptops from Dell, HP, Lenovo and Apple.", intro: "Buy business laptops in Pakistan for offices, schools and enterprises. We supply Dell Latitude, HP ProBook/EliteBook and Lenovo ThinkPad with warranty, in single units or bulk.", image_url: null },
  { slug: "desktops", name: "Desktops & Workstations", description: "Office desktops, all-in-ones and workstations.", intro: null, image_url: null },
  { slug: "networking", name: "Networking", description: "Switches, routers, access points and firewalls.", intro: "Network switch supplier in Pakistan: managed and unmanaged switches, PoE switches, routers and Wi-Fi access points from Cisco, TP-Link and more.", image_url: null },
  { slug: "printers", name: "Printers & Scanners", description: "Laser, inkjet and multifunction printers.", intro: null, image_url: null },
  { slug: "cctv-biometrics", name: "CCTV & Biometrics", description: "IP cameras, NVRs and attendance devices.", intro: null, image_url: null },
  { slug: "accessories", name: "Accessories", description: "Monitors, keyboards, storage and UPS.", intro: null, image_url: null },
];

export const sampleBrands: Brand[] = [
  { slug: "dell", name: "Dell" },
  { slug: "hp", name: "HP" },
  { slug: "lenovo", name: "Lenovo" },
  { slug: "cisco", name: "Cisco" },
  { slug: "epson", name: "Epson" },
  { slug: "hikvision", name: "Hikvision" },
  { slug: "tp-link", name: "TP-Link" },
];

const cat = (slug: string) => {
  const c = sampleCategories.find((x) => x.slug === slug)!;
  return { slug: c.slug, name: c.name };
};
const brand = (slug: string) => sampleBrands.find((b) => b.slug === slug)!;

type Seed = Omit<Product, "id" | "updated_at" | "category" | "brand" | "images" | "description"> & {
  category: string;
  brand: string;
  description?: string;
};

const seeds: Seed[] = [
  { slug: "dell-latitude-5440", name: "Dell Latitude 5440", sku: "DL-5440-I5", category: "laptops", brand: "dell", short_description: '14" business laptop, Intel Core i5 13th Gen, 16GB RAM, 512GB SSD', specs: { Processor: "Intel Core i5-1335U", RAM: "16GB DDR4", Storage: "512GB NVMe SSD", Display: '14" FHD IPS', Warranty: "1 year" }, in_stock: true, featured: true },
  { slug: "hp-probook-450-g10", name: "HP ProBook 450 G10", sku: "HP-450G10", category: "laptops", brand: "hp", short_description: '15.6" business laptop, Intel Core i7 13th Gen, 16GB RAM', specs: { Processor: "Intel Core i7-1355U", RAM: "16GB", Storage: "512GB SSD", Display: '15.6" FHD' }, in_stock: true, featured: true },
  { slug: "lenovo-thinkpad-e14-gen-5", name: "Lenovo ThinkPad E14 Gen 5", sku: "TP-E14G5", category: "laptops", brand: "lenovo", short_description: '14" ThinkPad, AMD Ryzen 5 7530U, 8GB RAM, 512GB SSD', specs: { Processor: "AMD Ryzen 5 7530U", RAM: "8GB", Storage: "512GB SSD" }, in_stock: false, featured: false },
  { slug: "dell-optiplex-7010-sff", name: "Dell OptiPlex 7010 SFF", sku: "DO-7010", category: "desktops", brand: "dell", short_description: "Small form factor office desktop, Core i5 13th Gen", specs: { Processor: "Intel Core i5-13500", RAM: "8GB", Storage: "256GB SSD" }, in_stock: true, featured: true },
  { slug: "hp-prodesk-400-g9", name: "HP ProDesk 400 G9 Mini", sku: "HP-400G9", category: "desktops", brand: "hp", short_description: "Compact mini PC for offices, Core i3", specs: { Processor: "Intel Core i3-12100T", RAM: "8GB" }, in_stock: true, featured: false },
  { slug: "cisco-catalyst-c1000-24t", name: "Cisco Catalyst C1000-24T-4G-L", sku: "C1000-24T-4G-L", category: "networking", brand: "cisco", short_description: "24-port Gigabit managed switch with 4x 1G SFP uplinks", specs: { Ports: "24x 1G RJ45", Uplinks: "4x 1G SFP", Management: "Managed L2" }, in_stock: true, featured: true },
  { slug: "tp-link-tl-sg1016d", name: "TP-Link TL-SG1016D", sku: "TL-SG1016D", category: "networking", brand: "tp-link", short_description: "16-port Gigabit unmanaged desktop/rackmount switch", specs: { Ports: "16x 1G RJ45", Management: "Unmanaged" }, in_stock: true, featured: false },
  { slug: "tp-link-eap225", name: "TP-Link Omada EAP225 Access Point", sku: "EAP225", category: "networking", brand: "tp-link", short_description: "AC1350 ceiling-mount dual-band Wi-Fi access point, PoE", specs: { Standard: "802.11ac Wave 2", Power: "PoE 802.3af" }, in_stock: true, featured: false },
  { slug: "epson-l3250", name: "Epson EcoTank L3250", sku: "C11CJ67", category: "printers", brand: "epson", short_description: "Wi-Fi all-in-one ink tank printer (print, scan, copy)", specs: { Type: "Ink tank MFP", Connectivity: "Wi-Fi, USB" }, in_stock: true, featured: true },
  { slug: "hp-laserjet-pro-m404dn", name: "HP LaserJet Pro M404dn", sku: "W1A53A", category: "printers", brand: "hp", short_description: "Mono laser printer with duplex and network", specs: { Type: "Mono laser", Speed: "38 ppm", Duplex: "Automatic" }, in_stock: true, featured: false },
  { slug: "hikvision-ds-2cd1043g2-liu", name: "Hikvision DS-2CD1043G2-LIU 4MP IP Camera", sku: "DS-2CD1043G2-LIU", category: "cctv-biometrics", brand: "hikvision", short_description: "4MP smart hybrid-light bullet IP camera with built-in mic", specs: { Resolution: "4MP", Night: "Smart hybrid light 30m", Audio: "Built-in mic" }, in_stock: true, featured: true },
  { slug: "dell-p2423h-monitor", name: 'Dell P2423H 24" Monitor', sku: "P2423H", category: "accessories", brand: "dell", short_description: '24" Full HD IPS office monitor, height adjustable', specs: { Size: '23.8"', Resolution: "1920x1080", Ports: "HDMI, DP, VGA, USB" }, in_stock: true, featured: false },
];

export const sampleProducts: Product[] = seeds.map((s, i) => ({
  ...s,
  id: i + 1,
  description: s.description ?? null,
  images: [],
  updated_at: "2026-12-01T00:00:00Z",
  category: cat(s.category),
  brand: brand(s.brand),
}));
