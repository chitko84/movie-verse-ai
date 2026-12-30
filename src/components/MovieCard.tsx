/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Star, Play, Plus, Check, Loader2, ImageOff } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Movie } from "../data/movies";
import { useAuth } from "../contexts/AuthContext";
import { addToWatchlist, isMovieInWatchlist, removeFromWatchlist } from "../services/watchlistService";
import { TMDB_CONFIG } from "../services/tmdbService";
import { useToast } from "../contexts/ToastContext";

interface MovieCardProps {
  movie: any; // Can be Movie or TMDBMovie
  onRemove?: () => void;
}

const MovieCard: React.FC<MovieCardProps> = ({ movie, onRemove }) => {
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const [loading, setLoading] = useState(false);

  // Normalize movie data
  const isTV = movie.media_type === "tv" || (!movie.title && movie.name);
  const id = String(movie.id);
  const title = movie.title || movie.name || "Untitled";
  const rating = movie.vote_average || movie.rating || 0;
  const posterPath = movie.poster_path ? `${TMDB_CONFIG.IMAGE_BASE_URL}${movie.poster_path}` : (movie.poster || null);
  const year = (movie.release_date || movie.first_air_date) ? (movie.release_date || movie.first_air_date).slice(0, 4) : (movie.year || "N/A");
  
  // Handlers for genre display (if genres are provided as names or ids)
  const genreLabel = Array.isArray(movie.genre) 
    ? movie.genre[0] 
    : (movie.genres?.[0]?.name || (isTV ? "TV Show" : "Movie"));

  useEffect(() => {
    async function checkStatus() {
      if (currentUser && id) {
        const inWatchlist = await isMovieInWatchlist(currentUser.uid, id);
        setIsInWatchlist(inWatchlist);
      }
    }
    checkStatus();
  }, [currentUser, id]);

  async function handleWatchlistToggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (!currentUser) {
      showToast(`Please login first to save ${isTV ? 'shows' : 'movies'}.`, "info");
      navigate("/login", { state: { from: { pathname: window.location.pathname } } });
      return;
    }

    setLoading(true);
    try {
      if (isInWatchlist) {
        await removeFromWatchlist(currentUser.uid, id);
        setIsInWatchlist(false);
        showToast(`${isTV ? 'Show' : 'Movie'} removed from your library.`, "success");
        if (onRemove) onRemove();
      } else {
        // Convert to standard format for Firestore
        const movieToSave: Movie = {
          id: id,
          title: title,
          poster: posterPath || "",
          banner: movie.backdrop_path ? `${TMDB_CONFIG.BACKDROP_BASE_URL}${movie.backdrop_path}` : (movie.banner || ""),
          rating: rating,
          year: parseInt(year) || 0,
          genre: Array.isArray(movie.genre) ? movie.genre : (movie.genres?.map((g: any) => g.name) || []),
          overview: movie.overview || "",
          media_type: isTV ? 'tv' : 'movie'
        };
        await addToWatchlist(currentUser.uid, movieToSave);
        setIsInWatchlist(true);
        showToast(`${isTV ? 'Show' : 'Movie'} saved to your library.`, "success");
      }
    } catch (error) {
      console.error("Watchlist error:", error);
      showToast("Failed to update library.", "error");
    } finally {
      setLoading(false);
    }
  }

  const detailsPath = isTV ? `/tv/${id}` : `/movie/${id}`;

  return (
    <div 
      onClick={() => navigate(detailsPath)}
      className="group relative bg-[#0c0c0c] rounded-2xl overflow-hidden border border-white/5 transition-all duration-500 hover:scale-[1.03] hover:border-red-600/50 shadow-2xl h-full flex flex-col cursor-pointer animate-scale-in"
    >
      <div className="aspect-[2/3] overflow-hidden relative bg-zinc-900 flex items-center justify-center">
        {posterPath ? (
          <img
            src={posterPath}
            alt={title}
            className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110 group-hover:rotate-1"
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&q=80&w=500';
            }}
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-white/10">
            <ImageOff className="w-8 h-8" />
            <span className="text-[10px] font-black uppercase tracking-widest">No Poster</span>
          </div>
        )}
        
        {/* Rating Badge Overlay */}
        <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
          <div className="bg-black/60 backdrop-blur-md border border-white/10 px-2.5 py-1 rounded-lg flex items-center gap-1.5 shadow-xl">
             <Star className="w-2.5 h-2.5 text-red-500 fill-current" />
             <span className="text-[10px] font-black text-white">{rating.toFixed(1)}</span>
          </div>
          {isTV && (
            <div className="bg-red-600/80 backdrop-blur-md px-2 py-1 rounded-lg shadow-xl">
               <span className="text-[8px] font-black text-white uppercase tracking-widest">TV</span>
            </div>
          )}
        </div>

        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-60"></div>
        
        {/* Overlay on hover */}
        <div className="absolute inset-0 bg-black/80 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-5">
           <div className="transform translate-y-8 group-hover:translate-y-0 transition-transform duration-500 space-y-3">
              <div className="space-y-1">
                 <p className="text-[8px] font-black uppercase tracking-[0.3em] text-red-500">{genreLabel}</p>
                 <p className="text-[10px] text-white/60 line-clamp-2 leading-relaxed font-medium">
                   {movie.overview}
                 </p>
              </div>
              
              <div className="grid grid-cols-1 gap-2 pt-2">
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(detailsPath);
                  }}
                  className="w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl flex items-center justify-center space-x-2 font-black text-[9px] uppercase tracking-[0.2em] transition-all shadow-lg shadow-red-600/20 active:scale-95"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>View Details</span>
                </button>
                <button 
                  onClick={handleWatchlistToggle}
                  disabled={loading}
                  className={`w-full py-3 rounded-xl flex items-center justify-center space-x-2 font-black text-[9px] uppercase tracking-[0.2em] backdrop-blur-md transition-all active:scale-95 border ${
                    isInWatchlist 
                      ? 'bg-green-600 border-green-500 text-white shadow-lg shadow-green-600/20' 
                      : 'bg-white/5 border-white/10 hover:bg-white/10 text-white'
                  }`}
                >
                  {loading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : isInWatchlist ? (
                    <><Check className="w-3 h-3" /> {onRemove ? 'Remove' : 'Saved'}</>
                  ) : (
                    <><Plus className="w-3 h-3" /> Save {isTV ? 'Show' : 'Movie'}</>
                  )}
                </button>
              </div>
           </div>
        </div>
      </div>
      
      <div className="p-4 bg-[#0c0c0c] flex-1 flex flex-col justify-between">
        <div className="space-y-1">
          <h3 className="text-xs font-black text-white uppercase tracking-tight group-hover:text-red-500 transition-colors line-clamp-1">
            {title}
          </h3>
          <div className="flex items-center gap-3">
            <span className="text-[9px] font-bold text-white/30 uppercase tracking-widest">{year}</span>
            <span className="w-1 h-1 bg-white/10 rounded-full"></span>
            <span className="text-[8px] font-black text-red-500/80 uppercase tracking-widest">{movie.original_language || 'EN'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MovieCard;
