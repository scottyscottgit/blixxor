'use client';

import { useState } from 'react';
import { X, MessageCircle, Mail, Copy, Check, Share2, ExternalLink } from 'lucide-react';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  docType: 'visit' | 'quote';
  projectName: string;
  companyName: string;
  totalTTC?: number;
  currency?: string;
}

export default function ShareModal({
  isOpen,
  onClose,
  docType,
  projectName,
  companyName,
  totalTTC = 0,
  currency = '€',
}: ShareModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  // Récupération de l'URL actuelle du document
  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';

  // Textes pré-rédigés pour l'artisan
  const isQuote = docType === 'quote';
  const docTitle = isQuote ? 'Devis Estimatif' : 'Rapport de Visite Technique';

  const defaultMessage = isQuote
    ? `Bonjour,\n\nSuite à notre visite, voici le chiffrage estimatif pour vos travaux (${projectName}).\n\n💰 Montant prévisionnel : ${totalTTC.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency} TTC\n\n📄 Vous pouvez consulter et télécharger votre devis complet ici :\n${currentUrl}\n\nN'hésitez pas si vous avez des questions techniques.\n\nBien cordialement,\n${companyName}`
    : `Bonjour,\n\nMerci pour votre accueil. Voici le compte-rendu de visite technique concernant vos travaux (${projectName}) avec les constats et préconisations.\n\n📋 Vous pouvez consulter votre rapport complet ici :\n${currentUrl}\n\nRestant à votre entière disposition,\n${companyName}`;

  // Actions de partage
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(defaultMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch (err) {
      console.error('Erreur copie presse-papier :', err);
    }
  };

  const handleWhatsApp = () => {
    const encoded = encodeURIComponent(defaultMessage);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  };

  const handleEmail = () => {
    const subject = encodeURIComponent(`${docTitle} — ${projectName} — ${companyName}`);
    const body = encodeURIComponent(defaultMessage);
    window.open(`mailto:?subject=${subject}&body=${body}`, '_self');
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${docTitle} - ${projectName}`,
          text: defaultMessage,
          url: currentUrl,
        });
      } catch (err) {
        // Annulation utilisateur
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden">
        {/* En-tête de la modale */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <span className="text-xl">{isQuote ? '💰' : '👔'}</span>
            <div>
              <h3 className="text-sm font-black text-slate-900">
                Transmettre au client
              </h3>
              <p className="text-[11px] text-slate-500">{docTitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corps de la modale */}
        <div className="p-6 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            Envoyez directement le document à votre client dans les minutes qui suivent la visite pour maximiser vos chances :
          </p>

          {/* Boutons d'action rapide */}
          <div className="grid grid-cols-1 gap-2.5">
            {/* 1. WHATSAPP */}
            <button
              type="button"
              onClick={handleWhatsApp}
              className="w-full flex items-center justify-between p-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-xs shadow-sm transition group"
            >
              <div className="flex items-center gap-2.5">
                <MessageCircle className="w-4 h-4 fill-white" />
                <span>Envoyer par WhatsApp</span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 opacity-70 group-hover:opacity-100 transition" />
            </button>

            {/* 2. EMAIL */}
            <button
              type="button"
              onClick={handleEmail}
              className="w-full flex items-center justify-between p-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-bold text-xs shadow-sm transition group"
            >
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4" />
                <span>Envoyer par Email</span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 opacity-70 group-hover:opacity-100 transition" />
            </button>

            {/* 3. COPIER LE MESSAGE */}
            <button
              type="button"
              onClick={handleCopy}
              className="w-full flex items-center justify-between p-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-2xl font-bold text-xs transition"
            >
              <div className="flex items-center gap-2.5">
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-500" />}
                <span>{copied ? 'Message copié dans le presse-papier !' : 'Copier le message & le lien'}</span>
              </div>
              {copied && <span className="text-[10px] font-semibold text-emerald-600">Prêt à coller</span>}
            </button>

            {/* 4. PARTAGE SYSTÈME SMARTPHONE (si supporté) */}
            {typeof navigator !== 'undefined' && 'share' in navigator && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="w-full flex items-center justify-center gap-2 p-2.5 text-slate-500 hover:text-slate-800 text-[11px] font-semibold transition"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Autre application de partage (SMS, AirDrop...)</span>
              </button>
            )}
          </div>

          {/* Aperçu du texte pré-rempli */}
          <div className="mt-3 bg-slate-50 rounded-2xl p-3 border border-slate-200/80 text-[11px] text-slate-600">
            <span className="font-bold text-slate-700 uppercase tracking-wider text-[9px] block mb-1">
              Aperçu du message envoyé :
            </span>
            <p className="whitespace-pre-wrap font-sans leading-relaxed line-clamp-4">
              {defaultMessage}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}