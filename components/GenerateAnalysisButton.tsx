'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, Loader2, RefreshCw, AlertCircle } from 'lucide-react';
import { generateProjectAnalysisAction } from '@/app/projects/[id]/actions';
import { hapticHeavy, hapticSuccess } from '@/lib/haptics';
import TypewriterAnalysisModal from '@/components/TypewriterAnalysisModal';

interface GenerateAnalysisButtonProps {
  projectId: string;
  hasAnalysis?: boolean;
  hasMedia?: boolean;
}

export default function GenerateAnalysisButton({
  projectId,
  hasAnalysis = false,
  hasMedia = true,
}: GenerateAnalysisButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!hasMedia) {
      setError("Enregistre d'abord au moins une note vocale ou une photo.");
      return;
    }

    hapticHeavy();
    setLoading(true);
    setError(null);

    try {
      const res = await generateProjectAnalysisAction(projectId);
      if (!res.success) {
        setError(res.error || 'Erreur lors de la génération.');
        setLoading(false);
      } else {
        hapticSuccess();
        router.refresh();
        router.push(`/projects/${projectId}/report`);
      }
    } catch (err: any) {
      setError(err?.message || 'Erreur inattendue.');
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleGenerate}
        disabled={loading}
        className="w-full p-4 bg-gradient-to-r from-fuchsia-600 via-purple-600 to-indigo-600 hover:from-fuchsia-500 hover:via-purple-500 hover:to-indigo-500 text-white rounded-2xl flex items-center justify-between gap-3 shadow-lg shadow-fuchsia-950/40 border border-fuchsia-400/30 active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shrink-0">
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : hasAnalysis ? (
              <RefreshCw className="w-5 h-5" />
            ) : (
              <Sparkles className="w-5 h-5" />
            )}
          </div>
          <div className="text-left">
            <div className="text-sm font-extrabold tracking-wide flex items-center gap-1.5">
              <span>{hasAnalysis ? "Régénérer l'étude IA (LLaMA 3)" : "Générer l'étude & Devis IA"}</span>
            </div>
            <div className="text-xs text-white/80">
              {loading
                ? "Métreur IA en direct : calcul déboursé & marge 30%..."
                : "Ventilation Main-d'œuvre + Fournitures + Heures"}
            </div>
          </div>
        </div>
        <Sparkles className="w-5 h-5 text-fuchsia-200 shrink-0" />
      </button>

      {/* Cockpit Télémétrie Typewriter en Streaming */}
      <TypewriterAnalysisModal isOpen={loading} />

      {error && (
        <div className="p-3 bg-red-950/50 border border-red-500/40 rounded-xl text-xs text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}