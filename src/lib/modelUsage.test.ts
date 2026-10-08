import { beforeEach, describe, expect, it } from "vitest";
import { canUseModel, recordUse, getUsage, setBypass } from "./modelUsage";

describe("premium model usage limit", () => {
  beforeEach(() => localStorage.clear());
  it("blocks Pro and Vision after 3 combined uses", () => {
    recordUse("nexses-pro"); recordUse("nexses-vision"); recordUse("nexses-pro");
    expect(canUseModel("nexses-pro")).toBe(false);
    expect(canUseModel("nexses-vision")).toBe(false);
  });
  it("never limits Nexses-Fast", () => {
    for (let i = 0; i < 5; i++) recordUse("nexses-fast");
    expect(getUsage()).toBe(0);
    expect(canUseModel("nexses-fast")).toBe(true);
  });
  it("bypass allows unlimited use and does not count", () => {
    setBypass(true);
    for (let i = 0; i < 5; i++) recordUse("nexses-pro");
    expect(getUsage()).toBe(0);
    expect(canUseModel("nexses-pro")).toBe(true);
  });
});
