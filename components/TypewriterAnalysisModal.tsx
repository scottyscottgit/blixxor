"use client";

import React, { useState, useEffect } from "react";
import { Sparkles, Terminal, CheckCircle2, ShieldCheck, Zap } from "lucide-react";
import { hapticClick, hapticSuccess } from "@/lib/haptics";

interface TypewriterAnalysisModalProps {
  isOpen: boolean;
  onComplete?: () => void;
}

const ANALYSIS_STEPS = [
  "Initialisation du métreur IA LLaMA 3.3 70B & Vision...",
  "Extraction géométrique des volumes et surfaces détectées...",
  "Décomposition des corps d'état (Plomberie, Doublage, Élec)...",
  "Calcul du déboursé sec : Main-d'œuvre (48 $/h) + Matériaux...",
  "Verrouillage mathématique de la marge cible (30%)...",
  "Génération du devis certifié et synthèse client..."
];

export default function TypewriterAnalysisModal({
  isOpen,
}: TypewriterAnalysisModalProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState("");
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);

  useEffect(() => {
    if (!isOpen) {
      setCurrentStepIndex(0);
      setDisplayedText("");
      setCompletedSteps([]);
      return;
    }

    let charIndex = 0;
    const currentTarget = ANALYSIS_STEPS[currentStepIndex] || "";
    setDisplayedText("");

    const typingInterval = setInterval(() => {
      if (charIndex < currentTarget.length) {
        setDisplayedText(currentTarget.slice(0, charIndex + 1));
        charIndex++;
      } else {
        clearInterval(typingInterval);
        setTimeout(() => {
          setCompletedSteps((prev) => [...prev, currentStepIndex]);
          hapticClick();
          if (currentStepIndex < ANALYSIS_STEPS.length - 1) {
            setCurrentStepIndex((prev) => prev + 1);
          }
        }, 800);
      }
    }, 28);

    return () => clearInterval(typingInterval);
  }, [isOpen, currentStepIndex]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-[#0D1117] border border-fuchsia-500/40 rounded-3xl p-6 shadow-2xl shadow-fuchsia-500/10 space-y-5">
        {/* En-tête Cockpit */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-fuchsia-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-fuchsia-500/25 animate-pulse">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white tracking-wide flex items-center gap-2">
                <span>Cockpit Métreur IA Blixxor</span>
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              </h3>
              <p className="text-xs text-slate-400 font-mono">Analyse multimodale & chiffrage en direct</p>
            </div>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-fuchsia-950 border border-fuchsia-700/50 text-fuchsia-300 font-bold uppercase">
            Live Stream
          </span>
        </div>

        {/* Console de télémétrie Typewriter */}
        <div className="bg-[#05080E] rounded-2xl p-4 border border-slate-800/80 font-mono text-xs space-y-2.5 min-h-[160px] flex flex-col justify-end">
          {completedSteps.map((stepIdx) => (
            <div key={stepIdx} className="text-slate-400 flex items-center gap-2 text-[11px]">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="line-through opacity-75">{ANALYSIS_STEPS[stepIdx]}</span>
            </div>
          ))}

          {/* Ligne active en cours d'écriture */}
          <div className="text-fuchsia-300 font-bold flex items-center gap-2 text-xs">
            <Sparkles className="w-4 h-4 text-fuchsia-400 animate-spin shrink-0" />
            <span>{displayedText}</span>
            <span className="w-2 h-4 bg-fuchsia-400 inline-block animate-pulse" />
          </div>
        </div>

        {/* Barre de progression néon */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-[11px] font-mono text-slate-400">
            <span>Ventilation des lots & marge</span>
            <span className="text-fuchsia-400 font-bold">
              {Math.min(100, Math.round(((completedSteps.length + 1) / ANALYSIS_STEPS.length) * 100))}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-fuchsia-500 via-purple-500 to-emerald-400 transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.round(((completedSteps.length + 1) / ANALYSIS_STEPS.length) * 100))}%`,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}