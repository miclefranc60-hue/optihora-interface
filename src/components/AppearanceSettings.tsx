import { useState, type CSSProperties } from "react";
import { Palette, RotateCcw, Save } from "lucide-react";
import { useSchool } from "@/components/SchoolProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { appearancePresets, appearanceSchema, appearanceVariables, defaultAppearance, logoChoices, type Appearance } from "@/lib/appearance";

const fields = [
  { key: "background", label: "Fond de l’interface" },
  { key: "sidebar", label: "Fond du menu" },
  { key: "card", label: "Cartes et fenêtres" },
  { key: "primary", label: "Boutons et accents" },
  { key: "icons", label: "Icônes du menu" },
] as const;

export function AppearanceSettings() {
  const { appearance, saveAppearance, saveError } = useSchool();
  const [draft, setDraft] = useState<Appearance>(appearance);
  const [applied, setApplied] = useState(false);
  const [error, setError] = useState("");
  const update = (value: Appearance) => { setDraft(value); setApplied(false); setError(""); };
  const logo = logoChoices.find((choice) => choice.id === draft.logo) ?? logoChoices[0];
  return <section className="mb-8 rounded-2xl border bg-card p-5 text-card-foreground sm:p-7" aria-labelledby="appearance-title">
    <div className="mb-6"><h2 id="appearance-title" className="flex items-center gap-2 font-display text-xl font-semibold"><Palette className="size-5 text-primary" />Personnalisation</h2><p className="mt-2 text-sm text-muted-foreground">Des couleurs à votre image, partagées sur tous les appareils de l’établissement.</p></div>
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(280px,360px)]">
      <form className="min-w-0 space-y-6" onSubmit={(event) => {
        event.preventDefault();
        const parsed = appearanceSchema.safeParse(draft);
        if (!parsed.success) { setError("Choisissez des couleurs valides."); return; }
        saveAppearance(parsed.data); setApplied(true); setError("");
      }}>
        <fieldset><legend className="mb-3 text-sm font-semibold">Palettes proposées</legend><div className="flex flex-wrap gap-2">{appearancePresets.map((preset) => <Button type="button" key={preset.name} variant="outline" onClick={() => update({ ...preset.value, logo: draft.logo })}><span className="size-3 rounded-full" style={{ backgroundColor: preset.value.primary }} />{preset.name}</Button>)}</div></fieldset>
        <div className="grid gap-4 sm:grid-cols-2">{fields.map(({ key, label }) => <div key={key} className="space-y-2"><Label htmlFor={`appearance-${key}`}>{label}</Label><div className="flex items-center gap-3"><Input id={`appearance-${key}`} type="color" className="h-10 w-14 shrink-0 cursor-pointer p-1" value={draft[key]} onChange={(event) => update({ ...draft, [key]: event.target.value })} /><span className="font-mono text-xs text-muted-foreground">{draft[key].toUpperCase()}</span></div></div>)}</div>
        <fieldset><legend className="mb-3 text-sm font-semibold">Opti à côté du nom OptiHora</legend><div className="grid grid-cols-2 gap-3">{logoChoices.map((choice) => <button key={choice.id} type="button" aria-pressed={draft.logo === choice.id} onClick={() => update({ ...draft, logo: choice.id })} className={`flex flex-col items-center gap-2 rounded-xl border p-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring ${draft.logo === choice.id ? "border-primary bg-accent text-accent-foreground" : "bg-card text-card-foreground"}`}><img src={choice.url} alt="" width={56} height={64} className="h-16 w-14 object-contain" />{choice.name}</button>)}</div><p className="mt-2 text-xs text-muted-foreground">Les poses gardent leur fond transparent et les couleurs originales d’Opti.</p></fieldset>
        <div className="flex flex-wrap gap-3"><Button type="submit"><Save className="size-4" />Appliquer la personnalisation</Button><Button type="button" variant="ghost" onClick={() => update(defaultAppearance)}><RotateCcw className="size-4" />Rétablir les couleurs d’origine</Button></div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {applied && <p role="status" className="text-sm">Apparence appliquée. {saveError ? "La sauvegarde est momentanément indisponible." : "Les changements sont pris en charge par la sauvegarde automatique."}</p>}
      </form>
      <div className="min-w-0"><p className="mb-3 text-sm font-semibold">Aperçu avant application</p><div style={appearanceVariables(draft) as CSSProperties} className="overflow-hidden rounded-xl border bg-background text-foreground">
        <div className="flex items-center gap-2 border-b bg-sidebar p-4 text-sidebar-foreground"><img src={logo.url} alt="" width={32} height={36} className="h-9 w-8 object-contain" /><span className="font-display font-bold">OptiHora</span></div>
        <div className="grid grid-cols-[44px_minmax(0,1fr)]"><div className="flex flex-col items-center gap-5 bg-sidebar py-5 text-sidebar-foreground"><span style={{ color: draft.icons }} aria-hidden="true">◧</span><span style={{ color: draft.icons }} aria-hidden="true">▦</span><span style={{ color: draft.icons }} aria-hidden="true">◎</span></div><div className="space-y-4 p-4"><p className="font-display text-sm font-semibold">Tableau de bord</p><div className="rounded-lg border bg-card p-4 text-card-foreground"><p className="text-sm font-semibold">Votre établissement</p><p className="mt-1 text-xs">Emplois du temps et organisation</p></div><div className="rounded-lg bg-primary p-2.5 text-center text-xs font-semibold text-primary-foreground">Nouvel emploi du temps</div></div></div>
      </div><p className="mt-3 text-xs text-muted-foreground">La couleur des textes s’adapte aux fonds. Appliquez pour modifier toute l’interface.</p></div>
    </div>
  </section>;
}