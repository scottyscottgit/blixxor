'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Printer, Building2, ShieldCheck, CheckSquare, Square, FileText, Share2 } from 'lucide-react';
import ShareModal from './ShareModal';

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
  status?: string;
  created_at?: string;
  client_name?: string | null;
  client_phone?: string | null;
  client_email?: string | null;
}

interface Note {
  id: string;
  transcription?: string;
  created_at: string;
  media_url?: string;
  type?: string;
}

interface CompanySettings {
  company_name?: string;
  contact_name?: string;
  phone?: string;
  email?: string;
  address?: string;
  postal_code?: string;
  city?: string;
  siret?: string;
  vat_number?: string;
  insurance_name?: string;
  insurance_policy?: string;
  insurance_coverage?: string;
  primary_color?: string;
  logo_url?: string;
  show_blixxor_badge?: boolean;
  footer_notes?: string;
  currency?: string;
  tax_label?: string;
  country_code?: string;
}

interface ReportViewProps {
  project: Project;
  notes: Note[];
  analysis: AnalysisData | null;
  company: CompanySettings | null;
  initialDocType?: 'internal' | 'visit' | 'quote';
}

export default function ReportView({
  project,
  notes,
  analysis,
  company,
  initialDocType = 'internal',
}: ReportViewProps) {
  const searchParams = useSearchParams();
  const paramType = searchParams.get('type') as 'internal' | 'visit' | 'quote' | null;
  const [docType, setDocType] = useState<'internal' | 'visit' | 'quote'>(paramType || initialDocType);
  const [isShareOpen, setIsShareOpen] = useState(false);

  const primaryColor = company?.primary_color || '#2563eb';
  const currency = company?.currency || analysis?.currency || 'EUR';
  const tax1 = analysis?.tax1 || { name: company?.tax_label || 'TVA', rate: analysis?.vat_rate ?? 10 };
  const tax2 = analysis?.tax2 || null;

  // Helper de conversion numérique sécurisée anti-NaN
  const parseNum = (v: unknown): number => {
    if (typeof v === 'number' && !isNaN(v)) return v;
    if (typeof v === 'string') {
      const cleaned = parseFloat(v.replace(',', '.'));
      return isNaN(cleaned) ? 0 : cleaned;
    }
    return 0;
  };

  // Calculs financiers
  const totalHT = (analysis?.lots || []).reduce((sum, lot) => {
    return (
      sum +
      (lot.tasks || []).reduce((tSum, t) => {
        return tSum + parseNum(t.quantity) * parseNum(t.unit_price);
      }, 0)
    );
  }, 0);

  const tax1Amount = (totalHT * (tax1?.rate || 0)) / 100;
  const tax2Amount = tax2 ? (totalHT * tax2.rate) / 100 : 0;
  const totalTTC = totalHT + tax1Amount + tax2Amount;
  const deposit30 = totalTTC * 0.3;

  // Filtrage Check-list
  const rawMissing = analysis?.missing_info || [];
  const normalizedMissing = rawMissing.map((item) =>
    typeof item === 'string' ? { text: item, checked: false } : item
  );
  const pendingMissing = normalizedMissing.filter((i) => !i.checked);

  // Notes vocales avec transcription
  const voiceNotes = (notes || []).filter((n) => Boolean(n.transcription));

  return (
    <div className="space-y-6 max-w-4xl mx-auto p-3 sm:p-6 pb-24">
       {/* Barre d'outils haut (masquée à l'impression) */}
       <div className="print:hidden flex flex-wrap items-center justify-between gap-2 bg-white px-3 py-2.5 sm:px-4 sm:py-3 rounded-2xl border border-slate-200 shadow-sm">
        {/* Lien retour */}
        <Link
          href={`/projects/${project.id}`}
          className="text-xs font-bold text-slate-500 hover:text-slate-900 transition flex items-center gap-1 uppercase tracking-wider shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Retour</span>
        </Link>

        {/* Sélecteur des 3 documents (sans scrollbar parasite) */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl gap-0.5 text-xs font-bold">
          <button
            type="button"
            onClick={() => setDocType('internal')}
            className={`px-2.5 py-1.5 rounded-lg transition text-[11px] sm:text-xs ${
              docType === 'internal'
                ? 'bg-white text-slate-900 shadow-sm font-black'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            🛠️ Fiche Interne
          </button>
          <button
            type="button"
            onClick={() => setDocType('visit')}
            className={`px-2.5 py-1.5 rounded-lg transition text-[11px] sm:text-xs ${
              docType === 'visit'
                ? 'bg-white text-slate-900 shadow-sm font-black'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            👔 Rapport de Visite
          </button>
          <button
            type="button"
            onClick={() => setDocType('quote')}
            className={`px-2.5 py-1.5 rounded-lg transition text-[11px] sm:text-xs ${
              docType === 'quote'
                ? 'bg-white text-slate-900 shadow-sm font-black'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            💰 Devis Estimatif
          </button>
        </div>

        {/* Boutons d'Action à droite */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Bouton Partager au client (masqué sur la Fiche Interne) */}
          {docType !== 'internal' && (
            <button
              type="button"
              onClick={() => setIsShareOpen(true)}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center gap-1 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Partager</span>
            </button>
          )}

          {/* Bouton d'impression PDF */}
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center gap-1 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimer</span>
          </button>
        </div>
      </div>

      {/* FEUILLE DU DOCUMENT (Page A4) */}
      <div 
        className="bg-white rounded-2xl border border-slate-200 border-t-4 p-6 sm:p-10 shadow-sm text-slate-800 print:border-none print:shadow-none print:p-0 print:m-0"
        style={{ borderTopColor: primaryColor }}
      >
        {/* EN-TÊTE PROFESSIONNEL AVEC LOGO & MENTIONS DE L'ENTREPRISE */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-slate-200 pb-6">
          <div className="flex items-start gap-4">
            {company?.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={company.logo_url}
                alt={company.company_name || 'Logo Entreprise'}
                className="w-16 h-16 sm:w-20 sm:h-20 object-contain rounded-xl border border-slate-100 p-1 bg-white shrink-0"
              />
            ) : (
              <div
                className="w-14 h-14 rounded-xl border flex items-center justify-center bg-slate-50 shrink-0"
                style={{ borderColor: primaryColor }}
              >
                <Building2 className="w-7 h-7 text-slate-400" />
              </div>
            )}
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-snug">
                {company?.company_name || 'MON ENTREPRISE BTP'}
              </h2>
              {company?.contact_name && (
                <p className="text-xs text-slate-600 font-medium">Interlocuteur : {company.contact_name}</p>
              )}
              {(company?.address || company?.postal_code || company?.city) && (
                <p className="text-xs text-slate-500 mt-0.5">
                  {[company.address, company.postal_code, company.city].filter(Boolean).join(', ')}
                </p>
              )}
              <div className="text-xs text-slate-500 mt-1 flex flex-wrap gap-x-3">
                {company?.phone && <span>Tél : {company.phone}</span>}
                {company?.email && <span>Email : {company.email}</span>}
              </div>
              <div className="text-[10px] text-slate-400 mt-1 flex flex-wrap gap-x-3">
                {company?.siret && <span>SIRET : {company.siret}</span>}
                {company?.vat_number && <span>{company?.tax_label || 'TVA'} : {company.vat_number}</span>}
              </div>
            </div>
          </div>

          <div className="text-left sm:text-right bg-slate-50 p-4 rounded-xl border border-slate-100 min-w-[220px] w-full sm:w-auto">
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
        <div className="my-6 text-center sm:text-left">
          <div
            className="inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-2 text-white"
            style={{ backgroundColor: primaryColor }}
          >
            {docType === 'internal' && '🛠️ Fiche Technique Interne — Atelier & Chantier'}
            {docType === 'visit' && '👔 Rapport de Visite Technique'}
            {docType === 'quote' && '💰 Devis Estimatif des Travaux'}
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">
            {docType === 'internal' && 'Détail des opérations et relevés terrain'}
            {docType === 'visit' && 'Synthèse de visite & État des lieux'}
            {docType === 'quote' && 'Proposition commerciale estimative'}
          </h1>
        </div>

        {/* SYNTHÈSE / ÉTAT DES LIEUX */}
        {analysis?.summary && (
          <div className="mb-6 bg-slate-50 p-4 sm:p-5 rounded-xl border border-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              {docType === 'internal' ? 'Description & Contexte' : 'Objet & Constat initial'}
            </h3>
            <p className="text-xs leading-relaxed text-slate-700 whitespace-pre-wrap">
              {analysis.summary}
            </p>
          </div>
        )}

        {/* TABLEAU DES TRAVAUX / LOTS */}
        <div className="space-y-5 mb-6">
          {(analysis?.lots || []).map((lot, idx) => (
            <div key={idx} className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-100 px-4 py-2.5 font-black text-xs text-slate-800 uppercase tracking-wider flex justify-between items-center">
                <span>Lot {idx + 1} — {lot.name}</span>
                {docType === 'quote' && (
                  <span className="text-slate-600 font-bold">
                    Sous-total : {lot.tasks.reduce((s, t) => s + (parseNum(t.quantity) * parseNum(t.unit_price)), 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} {currency} HT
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
          <div className="flex justify-end mb-6">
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
          <div className="mb-6 border border-slate-200 rounded-xl p-4 sm:p-5 bg-white">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5 flex items-center gap-1.5">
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

        {/* CHECK-LIST & POINTS TECHNIQUES (Fiche Interne) */}
        {docType === 'internal' && normalizedMissing.length > 0 && (
          <div className="mb-6 bg-amber-50/60 border border-amber-200 rounded-xl p-4 sm:p-5">
            <h3 className="text-xs font-black uppercase tracking-wider text-amber-900 mb-2.5 flex items-center gap-1.5">
              <CheckSquare className="w-4 h-4 text-amber-700" /> Check-list de chantier & Points à vérifier
            </h3>
            <ul className="space-y-2 text-xs">
              {normalizedMissing.map((item, idx) => (
                <li key={idx} className="flex items-center gap-2">
                  {item.checked ? (
                    <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <span className={item.checked ? 'line-through text-slate-400' : 'text-slate-800 font-medium'}>
                    {item.text}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* RÉSERVES TECHNIQUES (Rapport de Visite) */}
        {docType === 'visit' && pendingMissing.length > 0 && (
          <div className="mb-6 bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 mb-2.5 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-slate-600" /> Réserves techniques & informations à confirmer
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
        {docType === 'internal' && voiceNotes.length > 0 && (
          <div className="mb-6 border border-slate-200 rounded-xl p-4 sm:p-5 bg-slate-50">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
              <span>🎙️</span> Notes vocales & transcriptions brutes ({voiceNotes.length})
            </h3>
            <div className="space-y-2.5">
              {voiceNotes.map((note) => (
                <div key={note.id} className="bg-white p-3 rounded-lg border border-slate-200 text-xs">
                  <p className="text-[10px] text-slate-400 font-mono mb-1">
                    {new Date(note.created_at).toLocaleString('fr-FR')}
                  </p>
                  <p className="text-slate-700 italic leading-relaxed">
                    « {note.transcription} »
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CADRE SIGNATURE POUR DEVIS */}
        {docType === 'quote' && (
          <div className="mt-8 border-t border-slate-200 pt-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
              <div>
                <p className="font-bold text-slate-900 mb-1">Pour l&apos;entreprise :</p>
                <p className="text-[11px] text-slate-500 mb-10">Signature et cachet</p>
                <div className="h-0.5 bg-slate-200 w-3/4"></div>
              </div>
              <div className="border border-slate-300 rounded-xl p-4 bg-slate-50">
                <p className="font-bold text-slate-900 mb-1">Bon pour accord et exécution des travaux :</p>
                <p className="text-[10px] text-slate-500 mb-10">
                  Date, mention manuscrite « Bon pour accord » et signature du client
                </p>
                <div className="h-0.5 bg-slate-300 w-full"></div>
              </div>
            </div>
          </div>
        )}

        {/* PIED DE PAGE LÉGAL (Sur tous les docs imprimés) */}
        <div className="mt-10 pt-5 border-t border-slate-200 text-center text-[10px] text-slate-400 space-y-1.5">
          {/* Mentions & Assurance décennale */}
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-slate-500">
            <span className="font-semibold text-slate-700">{company?.company_name || 'Entreprise BTP'}</span>
            {company?.siret && <span>• SIRET : {company.siret}</span>}
            {company?.vat_number && <span>• N° {company?.tax_label || 'TVA'} : {company.vat_number}</span>}
            {company?.insurance_name && (
              <span className="flex items-center gap-1 text-emerald-700">
                <ShieldCheck className="w-3 h-3" />
                Assurance Décennale : {company.insurance_name}
                {company.insurance_policy ? ` (Contrat n° ${company.insurance_policy})` : ''}
                {company.insurance_coverage ? ` — ${company.insurance_coverage}` : ''}
              </span>
            )}
          </div>

          {/* Notes de bas de page libres */}
          {company?.footer_notes && (
            <p className="text-slate-500 italic max-w-2xl mx-auto">{company.footer_notes}</p>
          )}

          {/* Badge Blixxor (optionnel) */}
          {company?.show_blixxor_badge !== false && (
            <p className="text-slate-400 text-[9px] pt-1">
              Document généré avec <span className="font-semibold text-slate-600">Blixxor</span> — Logiciel de chiffrage et suivi de chantier.
            </p>
          )}
        </div>
      </div>

           {/* Modale de partage WhatsApp / Email */}
           {docType !== 'internal' && (
        <ShareModal
          isOpen={isShareOpen}
          onClose={() => setIsShareOpen(false)}
          docType={docType}
          projectId={project.id}
          projectName={project.name}
          companyName={company?.company_name || 'Votre Artisan'}
          clientName={project.client_name}
          clientPhone={project.client_phone}
          clientEmail={project.client_email}
          totalTTC={totalTTC}
          currency={currency}
        />
      )}
    </div>
  );
}
