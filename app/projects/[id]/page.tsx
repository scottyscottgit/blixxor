import { createClient } from "@/utils/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, MapPin, FileText, Mic, Camera } from "lucide-react";
import MediaCard from "./MediaCard";
import ProjectStatusHeader from "@/components/ProjectStatusHeader";
import { PendingOfflineMedia } from "@/components/PendingOfflineMedia";
import GenerateAnalysisButton from "@/components/GenerateAnalysisButton";
import ChangeOrdersSection from "@/components/ChangeOrdersSection";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ProjectDetailPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();

  // 1. Récupération du chantier
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .single();

  if (projectError || !project) {
    notFound();
  }

  // 2. Récupération des médias / notes
  const { data: mediaItems } = await supabase
    .from("media")
    .select("*")
    .eq("project_id", id)
    .order("created_at", { ascending: false });

  // 3. Vérification de l'existence d'une analyse IA chiffrée
  const { data: analysis } = await supabase
    .from("project_analyses")
    .select("id, updated_at")
    .eq("project_id", id)
    .maybeSingle();

  // 4. Récupération des avenants express (Change Orders)
  const { data: changeOrders } = await supabase
    .from("project_change_orders")
    .select("*")
    .eq("project_id", id)
    .order("order_number", { ascending: true });

  // 5. Récupération des réglages d'entreprise (devise)
  const { data: companySettings } = await supabase
    .from("company_settings")
    .select("currency")
    .eq("id", "default")
    .maybeSingle();

  const currencySymbol =
    companySettings?.currency === "EUR"
      ? "€"
      : companySettings?.currency === "JPY"
      ? "¥"
      : companySettings?.currency === "GBP"
      ? "£"
      : "$";

  const hasMedia = Boolean(mediaItems && mediaItems.length > 0);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Navigation & Raccourcis */}
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour aux chantiers
          </Link>
          {analysis && (
            <Link
              href={`/projects/${project.id}/report?type=quote`}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-fuchsia-600/20 hover:bg-fuchsia-600/30 text-fuchsia-300 border border-fuchsia-500/30 rounded-xl text-xs font-semibold shadow-sm transition"
            >
              <FileText className="w-4 h-4 text-fuchsia-400" />
              Consulter le devis & documents
            </Link>
          )}
        </div>

        {/* En-tête du chantier */}
        <div className="space-y-1">
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            {project.title || project.name || "Chantier sans titre"}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400">
            {project.address && (
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-zinc-500" />
                {project.address}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-zinc-500" />
              {new Date(project.created_at).toLocaleDateString("fr-FR")}
            </span>
          </div>
        </div>

        {/* Sélecteur de Statut & Contact Client */}
        <ProjectStatusHeader project={project} />

        {/* Actions Principales */}
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              href={`/capture?projectId=${project.id}`}
              className="p-4 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-2xl flex items-center justify-between gap-3 group transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-fuchsia-500/10 border border-fuchsia-500/20 flex items-center justify-center text-fuchsia-400">
                  <Mic className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="text-sm font-bold text-white group-hover:text-fuchsia-300 transition">
                    Capturer sur le terrain
                  </div>
                  <div className="text-xs text-zinc-400">Notes vocales & photos</div>
                </div>
              </div>
              <Camera className="w-4 h-4 text-zinc-500 group-hover:text-zinc-300 transition" />
            </Link>

            <Link
              href={`/projects/${project.id}/report`}
              className="p-4 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-2xl flex items-center justify-between gap-3 group transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="text-sm font-bold text-white group-hover:text-indigo-300 transition">
                    Documents du chantier
                  </div>
                  <div className="text-xs text-zinc-400">Fiche interne, Visite & Devis</div>
                </div>
              </div>
              <ArrowLeft className="w-4 h-4 text-zinc-500 group-hover:text-zinc-300 transition rotate-180" />
            </Link>
          </div>

          {/* Bouton IA */}
          <GenerateAnalysisButton
            projectId={project.id}
            hasAnalysis={Boolean(analysis)}
            hasMedia={hasMedia}
          />
        </div>

        {/* Section Avenants Express & Travaux Sup (Option A) */}
        <ChangeOrdersSection
          projectId={project.id}
          initialOrders={changeOrders || []}
          currencySymbol={currencySymbol}
        />

        {/* Liste des médias */}
        <div className="space-y-3">
          <PendingOfflineMedia projectId={project.id} />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            Éléments capturés sur le terrain ({mediaItems?.length || 0})
          </h2>
          {!mediaItems || mediaItems.length === 0 ? (
            <div className="p-8 text-center bg-zinc-900/40 border border-zinc-800/60 rounded-2xl text-xs text-zinc-500">
              Aucune note vocale ni photo capturée pour le moment.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {mediaItems.map((item) => (
                <MediaCard key={item.id} media={item} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}