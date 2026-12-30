import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { 
  Users, Plus, Search, Calendar, Clock, Smile, Globe, 
  ChevronRight, Loader2, Info, ArrowLeft, Clapperboard, 
  Layers, Ghost, Heart, Flame, Zap, Coffee, ShieldAlert, Frown, 
  Sparkles, Share2, Trash2, CheckCircle2, Trophy, MessageSquare, 
  Play, ThumbsUp, X, Filter
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { cineSyncService, CineSyncRoom, CineSyncMovie, CineSyncVote } from "../services/cineSyncService";
import { tmdbService } from "../services/tmdbService";
import { geminiService } from "../services/geminiService";
import { TMDB_CONFIG } from "../services/tmdbService";
import { addToWatchlist } from "../services/watchlistService";

export default function CineSyncRoomPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [room, setRoom] = useState<CineSyncRoom | null>(null);
  const [movies, setMovies] = useState<CineSyncMovie[]>([]);
  const [votes, setVotes] = useState<CineSyncVote[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Search state
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  // AI state
  const [aiPick, setAiPick] = useState<any>(null);
  const [askingAi, setAskingAi] = useState(false);

  // Real-time subscriptions
  useEffect(() => {
    if (!roomId || !user) return;

    cineSyncService.joinCineSyncRoom(roomId, { uid: user.uid, email: user.email || "" });

    const unsubRoom = cineSyncService.subscribeToRoom(roomId, setRoom);
    const unsubMovies = cineSyncService.subscribeToRoomMovies(roomId, setMovies);
    const unsubVotes = cineSyncService.subscribeToVotes(roomId, setVotes);

    setLoading(false);

    return () => {
      unsubRoom();
      unsubMovies();
      unsubVotes();
    };
  }, [roomId, user]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    setSearching(true);
    try {
      const results = await tmdbService.searchMovies(searchTerm);
      setSearchResults(results.slice(0, 6));
    } catch (error) {
      showToast("Search failed.", "error");
    } finally {
      setSearching(false);
    }
  };

  const addMovie = async (movie: any) => {
    if (!roomId || !user) return;
    try {
      await cineSyncService.addMovieToRoom(roomId, {
        id: String(movie.id),
        title: movie.title,
        poster: movie.poster_path,
        backdrop: movie.backdrop_path,
        rating: movie.vote_average,
        year: movie.release_date ? parseInt(movie.release_date) : undefined,
        overview: movie.overview,
        source: "tmdb"
      }, user.uid);
      showToast(`${movie.title} added to options.`, "success");
      setSearchTerm("");
      setSearchResults([]);
      setShowSearch(false);
    } catch (error) {
      showToast("Failed to add movie.", "error");
    }
  };

  const removeMovie = async (movieId: string) => {
    if (!roomId) return;
    try {
      await cineSyncService.removeMovieFromRoom(roomId, movieId);
      showToast("Movie removed.", "success");
    } catch (error) {
      showToast("Failed to remove.", "error");
    }
  };

  const handleVote = async (movieId: string, title: string) => {
    if (!roomId || !user) {
      navigate("/login");
      return;
    }
    try {
      await cineSyncService.toggleVote(roomId, movieId, title, { uid: user.uid, email: user.email || "" });
    } catch (error) {
      showToast("Vote failed.", "error");
    }
  };

  const handleAiPick = async () => {
    if (!room || movies.length === 0) {
      showToast("Add some movies first!", "error");
      return;
    }
    setAskingAi(true);
    try {
      const decision = await geminiService.askGeminiForGroupPick(room, movies, votes);
      setAiPick(decision);
    } catch (error) {
      showToast("AI was unable to decide.", "error");
    } finally {
      setAskingAi(false);
    }
  };

  const handleFinalize = async (movie: any) => {
    if (!roomId) return;
    try {
      await cineSyncService.finalizeRoomMovie(roomId, { id: movie.winnerId || movie.winner, title: movie.winner });
      showToast("Room finalized!", "success");
      setAiPick(null);
    } catch (error) {
      showToast("Failed to finalize.", "error");
    }
  };

  const handleAddToLibrary = async (movie: any) => {
    if (!user) return;
    try {
      // Find the movie object from our list
      const fullMovie = movies.find(m => m.title === movie.winner);
      if (!fullMovie) {
        showToast("Details not found for library.", "error");
        return;
      }
      await addToWatchlist(user.uid, {
        id: fullMovie.id,
        title: fullMovie.title,
        poster: fullMovie.poster,
        banner: fullMovie.backdrop || fullMovie.poster,
        rating: fullMovie.rating || 0,
        year: fullMovie.year || 0,
        genre: [fullMovie.genre || ""],
        overview: fullMovie.overview || ""
      });
      showToast("Added to your library!", "success");
    } catch (error) {
      showToast("Storage failed.", "error");
    }
  };

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    showToast("Room link copied to clipboard!", "success");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-red-600 animate-spin" />
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen pt-40 px-6 max-w-7xl mx-auto text-center space-y-8">
        <h1 className="text-4xl font-black uppercase text-white/20">Room Not Found</h1>
        <Link to="/cinesync" className="px-8 py-3 bg-red-600 text-white rounded-full font-black text-xs uppercase tracking-widest inline-block">Back to Rooms</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24 pb-20 px-6 max-w-7xl mx-auto space-y-12">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-8 py-10 border-b border-white/5">
        <div className="space-y-6">
          <Link to="/cinesync" className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-white/30 hover:text-red-500 transition-colors">
            <ArrowLeft className="w-4 h-4" /> CineSync Rooms
          </Link>
          <div className="space-y-2">
            <h1 className="text-5xl md:text-7xl font-black uppercase tracking-tighter text-white leading-none">
              {room.title}
            </h1>
            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-full">
                <Smile className="w-4 h-4 text-red-500" />
                <span className="text-[10px] font-black uppercase tracking-widest text-white/60">{room.groupMood}</span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-full">
                <Clock className="w-4 h-4 text-red-500" />
                <span className="text-[10px] font-black uppercase tracking-widest text-white/60">{room.availableTime}</span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-full border border-red-600/30">
                <div className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
                <span className="text-[10px] font-black uppercase tracking-widest text-red-600">{room.status}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={copyLink}
            className="flex items-center gap-3 px-8 py-4 bg-white text-black rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-red-600 hover:text-white transition-all active:scale-95"
          >
            <Share2 className="w-4 h-4" /> Invite Friends
          </button>
        </div>
      </header>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        
        {/* Movie Options Board */}
        <div className="lg:col-span-8 space-y-10">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-black text-red-600 uppercase tracking-[0.5em] flex items-center gap-4">
              <span className="w-8 h-px bg-red-600"></span>
              Movie Options
            </h2>
            <button 
              onClick={() => setShowSearch(true)}
              className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/5 hover:border-red-600/50 rounded-xl text-[10px] font-black uppercase tracking-widest text-white/40 hover:text-white transition-all"
            >
              <Plus className="w-4 h-4" /> Add Movie
            </button>
          </div>

          <AnimatePresence>
            {showSearch && (
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-white/[0.02] border border-white/5 rounded-3xl p-6 space-y-6"
              >
                <form onSubmit={handleSearch} className="relative">
                  <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-white/20" />
                  <input 
                    type="text" 
                    placeholder="SEARCH GLOBAL ARCHIVES..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value.toUpperCase())}
                    className="w-full bg-white/5 border border-white/5 rounded-2xl p-6 pl-16 text-xs font-black tracking-widest text-white focus:border-red-600 focus:outline-none transition-all uppercase"
                  />
                  <button 
                    onClick={() => setShowSearch(false)}
                    className="absolute right-6 top-1/2 -translate-y-1/2 text-white/20 hover:text-white transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </form>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {searching ? (
                    <div className="col-span-full py-10 flex flex-col items-center gap-4">
                      <Loader2 className="w-8 h-8 text-red-600 animate-spin" />
                      <p className="text-[10px] font-black uppercase tracking-widest text-white/20">Scanning Databases...</p>
                    </div>
                  ) : searchResults.map((m) => (
                    <motion.div 
                      key={m.id}
                      whileHover={{ scale: 1.02 }}
                      className="group relative aspect-[2/3] bg-white/5 rounded-2xl overflow-hidden border border-white/5"
                    >
                      {m.poster_path ? (
                        <img src={m.poster_path ? `${TMDB_CONFIG.IMAGE_BASE_URL}${m.poster_path}` : null} className="w-full h-full object-cover" alt="" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[10px] font-black uppercase tracking-widest text-white/10 p-4 text-center">No Image</div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-4 space-y-3">
                         <p className="text-[10px] font-black text-white uppercase leading-tight truncate">{m.title}</p>
                         <button 
                          onClick={() => addMovie(m)}
                          className="w-full py-2 bg-red-600 text-white rounded-lg text-[8px] font-black uppercase tracking-widest"
                         >Add to Room</button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {movies.length === 0 ? (
              <div className="col-span-full py-20 text-center border-2 border-dashed border-white/5 rounded-[2.5rem] space-y-4">
                <Clapperboard className="w-12 h-12 text-white/5 mx-auto" />
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20 italic">No movie options added yet.</p>
              </div>
            ) : movies.map((movie) => {
              const movieVotesCount = votes.filter(v => v.movieId === movie.id).length;
              const hasVoted = votes.some(v => v.movieId === movie.id && v.userId === user?.uid);

              return (
                <div key={movie.id} className="group relative bg-white/[0.02] border border-white/5 rounded-3xl overflow-hidden flex flex-col sm:flex-row h-full">
                  <div className="w-full sm:w-40 aspect-[2/3] sm:aspect-auto overflow-hidden relative">
                    <img 
                      src={movie.poster ? `${TMDB_CONFIG.IMAGE_BASE_URL}${movie.poster}` : null} 
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" 
                      alt="" 
                    />
                    <div className="absolute top-4 left-4 w-8 h-8 rounded-full bg-black/60 backdrop-blur-md flex items-center justify-center border border-white/10">
                       <span className="text-[10px] font-black text-red-500">{movieVotesCount}</span>
                    </div>
                  </div>

                  <div className="p-6 flex-1 flex flex-col justify-between space-y-6">
                    <div className="space-y-2">
                       <div className="flex items-start justify-between gap-4">
                          <h3 className="text-xl font-black text-white uppercase tracking-tighter leading-tight">{movie.title}</h3>
                          {room.creatorId === user?.uid && (
                            <button 
                              onClick={() => removeMovie(movie.id)}
                              className="text-white/10 hover:text-red-500 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                       </div>
                       <p className="text-[10px] font-black text-red-600 uppercase tracking-widest">{movie.year} • {movie.genre}</p>
                       <p className="text-[10px] text-white/40 font-medium uppercase tracking-wider leading-relaxed line-clamp-3">
                         {movie.overview}
                       </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <button 
                        onClick={() => handleVote(movie.id, movie.title)}
                        className={`flex-1 h-12 rounded-xl flex items-center justify-center gap-3 font-black text-[10px] uppercase tracking-widest transition-all ${
                          hasVoted 
                            ? "bg-red-600 text-white" 
                            : "bg-white/5 text-white/40 border border-white/5 hover:border-red-600/50"
                        }`}
                      >
                        <ThumbsUp className={`w-4 h-4 ${hasVoted ? "fill-current" : ""}`} />
                        {hasVoted ? "Voted" : "Upvote"}
                      </button>
                      <button className="p-3 bg-white/5 border border-white/5 rounded-xl text-white/30 hover:text-white transition-all">
                        <Info className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* AI & Decision Sidebar */}
        <div className="lg:col-span-4 space-y-8">
          {/* AI Optimizer Card */}
          <section className="bg-gradient-to-br from-red-600/10 to-transparent border border-red-600/20 rounded-[2.5rem] p-8 space-y-8 relative overflow-hidden group">
            <div className="absolute -top-20 -right-20 w-40 h-40 bg-red-600/10 blur-[60px] rounded-full group-hover:scale-150 transition-transform duration-1000" />
            
            <div className="space-y-4 text-center">
              <div className="w-16 h-16 bg-red-600/20 rounded-2xl flex items-center justify-center mx-auto border border-red-600/30">
                <Sparkles className="w-8 h-8 text-red-600" />
              </div>
              <h2 className="text-2xl font-black uppercase tracking-tighter text-white">AI Decision Engine</h2>
              <p className="text-[10px] text-white/30 font-black uppercase tracking-[0.2em] leading-relaxed">
                Gemini will analyze mood, time availability, genres, and votes to pick the perfect group movie.
              </p>
            </div>

            <button 
              disabled={askingAi || movies.length === 0}
              onClick={handleAiPick}
              className="w-full h-16 bg-white text-black rounded-2xl flex items-center justify-center gap-3 font-black uppercase tracking-[0.3em] text-xs hover:bg-red-600 hover:text-white transition-all active:scale-95 disabled:opacity-30 shadow-2xl"
            >
              {askingAi ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Calculating...
                </>
              ) : (
                <>
                  <Zap className="w-5 h-5" />
                  Analyze Decisions
                </>
              )}
            </button>
          </section>

          {/* AI Result View */}
          <AnimatePresence>
            {aiPick && (
              <motion.section 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white/5 border border-white/10 rounded-[2.5rem] p-8 space-y-8 relative overflow-hidden"
              >
                <div className="flex items-center justify-between">
                   <h3 className="text-xs font-black text-red-600 uppercase tracking-[0.4em] flex items-center gap-3">
                     <Trophy className="w-4 h-4" /> AI Group Pick
                   </h3>
                   <button onClick={() => setAiPick(null)} className="text-white/20 hover:text-white"><X className="w-4 h-4" /></button>
                </div>

                <div className="space-y-6">
                   <div className="space-y-2">
                      <p className="text-3xl font-black text-white uppercase tracking-tighter">{aiPick.winner}</p>
                      <div className="flex flex-wrap gap-3">
                         <span className="px-3 py-1 bg-red-600/20 text-red-500 rounded-lg text-[8px] font-black uppercase tracking-widest border border-red-600/30">Match: {aiPick.moodMatch}</span>
                         <span className="px-3 py-1 bg-white/5 text-white/40 rounded-lg text-[8px] font-black uppercase tracking-widest">Time: {aiPick.timeFit}</span>
                      </div>
                   </div>

                   <div className="p-4 bg-black/40 rounded-2xl space-y-3">
                      <p className="text-[10px] font-black uppercase tracking-widest text-white/60">Reasoning</p>
                      <p className="text-xs text-white/40 font-medium leading-relaxed italic">
                        "{aiPick.why}"
                      </p>
                   </div>

                   {room.creatorId === user?.uid && room.status === 'open' && (
                     <div className="space-y-3 pt-4">
                        <button 
                          onClick={() => handleFinalize(aiPick)}
                          className="w-full py-4 bg-red-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:shadow-[0_0_20px_rgba(220,38,38,0.3)] transition-all"
                        >Set as Final Pick</button>
                        <button 
                          onClick={() => handleAddToLibrary(aiPick)}
                          className="w-full py-4 bg-white/5 border border-white/10 text-white/60 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-white hover:text-black transition-all"
                        >Add to Library</button>
                     </div>
                   )}
                </div>
              </motion.section>
            )}
          </AnimatePresence>

          {/* Final Movie Status */}
          {room.status === 'finalized' && (
            <motion.section 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white text-black rounded-[2.5rem] p-8 space-y-6 text-center shadow-[0_0_50px_rgba(255,255,255,0.1)] border-4 border-red-600"
            >
               <div className="w-16 h-16 bg-red-600 text-white rounded-full flex items-center justify-center mx-auto text-3xl">🏆</div>
               <div className="space-y-2">
                 <p className="text-[10px] font-black uppercase tracking-[0.5em] text-black/40">THE WINNER IS</p>
                 <h2 className="text-4xl font-black uppercase tracking-tighter leading-none">{room.finalMovieTitle}</h2>
               </div>
               <p className="text-[10px] font-medium uppercase tracking-widest text-black/60 italic leading-relaxed">
                 This decision is final. Prepare the popcorn and synchronize your screens.
               </p>
               <div className="pt-4 flex flex-col gap-2">
                 <button className="w-full py-4 bg-black text-white rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-3">
                   <Play className="w-4 h-4 fill-current" /> Watch Together
                 </button>
                 <Link to="/saved-paths" className="text-[10px] font-black uppercase tracking-widest text-black/40 hover:text-black transition-colors py-2">Return to Dashboard</Link>
               </div>
            </motion.section>
          )}

          {/* Participant Presence */}
          <section className="space-y-6">
            <h3 className="text-[10px] font-black text-white/20 uppercase tracking-[0.4em] flex items-center gap-3">
              <Users className="w-4 h-4" /> Sync Members
            </h3>
            <div className="grid grid-cols-4 gap-4">
               {[1,2,3].map(i => (
                 <div key={i} className="aspect-square rounded-2xl bg-white/5 border border-white/5 flex items-center justify-center group cursor-help relative">
                   <div className="w-2 h-2 rounded-full bg-red-600 absolute top-2 right-2 animate-pulse" />
                   <Smile className="w-6 h-6 text-white/20 group-hover:text-red-500 transition-colors" />
                   <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 px-3 py-1 bg-white text-black text-[8px] font-black uppercase opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none rounded-lg z-50">Active User</div>
                 </div>
               ))}
               <div className="aspect-square rounded-2xl border border-dashed border-white/5 flex items-center justify-center text-white/10">
                 <Plus className="w-5 h-5" />
               </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
