import "./load-env";
import { createClient } from "@supabase/supabase-js";

async function run() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const supabase = createClient(supabaseUrl, serviceKey);

  const res = await supabase.from("time_capsule_memories").select("*");
  console.log("time_capsule_memories detailed result:", res);
}

run();
