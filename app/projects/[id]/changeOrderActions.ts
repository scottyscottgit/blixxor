'use server';

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";

export interface ChangeOrder {
  id: string;
  order_number: number;
  title: string;
  description?: string;
  total_hours: number;
  hourly_rate: number;
  material_cost: number;
  selling_price: number;
  margin_pct: number;
  status: 'draft' | 'signed' | 'rejected';
  signer_name?: string;
  signature_data?: string;
  signed_at?: string;
}

export interface CreateChangeOrderInput {
  title: string;
  description?: string;
  totalHours: number;
  materialCost: number;
  hourlyRate?: number;
  targetMargin?: number;
}

// 1. Récupérer les avenants d'un chantier
export async function getChangeOrdersAction(projectId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_change_orders")
    .select("*")
    .eq("project_id", projectId)
    .order("order_number", { ascending: true });

  if (error) {
    console.error("Erreur récupération avenants:", error);
    return [];
  }
  return data || [];
}

// 2. Créer un avenant express avec calcul déterministe de la marge
export async function createChangeOrderAction(projectId: string, input: CreateChangeOrderInput) {
  const supabase = await createClient();

  const hourlyRate = input.hourlyRate && input.hourlyRate > 0 ? input.hourlyRate : 48;
  const targetMargin = input.targetMargin && input.targetMargin > 0 ? input.targetMargin : 30;
  const hours = Math.max(0, Number(input.totalHours) || 0);
  const matCost = Math.max(0, Number(input.materialCost) || 0);

  // Déboursé et calcul déterministe du prix de vente
  const laborCost = hours * hourlyRate;
  const debourseSec = laborCost + matCost;
  const marginDivisor = Math.max(0.1, 1 - (targetMargin / 100));
  const sellingPrice = Math.round((debourseSec / marginDivisor) * 100) / 100;

  // Calculer le numéro séquentiel de l'avenant (N°1, N°2, ...)
  const { count } = await supabase
    .from("project_change_orders")
    .select("*", { count: "exact", head: true })
    .eq("project_id", projectId);

  const orderNumber = (count || 0) + 1;

  const { data, error } = await supabase
    .from("project_change_orders")
    .insert([
      {
        project_id: projectId,
        order_number: orderNumber,
        title: input.title.trim(),
        description: input.description?.trim() || "",
        total_hours: hours,
        hourly_rate: hourlyRate,
        material_cost: matCost,
        selling_price: sellingPrice,
        margin_pct: targetMargin,
        status: "draft",
      },
    ])
    .select()
    .single();

  if (error) {
    console.error("Erreur création avenant:", error);
    return { error: error.message };
  }

  revalidatePath(`/projects/${projectId}`);
  revalidatePath(`/projects/${projectId}/report`);
  return { success: true, changeOrder: data };
}

// 3. Valider la signature tactile 1-click du client
export async function signChangeOrderAction(
  changeOrderId: string,
  projectId: string,
  signerName: string,
  signatureBase64: string
) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("project_change_orders")
    .update({
      status: "signed",
      signer_name: signerName.trim() || "Client Direct",
      signature_data: signatureBase64,
      signed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", changeOrderId)
    .select()
    .single();

  if (error) {
    console.error("Erreur signature avenant:", error);
    return { error: error.message };
  }

  revalidatePath(`/projects/${projectId}`);
  revalidatePath(`/projects/${projectId}/report`);
  return { success: true, changeOrder: data };
}