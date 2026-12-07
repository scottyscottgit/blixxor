// app/offline/page.tsx
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  WifiOff,
  FolderOpen,
  Search,
  ArrowLeft,
  Calendar,
  MapPin,
  User,
  FileText,
  Clock,
  Sparkles,
  Phone,
  HardDrive
} from 'lucide-react';
import {
  getProjectsListFromCache,
  getProjectDetailFromCache,
  CachedProjectBundle
} from '@/lib/offlineCache';
import ReportView from '@/components/ReportView';

export default function OfflineHubPage() {
  const [cachedProjects, setCachedProjects] = useState<any[]>([]);
  const [cachedAt, setCachedAt] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedBundle, setSelectedBundle] = useState<CachedProjectBundle | null>(null);
  const [viewMode, setViewMode] = useState<'hub' | 'detail' | 'report'>('hub');
  const [reportDocType, setReportDocType] = useState<'internal' | 'visit' | 'quote'>('quote');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadCache() {
      setLoading(true);
      try {
        const cached = await getProjectsListFromCache();
        if (cached && Array.isArray(cached.projects)) {
          setCachedProjects(cached.projects);
          setCachedAt(cached.cachedAt);
        }
      } catch (err) {
        console.error('Erreur chargement cache offline:', err);
      } finally {
        setLoading(false);
      }
    }
    loadCache();
  }, []);

  const openProject = async (projectId: string, targetView: 'detail' | 'report' = 'detail') => {
    setLoading(true);
    try {
      const bundle = await getProjectDetailFromCache(projectId);
      if (bundle) {
        setSelectedBundle(bundle);
        setViewMode(targetView);
      } else {
        alert('Ce chantier n’a pas encore été mis en cache localement.');
      }
    } catch (err) {
      console.error('Erreur ouverture chantier offline:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredProjects = cachedProjects.filter((p) => {
    const query = search.toLowerCase();
    const title = (p.title || p.name || '').toLowerCase();
    const client = (p.client_name || '').toLowerCase();
    const address = (p.address || '').toLowerCase();
    return title.includes(query) || client.includes(query) || address.includes(query);
  });

  // Vue 1 : Consultation du Devis / Rapport complet 3-Vues (PDF Inclus)
  if (viewMode === 'report' && selectedBundle) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100">
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2 flex items-center justify-between text-xs text-amber-300">
          <div className="flex items-center gap-2 font-semibold">
            <WifiOff className="w-3.5 h-3.5 text-amber-400" />
            <span>Document affiché depuis la mémoire locale (Hors-ligne)</span>
          </div>
          <button
            onClick={() => setViewMode('detail')}
            className="px-2.5 py-1 bg-zinc-900 border border-zinc-700 hover:text-white rounded-lg transition"
          >
            ← Retour chantier
          </button>
        </div>
        <ReportView
          project={selectedBundle.project}
          notes={selectedBundle.notes || []}
          company={selectedBundle.companySettings}
          analysis={selectedBundle.analysis}
          initialDocType={reportDocType}
        />
      </div>
    );
  }

  // Vue 2 : Fiche détaillée d'un chantier en mémoire locale
  if (viewMode === 'detail' && selectedBundle) {
    const { project, media, notes, analysis } = selectedBundle;
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 p-4 sm:p-6 md:p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex items-center justify-between gap-4">
            <button
              onClick={() => {
                setSelectedBundle(null);
                setViewMode('hub');
              }}
              className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition"
            >
              <ArrowLeft className="w-4 h-4" />
              Retour aux chantiers hors-ligne
            </button>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold">
              <HardDrive className="w-3.5 h-3.5" />
              En cache local
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-zinc-900/90 border border-zinc-800 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold text-white">
                  {project.title || project.name || 'Chantier sans titre'}
                </h1>
                <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400 mt-1">
                  {project.address && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-zinc-500" />
                      {project.address}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                    {new Date(project.created_at).toLocaleDateString('fr-FR')}
                  </span>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-zinc-800 text-zinc-300 border border-zinc-700">
                Statut: {project.status || 'Visite'}
              </span>
            </div>

            {project.client_name && (
              <div className="p-4 rounded-2xl bg-zinc-950/60 border border-zinc-800/80 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-fuchsia-500/10 border border-fuchsia-500/20 flex items-center justify-center text-fuchsia-400">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs text-zinc-400">Client</p>
                    <p className="text-sm font-bold text-white">{project.client_name}</p>
                  </div>
                </div>
                {project.client_phone && (
                  <a
                    href={`tel:${project.client_phone}`}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700 text-xs font-semibold text-zinc-200 hover:text-white"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-400" />
                    {project.client_phone}
                  </a>
                )}
              </div>
            )}

            {/* Boutons d'accès aux Devis & Documents */}
            {analysis ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  onClick={() => {
                    setReportDocType('quote');
                    setViewMode('report');
                  }}
                  className="p-3.5 rounded-2xl bg-gradient-to-r from-fuchsia-600 to-violet-600 hover:from-fuchsia-500 hover:to-violet-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-fuchsia-600/20 transition active:scale-95"
                >
                  <FileText className="w-4 h-4" />
                  Consulter le Devis & Exporter PDF
                </button>
                <button
                  onClick={() => {
                    setReportDocType('internal');
                    setViewMode('report');
                  }}
                  className="p-3.5 rounded-2xl bg-zinc-800 hover:bg-zinc-750 border border-zinc-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition active:scale-95"
                >
                  <Sparkles className="w-4 h-4 text-fuchsia-400" />
                  Fiche Interne & Chiffrage IA
                </button>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-zinc-950/40 border border-zinc-800 text-xs text-zinc-400 text-center">
                Aucun chiffrage IA généré avant la coupure réseau.
              </div>
            )}
          </div>

          {/* Notes et éléments capturés */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Notes & éléments enregistrés ({notes?.length || 0})
            </h2>
            {(!notes || notes.length === 0) ? (
              <div className="p-6 text-center bg-zinc-900/40 border border-zinc-800/60 rounded-2xl text-xs text-zinc-500">
                Aucune note enregistrée sur ce chantier.
              </div>
            ) : (
              <div className="space-y-2">
                {notes.map((note: any) => (
                  <div
                    key={note.id}
                    className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[11px] text-zinc-500">
                      <span className="font-semibold text-zinc-400">{note.title || 'Note de chantier'}</span>
                      <span>{new Date(note.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <p className="text-xs text-zinc-200 whitespace-pre-wrap leading-relaxed">
                      {note.content || note.transcription || 'Sans contenu'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Vue Principale : Hub de consultation hors-ligne
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-4 sm:p-6 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header Mode Hors-Ligne */}
        <div className="p-5 rounded-3xl bg-gradient-to-r from-amber-950/40 via-zinc-900 to-zinc-900 border border-amber-500/30 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                <WifiOff className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white flex items-center gap-2">
                  Cockpit Hors-Ligne
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono">
                    Sous-sol
                  </span>
                </h1>
                <p className="text-xs text-zinc-400">
                  Consulte tes chantiers, fiches clients et devis sans connexion.
                </p>
              </div>
            </div>
            <Link
              href="/"
              className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-xs font-semibold text-zinc-300 hover:text-white transition"
            >
              Retour app
            </Link>
          </div>

          {cachedAt && (
            <div className="text-[11px] text-zinc-500 flex items-center gap-1.5 pt-1">
              <Clock className="w-3.5 h-3.5 text-zinc-500" />
              Dernière synchronisation locale : {new Date(cachedAt).toLocaleString('fr-FR')}
            </div>
          )}
        </div>

        {/* Recherche locale */}
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Rechercher parmi les chantiers en mémoire..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-zinc-900/90 border border-zinc-800 focus:border-amber-500/60 rounded-xl text-xs md:text-sm text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition shadow-inner"
          />
        </div>

        {/* Liste des chantiers sauvegardés */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <span>Chantiers disponibles localement ({filteredProjects.length})</span>
          </div>

          {loading ? (
            <div className="p-12 text-center text-xs text-zinc-500">Chargement de la mémoire locale...</div>
          ) : filteredProjects.length === 0 ? (
            <div className="p-10 text-center bg-zinc-900/40 border border-zinc-800/60 rounded-2xl space-y-2">
              <FolderOpen className="w-8 h-8 text-zinc-600 mx-auto" />
              <p className="text-sm font-medium text-zinc-400">Aucun chantier en mémoire locale</p>
              <p className="text-xs text-zinc-500">
                Ouvrez vos chantiers avec une connexion Internet pour qu&apos;ils soient automatiquement sauvegardés ici.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {filteredProjects.map((project) => (
                <div
                  key={project.id}
                  className="p-4 rounded-2xl bg-zinc-900/80 hover:bg-zinc-900 border border-zinc-800 hover:border-amber-500/40 transition flex items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white truncate">
                        {project.title || project.name || 'Chantier sans titre'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                        Local
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                      {project.client_name && (
                        <span className="flex items-center gap-1 text-zinc-300">
                          <User className="w-3.5 h-3.5 text-zinc-500" />
                          {project.client_name}
                        </span>
                      )}
                      {project.address && (
                        <span className="flex items-center gap-1 truncate max-w-[240px]">
                          <MapPin className="w-3.5 h-3.5 text-zinc-500" />
                          <span className="truncate">{project.address}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => openProject(project.id, 'detail')}
                      className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-750 text-white text-xs font-semibold border border-zinc-700 transition"
                    >
                      Ouvrir
                    </button>
                    <button
                      onClick={() => openProject(project.id, 'report')}
                      title="Consulter le Devis / PDF"
                      className="p-2 rounded-xl bg-fuchsia-600/20 hover:bg-fuchsia-600/30 text-fuchsia-300 border border-fuchsia-500/30 transition"
                    >
                      <FileText className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}