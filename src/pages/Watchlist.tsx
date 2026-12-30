/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Bookmark, Plus, Film, Loader2, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { getUserWatchlist } from "../services/watchlistService";
import { Movie } from "../data/movies";
import MovieCard from "../components/MovieCard";
import { tmdbService, TMDBMovie } from "../services/tmdbService";

export default function Watchlist() {
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const [watchlistMovies, setWatchlistMovies] = useState<Movie[]>([]);
  const [recommendations, setRecommendations] = useState<TMDBMovie[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchWatchlist() {
    if (!currentUser) return;
    try {
      const [savedMovies, trending] = await Promise.all([
        getUserWatchlist(currentUser.uid),
        tmdbService.getTrendingMovies()
      ]);
      
      setWatchlistMovies(savedMovies);
      
      // Filter trending movies that are not in watchlist
      const recs = trending.filter(t => !savedMovies.find(s => String(s.id) === String(t.id))).slice(0, 6);
      setRecommendations(recs);
    } catch (error) {
      console.error("Failed to initialize watchlist page:", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchWatchlist();
  }, [currentUser]);

  const handleRemove = (movieId: string) => {
    // Confirmation is handled by the user's explicit action on the button
    // The MovieCard already handles the Firestore delete
    // We just need to refresh the local state
    setWatchlistMovies(prev => prev.filter(m => String(m.id) !== movieId));
    showToast("Removed from library.", "success");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-base flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 text-red-600 animate-spin" />
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20">Loading your movies...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-base text-white pt-32 pb-20 selection:bg-red-600">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Header Section */}
        <div className="relative mb-20 group">
          <div className="absolute -inset-x-4 -inset-y-4 bg-red-600/5 rounded-[40px] blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>
          <div className="relative flex flex-col md:flex-row items-center md:items-end gap-8">
            <div className="relative group/icon">
              <div className="absolute -inset-2 bg-red-600 opacity-20 blur-xl rounded-[28%] animate-pulse"></div>
              <div className="w-20 h-20 bg-red-600 rounded-[28%] flex items-center justify-center rotate-3 border-4 border-red-500/20 shadow-2xl shadow-red-600/40 relative z-10 transition-transform duration-500 group-hover/icon:rotate-12 group-hover/icon:scale-110">
                <Bookmark className="w-10 h-10 text-white fill-current -rotate-3 group-hover/icon:-rotate-12 transition-transform duration-500" />
              </div>
            </div>
            <div className="text-center md:text-left space-y-2">
              <div className="flex items-center justify-center md:justify-start gap-3 text-red-500">
                <span className="w-12 h-px bg-red-600/50"></span>
                <span className="text-[10px] font-black uppercase tracking-[0.4em] italic leading-none">Security Level 7</span>
              </div>
              <h1 className="text-6xl md:text-8xl font-black tracking-tighter uppercase italic leading-[0.8] drop-shadow-2xl">
                My <span className="text-red-600">Movies</span>
              </h1>
              <div className="flex items-center justify-center md:justify-start gap-4 mt-2">
                <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full border border-white/5">
                   <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]"></div>
                   <span className="text-[9px] font-black uppercase tracking-widest text-white/60">ONLINE</span>
                </div>
                <span className="text-white/20 font-black uppercase tracking-[0.2em] text-[10px]">
                  {watchlistMovies.length} movies saved
                </span>
              </div>
            </div>
          </div>
        </div>

        {watchlistMovies.length > 0 ? (
          <div className="space-y-20">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-6 gap-y-10 animate-fade-in">
              {watchlistMovies.map((movie) => (
                <MovieCard 
                  key={movie.id} 
                  movie={movie} 
                  onRemove={() => handleRemove(String(movie.id))} 
                />
              ))}
              
              {/* Add New Placeholder */}
              <Link
                to="/"
                className="group relative aspect-[2/3] border border-white/5 rounded-3xl flex flex-col items-center justify-center space-y-4 hover:border-red-600/50 transition-all bg-white/[0.01] hover:bg-white/[0.03] overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-red-600/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center group-hover:bg-red-600 group-hover:rotate-12 transition-all duration-500 shadow-xl group-hover:shadow-red-600/20 relative z-10">
                  <Plus className="w-8 h-8 text-white/20 group-hover:text-white transition-colors" />
                </div>
                <div className="text-center relative z-10">
                  <span className="text-[10px] font-black text-white/20 group-hover:text-white uppercase tracking-[0.3em] block transition-colors">
                    Acquire Data
                  </span>
                  <span className="text-[8px] font-bold text-white/10 uppercase tracking-widest mt-1 block group-hover:text-red-500/50 transition-colors">
                    NEW ARCHIVE SIGNAL
                  </span>
                </div>
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-32 space-y-12 text-center bg-white/[0.02] border border-white/5 rounded-[60px] relative overflow-hidden animate-scale-in">
            <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-red-600/20 to-transparent"></div>
            <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-red-600/20 to-transparent"></div>
            
            <div className="relative group">
              <div className="absolute -inset-8 bg-red-600 opacity-5 blur-3xl group-hover:opacity-10 transition-opacity"></div>
              <div className="w-40 h-40 rounded-full bg-white/[0.02] flex items-center justify-center border border-white/10 relative transition-transform duration-700 group-hover:scale-110">
                 <Film className="w-20 h-20 text-white/5 group-hover:text-red-600 transition-colors duration-700" />
                 <div className="absolute inset-x-0 -bottom-3 flex justify-center">
                    <span className="bg-red-600 text-[10px] font-black px-5 py-2 rounded-xl text-white uppercase tracking-[0.3em] shadow-2xl shadow-red-600/40 transform -rotate-2">EMPTY VAULT</span>
                 </div>
              </div>
            </div>

            <div className="space-y-4 px-6 relative z-10">
              <h2 className="text-4xl font-black uppercase italic tracking-tighter leading-none">
                Library Empty
              </h2>
              <p className="text-white/40 max-w-sm text-sm font-medium leading-relaxed mx-auto italic uppercase tracking-wider">
                Your library is empty. Add some movies to your watchlist to see them here.
              </p>
            </div>

            <Link
              to="/"
              className="group px-12 py-5 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-black text-xs tracking-[0.4em] transition-all shadow-2xl shadow-red-600/20 active:scale-95 uppercase flex items-center gap-4 group"
            >
              <div className="w-6 h-6 rounded-lg bg-black/20 flex items-center justify-center group-hover:rotate-90 transition-transform duration-500">
                <Plus className="w-4 h-4" />
              </div>
              Explore Movies
            </Link>
          </div>
        )}

        {/* AI Recommendations */}
        {recommendations.length > 0 && (
          <section className="mt-40 space-y-12 pb-20">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-4 text-red-500">
                   <div className="w-10 h-px bg-red-600"></div>
                   <Sparkles className="w-5 h-5 fill-current animate-pulse" />
                   <span className="text-[10px] font-black uppercase tracking-[0.5em] leading-none">AI Recommendations</span>
                </div>
                <h2 className="text-5xl font-black italic uppercase tracking-tighter leading-[0.8]">More to Explore</h2>
              </div>
              <button 
                onClick={() => fetchWatchlist()}
                className="group flex items-center gap-3 text-white/30 hover:text-red-500 text-[10px] font-black uppercase tracking-[0.2em] transition-all"
              >
                <div className="w-8 h-8 rounded-xl bg-white/5 flex items-center justify-center group-hover:bg-red-600/10 transition-all">
                  <Loader2 className="w-4 h-4 group-hover:rotate-180 transition-transform duration-700" />
                </div>
                Refresh
              </button>
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
              {recommendations.map((movie) => (
                <MovieCard key={movie.id} movie={movie} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
