import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const adminEmail = (process.env.INITIAL_ADMIN_EMAIL ?? "").trim().toLowerCase();

if (!supabaseUrl || !serviceRoleKey || !adminEmail) {
  throw new Error("Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and INITIAL_ADMIN_EMAIL.");
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

let targetUser = null;
for (let page = 1; !targetUser; page += 1) {
  const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 100 });
  if (error) throw new Error(`Could not list Auth users: ${error.message}`);
  targetUser = data.users.find((user) => user.email?.toLowerCase() === adminEmail) ?? null;
  if (data.users.length < 100) break;
}

if (!targetUser || !targetUser.email_confirmed_at) {
  throw new Error("The matching administrator account must exist and have a verified email first.");
}

const { error } = await supabase
  .from("admin_roles")
  .upsert({ user_id: targetUser.id, role: "admin" }, { onConflict: "user_id" });
if (error) throw new Error(`Could not assign administrator role: ${error.message}`);

console.log(`Administrator role assigned to verified account ${targetUser.email}.`);
