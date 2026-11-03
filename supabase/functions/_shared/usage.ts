// Server-side daily/monthly limits, model restrictions and admin/BYOK bypass.
import { createClient } from "npm:@supabase/supabase-js@2";

export const FREE_CHAT_LIMIT = 50;
export const FREE_IMAGE_LIMIT = 10;
export const PRO_MONTHLY_IMAGE_LIMIT = 500;
export const PRO_ONLY_MODELS = ["nexses-pro", "nexses-vision"];

export const isAdminKey = (key: unknown) => {
  const expected = Deno.env.get("ADMIN_ACCESS_KEY");
  return !!expected && typeof key === "string" && key.length <= 100 && key.trim() === expected;
};

type Result = { ok: true } | { ok: false; status: number; error: string; code: string };

/** Checks plan/model access and consumes one usage unit. Admin key, admin role and BYOK users skip all limits. */
export async function enforceUsage(
  userId: string,
  kind: "chat" | "image",
  opts: { adminKey?: unknown; model?: string; deepSearch?: boolean } = {},
): Promise<Result> {
  if (isAdminKey(opts.adminKey)) return { ok: true };
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // Admin role bypass (stored in user_roles, checked with the security-definer helper).
  try {
    const { data: roleOk } = await admin.rpc("has_role", { _user_id: userId, _role: "admin" });
    if (roleOk === true) return { ok: true };
  } catch { /* roles table missing — ignore and fall through to plan checks */ }

  // Bring-Your-Own-Key bypass: a user with a validated personal API key skips all limits.
  const { data: secret } = await admin.from("user_secrets").select("byok_api_key").eq("user_id", userId).maybeSingle();
  if (secret?.byok_api_key) return { ok: true };

  const { data: profile } = await admin.from("profiles").select("plan").eq("id", userId).maybeSingle();
  const isFree = (profile?.plan ?? "free") === "free";

  if (!isFree) {
    // Pro: unlimited chat, 500 image generations per month.
    if (kind === "image") {
      const { data, error } = await admin.rpc("consume_image_quota", { _user: userId });
      if (error) return { ok: false, status: 500, code: "usage_error", error: "Could not check usage" };
      if ((data as number) < 0) {
        return {
          ok: false, status: 429, code: "monthly_limit",
          error: `Monthly limit reached: Pro includes ${PRO_MONTHLY_IMAGE_LIMIT} image generations per month. Upgrade for more.`,
        };
      }
    }
    return { ok: true };
  }

  // Free tier: model lock first, then daily usage.
  if (kind === "chat" && ((opts.model && PRO_ONLY_MODELS.includes(opts.model)) || opts.deepSearch)) {
    return { ok: false, status: 403, code: "pro_required", error: "This model is for Pro users. Upgrade to unlock it." };
  }
  if (kind === "chat") {
    const { data, error } = await admin.rpc("consume_daily_usage", { _user: userId, _kind: "chat", _limit: FREE_CHAT_LIMIT });
    if (error) return { ok: false, status: 500, code: "usage_error", error: "Could not check usage" };
    if ((data as number) < 0) {
      return {
        ok: false, status: 429, code: "daily_limit",
        error: `Daily limit reached: free plan includes ${FREE_CHAT_LIMIT} messages per day. Upgrade to Pro for more.`,
      };
    }
  } else {
    const { data, error } = await admin.rpc("consume_image_quota", { _user: userId });
    if (error) return { ok: false, status: 500, code: "usage_error", error: "Could not check usage" };
    if ((data as number) < 0) {
      return {
        ok: false, status: 429, code: "daily_limit",
        error: `Daily limit reached: free plan includes ${FREE_IMAGE_LIMIT} images per day. Upgrade to Pro for more.`,
      };
    }
  }
  return { ok: true };
}
