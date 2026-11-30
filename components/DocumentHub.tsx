import Link from 'next/link';

export default function DocumentHub({ projectId }: { projectId: string }) {
  return (
    <div className="space-y-3">
      <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
        Documents du chantier
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* 1. Fiche Interne */}
        <Link
          href={`/projects/${projectId}/report?type=internal`}
          className="group block p-4 bg-white border border-slate-200 hover:border-amber-400 hover:shadow-md rounded-2xl transition duration-150"
        >
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xl">🛠️</span>
            <h3 className="text-sm font-black text-slate-900 group-hover:text-amber-600 transition">
              Fiche Interne
            </h3>
          </div>
          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
            Atelier & équipe : check-list technique complète, points à mesurer, transcriptions brutes.
          </p>
        </Link>

        {/* 2. Rapport de Visite */}
        <Link
          href={`/projects/${projectId}/report?type=visit`}
          className="group block p-4 bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-md rounded-2xl transition duration-150"
        >
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xl">👔</span>
            <h3 className="text-sm font-black text-slate-900 group-hover:text-indigo-600 transition">
              Rapport de Visite
            </h3>
          </div>
          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
            Destiné au client : constats DTU, synthèse et recommandations sans mention de prix.
          </p>
        </Link>

        {/* 3. Devis Estimatif */}
        <Link
          href={`/projects/${projectId}/report?type=quote`}
          className="group block p-4 bg-white border border-slate-200 hover:border-emerald-400 hover:shadow-md rounded-2xl transition duration-150"
        >
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xl">💰</span>
            <h3 className="text-sm font-black text-slate-900 group-hover:text-emerald-600 transition">
              Devis Estimatif
            </h3>
          </div>
          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
            Chiffrage complet : prix unitaires, TVA / taxes locales, acompte et bon pour accord.
          </p>
        </Link>
      </div>
    </div>
  );
}