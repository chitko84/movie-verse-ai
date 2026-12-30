/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Play, Plus, Check, Star, Clock, Calendar, ChevronLeft, Share2, ThumbsUp, Loader2, Info, Sparkles, ShieldCheck, AlertTriangle, Trash2, Bookmark } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { addToWatchlist, isMovieInWatchlist, removeFromWatchlist } from "../services/watchlistService";
import { endorsementService } from "../services/endorsementService";
import { transmitMovie } from "../utils/shareUtils";
import { tmdbService, TMDBMovie, TMDB_CONFIG } from "../services/tmdbService";
import { geminiService } from "../services/geminiService";
import { safeWatchService } from "../services/safeWatchService";
import { customMovieService } from "../services/customMovieService";
import { Movie } from "../data/movies";

export default function MovieDetails() {
  const { id } = useParams();
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  
  const [movie, setMovie] = useState<TMDBMovie | null>(null);
  const [cast, setCast] = useState<any[]>([]);
  const [trailerUrl, setTrailerUrl] = useState<string | null>(null);
  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const [hasEndorsed, setHasEndorsed] = useState(false);
  const [endorsementCount, setEndorsementCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [endorseLoading, setEndorseLoading] = useState(false);
  const [error, setError] = useState("");

  // SafeWatch Guide States
  const [safeWatchGuide, setSafeWatchGuide] = useState<string | null>(null);
  const [guideLoading, setGuideLoading] = useState(false);
  const [certification, setCertification] = useState<string>("");
  const [isTheatrical, setIsTheatrical] = useState(false);
  const [savedGuideId, setSavedGuideId] = useState<string | null>(null);
  const [savingGuide, setSavingGuide] = useState(false);

  useEffect(() => {
    async function fetchDetails() {
      if (!id) return;
      try {
        setLoading(true);
        let movieData: any = null;
        
        try {
          // Try TMDB first
          const [details, videos, credits, releaseDates] = await Promise.all([
            tmdbService.getMovieDetails(id),
            tmdbService.getMovieVideos(id),
            tmdbService.getMovieCredits(id),
            tmdbService.getMovieReleaseDates(id)
          ]);
          
          movieData = details;
          setCast(credits.slice(0, 10)); // Show top 10 cast members

          // Extract certification
          const usRelease = releaseDates.find((r: any) => r.iso_3166_1 === "US");
          if (usRelease && usRelease.release_dates.length > 0) {
            setCertification(usRelease.release_dates[0].certification || "NR");
          }

          // Check for theatrical release (Type 3)
          const theatrical = releaseDates.some((r: any) => 
            r.release_dates.some((rd: any) => rd.type === 3)
          );
          setIsTheatrical(theatrical);
          
          // Find official trailer
          const trailer = videos.find((v: any) => v.type === "Trailer" && v.site === "YouTube");
          if (trailer) {
            setTrailerUrl(`https://www.youtube.com/watch?v=${trailer.key}`);
          }
        } catch (tmdbErr) {
          // If TMDB fails, try custom movies from Firestore
          const customMovie = await customMovieService.getCustomMovie(id);
          if (customMovie) {
            movieData = {
              id: customMovie.id,
              title: customMovie.title,
              overview: customMovie.overview,
              poster_path: customMovie.poster.replace(TMDB_CONFIG.IMAGE_BASE_URL, ""),
              backdrop_path: customMovie.banner.replace(TMDB_CONFIG.BACKDROP_BASE_URL, ""),
              vote_average: customMovie.rating,
              release_date: String(customMovie.year),
              genres: customMovie.genre.map((g, idx) => ({ id: idx, name: g }))
            };
          } else {
            throw tmdbErr;
          }
        }
        
        setMovie(movieData);

        const promises: Promise<any>[] = [
          endorsementService.getEndorsementCount(id)
        ];

        if (currentUser) {
          promises.push(isMovieInWatchlist(currentUser.uid, id));
          promises.push(endorsementService.hasUserEndorsed(id, currentUser.uid));
          promises.push(safeWatchService.checkIfGuideSaved(currentUser.uid, id));
        }

        const [count, inWatchlist, endorsed, guideId] = await Promise.all(promises);
        setEndorsementCount(count);
        setIsInWatchlist(inWatchlist || false);
        setHasEndorsed(endorsed || false);
        setSavedGuideId(guideId || null);

      } catch (err: any) {
        setError(err.message || "Failed to load movie details.");
      } finally {
        setLoading(false);
      }
    }
    fetchDetails();
  }, [id, currentUser]);

  const handleGenerateSafeWatch = async () => {
    if (!movie) return;
    setGuideLoading(true);
    try {
      const guide = await geminiService.getSafeWatchGuide(movie, certification);
      setSafeWatchGuide(guide);
      showToast("SafeWatch Guide Generated!", "success");
    } catch (error) {
      console.error(error);
      showToast("Failed to generate guide.", "error");
    } finally {
      setGuideLoading(false);
    }
  };

  const handleSaveGuide = async () => {
    if (!currentUser || !movie || !safeWatchGuide) {
      if (!currentUser) {
        showToast("Login required to save guides.", "info");
        navigate("/login");
      }
      return;
    }

    setSavingGuide(true);
    try {
      const guideData = {
        movieId: String(movie.id),
        movieTitle: movie.title,
        poster: movie.poster_path ? `${TMDB_CONFIG.IMAGE_BASE_URL}${movie.poster_path}` : "",
        genre: movie.genres?.map(g => g.name).join(", ") || "",
        year: movie.release_date?.slice(0, 4) || "",
        certification: certification || "NR",
        guideText: safeWatchGuide
      };
      const gid = await safeWatchService.saveSafeWatchGuide(currentUser.uid, guideData);
      setSavedGuideId(gid);
      showToast("Guide saved to your archives.", "success");
    } catch (error) {
      console.error(error);
      showToast("Failed to save guide.", "error");
    } finally {
      setSavingGuide(false);
    }
  };

  const handleDeleteSavedGuide = async () => {
    if (!currentUser || !savedGuideId) return;
    
    setSavingGuide(true);
    try {
      await safeWatchService.deleteSavedGuide(currentUser.uid, savedGuideId);
      setSavedGuideId(null);
      showToast("Guide removed from archives.", "success");
    } catch (error) {
      console.error(error);
      showToast("Failed to delete guide.", "error");
    } finally {
      setSavingGuide(false);
    }
  };

  async function handleWatchlistToggle() {
    if (!currentUser || !movie) {
      showToast("Access Denied. Please login first.", "info");
      navigate("/login", { state: { from: { pathname: window.location.pathname } } });
      return;
    }

    setActionLoading(true);
    const movieIdStr = String(movie.id);
    try {
      if (isInWatchlist) {
        await removeFromWatchlist(currentUser.uid, movieIdStr);
        setIsInWatchlist(false);
        showToast("Movie removed from library.", "success");
      } else {
        const movieToSave: Movie = {
          id: movieIdStr,
          title: movie.title,
          poster: movie.poster_path ? `${TMDB_CONFIG.IMAGE_BASE_URL}${movie.poster_path}` : "",
          banner: movie.backdrop_path ? `${TMDB_CONFIG.BACKDROP_BASE_URL}${movie.backdrop_path}` : "",
          rating: movie.vote_average,
          year: movie.release_date ? parseInt(movie.release_date.slice(0, 4)) : 0,
          genre: movie.genres ? movie.genres.map(g => g.name) : [],
          overview: movie.overview || "",
          media_type: 'movie'
        };
        await addToWatchlist(currentUser.uid, movieToSave);
        setIsInWatchlist(true);
        showToast("Movie saved to library.", "success");
      }
    } catch (error) {
       showToast("Failed to update library.", "error");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleEndorse() {
    if (!currentUser || !movie) {
      showToast("Identity verification required to endorse.", "info");
      navigate("/login", { state: { from: { pathname: window.location.pathname } } });
      return;
    }

    setEndorseLoading(true);
    const movieIdStr = String(movie.id);
    try {
      if (hasEndorsed) {
        await endorsementService.removeEndorsement(movieIdStr, currentUser.uid);
        setHasEndorsed(false);
        setEndorsementCount(prev => Math.max(0, prev - 1));
        showToast("Endorsement removed.", "success");
      } else {
        await endorsementService.endorseMovie(movieIdStr, currentUser.uid, movie.title);
        setHasEndorsed(true);
        setEndorsementCount(prev => prev + 1);
        showToast("Movie endorsed!", "success");
      }
    } catch (error) {
      showToast("Failed to endorse.", "error");
    } finally {
      setEndorseLoading(false);
    }
  }

  async function handleTransmit() {
    if (!movie) return;
    try {
      const result = await transmitMovie({ title: movie.title, overview: movie.overview || "" });
      if (result.success && result.method === "clipboard") {
        showToast("Link copied to clipboard.", "success");
      }
    } catch (error) {
      showToast("Sharing failed.", "error");
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-base flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-red-600 animate-spin" />
      </div>
    );
  }

  if (error || !movie) {
    const isMissingKey = error === "TMDB_KEY_MISSING";
    return (
      <div className="min-h-screen bg-bg-base flex flex-col items-center justify-center p-8 text-center pt-32">
        <div className="p-4 bg-red-600/10 rounded-full mb-4">
          <Info className="w-12 h-12 text-red-600" />
        </div>
        <h2 className="text-2xl font-bold mb-2 uppercase italic">
          {isMissingKey ? "Access Restricted" : "Request Interrupted"}
        </h2>
        <p className="text-white/40 mb-6 max-w-sm">
          {isMissingKey 
            ? "Your TMDB API Key is missing. Please add VITE_TMDB_API_KEY to your project environment variables in settings."
            : (error || "The requested movie could not be found.")}
        </p>
        <Link to="/" className="px-8 py-3 bg-red-600 rounded-xl font-black text-[10px] tracking-widest uppercase shadow-lg shadow-red-600/20">
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-base text-white font-sans selection:bg-red-600">
      {/* Background Banner */}
      <div className="relative h-[85vh] w-full group overflow-hidden">
        <img
          src={movie.backdrop_path ? `${TMDB_CONFIG.BACKDROP_BASE_URL}${movie.backdrop_path}` : null}
          className="w-full h-full object-cover transition-transform duration-[30s] group-hover:scale-110 motion-safe:scale-105"
          alt={movie.title}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-bg-base via-bg-base/20 to-transparent"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-bg-base/80 via-transparent to-transparent"></div>
        
        <div className="absolute top-24 left-4 sm:left-8 z-30">
          <Link
            to="/"
            className="flex items-center space-x-2 text-white/40 hover:text-white transition-all bg-black/40 backdrop-blur-xl px-5 py-2.5 rounded-2xl border border-white/10 hover:border-red-600/50 group/exit"
          >
            <ChevronLeft className="w-4 h-4 group-hover/exit:-translate-x-1 transition-transform" />
            <span className="text-[10px] font-black uppercase tracking-[0.3em]">Back to Home</span>
          </Link>
        </div>

        {/* Hero Content Overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-8 lg:p-16 z-20">
           <div className="max-w-7xl mx-auto flex flex-col gap-6 animate-slide-up">
              <div className="flex flex-wrap items-center gap-3">
                {movie.genres?.map((g) => (
                  <span key={g.id || g.name} className="bg-red-600 text-white px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-[0.2em] shadow-lg shadow-red-600/20">
                    {g.name}
                  </span>
                ))}
                <span className="bg-white/10 backdrop-blur-md border border-white/10 px-3 py-1 rounded-lg text-[9px] font-black text-white uppercase tracking-[0.2em]">
                  {movie.release_date ? movie.release_date.slice(0, 4) : 'N/A'}
                </span>
                <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-3 py-1 rounded-lg border border-white/5">
                   <Star className="w-3 h-3 text-red-500 fill-current" />
                   <span className="text-[10px] font-black">{movie.vote_average.toFixed(1)}</span>
                </div>
              </div>

              <div className="space-y-2">
                <h1 className="text-5xl md:text-8xl font-black tracking-tighter uppercase italic leading-[0.85] drop-shadow-2xl">
                  {movie.title}
                </h1>
                {movie.tagline && (
                  <p className="text-red-500 font-black text-xs md:text-sm tracking-[0.4em] uppercase italic opacity-90 drop-shadow-md">
                    {movie.tagline}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-4 mt-4">
                {trailerUrl && (
                  <a 
                    href={trailerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-10 py-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl text-[10px] font-black tracking-[0.3em] shadow-2xl shadow-red-600/40 active:scale-95 transition-all uppercase flex items-center gap-3 group/btn"
                  >
                    <Play className="w-4 h-4 fill-current group-hover/btn:scale-110 transition-transform" />
                    Movie Trailer
                  </a>
                )}
                <button 
                  onClick={handleWatchlistToggle}
                  disabled={actionLoading}
                  className={`px-10 py-4 rounded-2xl text-[10px] font-black tracking-[0.3em] backdrop-blur-xl border transition-all uppercase flex items-center gap-3 active:scale-95 ${
                    isInWatchlist 
                      ? 'bg-green-600 border-green-500 text-white shadow-xl shadow-green-600/20' 
                      : 'bg-white/5 border-white/10 hover:bg-white/10 text-white'
                  }`}
                >
                  {actionLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isInWatchlist ? (
                    <><Check className="w-4 h-4" /> SAVED</>
                  ) : (
                    <><Plus className="w-4 h-4" /> SAVE MOVIE</>
                  )}
                </button>
              </div>
           </div>
        </div>
      </div>

      {/* Details Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_350px] gap-16">
          
          <div className="space-y-12">
            <section className="space-y-6">
              <h2 className="text-xs font-black text-red-600 uppercase tracking-[0.5em] flex items-center gap-4">
                <span className="w-8 h-px bg-red-600"></span>
                MOVIE OVERVIEW
              </h2>
              <p className="text-xl md:text-2xl text-white/70 leading-relaxed font-medium max-w-4xl selection:bg-red-600/30">
                {movie.overview}
              </p>
            </section>

            {/* SafeWatch Guide Section */}
            <section className="space-y-8 pt-8 border-t border-white/5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <h2 className="text-xs font-black text-red-600 uppercase tracking-[0.5em] flex items-center gap-4">
                    <span className="w-8 h-px bg-red-600"></span>
                    SafeWatch Guide
                  </h2>
                  <p className="text-[10px] font-black text-white/20 uppercase tracking-widest ml-12">
                    AI-powered suitability analysis for responsible viewing.
                  </p>
                </div>

                {!safeWatchGuide && !savedGuideId && (
                  <button 
                    onClick={handleGenerateSafeWatch}
                    disabled={guideLoading}
                    className="flex items-center gap-3 px-8 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all disabled:opacity-50"
                  >
                    {guideLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-red-600" />}
                    {guideLoading ? "Generating Guide..." : "Generate SafeWatch Guide"}
                  </button>
                )}
              </div>

              {(safeWatchGuide || savedGuideId) && (
                <div className="bg-white/[0.02] border border-white/5 rounded-[40px] p-8 md:p-12 space-y-12 animate-fade-in relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none group-hover:scale-110 transition-transform duration-1000">
                    <ShieldCheck className="w-64 h-64 text-red-600" />
                  </div>

                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 relative z-10">
                    <div className="flex items-center gap-6">
                       <div className="w-16 h-16 rounded-3xl bg-red-600/10 flex items-center justify-center border border-red-600/20">
                          <ShieldCheck className="w-8 h-8 text-red-600" />
                       </div>
                       <div>
                          <h3 className="text-2xl font-black uppercase italic tracking-tighter text-white">Suitability Report</h3>
                          <div className="flex items-center gap-3 mt-1">
                             <span className="text-[9px] font-black px-2 py-0.5 bg-white/5 text-white/40 rounded uppercase tracking-widest">TMDB: {certification || "NR"}</span>
                             <span className="text-[9px] font-black px-2 py-0.5 bg-red-600/10 text-red-500 rounded uppercase tracking-widest">{certification ? 'OFFICIAL RATING' : 'AI ESTIMATE'}</span>
                          </div>
                       </div>
                    </div>

                    <div className="flex items-center gap-4">
                       {savedGuideId ? (
                         <button 
                          onClick={handleDeleteSavedGuide}
                          disabled={savingGuide}
                          className="flex items-center gap-3 px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all disabled:opacity-50"
                        >
                          {savingGuide ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                          Remove Guide
                        </button>
                       ) : (
                        <button 
                          onClick={handleSaveGuide}
                          disabled={savingGuide}
                          className="flex items-center gap-3 px-8 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-red-600/20 active:scale-95 disabled:opacity-50"
                        >
                          {savingGuide ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bookmark className="w-4 h-4" />}
                          Save to Profile
                        </button>
                       )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 relative z-10">
                    {/* Parse and display guide sections */}
                    {(safeWatchGuide || "").split('\n').filter(line => line.includes(':')).map((line, idx) => {
                      const [label, ...valueParts] = line.split(':');
                      const value = valueParts.join(':').trim();
                      if (!value || label === "SafeWatch Guide") return null;

                      let ColorClass = "text-white/60";
                      let bgClass = "bg-white/5";
                      
                      if (value.toLowerCase().includes("high") || value.toLowerCase().includes("not recommended") || value.toLowerCase().includes("heavy")) {
                        ColorClass = "text-red-500";
                        bgClass = "bg-red-600/10 border-red-600/20";
                      } else if (value.toLowerCase().includes("medium") || value.toLowerCase().includes("maybe") || value.toLowerCase().includes("moderate")) {
                        ColorClass = "text-yellow-500";
                        bgClass = "bg-yellow-600/10 border-yellow-600/20";
                      } else if (value.toLowerCase().includes("low") || value.toLowerCase().includes("suitable") || value.toLowerCase().includes("light") || value.toLowerCase().includes("family-friendly")) {
                        ColorClass = "text-green-500";
                        bgClass = "bg-green-600/10 border-green-600/20";
                      }

                      return (
                        <div key={idx} className={`p-6 rounded-3xl border border-white/5 transition-all hover:bg-white/[0.04] ${bgClass}`}>
                          <p className="text-[8px] font-black text-white/20 uppercase tracking-[0.2em] mb-2">{label.trim()}</p>
                          <p className={`text-[11px] font-black uppercase tracking-widest leading-relaxed ${ColorClass}`}>
                            {value}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-6 border-t border-white/5 flex flex-col md:flex-row gap-8 relative z-10">
                    <div className="flex-1 flex gap-4 p-6 bg-red-600/5 border border-red-600/10 rounded-2xl items-start">
                       <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-1" />
                       <div className="space-y-1">
                          <p className="text-[10px] font-black text-red-600 uppercase tracking-widest">Parental Advisory</p>
                          <p className="text-[11px] font-medium text-white/50 leading-relaxed italic">
                            This AI assessment is spoiler-free. Please consult official rating boards for legal age restrictions in your region.
                          </p>
                       </div>
                    </div>
                  </div>
                </div>
              )}
            </section>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8 py-8 border-y border-white/5">
               <div className="space-y-1">
                  <p className="text-[10px] font-black text-white/20 uppercase tracking-widest">Global Status</p>
                  <p className="text-sm font-bold text-red-500 uppercase">Released</p>
               </div>
               <div className="space-y-1">
                  <p className="text-[10px] font-black text-white/20 uppercase tracking-widest">Release Date</p>
                  <p className="text-sm font-bold text-white/80">{movie.release_date}</p>
               </div>
               <div className="space-y-1">
                  <p className="text-[10px] font-black text-white/20 uppercase tracking-widest">Runtime</p>
                  <p className="text-sm font-bold text-white/80 uppercase">{movie.runtime ? `${movie.runtime} min` : 'Unknown'}</p>
               </div>
               <div className="space-y-1">
                  <p className="text-[10px] font-black text-white/20 uppercase tracking-widest">Language</p>
                  <p className="text-sm font-bold text-white/80 uppercase">{movie.original_language}</p>
               </div>
               {isTheatrical && movie.revenue && movie.revenue > 0 ? (
                 <div className="space-y-1">
                    <p className="text-[10px] font-black text-red-600 uppercase tracking-widest">Box Office</p>
                    <p className="text-sm font-black text-white uppercase">${(movie.revenue).toLocaleString()}</p>
                 </div>
               ) : (
                 <div className="space-y-1">
                    <p className="text-[10px] font-black text-white/20 uppercase tracking-widest">Distribution</p>
                    <p className="text-sm font-bold text-white/80 uppercase">{isTheatrical ? 'Theatrical' : 'Digital/Streaming'}</p>
                 </div>
               )}
            </div>

            <section className="space-y-6">
              <h2 className="text-xs font-black text-red-600 uppercase tracking-[0.5em] flex items-center gap-4">
                <span className="w-8 h-px bg-red-600"></span>
                THE CAST
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-6">
                {cast.length > 0 ? cast.map((person) => (
                  <Link 
                    key={person.id} 
                    to={`/person/${person.id}`}
                    className="space-y-3 group/cast block"
                  >
                    <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-white/5 border border-white/5 grayscale group-hover/cast:grayscale-0 transition-all duration-500">
                      {person.profile_path ? (
                        <img 
                          src={`${TMDB_CONFIG.IMAGE_BASE_URL}${person.profile_path}`} 
                          alt={person.name}
                          className="w-full h-full object-cover group-hover/cast:scale-110 transition-transform duration-700"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white/10 uppercase font-black text-[10px] tracking-widest text-center px-4">
                          Image Not Available
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest truncate group-hover/cast:text-red-500 transition-colors">{person.name}</p>
                      <p className="text-[9px] font-medium text-white/40 uppercase tracking-wider truncate">{person.character}</p>
                    </div>
                  </Link>
                )) : (
                  <p className="text-white/40 text-xs uppercase tracking-widest italic col-span-full">Cast information not available for this record.</p>
                )}
              </div>
            </section>

            <section className="flex flex-wrap items-center gap-12">
               <div className="flex items-center gap-6">
                  <button 
                    onClick={handleEndorse}
                    disabled={endorseLoading}
                    className="group flex items-center gap-4 bg-white/[0.03] border border-white/5 px-6 py-3 rounded-2xl transition-all hover:border-red-600/50 hover:bg-red-600/5"
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                      hasEndorsed ? 'bg-red-600 text-white' : 'bg-white/5 text-white/40 group-hover:text-red-500'
                    }`}>
                      {endorseLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ThumbsUp className="w-5 h-5" />}
                    </div>
                    <div className="text-left">
                       <p className="text-[9px] font-black text-white/30 uppercase tracking-widest">Endorsements</p>
                       <p className="text-sm font-black text-white tracking-widest">{endorsementCount}</p>
                    </div>
                  </button>

                  <button 
                    onClick={handleTransmit}
                    className="group flex items-center gap-4 bg-white/[0.03] border border-white/5 px-6 py-3 rounded-2xl transition-all hover:border-red-600/50 hover:bg-red-600/5"
                  >
                    <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white/40 group-hover:text-red-500 transition-all">
                       <Share2 className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                       <p className="text-[9px] font-black text-white/30 uppercase tracking-widest">Share Movie</p>
                       <p className="text-sm font-black text-white tracking-widest">COPY LINK</p>
                    </div>
                  </button>
               </div>
            </section>
          </div>

          <aside className="space-y-8 hidden lg:block">
             <div className="sticky top-24 space-y-8">
                <div className="rounded-3xl overflow-hidden shadow-2xl border border-white/10 aspect-[2/3] animate-fade-in">
                   <img 
                    src={movie.poster_path ? `${TMDB_CONFIG.IMAGE_BASE_URL}${movie.poster_path}` : null} 
                    alt={movie.title} 
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-110"
                   />
                </div>
                
                <div className="p-6 bg-white/[0.02] border border-white/5 rounded-3xl space-y-4">
                   <div className="flex items-center gap-3">
                      <div className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse"></div>
                      <span className="text-[10px] font-black text-white uppercase tracking-widest leading-none">Status: Authenticated</span>
                   </div>
                   <p className="text-[10px] text-white/40 leading-relaxed uppercase tracking-tighter italic">
                     This movie page is part of your MovieVerse experience. All data is synchronized securely with our database.
                   </p>
                </div>
             </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
