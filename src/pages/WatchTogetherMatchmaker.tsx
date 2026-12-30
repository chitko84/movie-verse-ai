import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { tmdbService, TMDB_CONFIG } from "../services/tmdbService";
import { geminiService } from "../services/geminiService";
import { matchmakerService, MatchResultData } from "../services/matchmakerService";
import { cineSyncService } from "../services/cineSyncService";
import { getUserWatchlist } from "../services/watchlistService";
import { 
  Users, 
  Sparkles, 
  Plus, 
  Trash2, 
  TrendingUp, 
  Library, 
  Zap, 
  Trash, 
  Loader2, 
  ChevronRight, 
  Clapperboard, 
  Heart, 
  Smile, 
  ShieldCheck, 
  Clock, 
  MessageSquare,
  Share2,
  BookmarkPlus
} from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";

const GENRES = ["Action", "Comedy", "Romance", "Horror", "Sci-fi", "Animation", "Drama", "Thriller", "Family", "Adventure", "Documentary", "Fantasy", "Crime"];
const MOODS = ["Chill", "Happy", "Tired", "Stressed", "Excited", "Romantic", "Nostalgic", "Serious", "Light and easy"];
const DISLIKES = ["Horror", "Romance", "Violence-heavy movies", "Slow movies", "Sad movies", "Complicated sci-fi", "Long movies", "Musicals"];
const AGE_GROUPS = ["Kids", "Teenagers", "Adults", "Family mixed group"];
const LENGTHS = ["Under 90 minutes", "Around 2 hours", "Long movie is okay"];
const COMFORT_LEVELS = ["Family-friendly only", "Light content preferred", "Mature content is okay", "No horror/scary scenes"];

export default function WatchTogetherMatchmaker() {
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  // State
  const [viewers, setViewers] = useState<any[]>([
    { id: 1, name: "Me", favoriteGenres: [], mood: "Chill", dislikes: [], ageGroup: "Adults", length: "Around 2 hours", comfort: "Light content preferred" },
    { id: 2, name: "Friend 1", favoriteGenres: [], mood: "Chill", dislikes: [], ageGroup: "Adults", length: "Around 2 hours", comfort: "Light content preferred" }
  ]);
  const [movieSource, setMovieSource] = useState<'trending' | 'popular' | 'library' | 'manual'>('trending');
  const [manualMovies, setManualMovies] = useState<string>("");
  const [generating, setGenerating] = useState(false);
  const [matchResult, setMatchResult] = useState<string | null>(null);
  const [bestMatchData, setBestMatchData] = useState<any>(null);
  const [otherOptions, setOtherOptions] = useState<any[]>([]);
  const [groupSummary, setGroupSummary] = useState<any>(null);

  const [savedResults, setSavedResults] = useState<MatchResultData[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [savingLoading, setSavingLoading] = useState(false);

  useEffect(() => {
    if (currentUser) {
      loadSavedResults();
    }
  }, [currentUser]);

  const loadSavedResults = async () => {
    if (!currentUser) return;
    setLoadingSaved(true);
    try {
      const results = await matchmakerService.getUserMatchResults(currentUser.uid);
      setSavedResults(results);
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingSaved(false);
    }
  };

  const addViewer = () => {
    if (viewers.length >= 8) {
      showToast("Maximum 8 viewers allowed.", "info");
      return;
    }
    const newId = viewers.length > 0 ? Math.max(...viewers.map(v => v.id)) + 1 : 1;
    setViewers([...viewers, { id: newId, name: `Friend ${viewers.length}`, favoriteGenres: [], mood: "Chill", dislikes: [], ageGroup: "Adults", length: "Around 2 hours", comfort: "Light content preferred" }]);
  };

  const removeViewer = (id: number) => {
    if (viewers.length <= 2) {
      showToast("At least 2 viewers are required.", "info");
      return;
    }
    setViewers(viewers.filter(v => v.id !== id));
  };

  const updateViewer = (id: number, field: string, value: any) => {
    setViewers(viewers.map(v => v.id === id ? { ...v, [field]: value } : v));
  };

  const resetPreferences = () => {
    setViewers([
      { id: 1, name: "Me", favoriteGenres: [], mood: "Chill", dislikes: [], ageGroup: "Adults", length: "Around 2 hours", comfort: "Light content preferred" },
      { id: 2, name: "Friend 1", favoriteGenres: [], mood: "Chill", dislikes: [], ageGroup: "Adults", length: "Around 2 hours", comfort: "Light content preferred" }
    ]);
    setMatchResult(null);
    setBestMatchData(null);
    setOtherOptions([]);
    setGroupSummary(null);
  };

  const findMatch = async () => {
    if (viewers.length < 2) {
      showToast("Please add at least 2 viewers.", "info");
      return;
    }

    setGenerating(true);
    setMatchResult(null);
    setBestMatchData(null);
    setOtherOptions([]);
    setGroupSummary(null);

    try {
      let moviesToConsider: any[] = [];

      if (movieSource === 'trending') {
        moviesToConsider = await tmdbService.getTrendingMovies();
      } else if (movieSource === 'popular') {
        moviesToConsider = await tmdbService.getPopularMovies();
      } else if (movieSource === 'library') {
        if (!currentUser) {
          showToast("Login to use your library movies.", "info");
          setGenerating(false);
          return;
        }
        moviesToConsider = await getUserWatchlist(currentUser.uid);
        if (moviesToConsider.length === 0) {
          showToast("Your library is empty. Try another source.", "info");
          setGenerating(false);
          return;
        }
      } else {
        const titles = manualMovies.split(",").map(t => t.trim()).filter(t => t.length > 0);
        if (titles.length === 0) {
          showToast("Please enter at least one movie title.", "info");
          setGenerating(false);
          return;
        }
        moviesToConsider = titles.map(t => ({ title: t }));
      }

      const result = await geminiService.generateWatchTogetherMatch(viewers, moviesToConsider);
      parseMatchResult(result);
      setMatchResult(result);
      showToast("Group match found!", "success");
    } catch (error: any) {
      showToast(error.message || "Failed to find a match.", "error");
    } finally {
      setGenerating(false);
    }
  };

  const parseMatchResult = (text: string) => {
    try {
      // Basic parser for the AI structure
      const bestMatchSection = text.match(/Best Match:([\s\S]*?)(?=Other Good Options:|$)/);
      const otherOptionsSection = text.match(/Other Good Options:([\s\S]*?)(?=Group Summary:|$)/);
      const groupSummarySection = text.match(/Group Summary:([\s\S]*?)$/);

      if (bestMatchSection) {
        const content = bestMatchSection[1];
        setBestMatchData({
          title: content.match(/Movie Title:\s*(.*)/)?.[1]?.trim(),
          score: content.match(/Compatibility Score:\s*(.*)/)?.[1]?.trim(),
          why: content.match(/Why Everyone May Like It:\s*(.*)/)?.[1]?.trim(),
          fit: content.match(/Best Viewer Fit:\s*(.*)/)?.[1]?.trim(),
          concern: content.match(/Possible Concern:\s*(.*)/)?.[1]?.trim(),
          recommendation: content.match(/Final Recommendation:\s*(.*)/)?.[1]?.trim(),
        });
      }

      if (otherOptionsSection) {
        const content = otherOptionsSection[1];
        const options = content.split(/\d\.\s*Movie Title:/).slice(1);
        setOtherOptions(options.map(opt => ({
          title: opt.split('\n')[0].trim(),
          score: opt.match(/Compatibility Score:\s*(.*)/)?.[1]?.trim(),
          why: opt.match(/Why it works:\s*(.*)/)?.[1]?.trim(),
          bestFor: opt.match(/Best for:\s*(.*)/)?.[1]?.trim(),
          concern: opt.match(/Concern:\s*(.*)/)?.[1]?.trim(),
        })));
      }

      if (groupSummarySection) {
        const content = groupSummarySection[1];
        setGroupSummary({
          mood: content.match(/Shared Mood:\s*(.*)/)?.[1]?.trim(),
          genre: content.match(/Common Genre Match:\s*(.*)/)?.[1]?.trim(),
          avoid: content.match(/What to Avoid:\s*(.*)/)?.[1]?.trim(),
          situation: content.match(/Best Watching Situation:\s*(.*)/)?.[1]?.trim(),
        });
      }
    } catch (e) {
      console.error("Failed to parse AI output perfectly, showing raw text.");
    }
  };

  const handleSaveResult = async () => {
    if (!currentUser) {
      showToast("Login first to save this match result.", "info");
      return;
    }
    if (!bestMatchData || !matchResult) return;

    setSavingLoading(true);
    try {
      await matchmakerService.saveMatchResult(currentUser.uid, {
        viewers,
        movieSource,
        bestMatchTitle: bestMatchData.title || "Unknown",
        compatibilityScore: bestMatchData.score || "N/A",
        resultText: matchResult
      });
      showToast("Match result archived.", "success");
      loadSavedResults();
    } catch (error: any) {
      console.error("Matchmaker Archive Error:", error);
      showToast("Failed to save result. Check console for details.", "error");
    } finally {
      setSavingLoading(false);
    }
  };

  const createRoom = async () => {
    if (!currentUser) {
      showToast("Login required to create a CineSync room.", "info");
      navigate("/login");
      return;
    }
    if (!bestMatchData || !groupSummary) return;

    try {
      const genresArray = groupSummary.genre?.split(",").map((g: string) => g.trim()) || [];
      const roomId = await cineSyncService.createRoomFromMatchResult(
        currentUser.uid,
        currentUser.email || "",
        bestMatchData.title,
        groupSummary.mood || "Chill",
        genresArray
      );
      showToast("CineSync room created from match!", "success");
      navigate(`/cinesync/${roomId}`);
    } catch (error) {
      showToast("Failed to create room.", "error");
    }
  };

  const [deletingId, setDeletingId] = useState<string | null>(null);

  const deleteSavedResult = async (id: string) => {
    if (!currentUser || !id) {
      console.error("Delete cancelled: No user or ID", { userId: currentUser?.uid, id });
      return;
    }
    
    if (deletingId) return;

    setDeletingId(id);
    try {
      console.log("Purging archive with ID:", id);
      await matchmakerService.deleteMatchResult(currentUser.uid, id);
      setSavedResults(prev => prev.filter(r => r.id !== id));
      showToast("Archive purged successfully.", "success");
    } catch (error: any) {
      console.error("Matchmaker Deletion Error:", error);
      showToast(error.message?.includes("permission") ? "Security: Access Denied" : "System Error: Deletion failed", "error");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-bg-base text-white pt-32 pb-20 px-4 sm:px-8 font-sans selection:bg-purple-600">
      <div className="max-w-7xl mx-auto space-y-16">
        
        {/* Hero Section */}
        <div className="space-y-6 text-center max-w-3xl mx-auto">
          <div className="flex justify-center mb-4">
             <div className="w-20 h-20 rounded-[30px] bg-purple-600 flex items-center justify-center shadow-2xl shadow-purple-600/40 border border-purple-400">
                <Users className="w-10 h-10 text-white" />
             </div>
          </div>
          <h1 className="text-7xl md:text-9xl font-black italic uppercase tracking-tighter leading-[0.8] animate-fade-in">
            WatchTogether <span className="text-purple-600">Matchmaker</span>
          </h1>
          <p className="text-white/40 text-[11px] font-black uppercase tracking-[0.5em] italic">AI Group Preference neural Analytics V2.0</p>
          <p className="text-white/60 text-lg md:text-xl font-medium leading-relaxed max-w-2xl mx-auto">
            Find the best movie everyone can enjoy together using AI-powered group preference matching.
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-12 items-start">
          
          {/* Left/Middle: Preference Builder */}
          <div className="xl:col-span-2 space-y-12">
            
            <div className="bg-white/[0.02] border border-white/5 rounded-[50px] p-8 md:p-12 space-y-12">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                 <div>
                    <h2 className="text-4xl font-black italic uppercase tracking-tighter text-white">Viewer Profiles</h2>
                    <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">Define your group's neural constraints</p>
                 </div>
                 <div className="flex gap-4">
                    <button 
                      onClick={addViewer}
                      className="px-6 py-4 bg-purple-600 hover:bg-purple-700 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-3 transition-all shadow-xl shadow-purple-600/20 active:scale-95"
                    >
                      <Plus className="w-4 h-4" />
                      Add Viewer
                    </button>
                    <button 
                      onClick={resetPreferences}
                      className="px-6 py-4 bg-white/5 hover:bg-white/10 text-white/40 hover:text-white rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-3 transition-all border border-white/5"
                    >
                      <Trash className="w-4 h-4" />
                      Reset
                    </button>
                 </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <AnimatePresence initial={false}>
                  {viewers.map((viewer, idx) => (
                    <motion.div 
                      key={viewer.id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="bg-white/[0.03] border border-white/5 rounded-[40px] p-8 space-y-8 relative group overflow-hidden"
                    >
                      {/* Accent highlight */}
                      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-purple-600 to-transparent opacity-30"></div>
                      
                      <div className="flex items-center justify-between">
                         <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-purple-600/10 border border-purple-600/20 flex items-center justify-center text-purple-500 font-black text-xs">
                               {idx + 1}
                            </div>
                            <input 
                              type="text"
                              value={viewer.name}
                              onChange={(e) => updateViewer(viewer.id, "name", e.target.value)}
                              className="bg-transparent border-b border-white/10 text-xl font-black italic uppercase tracking-tighter outline-none focus:border-purple-600 transition-all w-32"
                            />
                         </div>
                         <button 
                          onClick={() => removeViewer(viewer.id)}
                          className="p-3 bg-white/5 hover:bg-red-600/20 text-white/20 hover:text-red-500 rounded-xl transition-all"
                         >
                           <Trash2 className="w-4 h-4" />
                         </button>
                      </div>

                      <div className="space-y-6">
                        {/* Genres */}
                        <div className="space-y-3">
                           <label className="text-[9px] font-black text-white/20 uppercase tracking-widest flex items-center gap-2">
                             <Heart className="w-3 h-3" /> Favorite Genres
                           </label>
                           <div className="flex flex-wrap gap-2">
                             {GENRES.map(g => (
                               <button 
                                key={g}
                                onClick={() => {
                                  const exists = viewer.favoriteGenres.includes(g);
                                  updateViewer(viewer.id, "favoriteGenres", exists ? viewer.favoriteGenres.filter((eg: string) => eg !== g) : [...viewer.favoriteGenres, g]);
                                }}
                                className={`px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all ${viewer.favoriteGenres.includes(g) ? 'bg-purple-600 text-white' : 'bg-white/5 text-white/30 hover:text-white'}`}
                               >
                                 {g}
                               </button>
                             ))}
                           </div>
                        </div>

                        {/* Mood & Age */}
                        <div className="grid grid-cols-2 gap-4">
                           <div className="space-y-3">
                              <label className="text-[9px] font-black text-white/20 uppercase tracking-widest flex items-center gap-2">
                                <Smile className="w-3 h-3" /> Current Mood
                              </label>
                              <select 
                                value={viewer.mood}
                                onChange={(e) => updateViewer(viewer.id, "mood", e.target.value)}
                                className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-[9px] font-black uppercase tracking-widest outline-none focus:border-purple-600 cursor-pointer appearance-none"
                              >
                                {MOODS.map(m => <option key={m} value={m} className="bg-bg-base">{m.toUpperCase()}</option>)}
                              </select>
                           </div>
                           <div className="space-y-3">
                              <label className="text-[9px] font-black text-white/20 uppercase tracking-widest flex items-center gap-2">
                                <ShieldCheck className="w-3 h-3" /> Age Group
                              </label>
                              <select 
                                value={viewer.ageGroup}
                                onChange={(e) => updateViewer(viewer.id, "ageGroup", e.target.value)}
                                className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-[9px] font-black uppercase tracking-widest outline-none focus:border-purple-600 cursor-pointer appearance-none"
                              >
                                {AGE_GROUPS.map(a => <option key={a} value={a} className="bg-bg-base">{a.toUpperCase()}</option>)}
                              </select>
                           </div>
                        </div>

                        {/* Length & Comfort */}
                        <div className="grid grid-cols-2 gap-4">
                           <div className="space-y-3">
                              <label className="text-[9px] font-black text-white/20 uppercase tracking-widest flex items-center gap-2">
                                <Clock className="w-3 h-3" /> Preference
                              </label>
                              <select 
                                value={viewer.length}
                                onChange={(e) => updateViewer(viewer.id, "length", e.target.value)}
                                className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-[9px] font-black uppercase tracking-widest outline-none focus:border-purple-600 cursor-pointer appearance-none"
                              >
                                {LENGTHS.map(l => <option key={l} value={l} className="bg-bg-base">{l.toUpperCase()}</option>)}
                              </select>
                           </div>
                           <div className="space-y-3">
                              <label className="text-[9px] font-black text-white/20 uppercase tracking-widest flex items-center gap-2">
                                <ShieldCheck className="w-3 h-3" /> Comfort
                              </label>
                              <select 
                                value={viewer.comfort}
                                onChange={(e) => updateViewer(viewer.id, "comfort", e.target.value)}
                                className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-[9px] font-black uppercase tracking-widest outline-none focus:border-purple-600 cursor-pointer appearance-none"
                              >
                                {COMFORT_LEVELS.map(c => <option key={c} value={c} className="bg-bg-base">{c.toUpperCase()}</option>)}
                              </select>
                           </div>
                        </div>

                        {/* Dislikes */}
                        <div className="space-y-3">
                           <label className="text-[9px] font-black text-white/20 uppercase tracking-widest flex items-center gap-2">
                             <Trash2 className="w-3 h-3" /> Disliked Genres
                           </label>
                           <div className="flex flex-wrap gap-2">
                             {DISLIKES.map(d => (
                               <button 
                                key={d}
                                onClick={() => {
                                  const exists = viewer.dislikes.includes(d);
                                  updateViewer(viewer.id, "dislikes", exists ? viewer.dislikes.filter((eg: string) => eg !== d) : [...viewer.dislikes, d]);
                                }}
                                className={`px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all ${viewer.dislikes.includes(d) ? 'bg-red-600/20 text-red-500 border border-red-600/30' : 'bg-white/5 text-white/30 hover:text-white'}`}
                               >
                                 {d}
                               </button>
                             ))}
                           </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>

            {/* Movie Source Selection */}
            <div className="bg-white/[0.02] border border-white/5 rounded-[50px] p-8 md:p-12 space-y-10">
              <h3 className="text-xs font-black uppercase tracking-[0.4em] text-purple-600 flex items-center gap-3">
                <span className="w-6 h-px bg-purple-600"></span>
                Select Movie Reservoir
              </h3>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {[
                  { id: 'trending', label: 'Trending', icon: TrendingUp, color: 'text-blue-500' },
                  { id: 'popular', label: 'Popular', icon: Sparkles, color: 'text-yellow-500' },
                  { id: 'library', label: 'My Library', icon: Library, color: 'text-purple-500' },
                  { id: 'manual', label: 'Manual Input', icon: MessageSquare, color: 'text-green-500' },
                ].map(source => (
                  <button 
                    key={source.id}
                    onClick={() => setMovieSource(source.id as any)}
                    className={`p-6 rounded-3xl border transition-all flex flex-col items-center gap-4 group ${
                      movieSource === source.id ? 'bg-purple-600 border-purple-400 shadow-2xl shadow-purple-600/30' : 'bg-white/5 border-white/5 hover:bg-white/10'
                    }`}
                  >
                    <source.icon className={`w-8 h-8 ${movieSource === source.id ? 'text-white' : source.color} transition-colors`} />
                    <span className={`text-[10px] font-black uppercase tracking-widest ${movieSource === source.id ? 'text-white' : 'text-white/40'}`}>
                      {source.label}
                    </span>
                  </button>
                ))}
              </div>

              {movieSource === 'manual' && (
                <div className="space-y-4 animate-fade-in">
                  <label className="text-[10px] font-black text-white/20 uppercase tracking-widest">Enter Movie Titles (comma separated)</label>
                  <textarea 
                    value={manualMovies}
                    onChange={(e) => setManualMovies(e.target.value)}
                    placeholder="e.g. Inception, Interstellar, The Dark Knight"
                    className="w-full h-32 bg-white/5 border border-white/5 rounded-3xl p-6 text-[11px] font-black uppercase tracking-widest focus:border-purple-600 focus:bg-white/10 transition-all outline-none resize-none"
                  />
                </div>
              )}

              <button 
                onClick={findMatch}
                disabled={generating}
                className="w-full h-24 bg-purple-600 hover:bg-purple-700 rounded-[30px] flex items-center justify-center gap-4 text-sm font-black uppercase tracking-[0.4em] text-white shadow-2xl shadow-purple-600/40 transition-all active:scale-95 disabled:opacity-50"
              >
                {generating ? <Loader2 className="w-8 h-8 animate-spin" /> : <Zap className="w-8 h-8" />}
                {generating ? "ANALYZING NEURAL MESH..." : "FIND BEST GROUP MATCH"}
              </button>
            </div>
          </div>

          {/* Right Side: Results & Saved */}
          <div className="space-y-12 h-full">
            {matchResult ? (
              <div className="space-y-12 animate-fade-in">
                {/* Best Match */}
                <div className="bg-white/[0.02] border border-white/10 rounded-[50px] p-8 md:p-10 space-y-8 relative overflow-hidden group">
                   <div className="absolute top-0 right-0 p-8">
                      <div className="w-20 h-20 rounded-full bg-purple-600 flex flex-col items-center justify-center shadow-2xl shadow-purple-600/40 border border-white/20">
                         <span className="text-[9px] font-black text-white/60 uppercase leading-none mb-1">Score</span>
                         <span className="text-xl font-black italic uppercase leading-none">{bestMatchData?.score}</span>
                      </div>
                   </div>

                   <div className="space-y-2 pt-4">
                      <h3 className="text-[10px] font-black text-purple-600 uppercase tracking-[0.4em]">Optimized Best Match</h3>
                      <h2 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter leading-none text-white">{bestMatchData?.title}</h2>
                   </div>

                   <div className="space-y-6">
                      <div className="p-6 bg-purple-600/5 border border-purple-600/20 rounded-3xl">
                         <p className="text-[9px] font-black text-purple-500 uppercase tracking-widest mb-2 flex items-center gap-2">
                           <Sparkles className="w-3 h-3" /> Why It Works
                         </p>
                         <p className="text-xs font-medium text-white/80 leading-relaxed italic">"{bestMatchData?.why}"</p>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                         <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                            <span className="text-[8px] font-black text-white/20 uppercase tracking-widest block mb-1">Target Fit</span>
                            <p className="text-[10px] font-black text-white/60 uppercase">{bestMatchData?.fit}</p>
                         </div>
                         <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                            <span className="text-[8px] font-black text-white/20 uppercase tracking-widest block mb-1">Risk Concern</span>
                            <p className="text-[10px] font-black text-white/60 uppercase">{bestMatchData?.concern}</p>
                         </div>
                      </div>

                      <div className="space-y-4">
                         <button 
                          onClick={handleSaveResult}
                          disabled={savingLoading}
                          className="w-full h-14 bg-white/5 hover:bg-white/10 rounded-2xl flex items-center justify-center gap-3 text-[10px] font-black uppercase tracking-widest transition-all border border-white/5"
                         >
                           {savingLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookmarkPlus className="w-4 h-4" />}
                           Archive Match Record
                         </button>
                         <button 
                          onClick={createRoom}
                          className="w-full h-14 bg-purple-600 hover:bg-purple-700 rounded-2xl flex items-center justify-center gap-3 text-[10px] font-black uppercase tracking-widest text-white transition-all shadow-xl shadow-purple-600/20"
                         >
                           <Clapperboard className="w-4 h-4" />
                           Create CineSync Room
                         </button>
                      </div>
                   </div>
                </div>

                {/* Group Summary */}
                {groupSummary && (
                  <div className="bg-white/[0.04] border border-white/10 rounded-[40px] p-8 space-y-8">
                     <h3 className="text-xs font-black uppercase tracking-[0.4em] text-white flex items-center gap-3">
                        <span className="w-6 h-px bg-purple-600"></span>
                        Collective Summary
                     </h3>
                     <div className="grid grid-cols-1 gap-4">
                        {[
                          { label: 'Group Mood', value: groupSummary.mood, icon: Smile },
                          { label: 'Common Interests', value: groupSummary.genre, icon: Heart },
                          { label: 'Conflict Avoidance', value: groupSummary.avoid, icon: ShieldCheck },
                          { label: 'Ideal Environment', value: groupSummary.situation, icon: Clock },
                        ].map(item => (
                          <div key={item.label} className="flex gap-4 items-start p-4 bg-white/5 rounded-2xl border border-white/5">
                             <item.icon className="w-5 h-5 text-purple-600 shrink-0" />
                             <div>
                                <span className="text-[8px] font-black text-white/20 uppercase tracking-widest block mb-1">{item.label}</span>
                                <p className="text-[10px] font-black text-white/60 uppercase tracking-tighter leading-normal">{item.value}</p>
                             </div>
                          </div>
                        ))}
                     </div>
                  </div>
                )}
              </div>
            ) : generating ? (
              <div className="flex flex-col items-center justify-center h-full text-center p-12 space-y-8 animate-pulse">
                 <div className="w-32 h-32 rounded-full bg-purple-600/10 border border-purple-600/20 flex items-center justify-center relative">
                    <div className="absolute inset-0 rounded-full border border-purple-600/40 animate-ping"></div>
                    <Loader2 className="w-12 h-12 text-purple-600 animate-spin" />
                 </div>
                 <div className="space-y-2">
                    <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white">Synthesizing Neural Data</h3>
                    <p className="text-[10px] font-black text-white/20 uppercase tracking-widest max-w-xs">Our AI is cross-referencing viewer constraints with cinematic probability models...</p>
                 </div>
              </div>
            ) : (
              <div className="h-full border-2 border-dashed border-white/5 rounded-[50px] flex flex-col items-center justify-center text-center p-12 space-y-8">
                <div className="w-24 h-24 bg-white/[0.02] rounded-full flex items-center justify-center border border-white/5">
                  <Clapperboard className="w-10 h-10 text-white/10" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-black uppercase tracking-tighter text-white/20 italic">Awaiting Parameters</h3>
                  <p className="text-white/10 text-xs font-black uppercase tracking-widest max-w-xs px-4">Define your group profiles and cinematic reservoir to generate a group match.</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Saved Results Section */}
        <div className="space-y-12">
          <div className="flex items-end justify-between">
             <div className="space-y-4">
               <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10">
                     <Library className="w-6 h-6 text-purple-600" />
                  </div>
                  <h2 className="text-5xl md:text-7xl font-black italic uppercase tracking-tighter leading-none text-white">
                   Neural <span className="text-purple-600">Archives</span>
                 </h2>
               </div>
               <p className="text-white/30 text-[11px] font-black uppercase tracking-[0.4em] italic ml-16">Previously Resolved Cinematic Conflicts</p>
             </div>
             <div className="px-4 py-2 bg-white/5 border border-white/10 rounded-full">
                <span className="text-white/40 text-[10px] font-black uppercase tracking-widest">{savedResults.length} RECORDS</span>
             </div>
          </div>

          {loadingSaved ? (
            <div className="py-24 flex justify-center"><Loader2 className="w-12 h-12 text-purple-600 animate-spin" /></div>
          ) : savedResults.length === 0 ? (
            <div className="py-24 bg-white/[0.01] border border-white/5 rounded-[40px] flex flex-col items-center justify-center text-center p-12 space-y-4">
               <p className="text-[10px] font-black text-white/20 uppercase tracking-widest">No match archives detected. Reach a group consensus to begin archiving.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {savedResults.map(result => (
                <div key={result.id} className="group relative bg-white/[0.02] border border-white/5 rounded-[32px] overflow-hidden hover:bg-white/[0.04] transition-all duration-500 p-8 space-y-6">
                   <div className="flex justify-between items-start">
                      <div className="space-y-1">
                         <div className="flex items-center gap-2">
                           <span className="w-2 h-2 rounded-full bg-purple-600"></span>
                           <span className="text-[8px] font-black text-white/40 uppercase tracking-widest">Reserved Record</span>
                         </div>
                         <h4 className="text-2xl font-black italic uppercase tracking-tighter leading-none group-hover:text-purple-500 transition-colors truncate max-w-[200px]">{result.bestMatchTitle}</h4>
                      </div>
                      <button 
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (result.id) deleteSavedResult(result.id);
                        }}
                        disabled={deletingId === result.id}
                        className="relative z-30 p-4 bg-white/5 hover:bg-red-600/20 text-white/20 hover:text-red-500 rounded-2xl transition-all disabled:opacity-50 flex items-center justify-center min-w-[44px] min-h-[44px]"
                        title="Purge Archive"
                      >
                        {deletingId === result.id ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <Trash2 className="w-5 h-5" />
                        )}
                      </button>
                   </div>

                   <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-white/5 rounded-2xl">
                         <span className="text-[7px] font-black text-white/20 uppercase tracking-widest block mb-1">Group Score</span>
                         <p className="text-[10px] font-black text-purple-500 uppercase">{result.compatibilityScore}</p>
                      </div>
                      <div className="p-4 bg-white/5 rounded-2xl">
                         <span className="text-[7px] font-black text-white/20 uppercase tracking-widest block mb-1">Viewers</span>
                         <p className="text-[10px] font-black text-white/60 uppercase">{result.viewers.length} People</p>
                      </div>
                   </div>

                   <button 
                    onClick={() => {
                        setViewers(result.viewers);
                        setMovieSource(result.movieSource as any);
                        parseMatchResult(result.resultText);
                        setMatchResult(result.resultText);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="w-full h-12 bg-white/5 hover:bg-purple-600 text-white/40 hover:text-white rounded-xl text-[9px] font-black uppercase tracking-widest flex items-center justify-center gap-3 transition-all"
                   >
                     Reload Protocol
                     <ChevronRight className="w-4 h-4" />
                   </button>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
