"use client";

import { useState, useTransition } from "react";
import { Plus, CheckCircle2, Clock, PenTool, Loader2, X, FileSignature } from "lucide-react";
import SignaturePad from "@/components/SignaturePad";
import { createChangeOrderAction, signChangeOrderAction } from "@/app/projects/[id]/changeOrderActions";

interface ChangeOrder {
  id: string;
  order_number: number;
  title: string;
  description?: string;
  total_hours: number;
  hourly_rate: number;
  material_cost: number;
  selling_price: number;
  margin_pct: number;
  status: "draft" | "signed" | "rejected";
  signer_name?: string;
  signature_data?: string;
  signed_at?: string;
}

interface ChangeOrdersSectionProps {
  projectId: string;
  initialOrders?: ChangeOrder[];
  currencySymbol?: string;
}

export default function ChangeOrdersSection({
  projectId,
  initialOrders = [],
  currencySymbol = "$",
}: ChangeOrdersSectionProps) {
  const [orders, setOrders] = useState<ChangeOrder[]>(initialOrders);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [signingOrder, setSigningOrder] = useState<ChangeOrder | null>(null);
  const [signerName, setSignerName] = useState("");
  const [isPending, startTransition] = useTransition();

  // Formulaire d'ajout
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [hours, setHours] = useState("");
  const [materialCost, setMaterialCost] = useState("");

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    startTransition(async () => {
      const res = await createChangeOrderAction(projectId, {
        title: title.trim(),
        description: description.trim(),
        totalHours: Number(hours) || 0,
        materialCost: Number(materialCost) || 0,
      });

      if (res.success && res.changeOrder) {
        setOrders((prev) => [...prev, res.changeOrder]);
        setIsCreateModalOpen(false);
        setTitle("");
        setDescription("");
        setHours("");
        setMaterialCost("");
      }
    });
  };

  const handleConfirmSignature = async (signatureDataUrl: string) => {
    if (!signingOrder) return;

    startTransition(async () => {
      const res = await signChangeOrderAction(
        signingOrder.id,
        projectId,
        signerName.trim() || "Client Direct",
        signatureDataUrl
      );

      if (res.success && res.changeOrder) {
        setOrders((prev) =>
          prev.map((o) => (o.id === signingOrder.id ? res.changeOrder : o))
        );
        setSigningOrder(null);
        setSignerName("");
      }
    });
  };

  return (
    <section className="bg-[#111827] rounded-3xl p-6 border border-slate-800 shadow-xl space-y-5">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-fuchsia-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-fuchsia-500/20">
            <FileSignature className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-white tracking-wide">
              Avenants Express & Travaux Sup
            </h2>
            <p className="text-xs text-slate-400">
              Sécurisez vos suppléments avec signature tactile sur place
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white font-bold text-xs shadow-lg shadow-fuchsia-500/25 hover:opacity-95 active:scale-[0.98] transition-all flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Nouvel Avenant
        </button>
      </div>

      {/* Liste des avenants */}
      {orders.length === 0 ? (
        <div className="p-6 rounded-2xl bg-[#0B0F17]/50 border border-dashed border-slate-800 text-center">
          <p className="text-xs text-slate-400">
            Aucun avenant sur ce chantier. Tout imprévu validé ici garantit vos 30% de marge.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const isSigned = order.status === "signed";
            return (
              <div
                key={order.id}
                className={`p-4 rounded-2xl border transition-all flex items-center justify-between gap-4 flex-wrap ${
                  isSigned
                    ? "bg-emerald-950/20 border-emerald-500/40"
                    : "bg-[#0B0F17] border-slate-800"
                }`}
              >
                <div className="space-y-1 min-w-[200px]">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700">
                      Avenant N°{order.order_number}
                    </span>
                    {isSigned ? (
                      <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Signé le{" "}
                        {order.signed_at
                          ? new Date(order.signed_at).toLocaleDateString("fr-FR")
                          : "chantier"}
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold text-amber-400 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> Brouillon en attente
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-white">{order.title}</h4>
                  {order.description && (
                    <p className="text-xs text-slate-400 line-clamp-1">{order.description}</p>
                  )}
                  <p className="text-[11px] text-slate-500">
                    {order.total_hours}h MO • Fournitures: {order.material_cost} {currencySymbol}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-base font-black text-white">
                      {order.selling_price.toLocaleString("fr-FR", {
                        minimumFractionDigits: 2,
                      })}{" "}
                      {currencySymbol}
                    </div>
                    <div className="text-[10px] text-emerald-400 font-bold">
                      Marge nette {order.margin_pct}%
                    </div>
                  </div>

                  {!isSigned && (
                    <button
                      onClick={() => setSigningOrder(order)}
                      className="px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-bold shadow-md shadow-emerald-500/20 hover:opacity-95 active:scale-[0.98] transition-all flex items-center gap-1.5"
                    >
                      <PenTool className="w-3.5 h-3.5" /> Faire signer
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Création Avenant Express */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm p-4 flex items-center justify-center">
          <div className="bg-[#111827] w-full max-w-md rounded-3xl p-6 border border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white uppercase tracking-wider">
                Nouvel Avenant Express
              </h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                  Désignation des travaux *
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  type="text"
                  placeholder="ex: Remplacement collecteur non prévu"
                  className="w-full p-2.5 rounded-xl bg-[#0B0F17] text-white border border-slate-700 text-xs outline-none focus:border-fuchsia-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                  Précisions techniques / Justification
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  placeholder="Découvert lors de l'abattement de la cloison..."
                  className="w-full p-2.5 rounded-xl bg-[#0B0F17] text-white border border-slate-700 text-xs outline-none focus:border-fuchsia-500 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                    Heures de MO
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    placeholder="ex: 4"
                    className="w-full p-2.5 rounded-xl bg-[#0B0F17] text-white border border-slate-700 text-xs outline-none focus:border-fuchsia-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                    Fournitures ({currencySymbol})
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={materialCost}
                    onChange={(e) => setMaterialCost(e.target.value)}
                    placeholder="ex: 120"
                    className="w-full p-2.5 rounded-xl bg-[#0B0F17] text-white border border-slate-700 text-xs outline-none focus:border-fuchsia-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isPending}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 text-white text-xs font-black shadow-lg shadow-fuchsia-500/25 hover:opacity-95 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 mt-2"
              >
                {isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <span>Calculer & Enregistrer l&apos;Avenant</span>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Signature Tactile Client */}
      {signingOrder && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md p-4 flex items-center justify-center">
          <div className="w-full max-w-md space-y-3">
            <div className="bg-[#111827] rounded-2xl p-4 border border-slate-800 text-white space-y-1">
              <div className="text-[10px] uppercase font-bold text-fuchsia-400">
                Validation Contractuelle • Avenant N°{signingOrder.order_number}
              </div>
              <div className="text-sm font-black">{signingOrder.title}</div>
              <div className="text-xs text-slate-400">
                Montant H.T. à valider :{" "}
                <span className="text-white font-bold">
                  {signingOrder.selling_price.toLocaleString("fr-FR", {
                    minimumFractionDigits: 2,
                  })}{" "}
                  {currencySymbol}
                </span>
              </div>
              <div className="pt-2">
                <input
                  type="text"
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  placeholder="Nom & Prénom du signataire (ex: M. Dupont)"
                  className="w-full p-2 rounded-xl bg-[#0B0F17] text-white border border-slate-700 text-xs outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <SignaturePad
              onConfirm={handleConfirmSignature}
              onCancel={() => {
                setSigningOrder(null);
                setSignerName("");
              }}
            />
          </div>
        </div>
      )}
    </section>
  );
}