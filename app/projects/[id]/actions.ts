// app/projects/[id]/actions.ts
"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";
import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// 1. SUPPRIMER UN MÉDIA (Photo, Audio, Note)
export async function deleteMediaAction(mediaId: string, projectId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("media").delete().eq("id", mediaId);
  if (error) return { error: error.message };
  revalidatePath(`/projects/${projectId}`);
  return { success: true };
}

// 2. METTRE À JOUR LE COMMENTAIRE D'UN MÉDIA
export async function updateMediaCommentAction(mediaId: string, projectId: string, comment: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("media").update({ comment }).eq("id", mediaId);
  if (error) return { error: error.message };
  revalidatePath(`/projects/${projectId}`);
  return { success: true };
}

// 3. TRANSCRIRE UN AUDIO AVEC WHISPER
export async function transcribeAudioAction(mediaId: string, projectId: string, audioUrl: string) {
  const supabase = await createClient();
  try {
    const response = await fetch(audioUrl);
    const arrayBuffer = await response.arrayBuffer();
    const file = new File([arrayBuffer], "audio.webm", { type: "audio/webm" });

    const transcription = await groq.audio.transcriptions.create({
      file: file,
      model: "whisper-large-v3-turbo",
      language: "fr",
    });

    const text = transcription.text;
    const { error: updateError } = await supabase
      .from("media")
      .update({ comment: text })
      .eq("id", mediaId);

    if (updateError) throw updateError;
    revalidatePath(`/projects/${projectId}`);
    return { success: true, text };
  } catch (err: any) {
    console.error("Erreur transcription:", err);
    return { error: err.message || "Erreur de transcription audio" };
  }
}

// 4. GÉNÉRER LE CHIFFRAGE IA PAR LOTS STRUCTURÉS AVEC LE BARÈME MÉTIER
export async function generateProjectAnalysisAction(projectId: string) {
  const supabase = await createClient();

  try {
    const { data: media, error: mediaError } = await supabase
      .from("media")
      .select("*")
      .eq("project_id", projectId);

    if (mediaError) throw new Error(`Supabase Media: ${mediaError.message}`);

    const transcriptions = media
      ?.filter((m) => m.type === "audio" || m.type === "text" || (!m.type && m.comment))
      .map((m) => m.comment)
      .filter(Boolean)
      .join("\n\n---\n\n");

    if (!transcriptions) {
      return { error: "Aucune note vocale ou texte disponible pour analyser ce chantier." };
    }

    // Récupérer le Barème Métier et les réglages de l'entreprise
    const { data: companySettings } = await supabase
      .from("company_settings")
      .select("*")
      .eq("id", "default")
      .maybeSingle();

    const currencySymbol = companySettings?.currency || "USD";
    const defaultTaxLabel = companySettings?.tax_label || "TVA / Sales Tax";
    const targetMargin = companySettings?.target_margin_percent ?? 30;
    const defaultOpMarkup = companySettings?.default_op_markup ?? 1.20;
    const vatRate = typeof companySettings?.default_vat_rate === "number" ? companySettings.default_vat_rate : 10;

    const laborRates = companySettings?.labor_rates && Array.isArray(companySettings.labor_rates) && companySettings.labor_rates.length > 0
      ? companySettings.labor_rates
      : [
          { role: "Chef d'équipe / Lead Craftsman", hourly_rate: 65, unit: "hr" },
          { role: "Compagnon / Journeyman", hourly_rate: 48, unit: "hr" },
          { role: "Apprenti / Apprentice", hourly_rate: 28, unit: "hr" }
        ];

    const ratesFormatted = laborRates
      .map((r: any) => `- ${r.role}: ${r.hourly_rate} ${currencySymbol}/${r.unit || "h"}`)
      .join("\n");

    const systemPrompt = `Tu es l'estimateur métreur BTP d'élite de Blixxor. Réponds UNIQUEMENT avec un objet JSON valide, sans aucun texte introductif, sans balises markdown, commençant directement par { et finissant par }.

BARÈME MÉTIER DE L'ENTREPRISE :
- Devise : ${currencySymbol}
- Taxe applicable : ${defaultTaxLabel} (${vatRate}%)
- Marge brute cible (« In the Black ») : ${targetMargin}% minimum
- Coefficient de majoration O&P (Overhead & Profit) : x${defaultOpMarkup}
- Taux horaires de référence de la main-d'œuvre :
${ratesFormatted}

RÈGLES DE CHIFFRAGE :
1. Pour chaque tâche, estime :
   - "estimated_hours" : temps de main-d'œuvre nécessaire par unité d'ouvrage
   - "labor_price" : déboursé sec main-d'œuvre unitaire (heures x taux horaire applicable)
   - "material_price" : déboursé sec fournitures/consommables unitaire
   - "unit_price" : prix de vente unitaire H.T. facturé au client, calculé pour garantir au moins ${targetMargin}% de marge brute au-dessus du déboursé sec (labor_price + material_price).
2. "quantity" doit être un nombre strictement positif réaliste.
3. "unit" doit correspondre aux standards du corps d'état (m², ml, u, forfait, LF, SF, EA, CY, etc.).

Structure JSON obligatoire :
{
  "summary": "Résumé exécutif des travaux",
  "lots": [
    {
      "name": "Nom du Lot (ex: Démolition, Plomberie, Électricité, Finitions)",
      "tasks": [
        {
          "description": "Désignation précise de l'ouvrage",
          "quantity": 10,
          "unit": "m²",
          "labor_price": 45,
          "material_price": 25,
          "unit_price": 70,
          "estimated_hours": 3.5,
          "notes": "Remarque technique ou DTU"
        }
      ]
    }
  ],
  "missing_info": [
    { "text": "Mesure ou confirmation manquante", "checked": false }
  ],
  "recommendations": [
    "Recommandation technique ou normative"
  ],
  "vat_rate": ${vatRate}
}`;

    const completion = await groq.chat.completions.create({
      model: "qwen/qwen3.8-27b",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Voici les notes terrain brutes :\n${transcriptions}` },
      ],
      response_format: { type: "json_object" },
      temperature: 0.1,
    });

    const responseContent = completion.choices[0]?.message?.content;
    if (!responseContent) throw new Error("Réponse vide de Groq");

    const analysis = JSON.parse(responseContent);

    let rawLots = analysis.lots;
    if (!rawLots || !Array.isArray(rawLots) || rawLots.length === 0) {
      rawLots = Array.isArray(analysis.tasks) ? [{ name: "Travaux Généraux", tasks: analysis.tasks }] : [];
    }

    const defaultHourlyRate = Number(laborRates[1]?.hourly_rate || laborRates[0]?.hourly_rate) || 48;
    const marginDivisor = Math.max(0.1, 1 - (targetMargin / 100));

    const formattedLots = rawLots.map((lot: any) => ({
      ...lot,
      tasks: (lot.tasks || []).map((t: any) => {
        const qty = Math.max(0.01, Number(t.quantity) || 1);
        const totalHours = Math.max(0, Number(t.estimated_hours ?? t.total_hours ?? t.hours) || 0);
        const totalMat = Math.max(0, Number(t.material_price ?? t.total_material_cost ?? t.material_cost) || 0);

        // Déboursé sec calculé
        const totalLabor = totalHours * defaultHourlyRate;
        const totalDebourse = totalLabor + totalMat;
        const totalPrice = totalDebourse / marginDivisor;

        // Prix unitaires stricts ramenés à la quantité
        const laborUnit = Math.round((totalLabor / qty) * 100) / 100;
        const matUnit = Math.round((totalMat / qty) * 100) / 100;
        const hoursUnit = Math.round((totalHours / qty) * 100) / 100;
        const unitPrice = Math.round((totalPrice / qty) * 100) / 100;

        return {
          ...t,
          quantity: qty,
          estimated_hours: hoursUnit,
          labor_price: laborUnit,
          material_price: matUnit,
          unit_price: unitPrice,
        };
      })
    }));

    const { error: upsertError } = await supabase
      .from("project_analyses")
      .upsert(
        {
          project_id: projectId,
          summary: analysis.summary || "",
          lots: formattedLots,
          missing_info: analysis.missing_info || [],
          recommendations: analysis.recommendations || [],
          updated_at: new Date().toISOString(),
        },
        { onConflict: "project_id" }
      );

    if (upsertError) throw new Error(`Supabase DB: ${upsertError.message}`);

    revalidatePath(`/projects/${projectId}`);
    revalidatePath(`/projects/${projectId}/report`);

    return { success: true };
  } catch (error: any) {
    console.error("Erreur chiffrage IA:", error);
    return { error: error.message || "Erreur lors du chiffrage." };
  }
}

// 5. ENREGISTRER L'ÉDITION MANUELLE DU CHIFFRAGE (Quantités, Prix, Lots, TVA)
export async function updateProjectAnalysisAction(
  projectId: string,
  updatedData: {
    lots: any[];
    summary?: string;
    vat_rate?: number;
    discount_rate?: number;
    missing_info?: any[];
    recommendations?: string[];
  }
) {
  const supabase = await createClient();
  try {
    const { error } = await supabase
      .from("project_analyses")
      .upsert(
        {
          project_id: projectId,
          lots: updatedData.lots,
          summary: updatedData.summary ?? "",
          missing_info: updatedData.missing_info ?? [],
          recommendations: updatedData.recommendations ?? [],
          updated_at: new Date().toISOString(),
        },
        { onConflict: "project_id" }
      );

    if (error) throw new Error(`Supabase DB Update: ${error.message}`);

    revalidatePath(`/projects/${projectId}`);
    revalidatePath(`/projects/${projectId}/report`);

    return { success: true };
  } catch (error: any) {
    console.error("Erreur mise à jour devis:", error);
    return { error: error.message || "Erreur lors de la sauvegarde du devis." };
  }
}
