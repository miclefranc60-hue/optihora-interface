import { describe, expect, it } from "vitest";
import { appearanceSchema, appearanceVariables, defaultAppearance, readableText } from "@/lib/appearance";

describe("Establishment appearance", () => {
  it("loads original colors for establishments without customization", () => {
    expect(appearanceSchema.parse({})).toEqual(defaultAppearance);
  });
  it("preserves customized colors and the chosen transparent logo", () => {
    const appearance = { ...defaultAppearance, background: "#123456", primary: "#abcdef", icons: "#654321", logo: "profile" };
    const reloaded = appearanceSchema.parse(JSON.parse(JSON.stringify(appearance)));
    expect(reloaded).toEqual(appearance);
    expect(appearanceVariables(reloaded)["--background"]).toBe("#123456");
    expect(appearanceVariables(reloaded)["--icon-color"]).toBe("#654321");
  });
  it("rejects invalid colors and arbitrary logo identifiers", () => {
    expect(appearanceSchema.safeParse({ background: "red;display:none" }).success).toBe(false);
    expect(appearanceSchema.safeParse({ logo: "https://example.com" }).success).toBe(false);
  });
  it("adapts text color for light and dark backgrounds independently", () => {
    expect(readableText("#FFFFFF")).toBe("#111827");
    expect(readableText("#111827")).toBe("#FFFFFF");
    const variables = appearanceVariables({ ...defaultAppearance, background: "#111827", sidebar: "#FFFFFF", primary: "#FFFFFF" });
    expect(variables["--foreground"]).toBe("#FFFFFF");
    expect(variables["--sidebar-foreground"]).toBe("#111827");
    expect(variables["--primary-foreground"]).toBe("#111827");
  });
});