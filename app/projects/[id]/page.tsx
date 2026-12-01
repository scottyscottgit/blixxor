import { createClient } from '@/utils/supabase/server';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import MediaCard, { MediaItem } from './MediaCard';
import TechnicalAnalysis from '@/components/TechnicalAnalysis';
import { Camera, Mic } from 'lucide-react';

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: project } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .single();

  if (!project) {
    notFound();
  }

  const { data: mediaList } = await supabase
    .from('media')
    .select('*')
    .eq('project_id', id)
    .order('created_at', { ascending: false });

  const mediaItems: MediaItem[] = (mediaList || []) as MediaItem[];

  return (
    <main className="max-w-4xl mx-auto p-4 md:p-6 pb-24 space-y-6">
      {/* En-tête */}
      <div>
        <Link
          href="/"
          className="text-sm text-slate-500 hover:text-slate-800 transition flex items-center gap-1 mb-2 font-medium"
        >
          ← Retour aux chantiers
        </Link>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">
          {project.name}
        </h1>
        <p className="text-slate-500 text-sm mt-0.5">
          {project.address || 'Lieu non défini'}
        </p>
      </div>

      {/* Gros boutons PHOTO et AUDIO */}
      <div className="grid grid-cols-2 gap-4">
        <Link
          href={`/capture?projectId=${id}&project_id=${id}&type=photo`}
          className="bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-2xl flex flex-col items-center justify-center gap-2 font-bold shadow-sm transition"
        >
          <Camera className="w-6 h-6" />
          <span>PHOTO</span>
        </Link>
        <Link
          href={`/capture?projectId=${id}&project_id=${id}&type=audio`}
          className="bg-emerald-600 hover:bg-emerald-700 text-white p-4 rounded-2xl flex flex-col items-center justify-center gap-2 font-bold shadow-sm transition"
        >
          <Mic className="w-6 h-6" />
          <span>AUDIO</span>
        </Link>
      </div>

      {/* Hub des 3 Documents dans l'ordre chronologique */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
          Documents du chantier
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* 1. Fiche Interne */}
          <Link
            href={`/projects/${id}/report?type=internal`}
            className="group block p-4 bg-white border border-slate-200 hover:border-amber-400 hover:shadow-md rounded-2xl transition duration-150"
          >
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xl">🛠️</span>
              <h3 className="text-sm font-black text-slate-900 group-hover:text-amber-600 transition">
                Fiche Interne
              </h3>
            </div>
            <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
              Atelier & équipe : check-list technique, cotes et transcriptions brutes.
            </p>
          </Link>

          {/* 2. Rapport de Visite */}
          <Link
            href={`/projects/${id}/report?type=visit`}
            className="group block p-4 bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-md rounded-2xl transition duration-150"
          >
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xl">👔</span>
              <h3 className="text-sm font-black text-slate-900 group-hover:text-indigo-600 transition">
                Rapport de Visite
              </h3>
            </div>
            <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
              Pour le client : constats DTU et synthèse sans mention de prix.
            </p>
          </Link>

          {/* 3. Devis Estimatif */}
          <Link
            href={`/projects/${id}/report?type=quote`}
            className="group block p-4 bg-white border border-slate-200 hover:border-emerald-400 hover:shadow-md rounded-2xl transition duration-150"
          >
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xl">💰</span>
              <h3 className="text-sm font-black text-slate-900 group-hover:text-emerald-600 transition">
                Devis Estimatif
              </h3>
            </div>
            <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
              Chiffrage complet : prix unitaires, taxes locales et bon pour accord.
            </p>
          </Link>
        </div>
      </div>

      {/* Analyse Technique & Chiffrage */}
      <div className="my-6">
        <TechnicalAnalysis projectId={id} />
      </div>

      {/* Liste des médias / notes */}
      <section className="space-y-4">
        <h2 className="text-base font-bold text-slate-800">
          Notes de terrain ({mediaItems.length})
        </h2>
        {mediaItems.length > 0 ? (
          <div className="grid grid-cols-1 gap-4">
            {mediaItems.map((item) => (
              <MediaCard key={item.id} media={item} />
            ))}
          </div>
        ) : (
          <p className="text-slate-500 text-sm italic">Aucune note pour ce chantier.</p>
        )}
      </section>
    </main>
  );
}