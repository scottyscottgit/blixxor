"use client";

import { useRef, useState, useEffect } from "react";
import { Eraser, Check, X, PenTool } from "lucide-react";
import { hapticClick, hapticSuccess } from "@/lib/haptics";

interface SignaturePadProps {
  onConfirm: (signatureDataUrl: string) => void;
  onCancel: () => void;
}

export default function SignaturePad({ onConfirm, onCancel }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawing = useRef(false);
  const [isEmpty, setIsEmpty] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ratio = Math.max(window.devicePixelRatio || 1, 1);
    canvas.width = canvas.offsetWidth * ratio;
    canvas.height = canvas.offsetHeight * ratio;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#FFFFFF";
  }, []);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const pos = getPos(e);
    isDrawing.current = true;
    setIsEmpty(false);
    hapticClick();
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  };

  const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const pos = getPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const endDraw = () => {
    isDrawing.current = false;
  };

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setIsEmpty(true);
    hapticClick();
  };

  const confirm = () => {
    const canvas = canvasRef.current;
    if (!canvas || isEmpty) return;
    hapticSuccess();
    onConfirm(canvas.toDataURL("image/png"));
  };

  return (
    <div className="bg-[#111827] rounded-3xl p-5 border border-slate-800 shadow-2xl space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-fuchsia-600 to-purple-600 flex items-center justify-center shadow-lg shadow-fuchsia-500/25">
          <PenTool className="w-4.5 h-4.5 text-white" />
        </div>
        <div>
          <h3 className="text-sm font-black text-white tracking-wide">Signature du Client</h3>
          <p className="text-[11px] text-slate-400">Signez directement avec le doigt sur l&apos;écran</p>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        className="w-full h-48 rounded-xl bg-[#0B0F17] border border-slate-700 touch-none cursor-crosshair"
        onPointerDown={startDraw}
        onPointerMove={draw}
        onPointerUp={endDraw}
        onPointerLeave={endDraw}
      />

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={clear}
          className="flex-1 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 text-xs font-bold hover:border-slate-500 transition-all flex items-center justify-center gap-1.5"
        >
          <Eraser className="w-3.5 h-3.5" /> Effacer
        </button>
        <button
          type="button"
          onClick={() => { hapticClick(); onCancel(); }}
          className="flex-1 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 text-xs font-bold hover:border-red-500/60 hover:text-red-300 transition-all flex items-center justify-center gap-1.5"
        >
          <X className="w-3.5 h-3.5" /> Annuler
        </button>
        <button
          type="button"
          onClick={confirm}
          disabled={isEmpty}
          className="flex-[1.5] py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-black shadow-lg shadow-emerald-500/25 hover:opacity-95 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:shadow-none"
        >
          <Check className="w-3.5 h-3.5" /> Valider
        </button>
      </div>
    </div>
  );
}