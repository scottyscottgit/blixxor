'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  MapPin, 
  Clock, 
  DollarSign, 
  FileText, 
  Layers, 
  Wrench, 
  CheckCircle2, 
  AlertTriangle,
  Download,
  Loader2,
  Edit3,
  Plus,
  Trash2,
  Save,
  Globe,
  FileSignature
} from 'lucide-react';
import { updateProjectAnalysisAction } from '@/app/projects/[id]/actions';
import { saveProjectDetailToCache, getProjectDetailFromCache } from '@/lib/offlineCache';
import InTheBlackBanner from '@/components/InTheBlackBanner';
import type { ChangeOrder } from '@/app/projects/[id]/changeOrderActions';

export interface CompanySettings {
  company_name?: string;
  phone?: string;
  email?: string;
  address?: string;
  siret?: string;
  license_number?: string;
  insurance_decennale?: string;
  insurance_policy_number?: string;
  logo_url?: string;
  default_tva?: number;
  payment_details?: string;
  target_margin_percent?: number;
  default_op_markup?: number;
  overtime_multiplier?: number;
  labor_rates?: Array<{ id: string; role: string; hourly_rate: number; unit: string }>;
}

export interface ProjectMetadata {
  id: string;
  name: string;
  client_name?: string;
  address?: string;
  client_email?: string;
  client_phone?: string;
  created_at: string;
}

export interface TaskItem {
  id?: string;
  task: string;
  description?: string;
  notes?: string;
  quantity?: number;
  unit?: string;
  labor_cost?: number;
  material_cost?: number;
  labor_price?: number;
  material_price?: number;
  estimated_hours?: number;
  unit_price?: number;
  hours?: number;
}

export interface TaskCategory {
  category: string;
  tasks: TaskItem[];
}

export interface AnalysisData {
  summary?: string;
  lots?: TaskCategory[];
  total_ht?: number;
  total_ttc?: number;
  tva_rate?: number;
  discount_rate?: number;
  currency_symbol?: string;
  tax_label?: string;
  markup_rate?: number;
  notes?: string[];
  risks?: string[];
  recommendations?: string[];
  materials?: string[];
  timeline_weeks?: number;
}

export interface ReportViewProps {
  changeOrders?: ChangeOrder[];
  project: ProjectMetadata;
  analysis?: AnalysisData | any;
  companySettings?: CompanySettings;
  company?: CompanySettings;
  notes?: any[];
  initialDocType?: 'internal' | 'visit' | 'quote' | 'client';
}

const COMMON_UNITS = [
  { label: 'EA - Each / Item / Unité', value: 'EA' },
  { label: 'LF - Linear Feet (Pieds linéaires)', value: 'LF' },
  { label: 'SF - Square Feet (Pieds carrés)', value: 'SF' },
  { label: 'CY - Cubic Yard (Volume)', value: 'CY' },
  { label: 'CF - Cubic Feet', value: 'CF' },
  { label: 'MH / HR - Man-Hour / Heures', value: 'MH' },
  { label: 'LS - Lump Sum (Forfait global)', value: 'LS' },
  { label: 'GAL - Gallons', value: 'GAL' },
  { label: 'TON - Short Ton / Tonne', value: 'TON' },
  { label: '坪 - Tsubo (~3.305 m² Japon)', value: '坪' },
  { label: '畳 - Jō / Tatami (~1.65 m²)', value: '畳' },
  { label: '人工 - Ninku (Journée homme Japon)', value: '人工' },
  { label: '式 - Shiki (Forfait Japon)', value: '式' },
  { label: '本 - Hon (Câbles / Tuyaux Japon)', value: '本' },
  { label: '平米 - Heibei (m² Japon)', value: '平米' },
  { label: '立米 - Ryūbei (m³ Japon)', value: '立米' },
  { label: '평 - Pyeong (~3.306 m² Corée)', value: '평' },
  { label: '품 - Poom (Journée ouvrier Corée)', value: '품' },
  { label: '식 - Sik (Forfait Corée)', value: '식' },
  { label: '개 - Gae (Unité Corée)', value: '개' },
  { label: 'SQM - Square Meter (m² GCC)', value: 'SQM' },
  { label: 'LM - Linear Meter (GCC)', value: 'LM' },
  { label: 'CUM - Cubic Meter (m³ GCC)', value: 'CUM' },
  { label: 'NOS - Numbers (GCC)', value: 'NOS' },
  { label: 'm² - Mètre carré', value: 'm²' },
  { label: 'ml - Mètre linéaire', value: 'ml' },
  { label: 'm³ - Mètre cube', value: 'm³' },
  { label: 'u - Unité', value: 'u' },
  { label: 'h - Heure', value: 'h' },
  { label: 'j - Jour', value: 'j' }
];

const CURRENCIES = [
  { label: '$ USD - United States', symbol: '$' },
  { label: '¥ JPY - Japan (日本円)', symbol: '¥' },
  { label: '₩ KRW - South Korea (원)', symbol: '₩' },
  { label: 'AED - UAE Dirham', symbol: 'AED' },
  { label: 'SAR - Saudi Riyal', symbol: 'SAR' },
  { label: 'A$ AUD - Australia', symbol: 'A$' },
  { label: '£ GBP - United Kingdom', symbol: '£' },
  { label: '€ EUR - Eurozone', symbol: '€' },
  { label: 'CHF - Switzerland', symbol: 'CHF' }
];

const MARKET_PRESETS = [
  { name: '🇺🇸 US Commercial', currency: '$', taxRate: 8.25, taxLabel: 'Sales Tax' },
  { name: '🇯🇵 Japan Fabs', currency: '¥', taxRate: 10, taxLabel: '消費税' },
  { name: '🇰🇷 Korea Tech', currency: '₩', taxRate: 10, taxLabel: '부가세' },
  { name: '🇦🇪 GCC / UAE', currency: 'AED', taxRate: 5, taxLabel: 'VAT' },
  { name: '🇸🇦 Saudi Vision', currency: 'SAR', taxRate: 15, taxLabel: 'VAT' },
  { name: '🇦🇺 Australia FIFO', currency: 'A$', taxRate: 10, taxLabel: 'GST' },
  { name: '🇪🇺 Europe Standard', currency: '€', taxRate: 20, taxLabel: 'TVA' }
];

function formatMoney(amount: number, currency: string): string {
  const isZeroDecimal = currency === '¥' || currency === '₩' || currency === 'JPY' || currency === 'KRW';
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: isZeroDecimal ? 0 : 2,
    maximumFractionDigits: isZeroDecimal ? 0 : 2,
  });
  if (['$', '£', '¥', '₩', 'A$'].includes(currency)) {
    return `${currency}${formatted}`;
  }
  return `${formatted} ${currency}`;
}

export default function ReportView({ 
  project, 
  analysis: initialAnalysis, 
  companySettings, 
  company,
  initialDocType,
  changeOrders = []
}: ReportViewProps) {
  const activeCompany = companySettings || company;

  const [activeTab, setActiveTab] = useState<'quote' | 'client' | 'internal'>(() => {
    if (initialDocType === 'quote') return 'quote';
    if (initialDocType === 'visit') return 'client';
    if (initialDocType === 'internal') return 'internal';
    return 'quote';
  });

  const [isExporting, setIsExporting] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [data, setData] = useState<AnalysisData>(() => initialAnalysis || {});
  const [currency, setCurrency] = useState<string>(initialAnalysis?.currency_symbol || '$');
  const [taxRate, setTaxRate] = useState<number>(initialAnalysis?.tva_rate ?? activeCompany?.default_tva ?? 0);
  const [taxLabel, setTaxLabel] = useState<string>(initialAnalysis?.tax_label || 'Sales Tax');
  const [discountRate, setDiscountRate] = useState<number>(initialAnalysis?.discount_rate || 0);
  const [markupRate, setMarkupRate] = useState<number>(initialAnalysis?.markup_rate || 0);

  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialAnalysis) {
      setData(initialAnalysis);
      if (initialAnalysis.currency_symbol) setCurrency(initialAnalysis.currency_symbol);
      if (initialAnalysis.tva_rate !== undefined) setTaxRate(initialAnalysis.tva_rate);
      if (initialAnalysis.tax_label) setTaxLabel(initialAnalysis.tax_label);
      if (initialAnalysis.discount_rate !== undefined) setDiscountRate(initialAnalysis.discount_rate);
      if (initialAnalysis.markup_rate !== undefined) setMarkupRate(initialAnalysis.markup_rate);
    }
  }, [initialAnalysis]);

  const totals = useMemo(() => {
    let subtotalRaw = 0;
    let totalLabor = 0;
    let totalMaterials = 0;
    let totalHours = 0;

    if (data.lots && Array.isArray(data.lots)) {
      data.lots.forEach(lot => {
        if (lot.tasks && Array.isArray(lot.tasks)) {
          lot.tasks.forEach(t => {
            const qty = Number(t.quantity) || 1;
            const unitP = Number(t.unit_price) || 0;
            const laborC = Number(t.labor_cost ?? t.labor_price) || 0;
            const matC = Number(t.material_cost ?? t.material_price) || 0;
            const hrs = Number(t.hours ?? t.estimated_hours) || 0;

            const lineTotal = unitP > 0 ? qty * unitP : laborC + matC;
            subtotalRaw += lineTotal;
            totalLabor += laborC * qty;
            totalMaterials += matC * qty;
            totalHours += hrs * qty;
          });
        }
      });
    }

    // Consolidation des avenants validés et signés
    const signedOrders = (changeOrders || []).filter(o => o.status === 'signed');
    let changeOrdersSellingTotal = 0;
    let changeOrdersLaborCost = 0;
    let changeOrdersMaterialCost = 0;
    let changeOrdersHours = 0;

    signedOrders.forEach(co => {
      const hrs = Number(co.total_hours) || 0;
      const rate = Number(co.hourly_rate) || 48;
      const mat = Number(co.material_cost) || 0;
      const price = Number(co.selling_price) || 0;

      changeOrdersHours += hrs;
      changeOrdersLaborCost += hrs * rate;
      changeOrdersMaterialCost += mat;
      changeOrdersSellingTotal += price;
    });

    const markupAmount = markupRate > 0 ? (subtotalRaw * markupRate) / 100 : 0;
    const subtotalWithMarkup = subtotalRaw + markupAmount;
    const discountAmount = discountRate > 0 ? (subtotalWithMarkup * discountRate) / 100 : 0;
    const netBaseSubtotal = Math.max(0, subtotalWithMarkup - discountAmount);

    // Total net consolidé avec avenants
    const netSubtotal = netBaseSubtotal + changeOrdersSellingTotal;
    const taxAmount = (netSubtotal * (Number(taxRate) || 0)) / 100;
    const grandTotal = netSubtotal + taxAmount;
    const deposit30 = grandTotal * 0.3;

    return {
      subtotalRaw,
      markupAmount,
      subtotalWithMarkup,
      discountAmount,
      netBaseSubtotal,
      changeOrdersSellingTotal,
      signedOrdersCount: signedOrders.length,
      netSubtotal,
      taxAmount,
      grandTotal,
      deposit30,
      totalLabor: totalLabor + changeOrdersLaborCost,
      totalMaterials: totalMaterials + changeOrdersMaterialCost,
      totalHours: totalHours + changeOrdersHours,
    };
  }, [data.lots, discountRate, markupRate, taxRate, changeOrders]);

  const applyMarketPreset = (preset: typeof MARKET_PRESETS[0]) => {
    setCurrency(preset.currency);
    setTaxRate(preset.taxRate);
    setTaxLabel(preset.taxLabel);
  };

  const handleTaskChange = (lotIndex: number, taskIndex: number, field: keyof TaskItem, value: any) => {
    setData(prev => {
      const newLots = [...(prev.lots || [])];
      const targetLot = { ...newLots[lotIndex] };
      const newTasks = [...targetLot.tasks];
      const targetTask = { ...newTasks[taskIndex], [field]: value };

      if (field === 'quantity' || field === 'unit_price') {
        const q = field === 'quantity' ? Number(value) : Number(targetTask.quantity || 1);
        const up = field === 'unit_price' ? Number(value) : Number(targetTask.unit_price || 0);
        if (up > 0) {
          targetTask.labor_cost = Math.round((q * up * 0.5) * 100) / 100;
          targetTask.material_cost = Math.round((q * up * 0.5) * 100) / 100;
        }
      }

      newTasks[taskIndex] = targetTask;
      targetLot.tasks = newTasks;
      newLots[lotIndex] = targetLot;
      return { ...prev, lots: newLots };
    });
  };

  const handleLotCategoryChange = (lotIndex: number, newCategory: string) => {
    setData(prev => {
      const newLots = [...(prev.lots || [])];
      newLots[lotIndex] = { ...newLots[lotIndex], category: newCategory };
      return { ...prev, lots: newLots };
    });
  };

  const handleAddTask = (lotIndex: number) => {
    setData(prev => {
      const newLots = [...(prev.lots || [])];
      const targetLot = { ...newLots[lotIndex] };
      const isZeroDec = currency === '¥' || currency === '₩';
      targetLot.tasks = [
        ...targetLot.tasks,
        {
          task: 'Nouvel élément / Scope Item',
          description: '',
          quantity: 1,
          unit: 'EA',
          unit_price: isZeroDec ? 25000 : 150,
          labor_cost: isZeroDec ? 12500 : 75,
          material_cost: isZeroDec ? 12500 : 75,
          hours: 2,
        }
      ];
      newLots[lotIndex] = targetLot;
      return { ...prev, lots: newLots };
    });
  };

  const handleDeleteTask = (lotIndex: number, taskIndex: number) => {
    setData(prev => {
      const newLots = [...(prev.lots || [])];
      const targetLot = { ...newLots[lotIndex] };
      targetLot.tasks = targetLot.tasks.filter((_, idx) => idx !== taskIndex);
      newLots[lotIndex] = targetLot;
      return { ...prev, lots: newLots };
    });
  };

  const handleAddLot = () => {
    setData(prev => {
      const isZeroDec = currency === '¥' || currency === '₩';
      const newLots = [
        ...(prev.lots || []),
        {
          category: `Phase / Lot ${(prev.lots?.length || 0) + 1}`,
          tasks: [
            {
              task: 'Prestation principale / Scope Deliverable',
              description: '',
              quantity: 1,
              unit: 'LS',
              unit_price: isZeroDec ? 100000 : 500,
              labor_cost: isZeroDec ? 60000 : 300,
              material_cost: isZeroDec ? 40000 : 200,
              hours: 4,
            }
          ]
        }
      ];
      return { ...prev, lots: newLots };
    });
  };

  const handleDeleteLot = (lotIndex: number) => {
    setData(prev => {
      const newLots = (prev.lots || []).filter((_, idx) => idx !== lotIndex);
      return { ...prev, lots: newLots };
    });
  };

  const handleSaveChanges = async () => {
    setIsSaving(true);
    setSaveSuccess(false);

    const updatedAnalysis: AnalysisData = {
      ...data,
      total_ht: totals.netSubtotal,
      total_ttc: totals.grandTotal,
      tva_rate: taxRate,
      tax_label: taxLabel,
      discount_rate: discountRate,
      markup_rate: markupRate,
      currency_symbol: currency,
    };

    try {
      if (navigator.onLine) {
        await updateProjectAnalysisAction(project.id, { ...updatedAnalysis, lots: updatedAnalysis.lots ?? [] });
      }

      const cachedBundle = await getProjectDetailFromCache(project.id);
      if (cachedBundle) {
        await saveProjectDetailToCache({
          ...cachedBundle,
          analysis: updatedAnalysis,
        });
      }

      setData(updatedAnalysis);
      setIsEditMode(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err) {
      console.error('Erreur sauvegarde chiffrage :', err);
      alert('Erreur lors de la sauvegarde.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportPDF = async () => {
    if (!reportRef.current) return;
    setIsExporting(true);

    try {
      const html2canvasPro = (await import('html2canvas-pro')).default;
      const { jsPDF } = await import('jspdf');

      const canvas = await html2canvasPro(reportRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4',
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pdfWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pdfHeight;
      }

      const cleanProjectName = project.name.replace(/[^a-zA-Z0-9_-]/g, '_');
      pdf.save(`Quote_${cleanProjectName}.pdf`);
    } catch (error) {
      console.error('Erreur export PDF :', error);
      alert('Impossible de générer le PDF.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="bg-[#09090b] border border-white/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-1.5 p-1 bg-white/5 border border-white/10 rounded-xl overflow-x-auto max-w-full">
          <button
            onClick={() => setActiveTab('quote')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs md:text-sm font-semibold transition-all whitespace-nowrap ${
              activeTab === 'quote'
                ? 'bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white shadow-lg shadow-fuchsia-500/20'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <DollarSign className="w-4 h-4 text-emerald-400" />
            <span>Devis / Scope & Chiffrage</span>
          </button>

          <button
            onClick={() => setActiveTab('client')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs md:text-sm font-semibold transition-all whitespace-nowrap ${
              activeTab === 'client'
                ? 'bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white shadow-lg shadow-fuchsia-500/20'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <FileText className="w-4 h-4 text-fuchsia-400" />
            <span>Synthèse Client</span>
          </button>

          <button
            onClick={() => setActiveTab('internal')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs md:text-sm font-semibold transition-all whitespace-nowrap ${
              activeTab === 'internal'
                ? 'bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white shadow-lg shadow-fuchsia-500/20'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Wrench className="w-4 h-4 text-amber-400" />
            <span>Déboursé Interne</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          {saveSuccess && (
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-emerald-400 font-medium px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
              <CheckCircle2 className="w-3.5 h-3.5" /> Enregistré !
            </span>
          )}

          <button
            onClick={() => setIsEditMode(!isEditMode)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs md:text-sm font-semibold border transition-all ${
              isEditMode
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-lg shadow-amber-500/10'
                : 'bg-white/5 hover:bg-white/10 text-zinc-300 border-white/10 hover:text-white'
            }`}
          >
            <Edit3 className="w-4 h-4" />
            <span>{isEditMode ? 'Terminer ajustement' : 'Ajuster chiffrage & unités'}</span>
          </button>

          {isEditMode && (
            <button
              onClick={handleSaveChanges}
              disabled={isSaving}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs md:text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20 transition-all disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Sauvegarder</span>
            </button>
          )}

          <button
            onClick={handleExportPDF}
            disabled={isExporting}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-fuchsia-600 to-violet-600 hover:from-fuchsia-500 hover:to-violet-500 text-white rounded-xl text-xs md:text-sm font-semibold shadow-lg shadow-fuchsia-600/20 transition-all disabled:opacity-50"
          >
            {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span className="hidden sm:inline">Exporter PDF</span>
          </button>
        </div>
      </div>

            {/* 💎 Bandeau Dynamique de Rentabilité « In the Black » */}
      <InTheBlackBanner
        netSubtotal={totals.netSubtotal}
        totalLabor={totals.totalLabor}
        totalMaterials={totals.totalMaterials}
        targetMarginPercent={(activeCompany as any)?.target_margin_percent ?? 30}
        currency={currency}
        formatMoney={formatMoney}
      />

      {/* Global Market Engine, Currency, Tax & Markup Bar */}
      {isEditMode && (
        <div className="bg-[#121118] border border-fuchsia-500/30 rounded-2xl p-4 md:p-5 shadow-2xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div className="flex items-center gap-2 text-fuchsia-300 text-sm font-bold">
              <Globe className="w-4 h-4" />
              <span>Paramètres Marché & Unités Internationales</span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto py-1 max-w-full">
              <span className="text-[10px] text-zinc-400 font-semibold uppercase shrink-0 mr-1">Préréglage :</span>
              {MARKET_PRESETS.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => applyMarketPreset(p)}
                  className="px-2 py-0.5 rounded-md bg-white/5 hover:bg-white/15 border border-white/10 text-[11px] text-zinc-300 hover:text-white whitespace-nowrap transition-colors"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                Devise / Currency
              </label>
              <select
                value={currency}
                onChange={e => setCurrency(e.target.value)}
                className="w-full bg-[#09090b] border border-white/15 rounded-xl px-3 py-2 text-xs md:text-sm text-white focus:outline-none focus:border-fuchsia-500"
              >
                {CURRENCIES.map(c => (
                  <option key={c.symbol} value={c.symbol}>{c.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                Tax Label (Sales Tax / 消費税 / VAT)
              </label>
              <input
                type="text"
                value={taxLabel}
                onChange={e => setTaxLabel(e.target.value)}
                className="w-full bg-[#09090b] border border-white/15 rounded-xl px-3 py-2 text-xs md:text-sm text-white focus:outline-none focus:border-fuchsia-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                Tax Rate (%)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={taxRate}
                  onChange={e => setTaxRate(Number(e.target.value) || 0)}
                  className="w-full bg-[#09090b] border border-white/15 rounded-xl px-3 py-2 text-xs md:text-sm text-white focus:outline-none focus:border-fuchsia-500 pr-8"
                />
                <span className="absolute right-3 top-2.5 text-xs text-zinc-400">%</span>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                O&P Markup / Remise (%)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={markupRate}
                  onChange={e => setMarkupRate(Number(e.target.value) || 0)}
                  placeholder="+ O&P %"
                  className="w-full bg-[#09090b] border border-emerald-500/30 rounded-xl px-2.5 py-2 text-xs text-emerald-400 focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={discountRate}
                  onChange={e => setDiscountRate(Number(e.target.value) || 0)}
                  placeholder="- Remise %"
                  className="w-full bg-[#09090b] border border-fuchsia-500/30 rounded-xl px-2.5 py-2 text-xs text-fuchsia-400 focus:outline-none focus:border-fuchsia-500"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Document Preview */}
      <div className="flex justify-center overflow-x-auto pb-12">
        <div
          ref={reportRef}
          className="w-full max-w-[850px] bg-white text-zinc-900 rounded-2xl shadow-2xl p-8 md:p-12 transition-all border border-zinc-200"
          style={{ minHeight: '1100px' }}
        >
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-zinc-200 pb-8">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-fuchsia-600 to-violet-600 flex items-center justify-center text-white font-black text-xl">
                  B
                </div>
                <div>
                  <h1 className="text-xl font-black text-zinc-950 uppercase tracking-tight">
                    {activeCompany?.company_name || 'CONTRACTING & MISSION-CRITICAL SOLUTIONS'}
                  </h1>
                  <p className="text-xs text-zinc-500 font-medium">
                    {activeCompany?.siret ? `ID / License : ${activeCompany.siret}` : 'Industrial & Commercial Operations'}
                  </p>
                </div>
              </div>
              <div className="text-xs text-zinc-600 space-y-0.5 mt-3">
                {activeCompany?.address && <p>{activeCompany.address}</p>}
                <p>
                  {activeCompany?.phone && <span>Tél : {activeCompany.phone} </span>}
                  {activeCompany?.email && <span>• Email : {activeCompany.email}</span>}
                </p>
              </div>
            </div>

            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 text-right min-w-[220px]">
              <span className="inline-block px-2.5 py-0.5 bg-fuchsia-100 text-fuchsia-800 text-[11px] font-bold rounded-full mb-1.5 uppercase">
                {activeTab === 'quote' && 'Scope & Quote / 御見積書'}
                {activeTab === 'client' && 'Executive Summary / 概要'}
                {activeTab === 'internal' && 'Cost Breakdown / 原価内訳'}
              </span>
              <p className="text-sm font-bold text-zinc-900">REF DEV-{project.id.slice(0, 8).toUpperCase()}</p>
              <p className="text-xs text-zinc-500 mt-1">
                Date : {new Date(project.created_at).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })}
              </p>
              <p className="text-xs text-zinc-500">Validity : 30 Days</p>
            </div>
          </div>

          {/* Client & Jobsite Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 my-6 p-4 bg-zinc-50 border border-zinc-200 rounded-xl">
            <div>
              <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-1">Client / Contractor</p>
              <p className="text-sm font-bold text-zinc-900">{project.client_name || 'Client Direct / GC'}</p>
              {project.client_email && <p className="text-xs text-zinc-600">{project.client_email}</p>}
              {project.client_phone && <p className="text-xs text-zinc-600">{project.client_phone}</p>}
            </div>

            <div>
              <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-1">Jobsite Location</p>
              <p className="text-sm font-bold text-zinc-900">{project.name}</p>
              <p className="text-xs text-zinc-600 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-fuchsia-600 shrink-0" />
                <span>{project.address || 'Facility Site Location'}</span>
              </p>
            </div>
          </div>

          {/* Project Summary */}
          {data.summary && (
            <div className="mb-6">
              <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">Scope Summary</h2>
              {isEditMode ? (
                <textarea
                  value={data.summary || ''}
                  onChange={e => setData(prev => ({ ...prev, summary: e.target.value }))}
                  rows={3}
                  className="w-full bg-zinc-50 border border-fuchsia-400 rounded-xl p-3 text-xs text-zinc-900 focus:outline-none"
                />
              ) : (
                <p className="text-xs text-zinc-700 leading-relaxed bg-zinc-50 p-3.5 rounded-xl border border-zinc-200">
                  {data.summary}
                </p>
              )}
            </div>
          )}

          {/* TAB 1: QUOTE VIEW */}
          {activeTab === 'quote' && (
            <div className="space-y-6">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b-2 border-zinc-900 text-[11px] font-black uppercase text-zinc-800">
                      <th className="py-2.5 px-3">Scope Item / Description</th>
                      <th className="py-2.5 px-2 text-center w-16">Qty</th>
                      <th className="py-2.5 px-2 text-center w-24">Unit</th>
                      <th className="py-2.5 px-3 text-right w-32">Unit Price</th>
                      <th className="py-2.5 px-3 text-right w-36">Total</th>
                      {isEditMode && <th className="py-2.5 px-1 text-center w-10"></th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 text-xs">
                    {(data.lots || []).map((lot, lotIndex) => (
                      <React.Fragment key={lotIndex}>
                        <tr className="bg-zinc-100 font-bold text-zinc-900">
                          <td colSpan={isEditMode ? 6 : 5} className="py-2 px-3">
                            <div className="flex items-center justify-between">
                              {isEditMode ? (
                                <input
                                  type="text"
                                  value={lot.category}
                                  onChange={e => handleLotCategoryChange(lotIndex, e.target.value)}
                                  className="bg-white border border-fuchsia-300 rounded px-2 py-1 text-xs font-bold text-zinc-900 w-2/3"
                                />
                              ) : (
                                <span>{lot.category}</span>
                              )}
                              {isEditMode && (
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => handleAddTask(lotIndex)}
                                    className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteLot(lotIndex)}
                                    className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>

                        {lot.tasks.map((task, taskIndex) => {
                          const qty = Number(task.quantity) || 1;
                          const up = Number(task.unit_price) || 0;
                          const lineTotal = up > 0 ? qty * up : (Number(task.labor_cost) || 0) + (Number(task.material_cost) || 0);

                          return (
                            <tr key={taskIndex} className="hover:bg-zinc-50 transition-colors">
                              <td className="py-2.5 px-3">
                                {isEditMode ? (
                                  <div className="space-y-1">
                                    <input
                                      type="text"
                                      value={task.task}
                                      onChange={e => handleTaskChange(lotIndex, taskIndex, 'task', e.target.value)}
                                      className="w-full bg-white border border-zinc-300 rounded px-2 py-1 text-xs font-medium text-zinc-900"
                                      placeholder="Scope item"
                                    />
                                    <input
                                      type="text"
                                      value={task.description || task.notes || ''}
                                      onChange={e => handleTaskChange(lotIndex, taskIndex, 'description', e.target.value)}
                                      className="w-full bg-white border border-zinc-200 rounded px-2 py-0.5 text-[11px] text-zinc-600"
                                      placeholder="Specifications"
                                    />
                                  </div>
                                ) : (
                                  <div>
                                    <p className="font-semibold text-zinc-900">{task.task}</p>
                                    {(task.description || task.notes) && (
                                      <p className="text-[11px] text-zinc-500 mt-0.5">{task.description || task.notes}</p>
                                    )}
                                  </div>
                                )}
                              </td>

                              <td className="py-2.5 px-2 text-center">
                                {isEditMode ? (
                                  <input
                                    type="number"
                                    min="0.1"
                                    step="0.1"
                                    value={task.quantity || 1}
                                    onChange={e => handleTaskChange(lotIndex, taskIndex, 'quantity', parseFloat(e.target.value) || 0)}
                                    className="w-14 bg-white border border-zinc-300 rounded px-1 py-1 text-xs text-center font-bold text-zinc-900"
                                  />
                                ) : (
                                  <span className="font-medium text-zinc-800">{qty}</span>
                                )}
                              </td>

                              <td className="py-2.5 px-2 text-center">
                                {isEditMode ? (
                                  <input
                                    type="text"
                                    list="unit-presets"
                                    value={task.unit || 'EA'}
                                    onChange={e => handleTaskChange(lotIndex, taskIndex, 'unit', e.target.value)}
                                    className="w-24 bg-white border border-zinc-300 rounded px-1.5 py-1 text-xs text-center font-bold text-zinc-900 uppercase"
                                  />
                                ) : (
                                  <span className="text-zinc-600 uppercase font-bold text-[11px]">{task.unit || 'EA'}</span>
                                )}
                              </td>

                              <td className="py-2.5 px-3 text-right">
                                {isEditMode ? (
                                  <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={task.unit_price || 0}
                                    onChange={e => handleTaskChange(lotIndex, taskIndex, 'unit_price', parseFloat(e.target.value) || 0)}
                                    className="w-28 bg-white border border-zinc-300 rounded px-2 py-1 text-xs text-right font-bold text-zinc-900"
                                  />
                                ) : (
                                  <span className="font-medium text-zinc-800">{formatMoney(up, currency)}</span>
                                )}
                              </td>

                              <td className="py-2.5 px-3 text-right font-bold text-zinc-900">
                                {formatMoney(lineTotal, currency)}
                              </td>

                              {isEditMode && (
                                <td className="py-2.5 px-1 text-center">
                                  <button
                                    onClick={() => handleDeleteTask(lotIndex, taskIndex)}
                                    className="p-1 text-zinc-400 hover:text-rose-600 rounded"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    ))}
                    {/* 💎 Ligne Avenants Signés validés */}

                    {changeOrders && changeOrders.filter(o => o.status === 'signed').length > 0 && (

                      <React.Fragment>

                        <tr className="bg-emerald-950/10 border-t-2 border-emerald-500 font-bold text-emerald-950">

                          <td colSpan={isEditMode ? 6 : 5} className="py-2.5 px-3">

                            <div className="flex items-center justify-between">

                              <div className="flex items-center gap-2 text-emerald-800 text-xs font-black uppercase tracking-wider">

                                <FileSignature className="w-4 h-4 text-emerald-600" />

                                <span>Avenants Signés & Travaux Supplémentaires ({changeOrders.filter(o => o.status === 'signed').length})</span>

                              </div>

                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-full uppercase tracking-wider">

                                Certifié Signé

                              </span>

                            </div>

                          </td>

                        </tr>

                        {changeOrders.filter(o => o.status === 'signed').map((co) => (

                          <tr key={co.id} className="hover:bg-emerald-50/50 bg-emerald-50/20 text-zinc-700 transition-colors">

                            <td className="py-2.5 px-3">

                              <div className="font-bold text-zinc-950 flex items-center gap-1.5">

                                <span>Avenant N°{co.order_number} : {co.title}</span>

                              </div>

                              {co.description && (

                                <p className="text-[11px] text-zinc-500 mt-0.5">{co.description}</p>

                              )}

                              <p className="text-[10px] text-emerald-700 mt-0.5 font-medium flex items-center gap-1">

                                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Signé par {co.signer_name || 'Client Direct'} {co.signed_at ? 'le ' + new Date(co.signed_at).toLocaleDateString() : ''}

                              </p>

                            </td>

                            <td className="py-2.5 px-2 text-center text-zinc-500 font-mono">1</td>

                            <td className="py-2.5 px-2 text-center text-zinc-400 font-mono">LS</td>

                            <td className="py-2.5 px-3 text-right font-mono text-zinc-600">{formatMoney(co.selling_price, currency)}</td>

                            <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700">{formatMoney(co.selling_price, currency)}</td>

                            {isEditMode && <td className="py-2.5 px-1"></td>}

                          </tr>

                        ))}

                      </React.Fragment>

                    )}

                  </tbody>
                </table>
              </div>

              {isEditMode && (
                <button
                  onClick={handleAddLot}
                  className="w-full py-2.5 border-2 border-dashed border-zinc-300 hover:border-fuchsia-500 rounded-xl text-xs font-bold text-zinc-600 hover:text-fuchsia-600 flex items-center justify-center gap-2 transition-all"
                >
                  <Plus className="w-4 h-4" /> Add Scope Category / Lot de travaux
                </button>
              )}

              {/* Totals */}
              <div className="flex justify-end pt-4 border-t border-zinc-200">
                <div className="w-full sm:w-80 space-y-2 text-xs">
                  <div className="flex justify-between py-1 text-zinc-600">
                    <span>Gross Subtotal</span>
                    <span className="font-semibold text-zinc-900">{formatMoney(totals.subtotalRaw, currency)}</span>
                  </div>

                  {totals.markupAmount > 0 && (
                    <div className="flex justify-between py-1 text-emerald-600 font-medium">
                      <span>Overhead & Profit (+{markupRate}%)</span>
                      <span>+{formatMoney(totals.markupAmount, currency)}</span>
                    </div>
                  )}

                  {totals.discountAmount > 0 && (
                    <div className="flex justify-between py-1 text-fuchsia-600 font-medium">
                      <span>Discount (-{discountRate}%)</span>
                      <span>-{formatMoney(totals.discountAmount, currency)}</span>
                    </div>
                  )}

                  {totals.changeOrdersSellingTotal > 0 && (
                    <div className="flex justify-between py-1.5 px-2 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 font-bold">
                      <span className="flex items-center gap-1.5">
                        <FileSignature className="w-3.5 h-3.5 text-emerald-600" /> Avenants Signés ({totals.signedOrdersCount})
                      </span>
                      <span>+{formatMoney(totals.changeOrdersSellingTotal, currency)}</span>
                    </div>
                  )}
                  <div className="flex justify-between py-1 border-t border-zinc-100 font-bold text-zinc-900">
                    <span>Net Subtotal</span>
                    <span>{formatMoney(totals.netSubtotal, currency)}</span>
                  </div>

                  <div className="flex justify-between py-1 text-zinc-600">
                    <span>{taxLabel} ({taxRate}%)</span>
                    <span className="font-semibold text-zinc-900">{formatMoney(totals.taxAmount, currency)}</span>
                  </div>

                  <div className="flex justify-between py-2 border-t-2 border-zinc-900 text-sm font-black text-zinc-950">
                    <span>GRAND TOTAL</span>
                    <span className="text-fuchsia-600">{formatMoney(totals.grandTotal, currency)}</span>
                  </div>

                  <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-xl space-y-1 text-[11px] text-zinc-600 mt-2">
                    <p className="font-bold text-zinc-900">Payment Terms :</p>
                    <p>• Initial Deposit (30%) : <strong className="text-zinc-950">{formatMoney(totals.deposit30, currency)}</strong></p>
                    <p>• Balance due upon scope completion.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CLIENT SYNTHESIS */}
          {activeTab === 'client' && (
            <div className="space-y-6">
              {data.recommendations && data.recommendations.length > 0 && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                  <h3 className="text-xs font-bold text-emerald-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Quality & Engineering Specifications
                  </h3>
                  <ul className="text-xs text-emerald-800 space-y-1.5 list-disc list-inside">
                    {data.recommendations.map((rec, idx) => (
                      <li key={idx}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}

              {data.materials && data.materials.length > 0 && (
                <div className="p-4 bg-zinc-50 border border-zinc-200 rounded-xl">
                  <h3 className="text-xs font-bold text-zinc-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-fuchsia-600" />
                    Approved Materials & Components
                  </h3>
                  <ul className="text-xs text-zinc-700 space-y-1.5 list-disc list-inside">
                    {data.materials.map((mat, idx) => (
                      <li key={idx}>{mat}</li>
                    ))}
                  </ul>
                </div>
              )}

              {data.timeline_weeks && (
                <div className="p-4 bg-violet-50 border border-violet-200 rounded-xl flex items-center gap-3">
                  <Clock className="w-5 h-5 text-violet-600 shrink-0" />
                  <div>
                    <h3 className="text-xs font-bold text-violet-900 uppercase">Estimated Timeline</h3>
                    <p className="text-xs text-violet-800">{data.timeline_weeks} weeks from notice to proceed.</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: INTERNAL DEBOURSE */}
          {activeTab === 'internal' && (
            <div className="space-y-6">
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
                <h3 className="text-xs font-bold text-amber-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  Internal Cost Breakdown & Gross Margin
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-3">
                  <div className="bg-white p-3 rounded-lg border border-amber-200">
                    <p className="text-[11px] text-zinc-500 uppercase font-semibold">Total Labor Cost</p>
                    <p className="text-base font-black text-zinc-900">{formatMoney(totals.totalLabor, currency)}</p>
                    <p className="text-[10px] text-zinc-400 mt-0.5">{totals.totalHours} estimated hours</p>
                  </div>

                  <div className="bg-white p-3 rounded-lg border border-amber-200">
                    <p className="text-[11px] text-zinc-500 uppercase font-semibold">Materials & Procurement</p>
                    <p className="text-base font-black text-zinc-900">{formatMoney(totals.totalMaterials, currency)}</p>
                  </div>

                  <div className="bg-white p-3 rounded-lg border border-amber-200">
                    <p className="text-[11px] text-zinc-500 uppercase font-semibold">Gross Profit</p>
                    <p className="text-base font-black text-emerald-600">
                      {formatMoney(totals.netSubtotal - (totals.totalLabor + totals.totalMaterials), currency)}
                    </p>
                  </div>
                </div>
              </div>

              {data.risks && data.risks.length > 0 && (
                <div className="p-4 bg-zinc-50 border border-zinc-200 rounded-xl">
                  <h3 className="text-xs font-bold text-zinc-800 uppercase tracking-wider mb-2">Jobsite Hazards & Engineering Risks</h3>
                  <ul className="text-xs text-zinc-700 space-y-1 list-disc list-inside">
                    {data.risks.map((risk, idx) => (
                      <li key={idx}>{risk}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <datalist id="unit-presets">
            {COMMON_UNITS.map((u, i) => (
              <option key={i} value={u.value}>{u.label}</option>
            ))}
          </datalist>

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-8 pt-8 mt-8 border-t border-zinc-200 text-xs">
            <div>
              <p className="font-bold text-zinc-900">Contractor / Subcontractor</p>
              <p className="text-[11px] text-zinc-500 mt-1">Authorized Signature</p>
              <div className="h-16 border-b border-dashed border-zinc-300 mt-2"></div>
            </div>

            <div>
              <p className="font-bold text-zinc-900">Client Representative</p>
              <p className="text-[11px] text-zinc-500 mt-1">Approved & Accepted</p>
              <div className="h-16 border-b border-dashed border-zinc-300 mt-2"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}