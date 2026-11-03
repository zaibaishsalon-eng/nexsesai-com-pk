export const LIMITED_MODELS = ["nexses-pro", "nexses-vision"] as const;
export const FREE_LIMIT = 3;
export const LIMIT_MESSAGE = "Ye feature sirf 3 bar chala pai. Agay chalane ke leye paise dene perhe";
const USAGE_KEY = "nexses-premium-usage";
const BYPASS_KEY = "nexses-admin-bypass";
const ADMIN_KEY_STORE = "nexses-admin-key";
const BYOK_KEY = "nexses-byok-active";

export const isLimitedModel = (m: string) => (LIMITED_MODELS as readonly string[]).includes(m);
export const getUsage = () => Number(localStorage.getItem(USAGE_KEY) ?? 0) || 0;
export const hasBypass = () => localStorage.getItem(BYPASS_KEY) === "1";
export const setBypass = (on: boolean, key?: string) => {
  if (on) {
    localStorage.setItem(BYPASS_KEY, "1");
    if (key) localStorage.setItem(ADMIN_KEY_STORE, key);
  } else {
    localStorage.removeItem(BYPASS_KEY);
    localStorage.removeItem(ADMIN_KEY_STORE);
  }
};
export const isByokActive = () => localStorage.getItem(BYOK_KEY) === "1";
export const setByok = (on: boolean) => {
  if (on) localStorage.setItem(BYOK_KEY, "1");
  else localStorage.removeItem(BYOK_KEY);
};
/** True when the account has unrestricted access — admin bypass or a validated personal API key. */
export const hasUnrestricted = () => hasBypass() || isByokActive();

/** Admin key sent to the server, which verifies it on every request. */
export const getAdminKey = () => (hasBypass() ? localStorage.getItem(ADMIN_KEY_STORE) ?? undefined : undefined);

/** True when the model may be used right now. */
export const canUseModel = (m: string) => !isLimitedModel(m) || hasUnrestricted() || getUsage() < FREE_LIMIT;

/** Record one use; never counts while bypass is active or for unlimited models. */
export const recordUse = (m: string) => {
  if (!isLimitedModel(m) || hasUnrestricted()) return;
  localStorage.setItem(USAGE_KEY, String(getUsage() + 1));
};
