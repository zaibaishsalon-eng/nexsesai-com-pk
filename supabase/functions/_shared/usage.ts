// Server-side daily limits, model restrictions and admin bypass.
import { createClient } from "npm:@supabase/supabase-js@2";

export const FREE_CHAT_LIMIT = 50;
export const FREE_IMAGE_LIMIT = 10;
export const PRO_ONLY_MODELS = ["nexses-pro", "nexses-vision"];

export const isAdminKey = (key: unknown) => {
  const expected = Deno.env.get("ADMIN_ACCESS_KEY");
  return !!expected && typeof key === "string" && key.length <= 100 && key.trim() === expected;
};

type Result = { ok: true } | { ok: false; status: number; error: string; code: string };

/** Checks plan/model access and consumes one daily unit. Admin key skips everything. */
export async function enforceUsage(
  userId: string,
  kind: "chat" | "image",
  opts: { adminKey?: unknown; model?: string; deepSearch?: boolean } = {},
): Promise<Result> {
  if (isAdminKey(opts.adminKey)) return { ok: true };
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: profile } = await admin.from("profiles").select("plan").eq("id", userId).maybeSingle();
  const isFree = (profile?.plan ?? "free") === "free";
  if (!isFree) return { ok: true };

  if (kind === "chat" && ((opts.model && PRO_ONLY_MODELS.includes(opts.model)) || opts.deepSearch)) {
    return { ok: false, status: 403, code: "pro_required", error: "This model is for Pro users. Upgrade to unlock it." };
  }
  const limit = kind === "chat" ? FREE_CHAT_LIMIT : FREE_IMAGE_LIMIT;
  const { data, error } = await admin.rpc("consume_daily_usage", { _user: userId, _kind: kind, _limit: limit });
  if (error) return { ok: false, status: 500, code: "usage_error", error: "Could not check usage" };
  if ((data as number) < 0) {
    return {
      ok: false, status: 429, code: "daily_limit",
      error: kind === "chat"
        ? `Daily limit reached: free plan includes ${FREE_CHAT_LIMIT} messages per day. Upgrade to Pro for more.`
        : `Daily limit reached: free plan includes ${FREE_IMAGE_LIMIT} images per day. Upgrade to Pro for more.`,
    };
  }
  return { ok: true };
}
