"use client";

import React, { useEffect } from "react";
import { hapticWarning } from "@/lib/haptics";
import { TrendingUp, AlertTriangle, ShieldCheck, Zap } from "lucide-react";

interface InTheBlackBannerProps {
  netSubtotal: number;
  totalLabor: number;
  totalMaterials: number;
  targetMarginPercent?: number;
  currency: string;
  formatMoney: (amount: number, currency: string) => string;
}

export default function InTheBlackBanner({
  netSubtotal,
  totalLabor,
  totalMaterials,
  targetMarginPercent = 30,
  currency,
  formatMoney,
}: InTheBlackBannerProps) {
  const totalDebourseSec = totalLabor + totalMaterials;
  const grossProfit = netSubtotal - totalDebourseSec;
  const marginPercent =
    netSubtotal > 0 ? Math.round((grossProfit / netSubtotal) * 1000) / 10 : 0;

  const isInTheBlack = marginPercent >= targetMarginPercent;
  const isDanger = marginPercent < 20;

  useEffect(() => {
    if (isDanger) {
      hapticWarning();
    }
  }, [isDanger]);

  return (
    <div
      className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xl ${
        isInTheBlack
          ? "bg-gradient-to-r from-slate-900 via-slate-950 to-emerald-950/80 border-emerald-500/40 text-emerald-300 shadow-emerald-500/10"
          : isDanger
          ? "bg-gradient-to-r from-slate-900 via-slate-950 to-rose-950/80 border-rose-500/40 text-rose-300 shadow-rose-500/10"
          : "bg-gradient-to-r from-slate-900 via-slate-950 to-amber-950/80 border-amber-500/40 text-amber-300 shadow-amber-500/10"
      }`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
            isInTheBlack
              ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-400 shadow-md shadow-emerald-500/20"
              : isDanger
              ? "bg-rose-500/20 border-rose-400/40 text-rose-400"
              : "bg-amber-500/20 border-amber-400/40 text-amber-400"
          }`}
        >
          <TrendingUp className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              {isInTheBlack ? (
                <>
                  <span>Rentabilité Maximale « In the Black »</span>
                  <span className="text-xs">💎</span>
                </>
              ) : isDanger ? (
                <>
                  <span>Marge Vulnérable &lt; 20%</span>
                  <span className="text-xs">🚨</span>
                </>
              ) : (
                <>
                  <span>Marge Opérationnelle Standard</span>
                  <span className="text-xs">⚖️</span>
                </>
              )}
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Déboursé Sec :{" "}
            <strong className="text-slate-200">
              {formatMoney(totalDebourseSec, currency)}
            </strong>{" "}
            • Bénéfice Brut :{" "}
            <strong className="text-emerald-400">
              {formatMoney(grossProfit, currency)}
            </strong>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 self-end sm:self-auto bg-slate-950/80 px-3.5 py-2 rounded-xl border border-slate-800">
        <span className="text-xs text-slate-400 uppercase font-semibold">
          Taux de Marge :
        </span>
        <span
          className={`text-base font-black font-mono ${
            isInTheBlack
              ? "text-emerald-400"
              : isDanger
              ? "text-rose-400"
              : "text-amber-400"
          }`}
        >
          {marginPercent}%
        </span>
        <span className="text-[11px] text-slate-500 font-mono">
          / Cible {targetMarginPercent}%
        </span>
      </div>
    </div>
  );
}