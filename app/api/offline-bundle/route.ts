// app/api/offline-bundle/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId");

    // 1. Récupération des paramètres d'entreprise
    const { data: companySettings } = await supabase
      .from("company_settings")
      .select("*")
      .eq("id", "default")
      .maybeSingle();

    // Cas A : Un seul chantier demandé
    if (projectId) {
      const { data: project } = await supabase
        .from("projects")
        .select("*")
        .eq("id", projectId)
        .single();

      if (!project) {
        return NextResponse.json({ error: "Projet introuvable" }, { status: 404 });
      }

      const [{ data: media }, { data: notes }, { data: analysis }] = await Promise.all([
        supabase.from("media").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
        supabase.from("notes").select("*").eq("project_id", projectId).order("created_at", { ascending: true }),
        supabase.from("project_analyses").select("*").eq("project_id", projectId).maybeSingle(),
      ]);

      return NextResponse.json({
        bundle: {
          id: project.id,
          project,
          media: media || [],
          notes: notes || [],
          analysis: analysis || null,
          companySettings: companySettings || null,
        },
      });
    }

    // Cas B : Tous les chantiers récents (jusqu'à 30 chantiers récents)
    const { data: projects } = await supabase
      .from("projects")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(30);

    if (!projects || projects.length === 0) {
      return NextResponse.json({ bundles: [], projects: [] });
    }

    const projectIds = projects.map((p) => p.id);

    const [{ data: allMedia }, { data: allNotes }, { data: allAnalyses }] = await Promise.all([
      supabase.from("media").select("*").in("project_id", projectIds),
      supabase.from("notes").select("*").in("project_id", projectIds),
      supabase.from("project_analyses").select("*").in("project_id", projectIds),
    ]);

    const bundles = projects.map((proj) => {
      return {
        id: proj.id,
        project: proj,
        media: (allMedia || []).filter((m) => m.project_id === proj.id),
        notes: (allNotes || []).filter((n) => n.project_id === proj.id),
        analysis: (allAnalyses || []).find((a) => a.project_id === proj.id) || null,
        companySettings: companySettings || null,
      };
    });

    return NextResponse.json({
      bundles,
      projects,
    });
  } catch (error: any) {
    console.error("[OfflineBundle API] Erreur :", error);
    return NextResponse.json({ error: error.message || "Erreur serveur" }, { status: 500 });
  }
}