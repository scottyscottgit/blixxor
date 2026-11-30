'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/utils/supabase/client';
import { 
  Wrench, 
  AlertTriangle, 
  Lightbulb, 
  Sparkles, 
  CheckCircle2, 
  Circle, 
  Plus, 
  Trash2, 
  Save, 
  Check, 
  Globe, 
  ChevronDown, 
  RefreshCw, 
  Loader2,
  Calculator,
  Coins,
  Percent,
  SlidersHorizontal,
  X
} from 'lucide-react';

export const INTERNATIONAL_UNITS = [
  {
    category: "Métrique (FR / EU)",
    units: ["m²", "ml", "m", "m³", "u", "forfait", "ensemble", "h", "jour", "kg", "tonne"]
  },
  {
    category: "Impérial (US / UK / CA)",
    units: ["sq ft", "linear ft", "sq yd", "cu yd", "in", "ea", "pcs", "lump sum", "hr", "day", "lbs"]
  },
  {
    category: "Scandinave (SE / NO / DK)",
    units: ["kvm", "lpm", "stk", "fast pris", "tim", "dag"]
  }
];

export const CURRENCIES = [
  { symbol: '€', code: 'EUR', label: '€ (Euro)' },
  { symbol: '$', code: 'CAD', label: '$ CA (Dollar Canadien)' },
  { symbol: '$', code: 'USD', label: '$ US (Dollar US)' },
  { symbol: '£', code: 'GBP', label: '£ (Livre Sterling)' },
  { symbol: 'CHF', code: 'CHF', label: 'CHF (Franc Suisse)' },
  { symbol: 'kr', code: 'SEK', label: 'kr (Couronne)' }
];

export interface TaxConfig {
  name: string;
  rate: number;
}

export const TAX_PRESETS: { label: string; currency: string; tax1: TaxConfig; tax2?: TaxConfig }[] = [
  { label: '🇫🇷 France — Rénovation (10 %)', currency: '€', tax1: { name: 'TVA', rate: 10 } },
  { label: '🇫🇷 France — Neuf / Standard (20 %)', currency: '€', tax1: { name: 'TVA', rate: 20 } },
  { label: '🇫🇷 France — Rénov Énergétique (5.5 %)', currency: '€', tax1: { name: 'TVA', rate: 5.5 } },
  { label: '🇫🇷 France — Auto-entrepreneur / Autoliquidation (0 %)', currency: '€', tax1: { name: 'TVA', rate: 0 } },
  { label: '🇨🇦 Québec — TPS (5 %) + TVQ (9.975 %)', currency: '$', tax1: { name: 'TPS', rate: 5.0 }, tax2: { name: 'TVQ', rate: 9.975 } },
  { label: '🇨🇦 Ontario — TVH / HST (13 %)', currency: '$', tax1: { name: 'TVH', rate: 13.0 } },
  { label: '🇨🇦 Canada Maritimes — TVH / HST (15 %)', currency: '$', tax1: { name: 'TVH', rate: 15.0 } },
  { label: '🇧🇪 Belgique — Rénovation (6 %)', currency: '€', tax1: { name: 'TVA', rate: 6.0 } },
  { label: '🇧🇪 Belgique — Standard (21 %)', currency: '€', tax1: { name: 'TVA', rate: 21.0 } },
  { label: '🇨🇭 Suisse — Standard (8.1 %)', currency: 'CHF', tax1: { name: 'TVA', rate: 8.1 } },
  { label: '🇺🇸 USA — Sales Tax Standard (8.25 %)', currency: '$', tax1: { name: 'Sales Tax', rate: 8.25 } },
  { label: '🇸🇪 Scandinavie — Moms / MVA (25 %)', currency: 'kr', tax1: { name: 'Moms', rate: 25.0 } },
];

export interface TaskItem {
  description: string;
  quantity: string | number;
  unit: string;
  unit_price?: string | number;
  notes?: string;
}

export interface LotItem {
  name: string;
  tasks: TaskItem[];
}

export interface MissingInfoItem {
  text: string;
  checked?: boolean;
}

interface AnalysisData {
  summary: string;
  lots: LotItem[];
  missing_info: (string | MissingInfoItem)[];
  recommendations: string[];
  currency?: string;
  tax1?: TaxConfig;
  tax2?: TaxConfig | null;
  // Compatibilité ancien champ vat_rate
  vat_rate?: number;
}

interface TechnicalAnalysisProps {
  projectId: string;
  initialAnalysis?: AnalysisData | null;
  onAnalysisUpdated?: () => void;
}

export default function TechnicalAnalysis({
  projectId,
  initialAnalysis,
  onAnalysisUpdated
}: TechnicalAnalysisProps) {
  const supabase = createClient();
  const [analysis, setAnalysis] = useState<AnalysisData | null>(initialAnalysis || null);
  const [currency, setCurrency] = useState<string>(initialAnalysis?.currency || '€');
  const [tax1, setTax1] = useState<TaxConfig>(
    initialAnalysis?.tax1 || { name: 'TVA', rate: initialAnalysis?.vat_rate !== undefined ? initialAnalysis.vat_rate : 10 }
  );
  const [tax2, setTax2] = useState<TaxConfig | null>(initialAnalysis?.tax2 || null);
  const [showTaxModal, setShowTaxModal] = useState(false);

  const [isLoading, setIsLoading] = useState(!initialAnalysis);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeUnitSelector, setActiveUnitSelector] = useState<{ lotIdx: number; taskIdx: number } | null>(null);

  // Charger depuis Supabase
  const loadAnalysis = useCallback(async () => {
    try {
      setIsLoading(true);
      setErrorMsg(null);
      const { data, error } = await supabase
        .from('project_analyses')
        .select('*')
        .eq('project_id', projectId)
        .maybeSingle();

      if (error) {
        console.error("Erreur chargement analyse:", error);
      } else if (data) {
        setAnalysis(data);
        if (data.currency) setCurrency(data.currency);
        if (data.tax1) {
          setTax1(data.tax1);
        } else if (data.vat_rate !== undefined) {
          setTax1({ name: 'TVA', rate: data.vat_rate });
        }
        if (data.tax2 !== undefined) setTax2(data.tax2);
      }
    } catch (err: any) {
      console.error("Exception chargement analyse:", err);
    } finally {
      setIsLoading(false);
    }
  }, [projectId, supabase]);

  useEffect(() => {
    if (initialAnalysis) {
      setAnalysis(initialAnalysis);
      if (initialAnalysis.currency) setCurrency(initialAnalysis.currency);
      if (initialAnalysis.tax1) {
        setTax1(initialAnalysis.tax1);
      } else if (initialAnalysis.vat_rate !== undefined) {
        setTax1({ name: 'TVA', rate: initialAnalysis.vat_rate });
      }
      if (initialAnalysis.tax2 !== undefined) setTax2(initialAnalysis.tax2);
      setIsLoading(false);
    } else {
      loadAnalysis();
    }
  }, [projectId, initialAnalysis, loadAnalysis]);

  // Utilitaires de calcul
  const parseNum = (val: string | number | undefined): number => {
    if (val === undefined || val === null) return 0;
    if (typeof val === 'number') return isNaN(val) ? 0 : val;
    const clean = String(val).replace(',', '.').replace(/[^0-9.-]+/g, '');
    const p = parseFloat(clean);
    return isNaN(p) ? 0 : p;
  };

  const formatPrice = (val: number) => {
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(val);
  };

  const getTaskTotal = (task: TaskItem): number => {
    return parseNum(task.quantity) * parseNum(task.unit_price);
  };

  const getLotTotal = (lot: LotItem): number => {
    return (lot.tasks || []).reduce((acc, t) => acc + getTaskTotal(t), 0);
  };

  const getTotalHT = (): number => {
    if (!analysis?.lots) return 0;
    return analysis.lots.reduce((acc, lot) => acc + getLotTotal(lot), 0);
  };

  // Calcul des montants fiscaux
  const totalHT = getTotalHT();
  const tax1Amount = (totalHT * (tax1?.rate || 0)) / 100;
  const tax2Amount = tax2 ? (totalHT * (tax2?.rate || 0)) / 100 : 0;
  const totalTTC = totalHT + tax1Amount + tax2Amount;

  // Sauvegarde Supabase
  const handleSave = async (
    updatedAnalysis: AnalysisData,
    currentCurr = currency,
    currentTax1 = tax1,
    currentTax2 = tax2
  ) => {
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      const payload = {
        summary: updatedAnalysis.summary,
        lots: updatedAnalysis.lots,
        missing_info: updatedAnalysis.missing_info,
        recommendations: updatedAnalysis.recommendations,
        currency: currentCurr,
        tax1: currentTax1,
        tax2: currentTax2,
        vat_rate: currentTax1.rate, // compatibilité
        updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('project_analyses')
        .update(payload)
        .eq('project_id', projectId);

      if (error) {
        console.error("Erreur de sauvegarde:", error);
      } else {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2500);
        if (onAnalysisUpdated) onAnalysisUpdated();
      }
    } catch (err) {
      console.error("Exception lors de la sauvegarde:", err);
    } finally {
      setIsSaving(false);
    }
  };

  // Appliquer un preset de taxe
  const applyPreset = (preset: typeof TAX_PRESETS[0]) => {
    setCurrency(preset.currency);
    setTax1(preset.tax1);
    setTax2(preset.tax2 || null);
    if (analysis) {
      handleSave(analysis, preset.currency, preset.tax1, preset.tax2 || null);
    }
  };

  const updateTaskField = (lotIdx: number, taskIdx: number, field: keyof TaskItem, value: any) => {
    if (!analysis) return;
    const newLots = [...analysis.lots];
    newLots[lotIdx].tasks[taskIdx] = {
      ...newLots[lotIdx].tasks[taskIdx],
      [field]: value
    };
    const updated = { ...analysis, lots: newLots };
    setAnalysis(updated);
  };

  const addTask = (lotIdx: number) => {
    if (!analysis) return;
    const newLots = [...analysis.lots];
    newLots[lotIdx].tasks.push({
      description: "Nouvelle prestation",
      quantity: "1",
      unit: "u",
      unit_price: "0",
      notes: ""
    });
    const updated = { ...analysis, lots: newLots };
    setAnalysis(updated);
    handleSave(updated);
  };

  const deleteTask = (lotIdx: number, taskIdx: number) => {
    if (!analysis) return;
    const newLots = [...analysis.lots];
    newLots[lotIdx].tasks.splice(taskIdx, 1);
    const updated = { ...analysis, lots: newLots };
    setAnalysis(updated);
    handleSave(updated);
  };

  const addLot = () => {
    if (!analysis) return;
    const newLots = [...analysis.lots, {
      name: `Lot 0${analysis.lots.length + 1} - Nouveau Corps d'État`,
      tasks: [{ description: "Prestation 1", quantity: "1", unit: "u", unit_price: "0", notes: "" }]
    }];
    const updated = { ...analysis, lots: newLots };
    setAnalysis(updated);
    handleSave(updated);
  };

  const toggleMissingInfo = (idx: number) => {
    if (!analysis) return;
    const current = normalizedMissingInfo();
    current[idx].checked = !current[idx].checked;
    const updated = { ...analysis, missing_info: current };
    setAnalysis(updated);
    handleSave(updated);
  };

  const normalizedMissingInfo = (): MissingInfoItem[] => {
    if (!analysis || !analysis.missing_info) return [];
    return analysis.missing_info.map((item) => {
      if (typeof item === 'string') {
        return { text: item, checked: false };
      }
      return item;
    });
  };

  if (isLoading) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center text-slate-400 flex items-center justify-center gap-3">
        <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
        <span className="text-sm">Chargement du moteur de chiffrage...</span>
      </div>
    );
  }

  if (!analysis) return null;
  const missingList = normalizedMissingInfo();

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl space-y-6">
      {/* En-tête */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-amber-500/10 text-amber-400 rounded-xl">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base md:text-lg font-bold text-white flex items-center gap-2">
              Pré-Étude & Chiffrage des Travaux
            </h2>
            <p className="text-xs text-slate-400">Saisissez vos cotes, unités et prix unitaires HT</p>
          </div>
        </div>

        <button
          onClick={() => handleSave(analysis)}
          disabled={isSaving}
          className={`px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold flex items-center gap-2 transition-all shadow-md ${
            saveSuccess
              ? 'bg-emerald-600 text-white'
              : 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold'
          }`}
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
              <span>Enregistrement...</span>
            </>
          ) : saveSuccess ? (
            <>
              <Check className="w-4 h-4" />
              <span>Enregistré !</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Enregistrer</span>
            </>
          )}
        </button>
      </div>

      {/* Synthèse */}
      {analysis.summary && (
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-xl p-4 text-xs md:text-sm text-slate-300 leading-relaxed">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
            <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
            Synthèse de la visite
          </div>
          {analysis.summary}
        </div>
      )}

      {/* Postes et Découpage */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs md:text-sm font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
            <Wrench className="w-4 h-4 text-amber-400" />
            Postes & Découpage Chiffré ({analysis.lots.length})
          </h3>
          <button
            onClick={addLot}
            className="text-xs text-amber-400 hover:text-amber-300 font-medium flex items-center gap-1 bg-amber-500/10 hover:bg-amber-500/20 px-2.5 py-1 rounded-lg transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            Ajouter un lot
          </button>
        </div>

        <div className="space-y-4">
          {analysis.lots.map((lot, lotIdx) => {
            const lotSubtotal = getLotTotal(lot);

            return (
              <div key={lotIdx} className="bg-slate-950/60 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
                <div className="bg-slate-800/80 px-3 md:px-4 py-2.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <input
                    type="text"
                    value={lot.name}
                    onChange={(e) => {
                      const newLots = [...analysis.lots];
                      newLots[lotIdx].name = e.target.value;
                      setAnalysis({ ...analysis, lots: newLots });
                    }}
                    className="bg-transparent text-xs md:text-sm font-bold text-amber-300 border-none focus:outline-none focus:ring-1 focus:ring-amber-500/50 rounded px-1.5 py-0.5 w-full sm:w-auto sm:flex-1 max-w-md"
                  />
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-bold text-slate-300 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-700">
                      Sous-total : <span className="text-amber-400">{formatPrice(lotSubtotal)} {currency}</span> HT
                    </span>
                    <button
                      onClick={() => addTask(lotIdx)}
                      className="text-xs text-slate-300 hover:text-white bg-slate-700 hover:bg-slate-600 px-2 py-1 rounded-md flex items-center gap-1 transition-all"
                    >
                      <Plus className="w-3 h-3" />
                      Ligne
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-slate-800/60">
                  {lot.tasks.map((task, taskIdx) => {
                    const lineTotal = getTaskTotal(task);
                    const isUnitMenuOpen =
                      activeUnitSelector?.lotIdx === lotIdx && activeUnitSelector?.taskIdx === taskIdx;

                    return (
                      <div
                        key={taskIdx}
                        className="p-3 md:p-3.5 hover:bg-slate-800/20 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                      >
                        <div className="flex-1 space-y-1">
                          <input
                            type="text"
                            value={task.description}
                            onChange={(e) => updateTaskField(lotIdx, taskIdx, 'description', e.target.value)}
                            className="bg-transparent text-xs md:text-sm text-slate-100 font-medium focus:bg-slate-800/80 focus:ring-1 focus:ring-amber-500/50 rounded px-2 py-1 w-full border border-transparent hover:border-slate-700/60 transition-all"
                            placeholder="Désignation des travaux..."
                          />
                          <input
                            type="text"
                            value={task.notes || ''}
                            onChange={(e) => updateTaskField(lotIdx, taskIdx, 'notes', e.target.value)}
                            placeholder="+ Précision technique, contrainte ou matériau..."
                            className="text-[11px] text-slate-400 bg-transparent focus:bg-slate-800/80 focus:ring-1 focus:ring-amber-500/50 rounded px-2 py-0.5 w-full border border-transparent hover:border-slate-800 transition-all"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-2 self-end lg:self-center shrink-0">
                          {/* Quantité */}
                          <div className="flex flex-col items-center">
                            <span className="text-[9px] uppercase tracking-wider text-slate-500 mb-0.5 font-semibold">Qté</span>
                            <input
                              type="text"
                              value={task.quantity}
                              onChange={(e) => updateTaskField(lotIdx, taskIdx, 'quantity', e.target.value)}
                              placeholder="0"
                              className="w-16 bg-slate-900 border border-slate-700 focus:border-amber-400 text-amber-300 font-bold text-center text-xs md:text-sm rounded-lg py-1 px-1 focus:outline-none focus:ring-1 focus:ring-amber-400"
                            />
                          </div>

                          {/* Unité */}
                          <div className="flex flex-col items-center relative">
                            <span className="text-[9px] uppercase tracking-wider text-slate-500 mb-0.5 font-semibold">Unité</span>
                            <button
                              type="button"
                              onClick={() =>
                                setActiveUnitSelector(isUnitMenuOpen ? null : { lotIdx, taskIdx })
                              }
                              className="min-w-[56px] bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold rounded-lg px-2 py-1 flex items-center justify-between gap-1 transition-all h-[30px]"
                            >
                              <span>{task.unit || 'u'}</span>
                              <ChevronDown className="w-3 h-3 text-slate-400" />
                            </button>

                            {isUnitMenuOpen && (
                              <div className="absolute right-0 bottom-full mb-1 z-50 w-64 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-2.5 space-y-2 text-xs">
                                <div className="text-[10px] font-bold text-slate-400 px-1 uppercase tracking-wider flex items-center gap-1">
                                  <Globe className="w-3 h-3 text-amber-400" />
                                  Unité de mesure
                                </div>
                                <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
                                  {INTERNATIONAL_UNITS.map((group, gIdx) => (
                                    <div key={gIdx} className="space-y-1">
                                      <div className="text-[10px] text-slate-500 font-medium px-1">
                                        {group.category}
                                      </div>
                                      <div className="flex flex-wrap gap-1">
                                        {group.units.map((u) => (
                                          <button
                                            key={u}
                                            type="button"
                                            onClick={() => {
                                              updateTaskField(lotIdx, taskIdx, 'unit', u);
                                              setActiveUnitSelector(null);
                                            }}
                                            className={`px-2 py-0.5 rounded text-xs transition-all ${
                                              task.unit === u
                                                ? 'bg-amber-500 text-slate-950 font-bold'
                                                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                                            }`}
                                          >
                                            {u}
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                                <div className="pt-2 border-t border-slate-800">
                                  <input
                                    type="text"
                                    placeholder="Autre unité..."
                                    value={task.unit}
                                    onChange={(e) => updateTaskField(lotIdx, taskIdx, 'unit', e.target.value)}
                                    className="w-full bg-slate-950 border border-slate-700 text-white rounded px-2 py-1 text-xs focus:ring-1 focus:ring-amber-400 outline-none"
                                  />
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Prix Unitaire HT */}
                          <div className="flex flex-col items-center">
                            <span className="text-[9px] uppercase tracking-wider text-slate-500 mb-0.5 font-semibold">P.U. HT</span>
                            <div className="relative">
                              <input
                                type="text"
                                value={task.unit_price !== undefined ? task.unit_price : ''}
                                onChange={(e) => updateTaskField(lotIdx, taskIdx, 'unit_price', e.target.value)}
                                placeholder="0.00"
                                className="w-20 bg-slate-900 border border-slate-700 focus:border-amber-400 text-white font-bold text-right text-xs md:text-sm rounded-lg py-1 pr-5 pl-1 focus:outline-none focus:ring-1 focus:ring-amber-400"
                              />
                              <span className="absolute right-1.5 top-1.5 text-[10px] text-slate-400 pointer-events-none">
                                {currency}
                              </span>
                            </div>
                          </div>

                          {/* Total Ligne */}
                          <div className="flex flex-col items-end min-w-[75px] pl-1">
                            <span className="text-[9px] uppercase tracking-wider text-slate-500 mb-0.5 font-semibold">Total HT</span>
                            <span className="text-xs md:text-sm font-bold text-emerald-400 py-1">
                              {formatPrice(lineTotal)} {currency}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => deleteTask(lotIdx, taskIdx)}
                            className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all mt-3"
                            title="Supprimer la prestation"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* TABLEAU DE BORD FINANCIER & CONFIGURATION FISCALE UNIVERSELLE */}
      <div className="bg-gradient-to-br from-slate-950 to-slate-900 border-2 border-slate-700 rounded-2xl p-4 sm:p-6 space-y-5 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Coins className="w-5 h-5 text-amber-400" />
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">
              Récapitulatif Financier & Fiscal
            </h4>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Préréglages fiscaux internationaux */}
            <div className="flex items-center gap-1.5 bg-slate-800/80 px-2.5 py-1 rounded-xl border border-slate-700 text-xs">
              <Globe className="w-3.5 h-3.5 text-amber-400" />
              <select
                onChange={(e) => {
                  const preset = TAX_PRESETS.find(p => p.label === e.target.value);
                  if (preset) applyPreset(preset);
                }}
                className="bg-transparent text-amber-300 font-bold focus:outline-none cursor-pointer text-xs"
                defaultValue=""
              >
                <option value="" disabled className="bg-slate-900 text-slate-400">
                  🌍 Choisir un régime fiscal / pays...
                </option>
                {TAX_PRESETS.map((p, idx) => (
                  <option key={idx} value={p.label} className="bg-slate-900 text-white">
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Bouton Paramètres fiscaux avancés */}
            <button
              type="button"
              onClick={() => setShowTaxModal(!showTaxModal)}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1 rounded-xl border border-slate-700 text-xs font-semibold transition-all"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
              <span>Personnaliser taxes</span>
            </button>
          </div>
        </div>

        {/* MODAL / VOLET DE PERSONNALISATION DES TAXES */}
        {showTaxModal && (
          <div className="bg-slate-900/95 border border-slate-700 rounded-xl p-4 space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Percent className="w-4 h-4 text-amber-400" />
                Configuration sur-mesure des taxes
              </span>
              <button
                type="button"
                onClick={() => setShowTaxModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Devise */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Devise monétaire</label>
                <select
                  value={currency}
                  onChange={(e) => {
                    setCurrency(e.target.value);
                    handleSave(analysis, e.target.value, tax1, tax2);
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-amber-300 font-bold"
                >
                  {CURRENCIES.map((c, i) => (
                    <option key={i} value={c.symbol}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Taxe 1 (ex: TVA ou TPS) */}
              <div className="space-y-1 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
                <label className="text-[10px] font-bold text-slate-400 uppercase block">Taxe Principale (Taxe 1)</label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={tax1.name}
                    placeholder="Nom (ex: TPS, TVA)"
                    onChange={(e) => {
                      const updated = { ...tax1, name: e.target.value };
                      setTax1(updated);
                      handleSave(analysis, currency, updated, tax2);
                    }}
                    className="w-1/2 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white font-semibold"
                  />
                  <div className="relative w-1/2">
                    <input
                      type="number"
                      step="0.001"
                      value={tax1.rate}
                      placeholder="%"
                      onChange={(e) => {
                        const updated = { ...tax1, rate: parseFloat(e.target.value) || 0 };
                        setTax1(updated);
                        handleSave(analysis, currency, updated, tax2);
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-amber-300 font-bold"
                    />
                    <span className="absolute right-2 top-1 text-xs text-slate-500">%</span>
                  </div>
                </div>
              </div>

              {/* Taxe 2 (ex: TVQ ou Taxe locale USA) */}
              <div className="space-y-1 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">2ème Taxe (Optionnelle)</label>
                  {tax2 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setTax2(null);
                        handleSave(analysis, currency, tax1, null);
                      }}
                      className="text-[10px] text-red-400 hover:underline"
                    >
                      Supprimer
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const newTax = { name: 'TVQ', rate: 9.975 };
                        setTax2(newTax);
                        handleSave(analysis, currency, tax1, newTax);
                      }}
                      className="text-[10px] text-amber-400 hover:underline font-bold"
                    >
                      + Activer 2ème taxe
                    </button>
                  )}
                </div>

                {tax2 ? (
                  <div className="flex gap-1.5 mt-1">
                    <input
                      type="text"
                      value={tax2.name}
                      placeholder="Nom (ex: TVQ)"
                      onChange={(e) => {
                        const updated = { ...tax2, name: e.target.value };
                        setTax2(updated);
                        handleSave(analysis, currency, tax1, updated);
                      }}
                      className="w-1/2 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white font-semibold"
                    />
                    <div className="relative w-1/2">
                      <input
                        type="number"
                        step="0.001"
                        value={tax2.rate}
                        placeholder="%"
                        onChange={(e) => {
                          const updated = { ...tax2, rate: parseFloat(e.target.value) || 0 };
                          setTax2(updated);
                          handleSave(analysis, currency, tax1, updated);
                        }}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-amber-300 font-bold"
                      />
                      <span className="absolute right-2 top-1 text-xs text-slate-500">%</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500 italic pt-1">Aucune 2ème taxe active</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* AFFICHAGE DES TOTAUX FINANCIERS */}
        <div className={`grid grid-cols-1 ${tax2 ? 'sm:grid-cols-4' : 'sm:grid-cols-3'} gap-3 pt-1`}>
          {/* Total HT */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-center sm:text-left">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Total Général HT</span>
            <span className="text-lg sm:text-xl font-bold text-white mt-1 block">
              {formatPrice(totalHT)} {currency}
            </span>
          </div>

          {/* Taxe 1 */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-center sm:text-left">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
              {tax1.name} ({tax1.rate} %)
            </span>
            <span className="text-lg sm:text-xl font-bold text-slate-300 mt-1 block">
              {formatPrice(tax1Amount)} {currency}
            </span>
          </div>

          {/* Taxe 2 si présente */}
          {tax2 && (
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-center sm:text-left">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                {tax2.name} ({tax2.rate} %)
              </span>
              <span className="text-lg sm:text-xl font-bold text-slate-300 mt-1 block">
                {formatPrice(tax2Amount)} {currency}
              </span>
            </div>
          )}

          {/* Total TTC */}
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-center sm:text-left">
            <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider block">
              Total Estimatif TTC
            </span>
            <span className="text-xl sm:text-2xl font-black text-amber-300 mt-1 block">
              {formatPrice(totalTTC)} {currency}
            </span>
          </div>
        </div>
      </div>

      {/* Checklist */}
      {missingList.length > 0 && (
        <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Points à vérifier / Cotes manquantes
            </h4>
            <span className="text-[11px] text-slate-400">
              {missingList.filter((i) => i.checked).length} / {missingList.length} vérifié(s)
            </span>
          </div>

          <div className="space-y-2">
            {missingList.map((info, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => toggleMissingInfo(idx)}
                className={`w-full text-left flex items-start gap-2.5 p-2 rounded-lg text-xs transition-all border ${
                  info.checked
                    ? 'bg-emerald-950/20 border-emerald-500/30 text-slate-400 line-through'
                    : 'bg-slate-900/60 border-slate-800/80 text-slate-200 hover:border-amber-500/40'
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  {info.checked ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Circle className="w-4 h-4 text-amber-400/60" />
                  )}
                </div>
                <span className="leading-relaxed">{info.text}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Recommandations DTU */}
      {analysis.recommendations && analysis.recommendations.length > 0 && (
        <div className="bg-blue-500/5 border border-blue-500/20 rounded-xl p-4 space-y-2">
          <h4 className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
            <Lightbulb className="w-4 h-4" />
            Recommandations Techniques & DTU
          </h4>
          <ul className="space-y-1.5 text-xs text-slate-300">
            {analysis.recommendations.map((rec, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-blue-400 font-bold shrink-0">•</span>
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}