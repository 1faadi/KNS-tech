import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;

const fetchWithTimeout = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> =>
  fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(20_000) });
const opts = { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: fetchWithTimeout as typeof fetch } };

/** Public read client (RLS applies). null => use sample data. */
export const db: SupabaseClient | null = url && anon ? createClient(url, anon, opts) : null;

/** Server-only privileged client for writing leads. Never import from client code. */
export const adminDb: SupabaseClient | null = url && service ? createClient(url, service, opts) : null;
