import React, { useState, useEffect } from "react";
import { Search, Calendar, Clock, Loader2, Sparkles, AlertCircle, ChevronLeft, Film, Smile, Users, MessageSquare } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { getUserWatchlist } from "../services/watchlistService";
import { watchScheduleService } from "../services/watchScheduleService";
import { geminiService } from "../services/geminiService";
import { Movie } from "../data/movies";

const MOODS = ["Relaxed", "Excited", "Tired", "Stressed", "Romantic", "Family Night", "Focused", "Weekend Chill"];
const WITH_OPTIONS = ["Alone", "Friends", "Family", "Partner", "Kids"];

export default function CreateWatchSchedule() {
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [watchlist, setWatchlist] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const [formData, setFormData] = useState({
    watchDate: new Date().toISOString().split('T')[0],
    watchTime: "20:00",
    watchingMood: "Relaxed",
    watchingWith: "Alone",
    reminderNote: "",
  });

  const [aiSuggestion, setAiSuggestion] = useState("");

  useEffect(() => {
    async function fetchWatchlist() {
      if (!currentUser) return;
      try {
        const data = await getUserWatchlist(currentUser.uid);
        setWatchlist(data);
      } catch (error) {
        console.error("Failed to fetch watchlist:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchWatchlist();
  }, [currentUser]);

  const filteredWatchlist = watchlist.filter(m => 
    m.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAskAI = async () => {
    if (!selectedMovie) {
      showToast("Select a movie first.", "error");
      return;
    }

    setAiLoading(true);
    try {
      const suggestion = await geminiService.getBestWatchTimeSuggestion(selectedMovie, {
        date: formData.watchDate,
        time: formData.watchTime,
        mood: formData.watchingMood,
        with: formData.watchingWith,
        note: formData.reminderNote
      });
      setAiSuggestion(suggestion);
      showToast("AI suggestion generated!", "success");
    } catch (error) {
      console.error(error);
      showToast("Failed to get AI suggestion.", "error");
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !selectedMovie) return;

    setSubmitting(true);
    try {
      await watchScheduleService.createWatchSchedule(currentUser.uid, {
        movieId: String(selectedMovie.id),
        movieTitle: selectedMovie.title,
        poster: selectedMovie.poster,
        backdrop: selectedMovie.backdrop || selectedMovie.poster,
        genre: Array.isArray(selectedMovie.genre) ? selectedMovie.genre.join(", ") : (selectedMovie.genre || "Action"),
        rating: selectedMovie.rating || 0,
        year: String(selectedMovie.year || ""),
        overview: selectedMovie.overview || "",
        source: 'tmdb',
        watchDate: formData.watchDate,
        watchTime: formData.watchTime,
        watchingMood: formData.watchingMood,
        watchingWith: formData.watchingWith,
        reminderNote: formData.reminderNote,
        aiSuggestion: aiSuggestion,
        status: 'scheduled'
      });

      showToast("Watch schedule established.", "success");
      navigate("/watch-scheduler");
    } catch (error) {
      console.error(error);
      showToast("Failed to save schedule.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-base flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-red-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-base text-white pt-32 pb-20 selection:bg-red-600">
      <div className="max-w-5xl mx-auto px-4 sm:px-8">
        {/* Header */}
        <div className="mb-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <Link to="/watch-scheduler" className="flex items-center gap-2 text-red-500 text-[10px] font-black uppercase tracking-[0.4em] mb-4 hover:translate-x-[-4px] transition-transform">
              <ChevronLeft className="w-4 h-4" />
              Return to Grid
            </Link>
            <h1 className="text-5xl md:text-7xl font-black tracking-tighter uppercase italic leading-[0.8]">
              Target <span className="text-red-600">Sync</span>
            </h1>
            <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.3em] mt-2">Initialize temporal watch sequence.</p>
          </div>
          <div className="flex items-center gap-4 px-6 py-3 bg-white/[0.03] border border-white/5 rounded-2xl">
            <div className="w-2 h-2 bg-red-600 rounded-full animate-ping"></div>
            <span className="text-[10px] font-black uppercase tracking-widest text-white/60">UPLINK ACTIVE</span>
          </div>
        </div>

        {watchlist.length === 0 ? (
          <div className="bg-white/[0.03] border border-white/5 rounded-[60px] p-20 text-center space-y-8">
            <Film className="w-20 h-20 text-white/5 mx-auto" />
            <div className="space-y-4">
              <h2 className="text-4xl font-black uppercase italic tracking-tighter">Vault Empty</h2>
              <p className="text-white/40 max-w-sm mx-auto text-sm uppercase tracking-wider italic">You must archive data in your library before establishing a watch schedule.</p>
            </div>
            <Link to="/" className="inline-flex px-12 py-5 bg-red-600 text-white rounded-2xl font-black text-xs tracking-[0.4em] uppercase hover:bg-red-700 transition-all">Archive Data First</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            {/* Left Col: Movie Selection */}
            <div className="lg:col-span-5 space-y-8">
              <div className="space-y-6">
                <div className="flex items-center gap-3 text-red-500">
                  <div className="w-8 h-px bg-red-600/50"></div>
                  <span className="text-[10px] font-black uppercase tracking-[0.4em]">Step 01: Select Archive</span>
                </div>
                
                <div className="relative group">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20 group-focus-within:text-red-600 transition-colors" />
                  <input
                    type="text"
                    placeholder="Search your library..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-white/[0.03] border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-xs font-bold text-white focus:outline-none focus:border-red-600/30 transition-all"
                  />
                </div>

                <div className="bg-white/[0.03] border border-white/5 rounded-3xl h-[500px] overflow-y-auto p-4 flex flex-col gap-3 custom-scrollbar">
                  {filteredWatchlist.map((movie) => (
                    <button
                      key={movie.id}
                      type="button"
                      onClick={() => setSelectedMovie(movie)}
                      className={`flex items-center gap-4 p-4 rounded-2xl border transition-all text-left ${
                        selectedMovie?.id === movie.id 
                        ? "bg-red-600/10 border-red-600 shadow-lg shadow-red-600/5" 
                        : "bg-white/[0.02] border-white/5 hover:border-white/10 hover:bg-white/[0.04]"
                      }`}
                    >
                      <img src={movie.poster || null} className="w-16 h-24 object-cover rounded-xl shadow-lg" alt="" />
                      <div className="flex-1 overflow-hidden">
                        <h4 className="text-sm font-black uppercase tracking-tighter truncate">{movie.title}</h4>
                        <div className="flex items-center gap-3 mt-2">
                           <span className="text-[8px] font-black px-2 py-1 bg-white/5 text-white/40 rounded uppercase tracking-widest">{movie.year}</span>
                           <span className="text-[8px] font-black px-2 py-1 bg-red-600/10 text-red-500 rounded uppercase tracking-widest">{movie.rating} RATING</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Col: Details */}
            <div className="lg:col-span-7 space-y-12">
              {/* Form Fields */}
              <div className="space-y-8">
                <div className="flex items-center gap-3 text-red-500">
                  <div className="w-8 h-px bg-red-600/50"></div>
                  <span className="text-[10px] font-black uppercase tracking-[0.4em]">Step 02: Plan Details</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30 ml-4 flex items-center gap-2">
                      <Calendar className="w-3 h-3" /> Sync Date
                    </label>
                    <input
                      type="date"
                      required
                      value={formData.watchDate}
                      onChange={(e) => setFormData({...formData, watchDate: e.target.value})}
                      className="w-full bg-white/[0.03] border border-white/10 rounded-2xl p-4 text-xs font-bold text-white focus:outline-none focus:border-red-600/30 color-scheme-dark"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30 ml-4 flex items-center gap-2">
                      <Clock className="w-3 h-3" /> Sync Time
                    </label>
                    <input
                      type="time"
                      required
                      value={formData.watchTime}
                      onChange={(e) => setFormData({...formData, watchTime: e.target.value})}
                      className="w-full bg-white/[0.03] border border-white/10 rounded-2xl p-4 text-xs font-bold text-white focus:outline-none focus:border-red-600/30 color-scheme-dark"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30 ml-4 flex items-center gap-2">
                      <Smile className="w-3 h-3" /> Target Mood
                    </label>
                    <select
                      value={formData.watchingMood}
                      onChange={(e) => setFormData({...formData, watchingMood: e.target.value})}
                      className="w-full bg-white/[0.03] border border-white/10 rounded-2xl p-4 text-xs font-bold text-white focus:outline-none focus:border-red-600/30 appearance-none"
                    >
                      {MOODS.map(m => <option key={m} value={m} className="bg-bg-surface">{m}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30 ml-4 flex items-center gap-2">
                      <Users className="w-3 h-3" /> Session Units
                    </label>
                    <select
                      value={formData.watchingWith}
                      onChange={(e) => setFormData({...formData, watchingWith: e.target.value})}
                      className="w-full bg-white/[0.03] border border-white/10 rounded-2xl p-4 text-xs font-bold text-white focus:outline-none focus:border-red-600/30 appearance-none"
                    >
                      {WITH_OPTIONS.map(o => <option key={o} value={o} className="bg-bg-surface">{o}</option>)}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30 ml-4 flex items-center gap-2">
                    <MessageSquare className="w-3 h-3" /> Reminder Notes
                  </label>
                  <textarea
                    placeholder="Operation details, snack priority, or context..."
                    value={formData.reminderNote}
                    onChange={(e) => setFormData({...formData, reminderNote: e.target.value})}
                    className="w-full bg-white/[0.03] border border-white/10 rounded-2xl p-6 text-xs font-bold text-white focus:outline-none focus:border-red-600/30 h-32 resize-none"
                  />
                </div>

                {/* AI Section */}
                <div className="pt-8">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3 text-red-500">
                      <div className="w-8 h-px bg-red-600/50"></div>
                      <span className="text-[10px] font-black uppercase tracking-[0.4em]">Step 03: AI Optimization</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleAskAI}
                      disabled={aiLoading || !selectedMovie}
                      className="flex items-center gap-3 px-6 py-2.5 bg-red-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-red-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed group shadow-xl shadow-red-600/20"
                    >
                      {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 group-hover:scale-125 transition-transform" />}
                      {aiLoading ? "Synchronizing AI..." : "Consult Gemini AI"}
                    </button>
                  </div>

                  {aiSuggestion && (
                    <div className="bg-red-600/[0.02] border border-red-600/10 rounded-[32px] p-8 space-y-6 animate-fade-in relative group">
                      <div className="absolute top-6 right-8 opacity-20">
                         <Sparkles className="w-8 h-8 text-red-600" />
                      </div>
                      <h4 className="text-sm font-black uppercase tracking-[0.3em] text-red-500 italic">AI Sync Recommendation</h4>
                      <div className="text-[11px] leading-relaxed text-white/70 whitespace-pre-line font-medium italic">
                        {aiSuggestion}
                      </div>
                    </div>
                  )}
                </div>

                {/* Submit */}
                <div className="pt-10">
                  <button
                    type="submit"
                    disabled={submitting || !selectedMovie}
                    className="w-full py-6 bg-red-600 hover:bg-red-700 text-white rounded-3xl font-black text-xs tracking-[0.4em] uppercase transition-all shadow-2xl shadow-red-600/40 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] flex items-center justify-center gap-4 group"
                  >
                    {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <div className="w-6 h-6 rounded-lg bg-black/20 flex items-center justify-center group-hover:rotate-12 transition-transform"><AlertCircle className="w-4 h-4" /></div>}
                    {submitting ? "Finalizing Sync..." : "Initialize Watch Schedule"}
                  </button>
                  <p className="text-center text-[8px] font-black text-white/10 uppercase tracking-[0.5em] mt-6">Secure transmission protocol v4.0</p>
                </div>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
