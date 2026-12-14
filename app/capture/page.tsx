"use client";
import { hapticClick, hapticHeavy } from '@/lib/haptics';

import { useState, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { 
  Camera, 
  Mic, 
  StopCircle, 
  Check, 
  ArrowLeft, 
  Loader2, 
  X, 
  Sparkles, 
  CheckCircle2, 
  Plus, 
  PenLine 
} from "lucide-react";
import { saveMediaWithAutoTranscription, saveTextNoteAction } from "./actions";
import { queueOfflineItem } from "@/lib/offline-db";

function CaptureContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const projectId = searchParams.get("projectId");
  const initialMode = searchParams.get("mode");

  const [activeMode, setActiveMode] = useState<"audio" | "photo" | "text">(
    initialMode === "photo" ? "photo" : initialMode === "text" ? "text" : "audio"
  );

  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    "https://keyrrgnzseroyowxfrjql.supabase.co";
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "sb_publishable_4S0r3Hz8wXieNPJG7aj3nw_je-Dsbw4";
  const supabase = createBrowserClient(supabaseUrl, supabaseKey);

  const [isRecording, setIsRecording] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [textContent, setTextContent] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadStep, setUploadStep] = useState<string>("");
  const [offlineSuccess, setOfflineSuccess] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Capture Photo
  const handlePhotoCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    hapticClick();
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreviewUrl(URL.createObjectURL(selectedFile));
    }
  };

  // Capture Audio
  const startRecording = async () => {
    hapticHeavy();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => audioChunksRef.current.push(e.data);
      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const audioFile = new File(
          [audioBlob],
          `audio-${Date.now()}.webm`,
          { type: "audio/webm" }
        );
        setFile(audioFile);
        setPreviewUrl(URL.createObjectURL(audioBlob));
      };

      recorder.start();
      setIsRecording(true);
    } catch {
      alert("Microphone inaccessible. Vérifiez les autorisations de votre navigateur.");
    }
  };

  const stopRecording = () => {
    hapticHeavy();
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
    mediaRecorderRef.current?.stream
      ?.getTracks()
      .forEach((track) => track.stop());
  };

  // Réinitialiser
  const handleResetForNewCapture = () => {
    setPreviewUrl(null);
    setFile(null);
    setTextContent("");
    setOfflineSuccess(false);
    setUploading(false);
  };

  // Sauvegarde Locale en mode Hors-Ligne (Secours ou Sous-sol)
  const saveLocallyAndReturn = async (fileToSave: File, fileExt: string) => {
    await queueOfflineItem({
      id: crypto.randomUUID(),
      type: activeMode === "audio" ? "audio_recording" : "photo",
      projectId: projectId!,
      data: {
        audioBlob: activeMode === "audio" ? fileToSave : undefined,
        photoBlob: activeMode === "photo" ? fileToSave : undefined,
        metadata: { ext: fileExt },
      },
    });

    setUploading(false);
    setOfflineSuccess(true);
  };

  // Enregistrement de la note écrite
  const handleSaveTextNote = async () => {
    if (!textContent.trim() || !projectId) return;
    setUploading(true);
    setUploadStep("Enregistrement de la note écrite...");

    try {
      const res = await saveTextNoteAction(projectId, textContent);
      if (!res.success) {
        alert(res.error || "Erreur d'enregistrement.");
        setUploading(false);
        return;
      }
      router.push(`/projects/${projectId}`);
      router.refresh();
    } catch (err: any) {
      alert(err?.message || "Erreur inattendue.");
      setUploading(false);
    }
  };

  // Upload + Auto-Transcription IA (Audio / Photo)
  const handleUpload = async () => {
    if (!file || !projectId) return;
    setUploading(true);

    const fileExt = file.name
      ? file.name.split(".").pop() || (activeMode === "audio" ? "webm" : "jpg")
      : activeMode === "audio"
      ? "webm"
      : "jpg";

    if (typeof window !== "undefined" && !navigator.onLine) {
      await saveLocallyAndReturn(file, fileExt);
      return;
    }

    setUploadStep(
      activeMode === "audio" ? "Envoi du fichier audio..." : "Envoi de la photo..."
    );

    try {
      const filePath = `${projectId}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("project-media")
        .upload(filePath, file, {
          contentType:
            file.type || (activeMode === "audio" ? "audio/webm" : "image/jpeg"),
          upsert: true,
        });

      if (uploadError) {
        console.warn("Échec upload en ligne, bascule en local :", uploadError.message);
        await saveLocallyAndReturn(file, fileExt);
        return;
      }

      if (activeMode === "audio") {
        setUploadStep("Transcription de la voix par l'IA... ✨");
      }

      const res = await saveMediaWithAutoTranscription(
        projectId,
        activeMode,
        filePath
      );

      if (!res.success) {
        console.warn("Échec Server Action en ligne, bascule en local :", res.error);
        await saveLocallyAndReturn(file, fileExt);
        return;
      }

      router.push(`/projects/${projectId}`);
      router.refresh();
    } catch (err: any) {
      console.warn("Exception réseau, bascule en stockage local :", err);
      await saveLocallyAndReturn(file, fileExt);
    }
  };

  // ÉCRAN DE CONFIRMATION HORS-LIGNE
  if (offlineSuccess) {
    return (
      <main className="min-h-screen bg-zinc-950 text-white p-6 flex flex-col items-center justify-center">
        <div className="w-full max-w-md bg-zinc-900/90 border border-amber-500/30 rounded-3xl p-8 flex flex-col items-center text-center space-y-6 shadow-2xl">
          <div className="w-20 h-20 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-bold text-white tracking-tight">
              Capture sécurisée en local !
            </h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Votre capture est bien stockée dans votre téléphone. Elle sera envoyée et transcrite dès le retour de la 4G.
            </p>
          </div>

          <div className="w-full space-y-3 pt-2">
            <button
              onClick={handleResetForNewCapture}
              className="w-full py-3.5 px-4 bg-gradient-to-r from-fuchsia-600 to-violet-600 hover:from-fuchsia-500 hover:to-violet-500 active:scale-95 rounded-2xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-fuchsia-600/30 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Prendre une autre capture
            </button>

            <button
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.history.back();
                }
              }}
              className="w-full py-3.5 px-4 bg-zinc-800 hover:bg-zinc-700 active:scale-95 rounded-2xl font-bold text-xs uppercase tracking-wider text-zinc-300 hover:text-white border border-zinc-700 transition cursor-pointer flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" /> Retour au chantier
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-white p-6 flex flex-col items-center justify-center relative">
      <button
        onClick={() => {
          if (typeof window !== "undefined") {
            window.history.back();
          }
        }}
        className="absolute top-6 left-6 text-zinc-400 hover:text-white p-2 rounded-xl bg-zinc-900 border border-zinc-800 transition cursor-pointer"
      >
        <X className="w-6 h-6" />
      </button>

      <div className="w-full max-w-md flex flex-col items-center gap-5">
        <h1 className="text-xl font-bold tracking-wider uppercase text-zinc-200">
          {activeMode === "photo" && "Capture Photo"}
          {activeMode === "audio" && "Capture Vocale"}
          {activeMode === "text" && "Note Écrite"}
        </h1>

        {/* Sélecteur 3 modes : Vocal / Photo / Texte */}
        {!previewUrl && !isRecording && !uploading && (
          <div className="grid grid-cols-3 gap-1.5 w-full p-1.5 bg-zinc-900 border border-zinc-800 rounded-2xl">
            <button
              type="button"
              onClick={() => { hapticClick(); setActiveMode("audio"); }}
              className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                activeMode === "audio"
                  ? "bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white shadow-md"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Vocal</span>
            </button>

            <button
              type="button"
              onClick={() => { hapticClick(); setActiveMode("photo"); }}
              className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                activeMode === "photo"
                  ? "bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white shadow-md"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Photo</span>
            </button>

            <button
              type="button"
              onClick={() => { hapticClick(); setActiveMode("text"); }}
              className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                activeMode === "text"
                  ? "bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white shadow-md"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <PenLine className="w-3.5 h-3.5" />
              <span>Écrit</span>
            </button>
          </div>
        )}

        {/* ZONE DE SAISIE OU DE CAPTURE */}
        {activeMode === "text" ? (
          <div className="w-full space-y-4">
            <div className="w-full bg-zinc-900/90 rounded-3xl p-5 border border-zinc-800 shadow-2xl space-y-3">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
                <PenLine className="w-4 h-4 text-fuchsia-400" />
                Notes & détails de visite
              </label>
              <textarea
                value={textContent}
                onChange={(e) => setTextContent(e.target.value)}
                rows={9}
                placeholder="Décrivez les travaux, cotes, contraintes, matériaux ou collez le compte-rendu ici... LLaMA 3 s'occupera du chiffrage."
                className="w-full bg-zinc-950 border border-zinc-700 focus:border-fuchsia-500 rounded-2xl p-4 text-xs md:text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-fuchsia-500/20 leading-relaxed resize-none"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveTextNote}
              disabled={uploading || !textContent.trim()}
              className="w-full py-4 bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white hover:from-fuchsia-500 hover:to-violet-500 active:scale-95 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-fuchsia-600/30 transition-all cursor-pointer disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Enregistrement...</span>
                </>
              ) : (
                <>
                  <Check className="w-5 h-5" />
                  <span>Enregistrer la note terrain</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="w-full aspect-square bg-zinc-900/90 rounded-3xl overflow-hidden flex items-center justify-center border-2 border-dashed border-zinc-700/80 shadow-2xl relative">
            {!previewUrl ? (
              activeMode === "photo" ? (
                <label className="cursor-pointer flex flex-col items-center gap-4 p-8">
                  <div className="p-6 bg-gradient-to-tr from-fuchsia-600 to-violet-600 hover:from-fuchsia-500 hover:to-violet-500 rounded-full animate-pulse transition-all shadow-lg shadow-fuchsia-600/30">
                    <Camera className="w-12 h-12 text-white" />
                  </div>
                  <span className="text-sm font-semibold text-zinc-300">
                    Prendre une photo
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={handlePhotoCapture}
                  />
                </label>
              ) : (
                <button
                  type="button"
                  onClick={isRecording ? stopRecording : startRecording}
                  className={`p-10 rounded-full transition-all shadow-2xl active:scale-95 cursor-pointer ${
                    isRecording
                      ? "bg-red-500 animate-pulse ring-8 ring-red-500/30"
                      : "bg-gradient-to-tr from-fuchsia-600 to-violet-600 hover:from-fuchsia-500 hover:to-violet-500 shadow-fuchsia-600/30"
                  }`}
                >
                  {isRecording ? (
                    <StopCircle className="w-16 h-16 text-white" />
                  ) : (
                    <Mic className="w-16 h-16 text-white" />
                  )}
                </button>
              )
            ) : (
              <div className="relative w-full h-full flex flex-col items-center justify-center p-4">
                {activeMode === "photo" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt="Aperçu"
                    className="w-full h-full object-cover rounded-2xl"
                  />
                ) : (
                  <div className="w-full px-4 flex flex-col items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-fuchsia-500/20 text-fuchsia-400 flex items-center justify-center border border-fuchsia-500/30">
                      <Mic className="w-8 h-8" />
                    </div>
                    <audio src={previewUrl} controls className="w-full" />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {previewUrl && activeMode !== "text" && !uploading && (
          <div className="flex gap-4 w-full">
            <button
              type="button"
              onClick={() => {
                setPreviewUrl(null);
                setFile(null);
              }}
              className="flex-1 py-4 bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 active:scale-95 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all cursor-pointer text-zinc-200"
            >
              <ArrowLeft className="w-5 h-5" /> REFAIRE
            </button>
            <button
              type="button"
              onClick={handleUpload}
              className="flex-1 py-4 bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white hover:from-fuchsia-500 hover:to-violet-500 active:scale-95 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-fuchsia-600/30 transition-all cursor-pointer"
            >
              <Check className="w-5 h-5 text-white" /> VALIDER
            </button>
          </div>
        )}

        {uploading && activeMode !== "text" && (
          <div className="flex flex-col items-center gap-3 bg-zinc-900/95 px-6 py-4 rounded-2xl border border-zinc-700 shadow-2xl">
            <div className="flex items-center gap-2 text-fuchsia-400">
              <Loader2 className="w-6 h-6 animate-spin" />
              {activeMode === "audio" && <Sparkles className="w-5 h-5 animate-bounce text-fuchsia-400" />}
            </div>
            <p className="text-xs font-medium text-zinc-300 text-center max-w-xs">{uploadStep}</p>
          </div>
        )}
      </div>
    </main>
  );
}

export default function CapturePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-zinc-400">
          Chargement...
        </div>
      }
    >
      <CaptureContent />
    </Suspense>
  );
}