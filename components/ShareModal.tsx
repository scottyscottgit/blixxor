"use client";

import { useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { X, MessageCircle, Mail, Copy, Check, Share2, ExternalLink, CheckCircle2 } from "lucide-react";
import { formatMoney } from "@/utils/currencies";

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  docType: "visit" | "quote" | "internal";
  projectId: string;
  projectName: string;
  companyName: string;
  clientName?: string | null;
  clientPhone?: string | null;
  clientEmail?: string | null;
  totalTTC?: number;
  currency?: string;
}

export default function ShareModal({
  isOpen,
  onClose,
  docType,
  projectId,
  projectName,
  companyName,
  clientName,
  clientPhone,
  clientEmail,
  totalTTC = 0,
  currency = "EUR",
}: ShareModalProps) {
  const supabase = createClient();
  const [copied, setCopied] = useState(false);
  const [markedSent, setMarkedSent] = useState(false);

  if (!isOpen) return null;

  const currentUrl = typeof window !== "undefined" ? window.location.href : "";
  const isQuote = docType === "quote";
  const docTitle = isQuote ? "Devis Estimatif" : "Rapport de Visite Technique";
  const greeting = clientName ? `Bonjour ${clientName},` : "Bonjour,";
  
  const formattedAmount = formatMoney(totalTTC, currency);

  const defaultMessage = isQuote
    ? `${greeting}\n\nSuite à notre visite, voici le chiffrage estimatif pour vos travaux (${projectName}).\n\nMontant prévisionnel : ${formattedAmount} TTC\n\nVous pouvez consulter et télécharger votre devis complet ici :\n${currentUrl}\n\nN'hésitez pas si vous avez des questions techniques.\n\nBien cordialement,\n${companyName}`
    : `${greeting}\n\nMerci pour votre accueil. Voici le compte-rendu de visite technique concernant vos travaux (${projectName}) avec les constats et préconisations.\n\nVous pouvez consulter votre rapport complet ici :\n${currentUrl}\n\nRestant à votre entière disposition,\n${companyName}`;

  // Bascule automatique du chantier en "Devis envoyé"
  const markQuoteAsSent = async () => {
    if (!isQuote || markedSent) return;
    setMarkedSent(true);
    try {
      await supabase
        .from("projects")
        .update({
          status: "quote_sent",
          quote_sent_at: new Date().toISOString(),
        })
        .eq("id", projectId);
    } catch (err) {
      console.error("Erreur mise à jour statut devis :", err);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(defaultMessage);
      setCopied(true);
      await markQuoteAsSent();
      setTimeout(() => setCopied(false), 3000);
    } catch (err) {
      console.error("Erreur copie presse-papier :", err);
    }
  };

  const handleWhatsApp = async () => {
    await markQuoteAsSent();
    const encoded = encodeURIComponent(defaultMessage);
    const cleanPhone = (clientPhone || "").replace(/[\s.-]/g, "");
    
    // Gère le format international ou laisse l'artisan choisir le contact dans WhatsApp
    let intlPhone = cleanPhone;
    if (cleanPhone.startsWith("0")) {
      intlPhone = "33" + cleanPhone.slice(1);
    } else if (cleanPhone.startsWith("+")) {
      intlPhone = cleanPhone.replace("+", "");
    }

    const url = intlPhone
      ? `https://wa.me/${intlPhone}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
    window.open(url, "_blank");
  };

  const handleEmail = async () => {
    await markQuoteAsSent();
    const subject = encodeURIComponent(`${docTitle} — ${projectName} — ${companyName}`);
    const body = encodeURIComponent(defaultMessage);
    const mailTo = clientEmail ? clientEmail : "";
    window.open(`mailto:${mailTo}?subject=${subject}&body=${body}`, "_self");
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${docTitle} - ${projectName}`,
          text: defaultMessage,
          url: currentUrl,
        });
        await markQuoteAsSent();
      } catch {
        // Annulation utilisateur
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-md w-full shadow-2xl shadow-fuchsia-500/10 overflow-hidden text-zinc-100 animate-in fade-in zoom-in-95 duration-200">
        {/* En-tête de la modale */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-950/60">
          <div>
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-fuchsia-500 animate-pulse" />
              Transmettre au client
            </h3>
            <p className="text-[11px] text-zinc-400">
              {docTitle} {clientName ? `• ${clientName}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corps de la modale */}
        <div className="p-6 space-y-4">
          <p className="text-xs text-zinc-400 leading-relaxed">
            Envoie directement le document à ton client pour conclure plus vite.{" "}
            {isQuote && (
              <span className="text-fuchsia-400 font-medium">
                Le statut passera automatiquement à &quot;Devis envoyé&quot; (suivi J+3 activé).
              </span>
            )}
          </p>

          {markedSent && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>Chantier marqué &quot;Devis envoyé&quot; !</span>
            </div>
          )}

          {/* Boutons d'action rapide */}
          <div className="grid grid-cols-1 gap-2.5">
            {/* 1. WHATSAPP */}
            <button
              type="button"
              onClick={handleWhatsApp}
              className="w-full flex items-center justify-between p-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-bold text-xs shadow-lg shadow-emerald-600/20 transition group cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <MessageCircle className="w-4 h-4 fill-white" />
                <span>
                  Envoyer par WhatsApp {clientPhone ? `(${clientPhone})` : ""}
                </span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 opacity-75 group-hover:opacity-100 transition" />
            </button>

            {/* 2. EMAIL */}
            <button
              type="button"
              onClick={handleEmail}
              className="w-full flex items-center justify-between p-3.5 bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 text-white rounded-2xl font-bold text-xs shadow-lg shadow-fuchsia-600/20 transition group cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4" />
                <span>
                  Envoyer par Email {clientEmail ? `(${clientEmail})` : ""}
                </span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 opacity-75 group-hover:opacity-100 transition" />
            </button>

            {/* 3. COPIER LE MESSAGE */}
            <button
              type="button"
              onClick={handleCopy}
              className="w-full flex items-center justify-between p-3.5 bg-zinc-800 hover:bg-zinc-750 border border-zinc-700 text-zinc-200 rounded-2xl font-bold text-xs transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4 text-zinc-400" />
                )}
                <span>
                  {copied ? "Message copié dans le presse-papier !" : "Copier le message & le lien"}
                </span>
              </div>
              {copied && <span className="text-[10px] font-semibold text-emerald-400">Prêt à coller</span>}
            </button>

            {/* 4. PARTAGE SYSTÈME SMARTPHONE */}
            {typeof navigator !== "undefined" && "share" in navigator && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="w-full flex items-center justify-center gap-2 p-2.5 text-zinc-400 hover:text-white text-[11px] font-semibold transition cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Autre application de partage (SMS, AirDrop...)</span>
              </button>
            )}
          </div>

          {/* Aperçu du texte pré-rempli */}
          <div className="mt-3 bg-zinc-950/70 rounded-2xl p-3 border border-zinc-800 text-[11px] text-zinc-400">
            <span className="font-bold text-zinc-300 uppercase tracking-wider text-[9px] block mb-1">
              Aperçu du message :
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