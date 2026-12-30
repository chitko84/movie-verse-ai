import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { tmdbService, TMDB_CONFIG } from "../services/tmdbService";
import { geminiService } from "../services/geminiService";
import { budgetPlanService, BudgetPlanData } from "../services/budgetPlanService";
import { getUserWatchlist } from "../services/watchlistService";
import { 
  DollarSign, 
  Search, 
  Loader2, 
  Plus, 
  Trash2, 
  Library, 
  Sparkles, 
  Users, 
  Coffee, 
  Clapperboard, 
  TrendingUp, 
  Zap, 
  Award,
  ChevronRight,
  Info
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

export default function BudgetFinder() {
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  // State
  const [selectedMovie, setSelectedMovie] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [libraryMovies, setLibraryMovies] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const [selectionTab, setSelectionTab] = useState<'search' | 'library'>('search');

  // Form State
  const [formData, setFormData] = useState({
    totalBudget: "",
    currency: "RM",
    groupSize: "1",
    watchingStyle: "Best Value",
    mood: "Chill",
    snackPreference: "Simple snacks"
  });

  // Result State
  const [generatedPlan, setGeneratedPlan] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [savedPlans, setSavedPlans] = useState<BudgetPlanData[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [savingPlan, setSavingPlan] = useState(false);

  useEffect(() => {
    if (currentUser) {
      loadLibrary();
      loadSavedPlans();
    }
  }, [currentUser]);

  const loadLibrary = async () => {
    if (!currentUser) return;
    setLoadingLibrary(true);
    try {
      const watchlist = await getUserWatchlist(currentUser.uid);
      setLibraryMovies(watchlist);
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingLibrary(false);
    }
  };

  const loadSavedPlans = async () => {
    if (!currentUser) return;
    setLoadingSaved(true);
    try {
      const plans = await budgetPlanService.getUserBudgetPlans(currentUser.uid);
      setSavedPlans(plans);
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingSaved(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const results = await tmdbService.searchMovies(searchQuery);
      setSearchResults(results);
    } catch (error) {
      showToast("Search failed.", "error");
    } finally {
      setIsSearching(false);
    }
  };

  const generatePlan = async () => {
    if (!selectedMovie) {
      showToast("Please select a movie first.", "info");
      return;
    }
    if (!formData.totalBudget) {
      showToast("Please enter a budget.", "info");
      return;
    }

    setGenerating(true);
    setGeneratedPlan(null);
    try {
      const plan = await geminiService.generateMovieBudgetPlan(selectedMovie, formData);
      setGeneratedPlan(plan);
      showToast("Budget plan generated!", "success");
    } catch (error) {
      showToast("Generation failed.", "error");
    } finally {
      setGenerating(false);
    }
  };

  const handleSavePlan = async () => {
    if (!currentUser) {
      showToast("Login to save your budget plans.", "info");
      navigate("/login");
      return;
    }
    if (!generatedPlan || !selectedMovie) return;

    setSavingPlan(true);
    try {
      const planData: Omit<BudgetPlanData, 'id' | 'createdAt'> = {
        movieId: String(selectedMovie.id),
        movieTitle: selectedMovie.title,
        poster: selectedMovie.poster_path ? `${TMDB_CONFIG.IMAGE_BASE_URL}${selectedMovie.poster_path}` : (selectedMovie.poster || ""),
        genre: Array.isArray(selectedMovie.genre) ? selectedMovie.genre.join(", ") : (selectedMovie.genre || selectedMovie.genres?.map((g: any) => g.name).join(", ") || ""),
        year: selectedMovie.release_date?.slice(0, 4) || selectedMovie.year || "",
        totalBudget: formData.totalBudget,
        currency: formData.currency,
        groupSize: formData.groupSize,
        watchingStyle: formData.watchingStyle,
        mood: formData.mood,
        snackPreference: formData.snackPreference,
        planText: generatedPlan
      };

      await budgetPlanService.saveBudgetPlan(currentUser.uid, planData);
      showToast("Plan saved to archives.", "success");
      loadSavedPlans();
    } catch (error) {
      showToast("Failed to save plan.", "error");
    } finally {
      setSavingPlan(false);
    }
  };

  const handleDeleteSavedPlan = async (planId: string) => {
    if (!currentUser || !window.confirm("Purge this budget record?")) return;
    try {
      await budgetPlanService.deleteBudgetPlan(currentUser.uid, planId);
      setSavedPlans(prev => prev.filter(p => p.id !== planId));
      showToast("Plan purged.", "success");
    } catch (error) {
      showToast("Deletion failed.", "error");
    }
  };

  return (
    <div className="min-h-screen bg-bg-base text-white pt-32 pb-20 px-4 sm:px-8 font-sans selection:bg-red-600">
      <div className="max-w-7xl mx-auto space-y-16">
        
        {/* Hero Section */}
        <div className="space-y-6 text-center max-w-3xl mx-auto">
          <div className="flex justify-center mb-4">
             <div className="w-20 h-20 rounded-[30px] bg-red-600 flex items-center justify-center shadow-2xl shadow-red-600/40 border border-red-400">
                <DollarSign className="w-10 h-10 text-white" />
             </div>
          </div>
          <h1 className="text-7xl md:text-9xl font-black italic uppercase tracking-tighter leading-[0.8] animate-fade-in">
            Budget <span className="text-red-600">Finder</span>
          </h1>
          <p className="text-white/40 text-[11px] font-black uppercase tracking-[0.5em] italic">AI Watch-Cost Intelligence Optimizer</p>
          <p className="text-white/60 text-lg md:text-xl font-medium leading-relaxed max-w-2xl mx-auto">
            Plan the smartest way to enjoy your cinematic experience based on group size, vibe, and budget.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
          
          {/* Left Side: Configuration */}
          <div className="space-y-12">
            
            {/* Movie Selection */}
            <div className="bg-white/[0.02] border border-white/5 rounded-[40px] p-8 space-y-8">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-[0.4em] text-red-600 flex items-center gap-3">
                  <span className="w-6 h-px bg-red-600"></span>
                  1. Select Target Movie
                </h3>
              </div>

              <div className="flex p-1 bg-white/5 rounded-2xl">
                 <button 
                  onClick={() => setSelectionTab('search')}
                  className={`flex-1 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${selectionTab === 'search' ? 'bg-red-600 text-white shadow-xl shadow-red-600/20' : 'text-white/40 hover:text-white'}`}
                 >
                   Global Search
                 </button>
                 <button 
                  onClick={() => setSelectionTab('library')}
                  className={`flex-1 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${selectionTab === 'library' ? 'bg-red-600 text-white shadow-xl shadow-red-600/20' : 'text-white/40 hover:text-white'}`}
                 >
                   My Library
                 </button>
              </div>

              {selectedMovie ? (
                <div className="flex gap-6 p-6 bg-red-600/5 border border-red-600/20 rounded-3xl items-center animate-fade-in">
                   <img 
                    src={selectedMovie.poster_path ? `${TMDB_CONFIG.IMAGE_BASE_URL}${selectedMovie.poster_path}` : (selectedMovie.poster || "")} 
                    className="w-16 h-24 object-cover rounded-xl shadow-2xl border border-white/10" 
                    alt="" 
                   />
                   <div className="flex-1">
                      <h4 className="text-xl font-black italic uppercase tracking-tighter leading-none mb-1">{selectedMovie.title}</h4>
                      <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">
                        {selectedMovie.release_date?.slice(0,4) || selectedMovie.year} • {Array.isArray(selectedMovie.genre) ? selectedMovie.genre[0] : (selectedMovie.genre || selectedMovie.genres?.[0]?.name)}
                      </p>
                   </div>
                   <button 
                    onClick={() => setSelectedMovie(null)}
                    className="p-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all"
                   >
                     <Plus className="w-5 h-5 text-red-600 rotate-45" />
                   </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {selectionTab === 'search' ? (
                    <form onSubmit={handleSearch} className="relative">
                      <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-white/20" />
                      <input 
                        type="text" 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="SEARCH GLOBAL ARCHIVES..."
                        className="w-full h-16 bg-white/5 border border-white/5 rounded-3xl pl-16 pr-8 text-[11px] font-black uppercase tracking-widest focus:border-red-600 focus:bg-white/[0.08] transition-all outline-none"
                      />
                      {isSearching && <Loader2 className="absolute right-6 top-1/2 -translate-y-1/2 w-5 h-5 text-red-600 animate-spin" />}
                    </form>
                  ) : (
                    <div className="max-h-[300px] overflow-y-auto space-y-4 pr-2 scrollbar-hide">
                      {loadingLibrary ? (
                        <div className="py-12 flex justify-center"><Loader2 className="w-8 h-8 text-red-600 animate-spin" /></div>
                      ) : libraryMovies.length === 0 ? (
                        <p className="text-center py-12 text-[10px] font-black text-white/20 uppercase tracking-widest">Your library is currently offline.</p>
                      ) : (
                        libraryMovies.map(m => (
                          <button 
                            key={m.id}
                            onClick={() => setSelectedMovie(m)}
                            className="w-full flex items-center gap-4 p-4 bg-white/5 hover:bg-white/10 border border-white/5 rounded-2xl transition-all text-left"
                          >
                             <img src={m.poster_path ? `${TMDB_CONFIG.IMAGE_BASE_URL}${m.poster_path}` : (m.poster || "")} className="w-10 h-14 object-cover rounded-lg" alt="" />
                             <div className="flex-1 min-w-0">
                                <h4 className="text-sm font-black uppercase tracking-tighter truncate">{m.title}</h4>
                             </div>
                             <ChevronRight className="w-4 h-4 text-white/20" />
                          </button>
                        ))
                      )}
                    </div>
                  )}

                  {selectionTab === 'search' && searchResults.length > 0 && (
                    <div className="max-h-[300px] overflow-y-auto space-y-4 pr-2 scrollbar-hide animate-fade-in">
                       {searchResults.map(m => (
                          <button 
                            key={m.id}
                            onClick={() => setSelectedMovie(m)}
                            className="w-full flex items-center gap-4 p-4 bg-white/5 hover:bg-white/10 border border-white/5 rounded-2xl transition-all text-left"
                          >
                             <img src={m.poster_path ? `${TMDB_CONFIG.IMAGE_BASE_URL}${m.poster_path}` : (m.poster || "")} className="w-10 h-14 object-cover rounded-lg" alt="" />
                             <div className="flex-1 min-w-0">
                                <h4 className="text-sm font-black uppercase tracking-tighter truncate">{m.title}</h4>
                             </div>
                             < ChevronRight className="w-4 h-4 text-white/20" />
                          </button>
                       ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Budget Form */}
            <div className="bg-white/[0.02] border border-white/5 rounded-[40px] p-8 space-y-10">
              <h3 className="text-xs font-black uppercase tracking-[0.4em] text-red-600 flex items-center gap-3">
                <span className="w-6 h-px bg-red-600"></span>
                2. Watch-Cost Parameters
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <div className="space-y-4">
                    <label className="text-[10px] font-black text-white/20 uppercase tracking-widest flex items-center gap-2">
                       <DollarSign className="w-3 h-3" />
                       Total Budget
                    </label>
                    <div className="flex gap-2">
                       <input 
                        type="number" 
                        value={formData.totalBudget}
                        onChange={(e) => setFormData({...formData, totalBudget: e.target.value})}
                        placeholder="0.00"
                        className="flex-1 h-14 bg-white/5 border border-white/5 rounded-2xl px-6 text-[11px] font-black uppercase tracking-widest focus:border-red-600 outline-none transition-all"
                       />
                       <select 
                        value={formData.currency}
                        onChange={(e) => setFormData({...formData, currency: e.target.value})}
                        className="w-24 h-14 bg-white/5 border border-white/5 rounded-2xl px-4 text-[10px] font-black uppercase tracking-widest outline-none focus:border-red-600 transition-all cursor-pointer appearance-none text-center"
                       >
                          {['RM', 'USD', 'SGD', 'IDR', 'INR'].map(c => <option key={c} value={c} className="bg-bg-base">{c}</option>)}
                       </select>
                    </div>
                 </div>

                 <div className="space-y-4">
                    <label className="text-[10px] font-black text-white/20 uppercase tracking-widest flex items-center gap-2">
                       <Users className="w-3 h-3" />
                       Participants
                    </label>
                    <select 
                        value={formData.groupSize}
                        onChange={(e) => setFormData({...formData, groupSize: e.target.value})}
                        className="w-full h-14 bg-white/5 border border-white/5 rounded-2xl px-6 text-[10px] font-black uppercase tracking-widest outline-none focus:border-red-600 transition-all cursor-pointer appearance-none"
                    >
                        {['1', '2', '3-5', '6+'].map(o => <option key={o} value={o} className="bg-bg-base">{o} {o === '1' ? 'PERSON' : 'PEOPLE'}</option>)}
                    </select>
                 </div>

                 <div className="space-y-4">
                    <label className="text-[10px] font-black text-white/20 uppercase tracking-widest flex items-center gap-2">
                       <Award className="w-3 h-3" />
                       Watch Tier
                    </label>
                    <select 
                        value={formData.watchingStyle}
                        onChange={(e) => setFormData({...formData, watchingStyle: e.target.value})}
                        className="w-full h-14 bg-white/5 border border-white/5 rounded-2xl px-6 text-[10px] font-black uppercase tracking-widest outline-none focus:border-red-600 transition-all cursor-pointer appearance-none"
                    >
                        {['Cheapest possible', 'Best Value', 'Premium experience', 'Not sure'].map(o => <option key={o} value={o} className="bg-bg-base">{o.toUpperCase()}</option>)}
                    </select>
                 </div>

                 <div className="space-y-4">
                    <label className="text-[10px] font-black text-white/20 uppercase tracking-widest flex items-center gap-2">
                       <Sparkles className="w-3 h-3" />
                       Neural Vibe
                    </label>
                    <select 
                        value={formData.mood}
                        onChange={(e) => setFormData({...formData, mood: e.target.value})}
                        className="w-full h-14 bg-white/5 border border-white/5 rounded-2xl px-6 text-[10px] font-black uppercase tracking-widest outline-none focus:border-red-600 transition-all cursor-pointer appearance-none"
                    >
                        {['Chill', 'Date night', 'Family night', 'Friends night', 'Solo comfort', 'Celebration'].map(o => <option key={o} value={o} className="bg-bg-base">{o.toUpperCase()}</option>)}
                    </select>
                 </div>

                 <div className="col-span-1 md:col-span-2 space-y-4">
                    <label className="text-[10px] font-black text-white/20 uppercase tracking-widest flex items-center gap-2">
                       <Coffee className="w-3 h-3" />
                       Snack Protocol
                    </label>
                    <select 
                        value={formData.snackPreference}
                        onChange={(e) => setFormData({...formData, snackPreference: e.target.value})}
                        className="w-full h-14 bg-white/5 border border-white/5 rounded-2xl px-6 text-[10px] font-black uppercase tracking-widest outline-none focus:border-red-600 transition-all cursor-pointer appearance-none"
                    >
                        {['No snacks', 'Simple snacks', 'Full snack combo', 'Homemade snacks'].map(o => <option key={o} value={o} className="bg-bg-base">{o.toUpperCase()}</option>)}
                    </select>
                 </div>
              </div>

              <button 
                onClick={generatePlan}
                disabled={generating}
                className="w-full h-20 bg-red-600 hover:bg-red-700 rounded-[25px] flex items-center justify-center gap-4 text-sm font-black uppercase tracking-[0.4em] text-white shadow-2xl shadow-red-600/30 transition-all active:scale-95 disabled:opacity-50"
              >
                {generating ? <Loader2 className="w-6 h-6 animate-spin" /> : <Sparkles className="w-6 h-6" />}
                {generating ? "PROCESSING NEURAL DATA..." : "GENERATE BUDGET PLAN"}
              </button>
            </div>
          </div>

          {/* Right Side: Generated Output */}
          <div className="space-y-12 min-h-[600px]">
            {generatedPlan ? (
              <div className="space-y-8 animate-fade-in">
                <div className="flex items-center justify-between">
                   <div className="space-y-1">
                      <h2 className="text-4xl font-black italic uppercase tracking-tighter text-white">Generated Plan</h2>
                      <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">Optimized for {selectedMovie?.title}</p>
                   </div>
                   <button 
                    onClick={handleSavePlan}
                    disabled={savingPlan}
                    className="flex items-center gap-3 px-6 py-3 bg-red-600/10 border border-red-600/20 text-red-500 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all disabled:opacity-50"
                   >
                     {savingPlan ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                     Archive Plan
                   </button>
                </div>

                <div className="grid grid-cols-1 gap-6">
                  {generatedPlan.split(/Option \d: /).filter(p => p.trim()).map((option, idx) => {
                     const lines = option.split('\n').filter(l => l.trim());
                     const title = idx === 0 ? "Cheapest Option" : idx === 1 ? "Best Value" : idx === 2 ? "Premium Experience" : "Final Summary";
                     
                     if (idx >= 3) return (
                        <div key={idx} className="p-8 bg-white/[0.04] border border-white/10 rounded-[40px] space-y-6">
                           <div className="flex items-center gap-4">
                              <Info className="w-6 h-6 text-red-600" />
                              <h4 className="text-xl font-black uppercase tracking-tighter italic">Optimization Analysis</h4>
                           </div>
                           <div className="space-y-4">
                              {lines.map((line, lidx) => (
                                <p key={lidx} className="text-xs font-medium text-white/60 leading-relaxed italic">{line.trim()}</p>
                              ))}
                           </div>
                        </div>
                     );

                     return (
                        <div key={idx} className={`p-8 rounded-[40px] border relative overflow-hidden group transition-all duration-500 hover:scale-[1.02] ${
                          idx === 1 ? 'bg-red-600/5 border-red-600/20' : 'bg-white/[0.02] border-white/5'
                        }`}>
                           {idx === 1 && (
                              <div className="absolute top-6 right-6 px-3 py-1 bg-red-600 rounded-full">
                                 <span className="text-[8px] font-black text-white uppercase tracking-widest">Recommended</span>
                              </div>
                           )}

                           <div className="flex gap-6 items-start mb-8">
                              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border ${
                                idx === 0 ? 'bg-green-600/10 border-green-600/20 text-green-500' :
                                idx === 1 ? 'bg-red-600/10 border-red-600/20 text-red-600' :
                                'bg-yellow-600/10 border-yellow-600/20 text-yellow-500'
                              }`}>
                                 {idx === 0 ? <Zap className="w-7 h-7" /> : idx === 1 ? <TrendingUp className="w-7 h-7" /> : <Award className="w-7 h-7" />}
                              </div>
                              <div className="space-y-1">
                                 <h4 className="text-2xl font-black italic uppercase tracking-tighter leading-none">{title}</h4>
                                 <div className="flex items-center gap-2">
                                    <span className="text-[9px] font-black text-white/20 uppercase tracking-widest">Protocol V4.0</span>
                                 </div>
                              </div>
                           </div>

                           <div className="space-y-4">
                              {lines.map((line, lidx) => {
                                 const [label, val] = line.split(':');
                                 if (!val) return <p key={lidx} className="text-xs font-medium text-white/40 leading-relaxed">{line}</p>;
                                 return (
                                    <div key={lidx} className="flex flex-col gap-1">
                                       <span className="text-[8px] font-black text-white/20 uppercase tracking-widest">{label.trim()}</span>
                                       <span className="text-xs font-bold text-white/80">{val.trim()}</span>
                                    </div>
                                 );
                              })}
                           </div>
                        </div>
                     );
                  })}
                </div>
              </div>
            ) : generating ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-12 space-y-8 animate-pulse">
                <div className="w-32 h-32 bg-red-600/10 rounded-full flex items-center justify-center border border-red-600/20">
                  <Loader2 className="w-12 h-12 text-red-600 animate-spin" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-black uppercase tracking-tighter text-white/40 italic">Calculating Expenses</h3>
                  <p className="text-white/20 text-xs font-black uppercase tracking-widest max-w-xs px-4">Our AI is analyzing market variables and group dynamics to provide optimal watch paths.</p>
                </div>
              </div>
            ) : (
              <div className="h-full border-2 border-dashed border-white/5 rounded-[50px] flex flex-col items-center justify-center text-center p-12 space-y-8">
                <div className="w-24 h-24 bg-white/[0.02] rounded-full flex items-center justify-center border border-white/5">
                  <Clapperboard className="w-10 h-10 text-white/10" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-black uppercase tracking-tighter text-white/20 italic">Intelligence Required</h3>
                  <p className="text-white/10 text-xs font-black uppercase tracking-widest max-w-xs">Enter your parameters and cinematic targets to generate a budget plan.</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Saved Plans Collection */}
        <div className="space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                 <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10">
                    <Library className="w-6 h-6 text-red-600" />
                 </div>
                 <h2 className="text-5xl md:text-7xl font-black italic uppercase tracking-tighter leading-none text-white">
                  Archived <span className="text-red-600">Records</span>
                </h2>
              </div>
              <p className="text-white/30 text-[11px] font-black uppercase tracking-[0.4em] italic ml-16">Previously Optimized Watch Protocols</p>
            </div>
            <div className="px-4 py-2 bg-white/5 border border-white/10 rounded-full">
               <span className="text-white/40 text-[10px] font-black uppercase tracking-widest">{savedPlans.length} ACTIVE PLANS</span>
            </div>
          </div>

          {loadingSaved ? (
            <div className="py-24 flex justify-center"><Loader2 className="w-12 h-12 text-red-600 animate-spin" /></div>
          ) : savedPlans.length === 0 ? (
            <div className="py-24 bg-white/[0.01] border border-white/5 rounded-[40px] flex flex-col items-center justify-center text-center p-12 space-y-4">
               <p className="text-[10px] font-black text-white/20 uppercase tracking-widest">No intelligence archives found. Generate and save a plan to begin.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {savedPlans.map(plan => (
                <div key={plan.id} className="group relative bg-white/[0.02] border border-white/5 rounded-[32px] overflow-hidden hover:bg-white/[0.04] transition-all duration-500">
                   <div className="absolute inset-0 opacity-5 group-hover:opacity-20 transition-opacity blur-2xl scale-150 pointer-events-none">
                      <img src={plan.poster} className="w-full h-full object-cover" alt="" />
                   </div>

                   <div className="relative p-8 space-y-6">
                      <div className="flex justify-between items-start">
                         <div className="flex gap-4 items-center">
                            <div className="w-10 h-10 rounded-xl bg-red-600/10 border border-red-600/20 flex items-center justify-center">
                               <DollarSign className="w-5 h-5 text-red-600" />
                            </div>
                            <div>
                               <p className="text-[8px] font-black text-white/40 uppercase tracking-widest">{plan.currency} {plan.totalBudget}</p>
                               <p className="text-[9px] font-black text-red-500 uppercase tracking-[0.2em]">{plan.groupSize} {plan.groupSize === '1' ? 'PERSON' : 'PARTICIPANTS'}</p>
                            </div>
                         </div>
                         <button 
                          onClick={() => plan.id && handleDeleteSavedPlan(plan.id)}
                          className="p-3 bg-white/5 hover:bg-red-600 border border-white/5 hover:border-red-500 rounded-xl text-white/20 hover:text-white transition-all shadow-xl"
                         >
                           <Trash2 className="w-4 h-4" />
                         </button>
                      </div>

                      <div className="flex gap-4">
                         <img src={plan.poster} className="w-12 h-18 object-cover rounded-lg border border-white/10" alt="" />
                         <div className="space-y-1">
                            <h4 className="text-xl font-black italic uppercase tracking-tighter leading-none group-hover:text-red-500 transition-colors">{plan.movieTitle}</h4>
                            <p className="text-[9px] font-black text-white/30 uppercase tracking-widest">{plan.year} • {plan.genre}</p>
                         </div>
                      </div>

                      <div className="pt-4 border-t border-white/5 grid grid-cols-2 gap-4">
                         <div className="space-y-1">
                            <span className="text-[7px] font-black text-white/20 uppercase tracking-widest">Protocol</span>
                            <p className="text-[9px] font-black text-white/60 uppercase tracking-widest truncate">{plan.watchingStyle}</p>
                         </div>
                         <div className="space-y-1">
                            <span className="text-[7px] font-black text-white/20 uppercase tracking-widest">Vibe</span>
                            <p className="text-[9px] font-black text-white/60 uppercase tracking-widest truncate">{plan.mood}</p>
                         </div>
                      </div>

                      <button 
                        onClick={() => {
                          setSelectedMovie({
                            id: plan.movieId,
                            title: plan.movieTitle,
                            poster_path: plan.poster.replace(TMDB_CONFIG.IMAGE_BASE_URL, ""),
                            genre: plan.genre,
                            release_date: plan.year
                          });
                          setGeneratedPlan(plan.planText);
                          setFormData({
                            totalBudget: plan.totalBudget,
                            currency: plan.currency,
                            groupSize: plan.groupSize,
                            watchingStyle: plan.watchingStyle,
                            mood: plan.mood,
                            snackPreference: plan.snackPreference
                          });
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="w-full h-12 bg-white/5 hover:bg-white/10 rounded-2xl flex items-center justify-center gap-3 font-black text-[9px] uppercase tracking-[0.3em] text-white/60 hover:text-white transition-all"
                      >
                         <ChevronRight className="w-4 h-4 text-red-600" />
                         View Protocol
                      </button>
                   </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
