"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { 
  Search, 
  Plus, 
  MapPin, 
  Calendar, 
  User, 
  ChevronRight, 
  Building2, 
  AlertCircle, 
  Send
} from "lucide-react";

export interface ProjectItem {
  id: string;
  title?: string | null;
  name?: string | null;
  address?: string | null;
  created_at: string;
  status?: string | null;
  quote_sent_at?: string | null;
  client_name?: string | null;
  client_phone?: string | null;
  client_email?: string | null;
}

interface DashboardClientProps {
  initialProjects: ProjectItem[];
}

const STATUS_FILTERS = [
  { key: "all", label: "Tous" },
  { key: "visit", label: "À visiter" },
  { key: "quote_sent", label: "Devis envoyé" },
  { key: "in_progress", label: "En cours" },
  { key: "completed", label: "Terminé" },
];

// Normalisation des statuts (si un ancien statut comme "active" existe, il devient "visit")
const normalizeStatus = (status?: string | null): string => {
  if (status === "quote_sent" || status === "in_progress" || status === "completed") {
    return status;
  }
  return "visit";
};

export default function DashboardClient({ initialProjects }: DashboardClientProps) {
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");

  // Détection des devis à relancer (J+3 sans réponse)
  const followupAlerts = useMemo(() => {
    const now = new Date().getTime();
    const threeDaysMs = 3 * 24 * 60 * 60 * 1000;

    return initialProjects.filter((p) => {
      if (normalizeStatus(p.status) !== "quote_sent" || !p.quote_sent_at) return false;
      const sentTime = new Date(p.quote_sent_at).getTime();
      return now - sentTime >= threeDaysMs;
    });
  }, [initialProjects]);

  // Filtrage combiné recherche + statut normalisé
  const filteredProjects = useMemo(() => {
    return initialProjects.filter((p) => {
      const title = (p.title || p.name || "").toLowerCase();
      const address = (p.address || "").toLowerCase();
      const client = (p.client_name || "").toLowerCase();
      const query = search.toLowerCase();

      const matchesSearch = title.includes(query) || address.includes(query) || client.includes(query);
      const projStatus = normalizeStatus(p.status);
      const matchesStatus = selectedStatus === "all" ? true : projStatus === selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }, [initialProjects, search, selectedStatus]);

  // Compteurs par statut normalisé
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: initialProjects.length };
    initialProjects.forEach((p) => {
      const s = normalizeStatus(p.status);
      c[s] = (c[s] || 0) + 1;
    });
    return c;
  }, [initialProjects]);

  const getStatusBadge = (rawStatus?: string | null) => {
    const status = normalizeStatus(rawStatus);
    switch (status) {
      case "quote_sent":
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">Devis envoyé</span>;
      case "in_progress":
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">En cours</span>;
      case "completed":
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-zinc-500/10 text-zinc-400 border border-zinc-500/20">Terminé</span>;
      case "visit":
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">À visiter</span>;
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-4 sm:p-6 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">

        {/* Top Header : Vrai Logo Blixxor Vice City + Actions */}
        <header className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-900">
          <div className="flex items-center gap-3">
            {/* Logo officiel Blixxor généré au Level 4 */}
            <div className="relative w-11 h-11 rounded-2xl overflow-hidden shadow-lg shadow-fuchsia-500/25 border border-fuchsia-500/30 flex-shrink-0">
              <Image
                src="/icons/icon-192x192.png"
                alt="Logo Blixxor"
                width={44}
                height={44}
                className="w-full h-full object-cover"
                priority
              />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-white flex items-center gap-2">
                BLIXXOR
                <span className="text-[10px] px-2 py-0.5 rounded-md bg-fuchsia-500/10 border border-fuchsia-500/20 text-fuchsia-400 font-semibold uppercase tracking-wider">
                  Artisan Pro
                </span>
              </h1>
              <p className="text-xs text-zinc-400">Cockpit & Pilotage de vos chantiers</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/company"
              className="p-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-zinc-400 hover:text-white transition"
              title="Mon Entreprise"
            >
              <Building2 className="w-4 h-4" />
            </Link>
            <Link
              href="/new-project"
              className="flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-fuchsia-600/25 transition active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Nouveau chantier</span>
            </Link>
          </div>
        </header>

        {/* Alerte Relance J+3 (affichée uniquement s'il y a des devis en attente) */}
        {followupAlerts.length > 0 && (
          <div className="p-4 bg-gradient-to-r from-fuchsia-950/60 via-purple-950/40 to-zinc-900 border border-fuchsia-500/30 rounded-2xl shadow-xl space-y-3 backdrop-blur-md">
            <div className="flex items-center gap-2 text-fuchsia-400 text-xs font-bold uppercase tracking-wider">
              <AlertCircle className="w-4 h-4" />
              <span>Priorité commerciale : {followupAlerts.length} devis à relancer (J+3)</span>
            </div>
            <p className="text-xs text-zinc-300">
              Ces clients ont reçu votre devis il y a plus de 3 jours. Relancez-les en 1 clic sur WhatsApp avant qu'ils ne signent ailleurs !
            </p>
            <div className="space-y-2 pt-1">
              {followupAlerts.map((proj) => {
                const clientTitle = proj.client_name ? `M./Mme ${proj.client_name}` : "votre client";
                const phoneClean = (proj.client_phone || "").replace(/\s+/g, "");
                const msg = encodeURIComponent(
                  `Bonjour ${clientTitle}, je me permets de revenir vers vous concernant le devis pour le chantier "${proj.title || proj.name}". Avez-vous eu le temps d'en prendre connaissance ? Restant à votre disposition si vous avez des questions.`
                );
                const waUrl = phoneClean
                  ? `https://wa.me/${phoneClean.startsWith("0") ? "33" + phoneClean.slice(1) : phoneClean}?text=${msg}`
                  : `https://wa.me/?text=${msg}`;

                return (
                  <div
                    key={proj.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3 bg-zinc-900/90 border border-fuchsia-500/20 rounded-xl"
                  >
                    <div>
                      <div className="text-sm font-bold text-white">
                        {proj.title || proj.name}
                      </div>
                      <div className="text-xs text-zinc-400">
                        Client : {proj.client_name || "Non renseigné"}
                      </div>
                    </div>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-md transition"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Relancer WhatsApp
                    </a>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Barre de Recherche */}
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Rechercher par nom de chantier, client ou ville..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-zinc-900/90 border border-zinc-800 focus:border-fuchsia-500/60 rounded-xl text-xs md:text-sm text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-fuchsia-500/20 transition shadow-inner"
          />
        </div>

        {/* Filtres par Onglet */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs no-scrollbar">
          {STATUS_FILTERS.map((tab) => {
            const count = counts[tab.key] || 0;
            const active = selectedStatus === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSelectedStatus(tab.key)}
                className={`px-3.5 py-1.5 rounded-xl font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                  active
                    ? "bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white shadow-md shadow-fuchsia-600/25 scale-[1.02]"
                    : "bg-zinc-900/80 text-zinc-400 border border-zinc-800 hover:bg-zinc-850 hover:text-zinc-200"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-md ${
                    active ? "bg-black/20 text-white" : "bg-zinc-800 text-zinc-400"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Liste des Cartes de Chantiers */}
        <div className="space-y-3">
          {filteredProjects.length === 0 ? (
            <div className="p-12 text-center bg-zinc-900/40 border border-zinc-800/60 rounded-2xl space-y-2">
              <p className="text-sm font-medium text-zinc-400">Aucun chantier trouvé</p>
              <p className="text-xs text-zinc-500">
                Essayez d'ajuster votre recherche ou vos filtres.
              </p>
            </div>
          ) : (
            filteredProjects.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="group block p-4 bg-zinc-900/80 hover:bg-zinc-900 border border-zinc-800/80 hover:border-fuchsia-500/40 rounded-2xl transition duration-200 shadow-lg hover:shadow-fuchsia-500/5"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-sm md:text-base font-bold text-white group-hover:text-fuchsia-300 transition truncate">
                        {project.title || project.name || "Chantier sans nom"}
                      </span>
                      {getStatusBadge(project.status)}
                    </div>

                    <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-zinc-400">
                      {project.client_name && (
                        <span className="flex items-center gap-1 text-zinc-300 font-medium">
                          <User className="w-3.5 h-3.5 text-fuchsia-400" />
                          {project.client_name}
                        </span>
                      )}
                      {project.address && (
                        <span className="flex items-center gap-1 truncate max-w-[280px]">
                          <MapPin className="w-3.5 h-3.5 text-zinc-500 flex-shrink-0" />
                          <span className="truncate">{project.address}</span>
                        </span>
                      )}
                      <span className="flex items-center gap-1 text-zinc-500">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(project.created_at).toLocaleDateString("fr-FR")}
                      </span>
                    </div>
                  </div>

                  <div className="w-8 h-8 rounded-xl bg-zinc-800/60 group-hover:bg-fuchsia-600/20 border border-zinc-700/50 group-hover:border-fuchsia-500/30 flex items-center justify-center text-zinc-400 group-hover:text-fuchsia-300 flex-shrink-0 transition">
                    <ChevronRight className="w-4 h-4 transition group-hover:translate-x-0.5" />
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>

      </div>
    </div>
  );
}