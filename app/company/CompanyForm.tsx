"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Save,
  ShieldCheck,
  Palette,
  Upload,
  Loader2,
  CheckCircle2,
  Info,
  Globe,
  Coins,
  Wrench,
  Percent,
  Plus,
  Trash2,
  TrendingUp,
  Clock,
  Sparkles,
  FileText
} from "lucide-react";
import { saveCompanySettings } from "./actions";
import { MARKET_PRESETS, formatMoney } from "@/utils/currencies";

const COLORS = [
  { name: "Bleu Pro", hex: "#2563eb" },
  { name: "Orange BTP", hex: "#ea580c" },
  { name: "Vert Forêt", hex: "#16a34a" },
  { name: "Jaune Chantier", hex: "#ca8a04" },
  { name: "Ardoise", hex: "#334155" },
  { name: "Rouge Brique", hex: "#dc2626" },
  { name: "Vice Fuchsia", hex: "#d946ef" },
  { name: "Cyan Néon", hex: "#06b6d4" },
];

const IDENTITY_FIELDS = [
  { key: "company_name", label: "Raison sociale *", placeholder: "Ex : Dupont Contracting LLC / SAS", full: true },
  { key: "contact_name", label: "Gérant / interlocuteur", placeholder: "Jean Dupont" },
  { key: "phone", label: "Téléphone", placeholder: "+1 (555) 019-2834 / 06 12 34 56 78" },
  { key: "email", label: "Email professionnel", placeholder: "contact@dupont-contracting.com", full: true },
  { key: "address", label: "Adresse", placeholder: "14 Industrial Parkway", full: true },
  { key: "postal_code", label: "Code postal / Zip", placeholder: "75011 / 20147" },
  { key: "city", label: "Ville", placeholder: "Paris / Ashburn" },
];

const LEGAL_FIELDS = [
  { key: "siret", label: "Identifiant légal (SIRET, EIN, ABN, License #)", placeholder: "123 456 789 00012 / VA-2705" },
  { key: "vat_number", label: "N° Taxe / VAT / Sales Tax ID", placeholder: "FR12345678901 / SalesTax-882" },
  { key: "insurance_name", label: "Assureur décennale / General Liability", placeholder: "SMABTP, Travelers, Zurich…" },
  { key: "insurance_policy", label: "N° de police d'assurance", placeholder: "POL-987654321" },
  { key: "insurance_coverage", label: "Zone de couverture / Territoire", placeholder: "Nationale / US Mid-Atlantic / WA Mining", full: true },
];

interface LaborRateItem {
  id: string;
  role: string;
  hourly_rate: number;
  unit: string;
}

const DEFAULT_LABOR_RATES: LaborRateItem[] = [
  { id: "lead", role: "Lead Craftsman / Chef d'équipe", hourly_rate: 85, unit: "HR" },
  { id: "tech", role: "Journeyman / Ouvrier qualifié", hourly_rate: 65, unit: "HR" },
  { id: "appr", role: "Apprentice / Aide chantier", hourly_rate: 45, unit: "HR" },
  { id: "urgent", role: "Overtime / Shift Urgence de nuit", hourly_rate: 125, unit: "HR" },
];

const inputClass =
  "w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-700/80 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-fuchsia-500/40 focus:border-fuchsia-500 transition-all";

export default function CompanyForm({ initial }: { initial: Record<string, any> }) {
  const [values, setValues] = useState<Record<string, string>>({
    company_name: initial.company_name ?? "",
    contact_name: initial.contact_name ?? "",
    email: initial.email ?? "",
    phone: initial.phone ?? "",
    address: initial.address ?? "",
    postal_code: initial.postal_code ?? "",
    city: initial.city ?? "",
    siret: initial.siret ?? "",
    vat_number: initial.vat_number ?? "",
    insurance_name: initial.insurance_name ?? "",
    insurance_policy: initial.insurance_policy ?? "",
    insurance_coverage: initial.insurance_coverage ?? "National & International",
    footer_notes: initial.footer_notes ?? "",
    currency: initial.currency ?? "$",
    tax_label: initial.tax_label ?? "Sales Tax",
    country_code: initial.country_code ?? "US",
  });

  // 💎 Barème & Rentabilité
  const [targetMargin, setTargetMargin] = useState<number>(initial.target_margin_percent ?? 30);
  const [opMarkup, setOpMarkup] = useState<number>(initial.default_op_markup ?? 15);
  const [overtimeMultiplier, setOvertimeMultiplier] = useState<number>(initial.overtime_multiplier ?? 1.5);
  const [laborRates, setLaborRates] = useState<LaborRateItem[]>(() => {
    if (initial.labor_rates && Array.isArray(initial.labor_rates) && initial.labor_rates.length > 0) {
      return initial.labor_rates;
    }
    return DEFAULT_LABOR_RATES;
  });

  const [color, setColor] = useState<string>(initial.primary_color || "#d946ef");
  const [badge, setBadge] = useState<boolean>(initial.show_blixxor_badge ?? true);
  const [logoUrl, setLogoUrl] = useState<string>(initial.logo_url || "");
  const [logoPreview, setLogoPreview] = useState<string>(initial.logo_url || "");
  const [logoFile, setLogoFile] = useState<File | null>(null);

  const [saving, setSaving] = useState(false);
  const [ok, setOk] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setField = (key: string, v: string) => setValues((prev) => ({ ...prev, [key]: v }));

  const handleCountryPresetChange = (countryCode: string) => {
    const preset = MARKET_PRESETS.find((p) => p.countryCode === countryCode);
    if (!preset) return;
    setValues((prev) => ({
      ...prev,
      country_code: preset.countryCode,
      currency: preset.currency,
      tax_label: preset.taxLabel,
    }));
  };

  const onLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 900 * 1024) {
      setError("Logo trop lourd (max 900 Ko). Réduis l'image puis réessaie.");
      return;
    }
    setError(null);
    setLogoFile(f);
    setLogoPreview(URL.createObjectURL(f));
  };

  const handleRateChange = (index: number, field: keyof LaborRateItem, value: any) => {
    const updated = [...laborRates];
    updated[index] = { ...updated[index], [field]: value };
    setLaborRates(updated);
  };

  const handleAddRate = () => {
    setLaborRates([
      ...laborRates,
      {
        id: `rate_${Date.now()}`,
        role: "Nouvelle qualification",
        hourly_rate: 60,
        unit: "HR",
      },
    ]);
  };

  const handleDeleteRate = (index: number) => {
    setLaborRates(laborRates.filter((_, idx) => idx !== index));
  };

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaving(true);
    setError(null);
    setOk(false);

    try {
      const fd = new FormData();
      Object.entries(values).forEach(([k, v]) => fd.append(k, v));
      fd.append("primary_color", color);
      fd.append("show_blixxor_badge", badge ? "true" : "false");
      fd.append("existing_logo_url", logoUrl);
      if (logoFile) fd.append("logo_file", logoFile);

      // Barème Métier & Marges
      fd.append("target_margin_percent", String(targetMargin));
      fd.append("default_op_markup", String(opMarkup));
      fd.append("overtime_multiplier", String(overtimeMultiplier));
      fd.append("labor_rates", JSON.stringify(laborRates));

      const res = await saveCompanySettings(fd);

      if (res.success) {
        setOk(true);
        if (res.logo_url) setLogoUrl(res.logo_url);
        setLogoFile(null);
        setTimeout(() => setOk(false), 4000);
      } else {
        setError(res.error || "Erreur à l'enregistrement");
      }
    } catch (err: any) {
      setError(err?.message || "Erreur réseau");
    } finally {
      setSaving(false);
    }
  };

  const renderFields = (fields: typeof IDENTITY_FIELDS) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
      {fields.map((f) => (
        <div key={f.key} className={f.full ? "sm:col-span-2" : ""}>
          <label className="block text-xs font-semibold text-slate-300 mb-1">{f.label}</label>
          <input
            type="text"
            value={values[f.key]}
            onChange={(e) => setField(f.key, e.target.value)}
            placeholder={f.placeholder}
            className={inputClass}
          />
        </div>
      ))}
    </div>
  );

  return (
    <form onSubmit={submit} className="min-h-screen bg-slate-950 text-slate-100 pb-28">
      {/* HEADER FIXE */}
      <header className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur border-b border-slate-800 px-4 py-3 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <Link href="/" className="p-2 -ml-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-base sm:text-lg font-bold flex items-center gap-2 text-white">
              <Building2 className="w-5 h-5 text-fuchsia-400" /> Mon Entreprise & Barème
            </h1>
            <p className="text-xs text-slate-400">Taux horaires, devises & politique de marge</p>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-500 hover:to-pink-500 text-white text-sm font-semibold rounded-xl disabled:opacity-50 transition-all shadow-md shadow-fuchsia-600/20"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : ok ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          <span>{saving ? "Envoi…" : ok ? "Enregistré !" : "Sauvegarder"}</span>
        </button>
      </header>

      {/* CONTENU PRINCIPAL */}
      <main className="max-w-2xl mx-auto px-4 mt-6 space-y-6">
        {ok && (
          <div className="p-3.5 bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 rounded-xl text-sm flex items-center gap-2.5 animate-fade-in shadow-lg">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" /> Informations & Barème enregistrés avec succès.
          </div>
        )}

        {error && (
          <div className="p-3.5 bg-rose-950/80 border border-rose-500/40 text-rose-300 rounded-xl text-sm flex items-center gap-2.5 animate-fade-in shadow-lg">
            <Info className="w-5 h-5 shrink-0 text-rose-400" /> {error}
          </div>
        )}

        {/* SECTION 1 : BARÈME MÉTIER & OBJECTIF "IN THE BLACK" 💎 */}
        <section className="bg-slate-900/90 rounded-2xl p-5 border border-slate-800 shadow-xl space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <h2 className="font-bold text-white flex items-center gap-2 text-sm sm:text-base">
                  <span>Barème Métier & Objectif « In the Black »</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-mono">
                    💎 Seuil Rentabilité
                  </span>
                </h2>
                <p className="text-[11px] text-slate-400">Calibre l&apos;IA de chiffrage et définit les seuils de rentabilité</p>
              </div>
            </div>
          </div>

          {/* Marges, O&P et Heures sup */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
              <label className="block text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                Marge Cible Référence
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="5"
                  max="90"
                  value={targetMargin}
                  onChange={(e) => setTargetMargin(Number(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-emerald-500/40 rounded-lg px-3 py-2 text-sm font-bold text-emerald-300 focus:outline-none focus:border-emerald-400 pr-8"
                />
                <span className="absolute right-3 top-2 text-xs text-emerald-500 font-bold">%</span>
              </div>
              <p className="text-[10px] text-slate-400">Objectif « In the Black » visé</p>
            </div>

            <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
              <label className="block text-[11px] font-bold text-fuchsia-400 uppercase tracking-wider">
                O&P Markup Standard
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={opMarkup}
                  onChange={(e) => setOpMarkup(Number(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-fuchsia-500/40 rounded-lg px-3 py-2 text-sm font-bold text-fuchsia-300 focus:outline-none focus:border-fuchsia-400 pr-8"
                />
                <span className="absolute right-3 top-2 text-xs text-fuchsia-500 font-bold">%</span>
              </div>
              <p className="text-[10px] text-slate-400">Overhead & Profit par défaut</p>
            </div>

            <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
              <label className="block text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                Majorateur Urgence / Nuit
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  max="4"
                  value={overtimeMultiplier}
                  onChange={(e) => setOvertimeMultiplier(Number(e.target.value) || 1)}
                  className="w-full bg-slate-900 border border-amber-500/40 rounded-lg px-3 py-2 text-sm font-bold text-amber-300 focus:outline-none focus:border-amber-400 pr-8"
                />
                <span className="absolute right-3 top-2 text-xs text-amber-500 font-bold">x</span>
              </div>
              <p className="text-[10px] text-slate-400">Heures sup & astreintes</p>
            </div>
          </div>

          {/* Légende du signal visuel */}
          <div className="p-3 bg-slate-950/90 border border-slate-800 rounded-xl space-y-1.5 text-xs">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Légende de Rentabilité sur les devis :
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px] text-center font-bold">
              <div className="p-2 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20">
                &lt; 20% : Marge en danger 🚨
              </div>
              <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                20% - {targetMargin}% : Standard ⚖️
              </div>
              <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm shadow-emerald-500/10">
                &ge; {targetMargin}% : In the Black 💎
              </div>
            </div>
          </div>

          {/* Grille des Taux Horaires */}
          <div className="space-y-2.5 pt-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-fuchsia-400" />
                <span>Grille des Taux Équipe ({values.currency})</span>
              </label>
              <button
                type="button"
                onClick={handleAddRate}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-fuchsia-400 hover:text-fuchsia-300 bg-fuchsia-500/10 border border-fuchsia-500/20 px-2.5 py-1 rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Ajouter qualification
              </button>
            </div>

            <div className="space-y-2">
              {laborRates.map((rate, idx) => (
                <div
                  key={rate.id || idx}
                  className="flex items-center gap-2 p-2 bg-slate-950/80 border border-slate-800 rounded-xl"
                >
                  <input
                    type="text"
                    value={rate.role}
                    onChange={(e) => handleRateChange(idx, "role", e.target.value)}
                    placeholder="Intitulé qualification / rôle"
                    className="flex-1 bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-fuchsia-500"
                  />
                  <div className="relative w-32">
                    <input
                      type="number"
                      min="0"
                      value={rate.hourly_rate}
                      onChange={(e) => handleRateChange(idx, "hourly_rate", Number(e.target.value) || 0)}
                      className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-right font-bold text-emerald-400 focus:outline-none focus:border-emerald-500 pr-8"
                    />
                    <span className="absolute right-2.5 top-1.5 text-[11px] text-slate-400 font-bold">{values.currency}</span>
                  </div>
                  <input
                    type="text"
                    value={rate.unit}
                    onChange={(e) => handleRateChange(idx, "unit", e.target.value.toUpperCase())}
                    className="w-16 bg-slate-900 border border-slate-700/80 rounded-lg px-1.5 py-1.5 text-xs text-center font-bold text-slate-300 uppercase focus:outline-none focus:border-fuchsia-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleDeleteRate(idx)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors"
                    title="Supprimer la ligne"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 2 : MARCHÉ, DEVISE & TAXES */}
        <section className="bg-slate-900/90 rounded-2xl p-5 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center gap-2.5 pb-2 border-b border-slate-800">
            <div className="w-8 h-8 rounded-lg bg-fuchsia-500/10 border border-fuchsia-500/30 flex items-center justify-center">
              <Globe className="w-4 h-4 text-fuchsia-400" />
            </div>
            <div>
              <h2 className="font-bold text-white text-sm sm:text-base">Marché cible, Devise & Taxes</h2>
              <p className="text-[11px] text-slate-400">Règle les symboles monétaires et taux légaux</p>
            </div>
          </div>

          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Pays d&apos;opération (Préréglage)</label>
              <select
                value={values.country_code}
                onChange={(e) => handleCountryPresetChange(e.target.value)}
                className={`${inputClass} font-medium`}
              >
                {MARKET_PRESETS.map((p) => (
                  <option key={p.countryCode} value={p.countryCode} className="bg-slate-900 text-white">
                    {p.countryName} ({p.currency} - {p.taxLabel})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Devise active</label>
                <input
                  type="text"
                  value={values.currency}
                  readOnly
                  className="w-full px-3.5 py-2.5 bg-slate-950/60 border border-slate-800 rounded-xl text-sm font-mono font-bold text-fuchsia-300 cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Nom de la taxe</label>
                <input
                  type="text"
                  value={values.tax_label}
                  onChange={(e) => setField("tax_label", e.target.value)}
                  placeholder="Ex : GST, Sales Tax, TVA, 消費税"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
              <span className="text-slate-400 flex items-center gap-1.5 font-medium">
                <Coins className="w-4 h-4 text-fuchsia-400" /> Aperçu du formatage :
              </span>
              <span className="font-mono font-bold text-fuchsia-300 text-sm">
                {formatMoney(4850, values.currency)}
              </span>
            </div>
          </div>
        </section>

        {/* SECTION 3 : LOGO & COULEUR */}
        <section className="bg-slate-900/90 rounded-2xl p-5 border border-slate-800 shadow-xl space-y-5">
          <div className="flex items-center gap-2.5 pb-2 border-b border-slate-800">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center">
              <Palette className="w-4 h-4 text-blue-400" />
            </div>
            <div>
              <h2 className="font-bold text-white text-sm sm:text-base">Logo & Couleur d&apos;accent</h2>
              <p className="text-[11px] text-slate-400">Personnalise l&apos;en-tête de tes devis PDF</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div
              className="w-20 h-20 rounded-xl border-2 border-dashed bg-slate-950 flex items-center justify-center overflow-hidden"
              style={{ borderColor: color }}
            >
              {logoPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoPreview} alt="Logo" className="w-full h-full object-contain p-1" />
              ) : (
                <Building2 className="w-8 h-8 text-slate-600" />
              )}
            </div>
            <div>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl cursor-pointer border border-slate-700 transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>{logoPreview ? "Changer le logo" : "Ajouter un logo"}</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={onLogo} className="hidden" />
              </label>
              <p className="text-[11px] text-slate-500 mt-1.5">PNG ou JPG, max 900 Ko</p>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Couleur des documents</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setColor(c.hex)}
                  className={`flex items-center gap-2 p-2 rounded-xl border text-xs font-medium transition-all ${
                    color.toLowerCase() === c.hex ? "border-fuchsia-500 bg-fuchsia-500/10 text-white font-bold" : "border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700"
                  }`}
                >
                  <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: c.hex }} />
                  <span className="truncate">{c.name}</span>
                </button>
              ))}
            </div>

            <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
              Couleur personnalisée :
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-7 h-7 rounded border border-slate-700 bg-slate-900 p-0 cursor-pointer"
              />
              <span className="font-mono text-slate-200">{color}</span>
            </div>
          </div>
        </section>

        {/* SECTION 4 : COORDONNÉES */}
        <section className="bg-slate-900/90 rounded-2xl p-5 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center gap-2.5 pb-2 border-b border-slate-800">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
              <Building2 className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <h2 className="font-bold text-white text-sm sm:text-base">Coordonnées de l&apos;entreprise</h2>
              <p className="text-[11px] text-slate-400">Informations affichées sur les devis émis</p>
            </div>
          </div>
          {renderFields(IDENTITY_FIELDS)}
        </section>

        {/* SECTION 5 : MENTIONS LÉGALES & ASSURANCES */}
        <section className="bg-slate-900/90 rounded-2xl p-5 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center gap-2.5 pb-2 border-b border-slate-800">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h2 className="font-bold text-white text-sm sm:text-base">Mentions légales & Assurances</h2>
              <p className="text-[11px] text-slate-400">SIRET / EIN / ABN, police d&apos;assurance et garanties</p>
            </div>
          </div>
          {renderFields(LEGAL_FIELDS)}
        </section>

        {/* SECTION 6 : PIED DE PAGE & BADGE */}
        <section className="bg-slate-900/90 rounded-2xl p-5 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center gap-2.5 pb-2 border-b border-slate-800">
            <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center">
              <FileText className="w-4 h-4 text-slate-300" />
            </div>
            <div>
              <h2 className="font-bold text-white text-sm sm:text-base">Pied de page & Conditions</h2>
              <p className="text-[11px] text-slate-400">Mentions bas de page sur les exports PDF</p>
            </div>
          </div>

          <textarea
            rows={2}
            value={values.footer_notes}
            onChange={(e) => setField("footer_notes", e.target.value)}
            placeholder="Ex : Licensed & Insured General Contractor – Standard 30-Day Quote Validity"
            className={inputClass}
          />

          <label className="flex items-center gap-3 p-3 bg-slate-950/80 rounded-xl border border-slate-800 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={badge}
              onChange={(e) => setBadge(e.target.checked)}
              className="w-4 h-4 accent-fuchsia-600 rounded bg-slate-900 border-slate-700"
            />
            <span className="font-semibold text-slate-300">Afficher la signature discrète « Powered by Blixxor » sur les devis</span>
          </label>
        </section>
      </main>
    </form>
  );
}