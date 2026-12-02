import { createBrowserClient } from "@supabase/ssr";

/** Browser client (admin image uploads). Session comes from the auth cookies. */
export const supabaseBrowser = () =>
  createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
