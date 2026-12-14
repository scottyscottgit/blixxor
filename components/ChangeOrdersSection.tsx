"use client";

import { useState, useTransition } from "react";
import { Plus, CheckCircle2, Clock, PenTool, Loader2, X, FileSignature, Eye, ShieldCheck, Calendar, UserCheck } from "lucide-react";
import SignaturePad from "@/components/SignaturePad";
import { hapticClick } from "@/lib/haptics";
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
  const [viewingOrder, setViewingOrder] = useState<ChangeOrder | null>(null);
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
          onClick={() => { hapticClick(); setIsCreateModalOpen(true); }}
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

                  {isSigned ? (
                    <button
                      onClick={() => { hapticClick(); setViewingOrder(order); }}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-emerald-500/40 text-emerald-300 text-xs font-bold shadow-md transition-all flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5 text-emerald-400" /> Consulter l&apos;accord
                    </button>
                  ) : (
                    <button
                      onClick={() => { hapticClick(); setSigningOrder(order); }}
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

      {/* Modal Consultation Accord & Signature Validée */}
      {viewingOrder && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md p-4 flex items-center justify-center">
          <div className="bg-[#111827] w-full max-w-lg rounded-3xl p-6 border border-emerald-500/40 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <span className="text-xs uppercase font-black text-emerald-400 tracking-wider">
                  Accord d&apos;Avenant Validé sur Chantier
                </span>
              </div>
              <button
                onClick={() => setViewingOrder(null)}
                className="p-1.5 rounded-lg bg-slate-800/80 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    Avenant N°{viewingOrder.order_number}
                  </span>
                  <h3 className="text-base font-black text-white mt-1">{viewingOrder.title}</h3>
                </div>
                <div className="text-right">
                  <div className="text-xl font-black text-emerald-400">
                    {viewingOrder.selling_price.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} {currencySymbol}
                  </div>
                  <div className="text-[11px] text-slate-400">Montant net H.T.</div>
                </div>
              </div>

              {viewingOrder.description && (
                <div className="p-3 rounded-xl bg-[#0B0F17] border border-slate-800 text-xs text-slate-300">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block mb-0.5">Détail technique :</span>
                  {viewingOrder.description}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-[#0B0F17] border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Main-d&apos;œuvre ({viewingOrder.hourly_rate} {currencySymbol}/h)</span>
                  <span className="font-bold text-white">{viewingOrder.total_hours} heures</span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0B0F17] border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Fournitures & consommables</span>
                  <span className="font-bold text-white">{viewingOrder.material_cost} {currencySymbol}</span>
                </div>
              </div>

              {/* Bloc Preuve de Signature */}
              <div className="p-4 rounded-2xl bg-black/60 border border-slate-700/80 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <div className="flex items-center gap-1.5 font-bold">
                    <UserCheck className="w-4 h-4 text-emerald-400" />
                    Signataire : <span className="text-white">{viewingOrder.signer_name || "Client Direct"}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-400 text-[11px]">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    {viewingOrder.signed_at ? new Date(viewingOrder.signed_at).toLocaleString("fr-FR") : "Date certifiée"}
                  </div>
                </div>

                {viewingOrder.signature_data ? (
                  <div className="bg-[#0B0F17] rounded-xl p-3 border border-slate-800 flex flex-col items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={viewingOrder.signature_data}
                      alt="Signature légale recueillie sur site"
                      className="h-24 max-w-full object-contain filter drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]"
                    />
                    <span className="text-[9px] uppercase tracking-widest text-emerald-500/80 font-bold mt-1">
                      Empreinte numérique certifiée sur terminal mobile
                    </span>
                  </div>
                ) : (
                  <div className="text-xs text-slate-500 text-center py-2">Signature indisponible</div>
                )}

                <p className="text-[10px] text-slate-400 leading-relaxed italic">
                  « Bon pour accord et exécution immédiate des travaux supplémentaires ci-dessus. Vaut engagement de règlement à l&apos;achèvement du chantier conformément aux conditions contractuelles. »
                </p>
              </div>
            </div>

            <button
              onClick={() => setViewingOrder(null)}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-colors"
            >
              Fermer la consultation
            </button>
          </div>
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