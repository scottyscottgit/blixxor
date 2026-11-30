'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';

interface Task {
  description: string;
  quantity: number | null;
  unit: string;
  unit_price?: number;
  notes?: string;
}

interface Lot {
  name: string;
  tasks: Task[];
}

interface MissingInfoItem {
  text: string;
  checked?: boolean;
}

interface TaxSetting {
  name: string;
  rate: number;
}

interface AnalysisData {
  summary: string;
  lots: Lot[];
  missing_info: (string | MissingInfoItem)[];
  recommendations: string[];
  currency?: string;
  tax1?: TaxSetting;
  tax2?: TaxSetting | null;
  vat_rate?: number;
}

interface Project {
  id: string;
  name: string;
  address: string;
  status: string;
  created_at: string;
}

interface Note {
  id: string;
  transcription: string;
  created_at: string;
  media_url?: string;
}

interface CompanySettings {
  company_name: string;
  artisan_name?: string;
  phone?: string;
  email?: string;
  address?: string;
  siret?: string;
  tva_number?: string;
  rge_mention?: string;
  decennale_info?: string;
  logo_url?: string;
}

export default function ReportView({
  project,
  notes,
  analysis,
  company,
}: {
  project: Project;
  notes: Note[];
  analysis: AnalysisData | null;
  company: CompanySettings | null;
}) {
  const searchParams = useSearchParams();
  const initialType = (searchParams.get('type') as 'internal' | 'visit' | 'quote') || 'internal';
  const [docType, setDocType] = useState<'internal' | 'visit' | 'quote'>(initialType);

  const currency = analysis?.currency || '€';
  const tax1 = analysis?.tax1 || { name: 'TVA', rate: analysis?.vat_rate ?? 10 };
  const tax2 = analysis?.tax2 || null;

  // Calculs financiers
  const totalHT = (analysis?.lots || []).reduce((sum, lot) => {
    return sum + (lot.tasks || []).reduce((tSum, t) => {
      const q = typeof t.quantity === 'number' ? t.quantity : 0;
      const p = typeof t.unit_price === 'number' ? t.unit_price : 0;
      return tSum + (q * p);
    }, 0);
  }, 0);

  const tax1Amount = (totalHT * (tax1?.rate || 0)) / 100;
  const tax2Amount = tax2 ? (totalHT * tax2.rate) / 100 : 0;
  const totalTTC = totalHT + tax1Amount + tax2Amount;
  const deposit30 = totalTTC * 0.30;

  // Filtrage Check-list
  const rawMissing = analysis?.missing_info || [];
  const normalizedMissing = rawMissing.map((item) =>
    typeof item === 'string' ? { text: item, checked: false } : item
  );
  const pendingMissing = normalizedMissing.filter((i) => !i.checked);

  return (
    <div className="space-y-6">
      {/* Barre d'outils haut (masquée à l'impression) */}
      <div className="print:hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <Link
          href={`/projects/${project.id}`}
          className="text-xs font-bold text-slate-500 hover:text-slate-900 transition flex items-center gap-1 uppercase tracking-wider"
        >
          ← Retour au chantier
        </Link>

        {/* Sélecteur de Document : 1. Fiche Interne, 2. Rapport Visite, 3. Devis */}
        <div className="flex bg-slate-100 p-1 rounded-xl gap-1 text-xs font-bold w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setDocType('internal')}
            className={`flex-1 sm:flex-none px-3 py-2 rounded-lg transition ${
              docType === 'internal'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            🛠️ Fiche Interne
          </button>
          <button
            type="button"
            onClick={() => setDocType('visit')}
            className={`flex-1 sm:flex-none px-3 py-2 rounded-lg transition ${
              docType === 'visit'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            👔 Rapport de Visite
          </button>
          <button
            type="button"
            onClick={() => setDocType('quote')}
            className={`flex-1 sm:flex-none px-3 py-2 rounded-lg transition ${
              docType === 'quote'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            💰 Devis Estimatif
          </button>
        </div>

        {/* Bouton d'impression PDF */}
        <button
          type="button"
          onClick={() => window.print()}
          className="w-full sm:w-auto px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center justify-center gap-2"
        >
          <span>🖨️</span> Imprimer en PDF
        </button>
      </div>

      {/* FEUILLE DU DOCUMENT (Page A4) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 shadow-sm text-slate-800 print:border-none print:shadow-none print:p-0 print:m-0">
        
        {/* EN-TÊTE PROFESSIONNEL */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-slate-200 pb-8">
          <div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              {company?.company_name || 'ENTREPRISE ARTISAN'}
            </h2>
            {company?.artisan_name && (
              <p className="text-xs text-slate-600 font-medium">{company.artisan_name}</p>
            )}
            {company?.address && <p className="text-xs text-slate-500">{company.address}</p>}
            <div className="text-xs text-slate-500 mt-1 flex flex-wrap gap-x-4">
              {company?.phone && <span>Tél : {company.phone}</span>}
              {company?.email && <span>Email : {company.email}</span>}
            </div>
            {company?.siret && (
              <p className="text-[10px] text-slate-400 mt-1">SIRET : {company.siret}</p>
            )}
          </div>

          <div className="text-left sm:text-right bg-slate-50 p-4 rounded-xl border border-slate-100 min-w-[220px]">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
              Chantier & Client
            </span>
            <h3 className="text-sm font-black text-slate-900">{project.name}</h3>
            <p className="text-xs text-slate-600 mt-0.5">{project.address}</p>
            <p className="text-[11px] text-slate-400 mt-2">
              Date : {new Date().toLocaleDateString('fr-FR')}
            </p>
          </div>
        </div>

        {/* TITRE DU DOCUMENT */}
        <div className="my-8 text-center sm:text-left">
          <div className="inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-2 bg-slate-100 text-slate-700">
            {docType === 'internal' && '🛠️ Fiche Technique Interne — Atelier & Chantier'}
            {docType === 'visit' && '👔 Rapport de Visite Technique'}
            {docType === 'quote' && '💰 Devis Estimatif des Travaux'}
          </div>
          <h1 className="text-2xl font-black text-slate-900">
            {docType === 'internal' && 'Détail des opérations et relevés terrain'}
            {docType === 'visit' && 'Synthèse de visite & État des lieux'}
            {docType === 'quote' && 'Proposition commerciale estimative'}
          </h1>
        </div>

        {/* SYNTHÈSE / ÉTAT DES LIEUX */}
        {analysis?.summary && (
          <div className="mb-8 bg-slate-50 p-5 rounded-xl border border-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              {docType === 'internal' ? 'Description & Contexte' : 'Objet & Constat initial'}
            </h3>
            <p className="text-xs leading-relaxed text-slate-700 whitespace-pre-wrap">
              {analysis.summary}
            </p>
          </div>
        )}

        {/* TABLEAU DES TRAVAUX / LOTS */}
        <div className="space-y-6 mb-8">
          {(analysis?.lots || []).map((lot, idx) => (
            <div key={idx} className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-100 px-4 py-2.5 font-black text-xs text-slate-800 uppercase tracking-wider flex justify-between items-center">
                <span>Lot {idx + 1} — {lot.name}</span>
                {docType === 'quote' && (
                  <span className="text-slate-600 font-bold">
                    Sous-total : {lot.tasks.reduce((s, t) => s + ((t.quantity || 0) * (t.unit_price || 0)), 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} {currency} HT
                  </span>
                )}
              </div>

              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/50 text-[11px] font-bold text-slate-500">
                    <th className="p-3">Description de l&apos;ouvrage</th>
                    <th className="p-3 w-28 text-center">Quantité</th>
                    {docType === 'quote' && (
                      <>
                        <th className="p-3 w-28 text-right">P.U. HT ({currency})</th>
                        <th className="p-3 w-32 text-right">Total HT ({currency})</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lot.tasks.map((task, tIdx) => {
                    const q = typeof task.quantity === 'number' ? task.quantity : null;
                    const p = typeof task.unit_price === 'number' ? task.unit_price : 0;
                    const lineTotal = (q || 0) * p;

                    return (
                      <tr key={tIdx} className="hover:bg-slate-50/50">
                        <td className="p-3">
                          <p className="font-semibold text-slate-900">{task.description}</p>
                          {task.notes && (
                            <p className="text-[11px] text-slate-500 mt-0.5">{task.notes}</p>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          {q !== null ? (
                            <span className="font-bold text-slate-800">
                              {q} <span className="text-slate-500 font-normal">{task.unit}</span>
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                              À mesurer
                            </span>
                          )}
                        </td>
                        {docType === 'quote' && (
                          <>
                            <td className="p-3 text-right text-slate-600 font-medium">
                              {p.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}
                            </td>
                            <td className="p-3 text-right font-black text-slate-900">
                              {lineTotal.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}
        </div>

        {/* RÉCAPITULATIF FINANCIER (Devis uniquement) */}
        {docType === 'quote' && (
          <div className="flex justify-end mb-8">
            <div className="w-full sm:w-80 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Total HT :</span>
                <span className="font-bold">{totalHT.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} {currency}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{tax1.name} ({tax1.rate} %) :</span>
                <span>{tax1Amount.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} {currency}</span>
              </div>
              {tax2 && (
                <div className="flex justify-between text-slate-600">
                  <span>{tax2.name} ({tax2.rate} %) :</span>
                  <span>{tax2Amount.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} {currency}</span>
                </div>
              )}
              <div className="border-t border-slate-300 pt-2 flex justify-between text-sm font-black text-slate-900">
                <span>TOTAL TTC :</span>
                <span className="text-emerald-700">{totalTTC.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} {currency}</span>
              </div>
              <div className="border-t border-dashed border-slate-200 pt-2 flex justify-between text-[11px] text-slate-500 font-medium">
                <span>Acompte 30 % à la commande :</span>
                <span>{deposit30.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} {currency}</span>
              </div>
            </div>
          </div>
        )}

        {/* PRÉCONISATIONS & RÈGLES DE L'ART */}
        {(analysis?.recommendations?.length || 0) > 0 && (
          <div className="mb-8 border border-slate-200 rounded-xl p-5 bg-white">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
              <span>💡</span> Préconisations techniques & Normes applicables
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-700">
              {analysis?.recommendations.map((rec, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-slate-400 font-bold">•</span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* POINTS D'ATTENTION & CHECKLIST SELON LE DOCUMENT */}
        {docType === 'internal' && normalizedMissing.length > 0 && (
          <div className="mb-8 bg-amber-50/60 border border-amber-200 rounded-xl p-5">
            <h3 className="text-xs font-black uppercase tracking-wider text-amber-900 mb-3 flex items-center gap-1.5">
              <span>📋</span> Check-list de chantier & Points à vérifier
            </h3>
            <ul className="space-y-2 text-xs">
              {normalizedMissing.map((item, idx) => (
                <li key={idx} className="flex items-center gap-2">
                  <span className={`text-sm ${item.checked ? 'text-emerald-600 font-bold' : 'text-slate-400'}`}>
                    {item.checked ? '☑' : '☐'}
                  </span>
                  <span className={item.checked ? 'line-through text-slate-400' : 'text-slate-800 font-medium'}>
                    {item.text}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {docType === 'visit' && pendingMissing.length > 0 && (
          <div className="mb-8 bg-slate-50 border border-slate-200 rounded-xl p-5">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 mb-3 flex items-center gap-1.5">
              <span>ℹ️</span> Réserves techniques & informations à confirmer
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-600">
              {pendingMissing.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-slate-400 font-bold">—</span>
                  <span>{item.text}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* TRANSCRIPTIONS BRUTES (Fiche Interne uniquement) */}
        {docType === 'internal' && (notes || []).length > 0 && (
          <div className="mb-8 border border-slate-200 rounded-xl p-5 bg-slate-50">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
              <span>🎙️</span> Notes vocales & transcriptions brutes ({notes.length})
            </h3>
            <div className="space-y-3">
              {notes.map((note) => (
                <div key={note.id} className="bg-white p-3 rounded-lg border border-slate-200 text-xs">
                  <p className="text-[10px] text-slate-400 font-mono mb-1">
                    {new Date(note.created_at).toLocaleString('fr-FR')}
                  </p>
                  <p className="text-slate-700 italic leading-relaxed">
                    « {note.transcription || 'Aucune transcription disponible'} »
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CADRE SIGNATURE POUR DEVIS */}
        {docType === 'quote' && (
          <div className="mt-10 border-t border-slate-200 pt-6">
            <div className="grid grid-cols-2 gap-8 text-xs">
              <div>
                <p className="font-bold text-slate-900 mb-1">Pour l&apos;entreprise :</p>
                <p className="text-[11px] text-slate-500 mb-12">Signature et cachet</p>
                <div className="h-0.5 bg-slate-200 w-3/4"></div>
              </div>
              <div className="border border-slate-300 rounded-xl p-4 bg-slate-50">
                <p className="font-bold text-slate-900 mb-1">Bon pour accord et exécution des travaux :</p>
                <p className="text-[10px] text-slate-500 mb-12">Date, mention manuscrite « Bon pour accord » et signature du client</p>
                <div className="h-0.5 bg-slate-300 w-full"></div>
              </div>
            </div>
          </div>
        )}

        {/* PIED DE PAGE LÉGAL (Sur tous les docs imprimés) */}
        <div className="mt-12 pt-6 border-t border-slate-200 text-center text-[10px] text-slate-400 space-y-1">
          <p>
            {company?.company_name || 'Entreprise de bâtiment'} — {company?.address || 'France'}
            {company?.siret && ` — SIRET : ${company.siret}`}
            {company?.rge_mention && ` — RGE : ${company.rge_mention}`}
            {company?.decennale_info && ` — Assurance Décennale : ${company.decennale_info}`}
          </p>
          <p>Document généré avec Blixxor — Logiciel de chiffrage et suivi de chantier.</p>
        </div>

      </div>
    </div>
  );
}