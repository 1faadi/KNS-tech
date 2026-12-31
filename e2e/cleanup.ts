// The price-request specs submit real leads. Remove the ones this run created (fixture name + fixture phone).
import { createClient } from "@supabase/supabase-js";

export default async function setup() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) return;
  const since = new Date(Date.now() - 60_000).toISOString(); // allow for clock skew
  return async () => {
    const { error } = await createClient(url, service, { auth: { persistSession: false } })
      .from("leads")
      .delete()
      .gte("created_at", since)
      .in("name", ["Ali Khan", "Sara", "Bilal", "Usman"])
      .in("phone", ["+923001234567", "+923217654321", "+923111234567", "923001234567", "923217654321", "923111234567", "03001234567", "03217654321", "03111234567"]);
    if (error) throw new Error(`Test lead cleanup failed: ${error.message}`);
  };
}
