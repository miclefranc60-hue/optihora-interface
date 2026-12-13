import { z } from "zod";
import optiThreeQuarter from "@/assets/opti/opti-26-hibou-vue-trois-quarts-hd-sans-fond.png.asset.json";
import optiProfile from "@/assets/opti/opti-29-hibou-vue-de-profil-hd-sans-fond.png.asset.json";

const color = z.string().regex(/^#[0-9a-f]{6}$/i, "Utilisez une couleur au format #RRGGBB.");
export const appearanceSchema = z.object({
  background: color.default("#F8FAFB"),
  sidebar: color.default("#FFFFFF"),
  card: color.default("#FFFFFF"),
  primary: color.default("#078A9A"),
  icons: color.default("#078A9A"),
  logo: z.enum(["three-quarter", "profile"]).default("three-quarter"),
});
export type Appearance = z.infer<typeof appearanceSchema>;
export const defaultAppearance = appearanceSchema.parse({});
export const logoChoices = [
  { id: "three-quarter", name: "Opti de trois-quarts", url: optiThreeQuarter.url },
  { id: "profile", name: "Opti de profil", url: optiProfile.url },
] as const;
export const appearancePresets: { name: string; value: Appearance }[] = [
  { name: "OptiHora", value: defaultAppearance },
  { name: "Bleu", value: { ...defaultAppearance, background: "#F1F5FC", primary: "#2563EB", icons: "#2563EB" } },
  { name: "Violet", value: { ...defaultAppearance, background: "#F8F5FC", primary: "#7C3AED", icons: "#7C3AED" } },
  { name: "Nuit", value: { ...defaultAppearance, background: "#111827", sidebar: "#1F2937", card: "#1F2937", primary: "#38BDF8", icons: "#38BDF8" } },
];

export function readableText(hex: string): "#FFFFFF" | "#111827" {
  const rgb = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = (rgb[0] ?? 0) * 0.2126 + (rgb[1] ?? 0) * 0.7152 + (rgb[2] ?? 0) * 0.0722;
  // Compare contrast against the actual dark-text luminance, not pure black.
  return (luminance + 0.05) / 0.0592 >= 1.05 / (luminance + 0.05) ? "#111827" : "#FFFFFF";
}

export function appearanceVariables(value: Appearance): Record<string, string> {
  const foreground = readableText(value.background);
  const cardText = readableText(value.card);
  const sidebarText = readableText(value.sidebar);
  const accent = `color-mix(in srgb, ${value.primary} 15%, ${value.sidebar})`;
  return {
    "--background": value.background, "--foreground": foreground,
    "--card": value.card, "--card-foreground": cardText,
    "--popover": value.card, "--popover-foreground": cardText,
    "--primary": value.primary, "--primary-foreground": readableText(value.primary),
    "--ring": value.primary, "--icon-color": value.icons,
    "--secondary": value.card, "--secondary-foreground": cardText,
    "--muted": `color-mix(in srgb, ${foreground} 7%, ${value.background})`,
    "--muted-foreground": `color-mix(in srgb, ${foreground} 75%, ${value.background})`,
    "--accent": accent, "--accent-foreground": sidebarText,
    "--border": `color-mix(in srgb, ${foreground} 18%, ${value.background})`,
    "--input": `color-mix(in srgb, ${foreground} 25%, ${value.background})`,
    "--sidebar": value.sidebar, "--sidebar-foreground": sidebarText,
    "--sidebar-primary": sidebarText, "--sidebar-primary-foreground": readableText(value.primary),
    "--sidebar-accent": accent, "--sidebar-accent-foreground": sidebarText,
    "--sidebar-border": `color-mix(in srgb, ${sidebarText} 18%, ${value.sidebar})`,
    "--sidebar-ring": value.primary,
  };
}