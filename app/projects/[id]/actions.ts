"use server";

import { createClient } from "@/utils/supabase/server";
import Groq from "groq-sdk";
import { revalidatePath } from "next/cache";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// 1. SUPPRIMER UN MÉDIA OU UNE NOTE
export async function deleteMediaAction(mediaId: string, projectId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("media").delete().eq("id", mediaId);
  if (error) return { error: error.message };
  revalidatePath(`/projects/${projectId}`);
  return { success: true };
}

// 2. MODIFIER LE TEXTE / COMMENTAIRE D'UN MÉDIA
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

// 4. ANALYSE ET CHIFFRAGE DU PROJET PAR LOTS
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

    if (!transcriptions || transcriptions.trim().length < 5) {
      return { error: "Pas assez de notes pour générer une analyse." };
    }

    const systemPrompt = `Tu es un métreur et économiste BTP expert en devis et fiches chantiers.
Tu analyses les notes de chantier pour découper les travaux par corps d'état (Lots) et calculer chaque tâche avec précision.
Tu dois IMPÉRATIVEMENT répondre uniquement avec un objet JSON pur et valide sans markdown.

Format JSON attendu :
{
  "summary": "Synthèse globale de la rénovation de l'appartement T3",
  "lots": [
    {
      "name": "Sols & Parquet",
      "tasks": [
        {
          "description": "Dépose moquette collée et évacuation déchetterie",
          "quantity": 38,
          "unit": "m²",
          "labor_price": 12,
          "material_price": 3,
          "unit_price": 15,
          "estimated_hours": 4,
          "notes": "Y compris traitement des déchets"
        },
        {
          "description": "Ragréage autolissant fibré",
          "quantity": 38,
          "unit": "m²",
          "labor_price": 15,
          "material_price": 13,
          "unit_price": 28,
          "estimated_hours": 4.5,
          "notes": "Primaire d'accrochage inclus"
        }
      ]
    }
  ],
  "missing_info": [
    "Métré linéaire exact des plinthes à mesurer sur place"
  ],
  "recommendations": [
    "DTU 51.11 : Contrôler le taux d'humidité de la dalle béton avant pose du parquet.",
    "NF C 15-100 : Consigner le tableau avant dépose de l'ancien coffret."
  ]
}`;

    const userPrompt = `Voici les notes de visite du chantier :\n${transcriptions}\n\nVentile tous les travaux par lots (Sols, Murs/Plafonds, Cloisons/Menuiserie, Électricité/Plomberie) avec quantités, prix HT moyens France 2024 et heures prévisionnelles.`;

    const completion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      model: "openai/gpt-oss-120b",
      temperature: 0.1,
    });

    const rawContent = completion.choices[0]?.message?.content;
    if (!rawContent) throw new Error("Réponse vide de l'IA.");

    const cleanJson = rawContent.replace(/```json\n?|```/g, "").trim();
    const analysis = JSON.parse(cleanJson);

    // Normalisation au cas où l'IA renvoie un tableau 'tasks' au lieu de 'lots'
    let formattedLots = analysis.lots;
    if (!formattedLots || !Array.isArray(formattedLots) || formattedLots.length === 0) {
      if (Array.isArray(analysis.tasks)) {
        formattedLots = [{ name: "Travaux Généraux", tasks: analysis.tasks }];
      } else {
        formattedLots = [];
      }
    }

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