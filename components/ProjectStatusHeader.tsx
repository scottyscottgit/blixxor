"use client";

import { useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { User, Phone, Mail, CheckCircle2, Send, Clock, Sparkles } from "lucide-react";

interface ProjectStatusHeaderProps {
  project: {
    id: string;
    title: string;
    status?: string | null;
    client_name?: string | null;
    client_phone?: string | null;
    client_email?: string | null;
    quote_sent_at?: string | null;
  };
}

const STATUSES = [
  { key: "visit", label: "À visiter", color: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
  { key: "quote_sent", label: "Devis envoyé", color: "bg-blue-500/10 text-blue-400 border-blue-500/20" },
  { key: "in_progress", label: "En cours", color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" },
  { key: "completed", label: "Terminé", color: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20" },
];

export default function ProjectStatusHeader({ project }: ProjectStatusHeaderProps) {
  const supabase = createClient();

  const [status, setStatus] = useState(project.status || "visit");
  const [clientName, setClientName] = useState(project.client_name || "");
  const [clientPhone, setClientPhone] = useState(project.client_phone || "");
  const [clientEmail, setClientEmail] = useState(project.client_email || "");
  const [isSaving, setIsSaving] = useState(false);
  const [showEditContact, setShowEditContact] = useState(!project.client_name && !project.client_phone);

  const handleStatusChange = async (newStatus: string) => {
    setStatus(newStatus);
    setIsSaving(true);

    const updatePayload: Record<string, any> = { status: newStatus };
    if (newStatus === "quote_sent" && !project.quote_sent_at) {
      updatePayload.quote_sent_at = new Date().toISOString();
    }

    await supabase.from("projects").update(updatePayload).eq("id", project.id);
    setIsSaving(false);
  };

  const handleSaveContact = async () => {
    setIsSaving(true);
    await supabase.from("projects").update({
      client_name: clientName.trim() || null,
      client_phone: clientPhone.trim() || null,
      client_email: clientEmail.trim() || null,
    }).eq("id", project.id);
    setIsSaving(false);
    setShowEditContact(false);
  };

  return (
    <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 mb-6 shadow-xl backdrop-blur-md">
      {/* Sélecteur de statut */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-800">
        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Statut du chantier
        </span>
        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map((s) => {
            const active = status === s.key;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => handleStatusChange(s.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  active
                    ? `${s.color} ring-2 ring-fuchsia-500/50 shadow-md font-bold scale-105`
                    : "bg-zinc-800/60 text-zinc-400 border-zinc-700/50 hover:bg-zinc-800 hover:text-zinc-200"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bloc contact client */}
      <div className="pt-3">
        {!showEditContact ? (
          <div className="flex items-center justify-between">
            <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-300">
              <span className="flex items-center gap-1.5 font-medium text-white">
                <User className="w-3.5 h-3.5 text-fuchsia-400" />
                {clientName || "Client non renseigné"}
              </span>
              {clientPhone && (
                <a
                  href={`tel:${clientPhone}`}
                  className="flex items-center gap-1 text-zinc-400 hover:text-emerald-400 transition"
                >
                  <Phone className="w-3.5 h-3.5 text-emerald-400" />
                  {clientPhone}
                </a>
              )}
              {clientEmail && (
                <a
                  href={`mailto:${clientEmail}`}
                  className="flex items-center gap-1 text-zinc-400 hover:text-blue-400 transition"
                >
                  <Mail className="w-3.5 h-3.5 text-blue-400" />
                  {clientEmail}
                </a>
              )}
            </div>
            <button
              onClick={() => setShowEditContact(true)}
              className="text-xs text-fuchsia-400 hover:text-fuchsia-300 font-medium ml-2 underline"
            >
              Modifier
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] uppercase font-bold text-zinc-400 mb-1">
                  Nom du client
                </label>
                <input
                  type="text"
                  placeholder="Ex: M. Dupont"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-fuchsia-500"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-zinc-400 mb-1">
                  Tél. Mobile (WhatsApp)
                </label>
                <input
                  type="tel"
                  placeholder="Ex: 06 12 34 56 78"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-fuchsia-500"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-zinc-400 mb-1">
                  Email du client
                </label>
                <input
                  type="email"
                  placeholder="Ex: client@email.com"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-fuchsia-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowEditContact(false)}
                className="px-3 py-1 text-xs text-zinc-400 hover:text-white"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleSaveContact}
                disabled={isSaving}
                className="px-4 py-1.5 bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 text-white rounded-xl text-xs font-semibold shadow-md transition"
              >
                {isSaving ? "Enregistrement..." : "Enregistrer le contact"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}