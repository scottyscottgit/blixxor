"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, MapPin, Building2, Search, Loader2, Sparkles, Globe } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

export default function NewProjectPage() {
  const [name, setName] = useState("");
  const [streetNumber, setStreetNumber] = useState("");
  const [street, setStreet] = useState("");
  const [postcode, setPostcode] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("France");
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  const router = useRouter();
  const supabase = createClient();

  // Debounce 350ms pour fluidité totale
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    if (searchQuery.trim().length <= 2) {
      setSuggestions([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    debounceTimer.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/geo?q=${encodeURIComponent(searchQuery.trim())}`);
        const data = await res.json();
        setSuggestions(data.features || []);
      } catch (err) {
        console.error("Erreur auto-complete :", err);
      } finally {
        setIsSearching(false);
      }
    }, 350);

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [searchQuery]);

  const selectSuggestion = (feature: any) => {
    const p = feature.properties;
    const detectedCity = p.city || p.town || p.village || p.municipality || p.county || "";
    const detectedStreet = p.street || (p.name && p.name !== detectedCity ? p.name : "");
    setStreetNumber(p.housenumber || "");
    setStreet(detectedStreet);
    setPostcode(p.postcode || "");
    setCity(detectedCity || p.name || "");
    setCountry(p.country || "France");
    setSearchQuery("");
    setSuggestions([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg("Veuillez saisir un nom pour le chantier.");
      return;
    }
    setLoading(true);
    setErrorMsg("");

    const fullAddress = [
      `${streetNumber} ${street}`.trim(),
      postcode,
      city,
      country,
    ]
      .filter(Boolean)
      .join(", ");

    try {
      const { data, error } = await supabase
        .from("projects")
        .insert([
          {
            name: name.trim(),
            address: fullAddress || "Adresse non renseignée",
          },
        ])
        .select()
        .single();

      if (error) throw error;
      router.push(`/projects/${data.id}`);
      router.refresh();
    } catch (err: any) {
      console.error("Erreur création chantier:", err);
      setErrorMsg(err.message || "Erreur lors de la création du chantier");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#0B0F17] text-slate-100 p-4 sm:p-6 flex flex-col items-center justify-center pb-20 relative overflow-hidden">
      {/* Halos d'ambiance Vice City */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-fuchsia-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 left-1/3 -translate-x-1/2 w-80 h-80 bg-cyan-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-lg relative z-10">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-slate-400 hover:text-white mb-6 text-sm font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-fuchsia-400" /> Retour aux chantiers
        </Link>

        <div className="bg-[#111827] rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-800 space-y-6">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-fuchsia-600 to-purple-600 text-white flex items-center justify-center shadow-lg shadow-fuchsia-500/25">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-white tracking-wide">Nouveau chantier</h1>
              <p className="text-xs text-slate-400">Renseignez le nom et la localisation</p>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-950/60 border border-red-500/40 text-red-300 text-sm rounded-xl">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Nom du chantier */}
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                Nom du chantier *
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                type="text"
                placeholder="ex: Rénovation Penthouse Tribeca"
                className="w-full p-3.5 rounded-xl bg-[#0B0F17] text-white border border-slate-700 placeholder-slate-500 outline-none focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-500/20 transition-all font-medium text-sm"
              />
            </div>

            {/* Barre de recherche d'adresse internationale avec autocomplétion */}
            <div className="relative">
              <label className="block text-xs font-bold text-fuchsia-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5 text-fuchsia-400" /> Recherche d'adresse (Assistance internationale)
              </label>
              <div className="relative">
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  type="text"
                  placeholder="Tapez une rue, une avenue, une ville mondiale..."
                  autoComplete="off"
                  className="w-full p-3.5 pl-10 pr-10 rounded-xl bg-[#0B0F17] text-white border border-purple-500/30 placeholder-slate-500 outline-none focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-500/20 transition-all text-sm"
                />
                <MapPin className="w-4 h-4 text-fuchsia-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                {isSearching && (
                  <Loader2 className="w-4 h-4 text-fuchsia-400 animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
                )}
              </div>

              {/* Menu déroulant Opaque, Net et Z-Index Prioritaire */}
              {suggestions.length > 0 && (
                <div className="absolute left-0 right-0 z-50 bg-[#161F30] text-slate-100 mt-2 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.8)] border border-slate-700 overflow-hidden divide-y divide-slate-800">
                  <div className="p-2 px-3 text-[10px] uppercase font-bold tracking-wider text-slate-400 bg-slate-900/90 flex items-center gap-1.5">
                    <Globe className="w-3 h-3 text-cyan-400" /> Suggestions mondiales détectées
                  </div>
                  <ul className="max-h-60 overflow-y-auto">
                    {suggestions.map((s, i) => {
                      const p = s.properties;
                      const title = [p.housenumber, p.street || p.name].filter(Boolean).join(" ");
                      const subtitle = [p.postcode, p.city || p.town || p.village, p.country].filter(Boolean).join(", ");
                      return (
                        <li
                          key={i}
                          onClick={() => selectSuggestion(s)}
                          className="p-3 hover:bg-fuchsia-950/50 cursor-pointer text-xs transition-colors flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <MapPin className="w-4 h-4 text-fuchsia-400 shrink-0" />
                            <div className="truncate">
                              <p className="font-semibold text-white truncate">{title || subtitle}</p>
                              <p className="text-[11px] text-slate-400 truncate">{subtitle}</p>
                            </div>
                          </div>
                          {p.country && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-medium shrink-0 border border-slate-700">
                              {p.country}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>

            {/* Champs manuels détaillés */}
            <div className="space-y-3 pt-2 border-t border-slate-800">
              <div className="grid grid-cols-4 gap-2.5">
                <div className="col-span-1">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                    N°
                  </label>
                  <input
                    value={streetNumber}
                    onChange={(e) => setStreetNumber(e.target.value)}
                    type="text"
                    placeholder="12 bis"
                    className="w-full p-2.5 rounded-xl bg-[#0B0F17] text-white border border-slate-700 placeholder-slate-600 outline-none focus:border-fuchsia-500 text-sm"
                  />
                </div>
                <div className="col-span-3">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                    Rue / Voie
                  </label>
                  <input
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    type="text"
                    placeholder="5th Avenue, Boulevard Haussmann..."
                    className="w-full p-2.5 rounded-xl bg-[#0B0F17] text-white border border-slate-700 placeholder-slate-600 outline-none focus:border-fuchsia-500 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                    Code Postal
                  </label>
                  <input
                    value={postcode}
                    onChange={(e) => setPostcode(e.target.value)}
                    type="text"
                    placeholder="10003, 75008..."
                    className="w-full p-2.5 rounded-xl bg-[#0B0F17] text-white border border-slate-700 placeholder-slate-600 outline-none focus:border-fuchsia-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                    Ville
                  </label>
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    type="text"
                    placeholder="New York, Paris, Tokyo..."
                    className="w-full p-2.5 rounded-xl bg-[#0B0F17] text-white border border-slate-700 placeholder-slate-600 outline-none focus:border-fuchsia-500 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                  Pays
                </label>
                <input
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  type="text"
                  placeholder="États-Unis, France, Suisse, UAE..."
                  className="w-full p-2.5 rounded-xl bg-[#0B0F17] text-white border border-slate-700 placeholder-slate-600 outline-none focus:border-fuchsia-500 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-fuchsia-600 via-purple-600 to-indigo-600 hover:opacity-95 active:scale-[0.99] text-white font-bold py-3.5 rounded-xl shadow-lg shadow-fuchsia-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-4 text-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Création en cours...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Créer le chantier</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}