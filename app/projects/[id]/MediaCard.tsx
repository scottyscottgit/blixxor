// app/projects/[id]/MediaCard.tsx
"use client";

import { useState, useTransition, useEffect } from "react";
import {
  Trash2,
  Mic,
  MessageSquarePlus,
  Check,
  Loader2,
  Calendar,
  X,
  ZoomIn,
  Sparkles,
  PenLine
} from "lucide-react";
import {
  deleteMediaAction,
  updateMediaCommentAction,
  transcribeAudioAction
} from "./actions";

export interface MediaItem {
  id: string;
  project_id: string;
  url: string;
  raw_path?: string;
  type?: string;
  comment?: string | null;
  created_at: string;
}

export default function MediaCard({ media }: { media: MediaItem }) {
  const [isPending, startTransition] = useTransition();
  const [isEditingComment, setIsEditingComment] = useState(false);
  const [commentText, setCommentText] = useState(media.comment || "");
  const [isSavingComment, setIsSavingComment] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isViewerOpen, setIsViewerOpen] = useState(false);

  const isAudio =
    media.type === "audio" ||
    /\.(webm|mp3|wav|m4a|ogg|aac|mp4)$/i.test(media.url);
  const isText = media.type === "text" || (!media.url && Boolean(media.comment));

  const formattedDate = new Date(media.created_at).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsViewerOpen(false);
    };
    if (isViewerOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [isViewerOpen]);

  const handleDelete = () => {
    if (!window.confirm("Supprimer définitivement cet élément ?")) return;
    startTransition(async () => {
      const res = await deleteMediaAction(media.id, media.project_id);
      if (res && res.error) alert(res.error);
    });
  };

  const handleTranscribe = async () => {
    setIsTranscribing(true);
    const res = await transcribeAudioAction(
      media.id,
      media.project_id,
      media.raw_path || media.url
    );
    setIsTranscribing(false);
    if (res.success && res.text) {
      setCommentText(res.text);
    } else if (res.error) {
      alert(res.error);
    }
  };

  const handleSaveComment = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingComment(true);
    const res = await updateMediaCommentAction(
      media.id,
      media.project_id,
      commentText
    );
    setIsSavingComment(false);
    if (res.success) {
      setIsEditingComment(false);
    } else if (res.error) {
      alert(res.error);
    }
  };

  return (
    <>
      <div
        className={`bg-zinc-900/90 rounded-2xl border border-zinc-800 overflow-hidden flex flex-col justify-between transition-all ${
          isPending ? "opacity-40 pointer-events-none scale-95" : ""
        }`}
      >
        <div>
          {/* Entête */}
          <div className="flex items-center justify-between px-3.5 py-2.5 bg-zinc-950/60 border-b border-zinc-800/80">
            <span className="flex items-center gap-1.5 text-xs text-zinc-400 font-medium">
              <Calendar className="w-3.5 h-3.5 text-zinc-500" />
              {formattedDate}
            </span>
            <button
              onClick={handleDelete}
              disabled={isPending}
              title="Supprimer"
              className="p-1.5 text-zinc-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
            >
              {isPending ? (
                <Loader2 className="w-4 h-4 animate-spin text-red-400" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* 1. Cas : NOTE ÉCRITE */}
          {isText ? (
            <div className="p-4 bg-fuchsia-950/20 flex flex-col gap-2">
              <div className="flex items-center gap-2 text-fuchsia-400 font-bold text-xs uppercase tracking-wider">
                <div className="w-7 h-7 rounded-lg bg-fuchsia-500/10 border border-fuchsia-500/20 flex items-center justify-center">
                  <PenLine className="w-4 h-4" />
                </div>
                <span>Note terrain écrite</span>
              </div>
              <p className="text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap mt-1 max-h-48 overflow-y-auto pr-1">
                {media.comment || "Note vide..."}
              </p>
            </div>
          ) : isAudio ? (
            /* 2. Cas : NOTE VOCALE */
            <div className="p-4 bg-amber-950/20 flex flex-col gap-3 justify-center">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                    <Mic className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">Note vocale</p>
                    <p className="text-[11px] text-zinc-400">Audio chantier</p>
                  </div>
                </div>
                <button
                  onClick={handleTranscribe}
                  disabled={isTranscribing}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-semibold shadow-sm transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                  title="Transcrire automatiquement avec Whisper IA"
                >
                  {isTranscribing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Écoute...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Transcrire IA</span>
                    </>
                  )}
                </button>
              </div>
              <audio
                controls
                preload="metadata"
                src={media.url}
                className="w-full h-10 mt-1"
              >
                Votre navigateur ne supporte pas la lecture audio.
              </audio>
            </div>
          ) : (
            /* 3. Cas : PHOTO DU CHANTIER */
            <div
              onClick={() => setIsViewerOpen(true)}
              className="relative aspect-video bg-zinc-950 group cursor-pointer overflow-hidden"
              title="Cliquer pour agrandir la photo"
            >
              <img
                src={media.url}
                alt={media.comment || "Photo du chantier"}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <div className="bg-black/70 text-white p-2 rounded-xl backdrop-blur-sm shadow-md border border-white/10">
                  <ZoomIn className="w-5 h-5" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Zone Commentaire / Édition (audio et photo) */}
        {!isText && (
          <div className="p-3 bg-zinc-950/40 border-t border-zinc-800">
            {isEditingComment ? (
              <form onSubmit={handleSaveComment} className="flex gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Ajouter une observation..."
                  autoFocus
                  className="flex-1 text-xs md:text-sm px-3 py-1.5 bg-zinc-900 border border-zinc-700 rounded-xl focus:outline-none focus:border-fuchsia-500 text-white"
                />
                <button
                  type="submit"
                  disabled={isSavingComment}
                  className="px-3 py-1.5 bg-fuchsia-600 hover:bg-fuchsia-500 text-white rounded-xl text-xs font-semibold disabled:opacity-50 flex items-center justify-center cursor-pointer transition"
                >
                  {isSavingComment ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                </button>
              </form>
            ) : (
              <button
                onClick={() => setIsEditingComment(true)}
                className="w-full text-left flex items-start gap-2 group cursor-pointer"
              >
                <MessageSquarePlus className="w-4 h-4 text-zinc-500 group-hover:text-fuchsia-400 shrink-0 mt-0.5 transition-colors" />
                {media.comment ? (
                  <p className="text-xs md:text-sm text-zinc-200 font-medium group-hover:text-fuchsia-300 break-words leading-snug">
                    {media.comment}
                  </p>
                ) : (
                  <span className="text-xs text-zinc-500 group-hover:text-fuchsia-400 italic transition-colors">
                    {isAudio ? "Cliquez sur 'Transcrire IA' ou ajoutez une note..." : "Ajouter une note / observation..."}
                  </span>
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Visionneuse plein écran pour les photos */}
      {isViewerOpen && !isText && !isAudio && (
        <div
          onClick={() => setIsViewerOpen(false)}
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6"
        >
          <div className="flex items-center justify-between text-zinc-300 max-w-5xl w-full mx-auto">
            <span className="text-xs font-medium">{formattedDate}</span>
            <button
              onClick={() => setIsViewerOpen(false)}
              className="p-2 text-zinc-400 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-full transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex-1 flex items-center justify-center my-4 overflow-hidden"
          >
            <img
              src={media.url}
              alt={media.comment || "Photo plein écran"}
              className="max-h-[78vh] max-w-full object-contain rounded-2xl shadow-2xl select-none border border-zinc-800"
            />
          </div>
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-2xl w-full mx-auto text-center"
          >
            {media.comment ? (
              <p className="bg-zinc-900/90 text-zinc-100 text-xs md:text-sm px-4 py-2.5 rounded-2xl border border-zinc-700 backdrop-blur-md inline-block">
                {media.comment}
              </p>
            ) : (
              <p className="text-xs text-zinc-500 italic">
                Cliquer n&apos;importe où pour fermer
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}