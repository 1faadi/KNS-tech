export type Category = {
  slug: string;
  name: string;
  description: string | null;
  intro: string | null;
  image_url: string | null;
};

export type Brand = { slug: string; name: string; logo_url?: string | null };

export type Product = {
  id: number;
  slug: string;
  name: string;
  sku: string | null;
  short_description: string | null;
  description: string | null;
  specs: Record<string, string>;
  images: string[];
  in_stock: boolean;
  featured: boolean;
  updated_at: string;
  category: { slug: string; name: string };
  brand: Brand | null;
};

export type ProductFilters = {
  q?: string;
  category?: string;
  brand?: string;
  page?: number;
};

export type ProductPage = { items: Product[]; total: number; page: number; pages: number };
