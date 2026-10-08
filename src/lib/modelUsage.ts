export const LIMITED_MODELS = ["nexses-pro", "nexses-vision"] as const;
export const FREE_LIMIT = 3;
export const LIMIT_MESSAGE = "Ye feature sirf 3 bar chala pai. Agay chalane ke leye paise dene perhe";
const USAGE_KEY = "nexses-premium-usage";
const BYPASS_KEY = "nexses-admin-bypass";

export const isLimitedModel = (m: string) => (LIMITED_MODELS as readonly string[]).includes(m);
export const getUsage = () => Number(localStorage.getItem(USAGE_KEY) ?? 0) || 0;
export const hasBypass = () => localStorage.getItem(BYPASS_KEY) === "1";
export const setBypass = (on: boolean) => on ? localStorage.setItem(BYPASS_KEY, "1") : localStorage.removeItem(BYPASS_KEY);

/** True when the model may be used right now. */
export const canUseModel = (m: string) => !isLimitedModel(m) || hasBypass() || getUsage() < FREE_LIMIT;

/** Record one use; never counts while bypass is active or for unlimited models. */
export const recordUse = (m: string) => {
  if (!isLimitedModel(m) || hasBypass()) return;
  localStorage.setItem(USAGE_KEY, String(getUsage() + 1));
};
