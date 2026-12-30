/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { Play, Info, ChevronRight, TrendingUp, Award, Clock, Search, Loader2, Check, Plus, Sparkles, History } from "lucide-react";
import { tmdbService, TMDBMovie, TMDB_CONFIG } from "../services/tmdbService";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { addToWatchlist, isMovieInWatchlist, removeFromWatchlist } from "../services/watchlistService";
import MovieCard from "../components/MovieCard";
import { Movie } from "../data/movies";
import { customMovieService, CustomMovie } from "../services/customMovieService";
import { smartRecommendationService, SmartRecommendation } from "../services/smartRecommendationService";
import { profileService } from "../services/profileService";
import { getUserWatchlist } from "../services/watchlistService";

export default function Home() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryParam = searchParams.get("s") || "";
  
  const [featuredMovie, setFeaturedMovie] = useState<TMDBMovie | null>(null);
  const [isFeaturedInWatchlist, setIsFeaturedInWatchlist] = useState(false);
  const [featuredLoading, setFeaturedLoading] = useState(false);
  const [trendingMovies, setTrendingMovies] = useState<TMDBMovie[]>([]);
  const [popularMovies, setPopularMovies] = useState<TMDBMovie[]>([]);
  const [trendingTV, setTrendingTV] = useState<any[]>([]);
  const [popularTV, setPopularTV] = useState<any[]>([]);
  const [customMovies, setCustomMovies] = useState<CustomMovie[]>([]);
  const [smartRecommendations, setSmartRecommendations] = useState<SmartRecommendation[]>([]);
  const [smartLoading, setSmartLoading] = useState(false);
  const [highestGrossingMovies, setHighestGrossingMovies] = useState<Record<number, TMDBMovie[]>>({});
  const [selectedDecade, setSelectedDecade] = useState<number>(2020);
  const [decadeLoading, setDecadeLoading] = useState(false);
  const [genres, setGenres] = useState<{ id: number; name: string }[]>([]);
  const [selectedGenre, setSelectedGenre] = useState<number | null>(null);
  const [searchResults, setSearchResults] = useState<any[] | null>(null);
  const [searchPage, setSearchPage] = useState(1);
  const [hasMoreSearch, setHasMoreSearch] = useState(true);
  const [searchQuery, setSearchQuery] = useState(queryParam);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  // Initial Data Fetch
  useEffect(() => {
    async function fetchInitialData() {
      try {
        setInitialLoading(true);
        const [trending, popular, trendingTVShows, popularTVShows, genreList, custom] = await Promise.all([
          tmdbService.getTrendingMovies(),
          tmdbService.getPopularMovies(),
          tmdbService.getTrendingTVShows(),
          tmdbService.getPopularTVShows(),
          tmdbService.getGenres(),
          customMovieService.getCustomMovies()
        ]);

        setTrendingMovies(trending);
        setPopularMovies(popular);
        setTrendingTV(trendingTVShows);
        setPopularTV(popularTVShows);
        setGenres(genreList);
        setCustomMovies(custom);
        
        // Fetch highest grossing for current decade by default
        const currentDecadeGrossing = await tmdbService.getHighestGrossingByDecade(2020);
        setHighestGrossingMovies({ 2020: currentDecadeGrossing });

        const featured = trending[0];
        setFeaturedMovie(featured);

        if (featured && currentUser) {
          const inWatchlist = await isMovieInWatchlist(currentUser.uid, String(featured.id));
          setIsFeaturedInWatchlist(inWatchlist);
        }

        // Fetch smart recommendations
        setSmartLoading(true);
        let profile = null;
        let watchlist: any[] = [];
        if (currentUser) {
          [profile, watchlist] = await Promise.all([
            profileService.getUserProfile(currentUser.uid),
            getUserWatchlist(currentUser.uid)
          ]);
        }
        const smartPicks = await smartRecommendationService.getSmartRecommendations(currentUser, profile, watchlist, trending);
        setSmartRecommendations(smartPicks);
      } catch (err: any) {
        setError(err.message || "Failed to load movie data.");
      } finally {
        setInitialLoading(false);
        setSmartLoading(false);
      }
    }
    fetchInitialData();
  }, [currentUser]);

  // Search Logic
  useEffect(() => {
    async function performSearch() {
      if (!queryParam) {
        setSearchResults(null);
        setSearchQuery("");
        return;
      }

      try {
        setLoading(true);
        setSearchPage(1);
        const results = await tmdbService.multiSearch(queryParam, 1);
        setSearchResults(results);
        setHasMoreSearch(results.length > 0);
        setSearchQuery(queryParam);
      } catch (err: any) {
        console.error("Search error:", err);
      } finally {
        setLoading(false);
      }
    }
    performSearch();
  }, [queryParam]);

  const handleFeaturedWatchlistToggle = async () => {
    if (!currentUser || !featuredMovie) {
      showToast("Identity verification required to save archives.", "info");
      navigate("/login", { state: { from: { pathname: "/" } } });
      return;
    }

    setFeaturedLoading(true);
    const id = String(featuredMovie.id);
    try {
    if (isFeaturedInWatchlist) {
        await removeFromWatchlist(currentUser.uid, id);
        setIsFeaturedInWatchlist(false);
        showToast("Removed from library.", "success");
      } else {
        const movieToSave: Movie = {
          id: id,
          title: featuredMovie.title,
          poster: `${TMDB_CONFIG.IMAGE_BASE_URL}${featuredMovie.poster_path}`,
          banner: `${TMDB_CONFIG.BACKDROP_BASE_URL}${featuredMovie.backdrop_path}`,
          rating: featuredMovie.vote_average,
          year: parseInt(featuredMovie.release_date?.slice(0, 4) || "0"),
          genre: [],
          overview: featuredMovie.overview
        };
        await addToWatchlist(currentUser.uid, movieToSave);
        setIsFeaturedInWatchlist(true);
        showToast("Saved to library.", "success");
      }
    } catch (error) {
      showToast("Library error.", "error");
    } finally {
      setFeaturedLoading(false);
    }
  };

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setSearchResults(null);
      setSearchParams({});
      return;
    }

    setSearchParams({ s: searchQuery });
    // Search is handled by useEffect when searchParams change
  }

  async function handleGenreClick(genreId: number) {
    if (selectedGenre === genreId) {
      setSelectedGenre(null);
      setSearchResults(null);
      return;
    }

    setLoading(true);
    setSelectedGenre(genreId);
    setSearchQuery("");
    setSearchPage(1);
    try {
      const results = await tmdbService.discoverMoviesByGenre(genreId, 1);
      setSearchResults(results);
      setHasMoreSearch(results.length > 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleDecadeChange(decade: number) {
    if (decade === selectedDecade) return;
    
    setSelectedDecade(decade);
    if (highestGrossingMovies[decade]) return;

    setDecadeLoading(true);
    try {
      const results = await tmdbService.getHighestGrossingByDecade(decade);
      setHighestGrossingMovies(prev => ({ ...prev, [decade]: results }));
    } catch (err) {
      console.error(err);
    } finally {
      setDecadeLoading(false);
    }
  }

  const decades = [2020, 2010, 2000, 1990, 1980, 1970, 1960, 1950, 1940, 1930];

  async function loadMoreSearch() {
    if (loadingMore || !hasMoreSearch) return;

    setLoadingMore(true);
    const nextPage = searchPage + 1;
    try {
      let results: any[] = [];
      if (selectedGenre) {
        results = await tmdbService.discoverMoviesByGenre(selectedGenre, nextPage);
      } else if (queryParam) {
        results = await tmdbService.multiSearch(queryParam, nextPage);
      }

      if (results.length === 0) {
        setHasMoreSearch(false);
      } else {
        setSearchResults(prev => {
          if (!prev) return results;
          const combined = [...prev, ...results];
          const unique = Array.from(new Map(combined.map(m => [`${m.media_type || 'movie'}-${m.id}`, m])).values());
          return unique;
        });
        setSearchPage(nextPage);
      }
    } catch (err) {
      console.error("Load more error:", err);
    } finally {
      setLoadingMore(false);
    }
  }

  if (initialLoading && !featuredMovie) {
    return (
      <div className="min-h-screen bg-bg-base pt-24 px-4 sm:px-8 max-w-7xl mx-auto space-y-12">
        {/* Skeleton Hero */}
        <div className="w-full h-[500px] bg-white/[0.03] rounded-3xl animate-pulse flex flex-col justify-end p-12 gap-4">
          <div className="w-32 h-6 bg-white/5 rounded-lg"></div>
          <div className="w-2/3 h-16 bg-white/5 rounded-lg"></div>
          <div className="w-1/2 h-8 bg-white/5 rounded-lg"></div>
          <div className="flex gap-4">
            <div className="w-32 h-12 bg-white/5 rounded-xl"></div>
            <div className="w-32 h-12 bg-white/5 rounded-xl"></div>
          </div>
        </div>
        
        {/* Skeleton Rows */}
        {[1, 2].map((i) => (
          <div key={i} className="space-y-6">
            <div className="w-48 h-10 bg-white/[0.03] rounded-xl animate-pulse"></div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
              {[1, 2, 3, 4, 5, 6].map((j) => (
                <div key={j} className="aspect-[2/3] bg-white/[0.02] rounded-xl animate-pulse"></div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error && !featuredMovie) {
    const isMissingKey = error === "TMDB_KEY_MISSING";
    return (
      <div className="min-h-screen bg-bg-base flex flex-col items-center justify-center p-8 text-center">
        <div className="p-4 bg-red-600/10 rounded-full mb-4">
          <Info className="w-12 h-12 text-red-600" />
        </div>
        <h2 className="text-2xl font-bold mb-2 uppercase italic">
          {isMissingKey ? "Access Restricted" : "System Error"}
        </h2>
        <p className="text-white/40 mb-6 max-w-md">
          {isMissingKey 
            ? "Your TMDB API Key is missing. Please add VITE_TMDB_API_KEY to your project environment variables in the settings menu."
            : error}
        </p>
        <button 
          onClick={() => window.location.reload()}
          className="px-8 py-3 bg-red-600 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-red-600/20"
        >
          {isMissingKey ? "Check Connection" : "Retry"}
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-base text-white pb-20">
      {/* Hero Section */}
      {featuredMovie && !searchResults && (
        <section className="relative pt-24 px-4 sm:px-8 max-w-7xl mx-auto">
          <div className="relative h-[500px] w-full rounded-3xl overflow-hidden bg-[#121212] flex shadow-2xl border border-white/5">
            <div className="absolute inset-0">
              <img
                src={`${TMDB_CONFIG.BACKDROP_BASE_URL}${featuredMovie.backdrop_path}`}
                alt={featuredMovie.title}
                className="w-full h-full object-cover opacity-60"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-bg-base via-bg-base/40 to-transparent"></div>
            </div>

            <div className="relative h-full w-full sm:w-1/2 p-8 sm:p-16 flex flex-col justify-center gap-4 z-10">
              <div className="flex gap-3 items-center">
                <span className="text-[10px] font-black tracking-[0.2em] uppercase py-1.5 px-3 bg-red-600 rounded-lg backdrop-blur-md border border-white/10">
                  TOP TRENDING
                </span>
                <span className="text-[10px] font-black text-red-500 uppercase tracking-widest">
                  Rating: {featuredMovie.vote_average.toFixed(1)}
                </span>
              </div>
              
              <h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-none italic uppercase">
                {featuredMovie.title}
              </h1>
              
              <p className="text-white/60 text-sm md:text-base leading-relaxed max-w-sm font-medium line-clamp-3">
                {featuredMovie.overview}
              </p>

              <div className="flex flex-wrap gap-4 mt-4">
                <button 
                  onClick={() => navigate(`/movie/${featuredMovie.id}`)}
                  className="px-8 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black tracking-widest shadow-lg shadow-red-600/20 active:scale-95 transition-all uppercase flex items-center gap-2"
                >
                  <Play className="w-4 h-4 fill-current" />
                  View Details
                </button>
                <button 
                  onClick={handleFeaturedWatchlistToggle}
                  disabled={featuredLoading}
                  className={`px-8 py-3 rounded-xl text-xs font-black tracking-widest backdrop-blur-sm border transition-all uppercase flex items-center gap-2 active:scale-95 ${
                    isFeaturedInWatchlist 
                      ? 'bg-green-600 border-green-500 text-white' 
                      : 'bg-white/5 border-white/10 hover:bg-red-600/20 hover:border-red-600/50 text-white'
                  }`}
                >
                  {featuredLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isFeaturedInWatchlist ? (
                    <><Check className="w-4 h-4" /> In Library</>
                  ) : (
                    <><Plus className="w-4 h-4" /> Add to library</>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Content Sections */}
      <div className={`max-w-7xl mx-auto px-4 sm:px-8 mt-12 space-y-16 relative z-10 ${searchResults ? 'pt-24' : ''}`}>
        
        {/* Search & Genres */}
        <div className="space-y-8">
          <form onSubmit={handleSearch} className="max-w-2xl">
            <div className="relative group">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40 group-focus-within:text-red-600 transition-colors" />
              <input 
                type="text"
                placeholder="Search movies, actors, or genres..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white/[0.03] border border-white/10 focus:border-red-600 rounded-2xl py-4 pl-16 pr-6 text-sm text-white focus:outline-none transition-all placeholder:text-white/20"
              />
            </div>
          </form>

          <div className="flex items-center gap-3 overflow-x-auto pb-4 scrollbar-hide no-scrollbar">
            {genres.map((genre) => (
              <button
                key={genre.id}
                onClick={() => handleGenreClick(genre.id)}
                className={`whitespace-nowrap px-6 py-2 rounded-xl transition-all text-[10px] font-black uppercase tracking-widest border ${
                  selectedGenre === genre.id 
                    ? "bg-red-600 border-red-600 text-white" 
                    : "bg-white/5 border-white/5 text-white/40 hover:border-white/20 hover:text-white"
                }`}
              >
                {genre.name}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Display */}
        {loading ? (
           <div className="py-24 flex justify-center">
             <Loader2 className="w-8 h-8 text-red-600 animate-spin" />
           </div>
        ) : searchResults ? (
          <section>
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-3xl font-black italic uppercase tracking-tighter flex items-center gap-4">
                <span className="w-2 h-10 bg-red-600 rounded-full"></span>
                {searchQuery ? `Results for "${searchQuery}"` : "Genre Collection"}
              </h2>
              <div className="flex items-center gap-4">
                {selectedGenre && !searchQuery && (
                  <button 
                    onClick={() => {
                      const genre = genres.find(g => g.id === selectedGenre);
                      if (genre) {
                        navigate(`/view-all?type=genre&genreId=${genre.id}&genreName=${encodeURIComponent(genre.name)}`);
                      }
                    }}
                    className="text-red-500 hover:text-red-400 text-[10px] font-black uppercase tracking-widest flex items-center group"
                  >
                    <span>View More archives</span>
                    <ChevronRight className="w-4 h-4 ml-1 transform group-hover:translate-x-1 transition-transform" />
                  </button>
                )}
                <button 
                  onClick={() => { setSearchResults(null); setSelectedGenre(null); setSearchQuery(""); }}
                  className="text-white/40 hover:text-white text-xs font-black uppercase tracking-widest"
                >
                  Clear Search
                </button>
              </div>
            </div>
            {searchResults.length > 0 ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
                  {searchResults.map((item) => {
                    if (item.media_type === "person") {
                      return (
                        <Link 
                          key={`person-${item.id}`} 
                          to={`/person/${item.id}`}
                          className="space-y-3 group/cast block"
                        >
                          <div className="aspect-[2/3] rounded-2xl overflow-hidden bg-white/5 border border-white/5 grayscale group-hover/cast:grayscale-0 transition-all duration-500 relative">
                             {item.profile_path ? (
                               <img 
                                 src={`${TMDB_CONFIG.IMAGE_BASE_URL}${item.profile_path}`} 
                                 alt={item.name}
                                 className="w-full h-full object-cover group-hover/cast:scale-110 transition-transform duration-700"
                                 referrerPolicy="no-referrer"
                               />
                             ) : (
                               <div className="w-full h-full flex items-center justify-center text-white/10 uppercase font-black text-[10px] tracking-widest text-center px-4">
                                 No Intel
                               </div>
                             )}
                             <div className="absolute top-2 right-2">
                               <span className="px-2 py-1 bg-red-600 text-[8px] font-black uppercase tracking-widest rounded">Actor</span>
                             </div>
                          </div>
                          <div>
                            <p className="text-[10px] font-black uppercase tracking-widest truncate group-hover/cast:text-red-500 transition-colors">{item.name}</p>
                            <p className="text-[9px] font-medium text-white/40 uppercase tracking-wider truncate">{item.known_for_department || 'Cast'}</p>
                          </div>
                        </Link>
                      );
                    }
                    return <MovieCard key={`movie-${item.id}`} movie={item} />;
                  })}
                </div>
                
                {hasMoreSearch && (
                  <div className="mt-12 flex justify-center">
                    <button
                      onClick={loadMoreSearch}
                      disabled={loadingMore}
                      className="group relative px-8 py-4 bg-white/5 border border-white/10 rounded-2xl transition-all hover:bg-red-600 hover:border-red-600 active:scale-95 disabled:opacity-50"
                    >
                      <div className="flex items-center gap-3">
                        {loadingMore ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />
                        )}
                        <span className="text-[10px] font-black uppercase tracking-[0.3em]">
                          {loadingMore ? "Decrypting More Data..." : "Expand Archive"}
                        </span>
                      </div>
                      
                      {/* Subtitle style hint */}
                      <div className="absolute -bottom-6 left-0 right-0 text-center opacity-0 group-hover:opacity-100 transition-opacity">
                         <span className="text-[8px] text-red-500 font-black uppercase tracking-widest">Accessing deeper layers</span>
                      </div>
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="py-24 text-center">
                <p className="text-white/40 font-black uppercase tracking-widest">No movies found matching your criteria</p>
              </div>
            )}
          </section>
        ) : (
          <>
            {/* Smart Picks For You */}
            {(smartLoading || smartRecommendations.length > 0) && (
              <section className="animate-fade-in">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-4">
                    <Sparkles className="w-6 h-6 text-red-600" />
                    <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white">Smart Picks For You</h2>
                  </div>
                </div>

                {smartLoading ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                      <div key={i} className="aspect-[2/3] bg-white/[0.02] rounded-xl animate-pulse"></div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
                    {smartRecommendations.map((pick) => {
                      // Convert SmartRecommendation to TMDBMovie for MovieCard compatibility
                      const movieCompat: any = {
                        id: pick.id,
                        title: pick.title,
                        poster_path: pick.poster.replace('https://image.tmdb.org/t/p/w500', ''),
                        vote_average: pick.rating,
                        release_date: `${pick.year}-01-01`,
                        overview: ""
                      };
                      return (
                        <div key={pick.id} className="relative group">
                          <MovieCard movie={movieCompat} />
                          <div className="absolute top-2 left-2 z-20">
                            <span className="px-2 py-1 bg-red-600 text-[8px] font-black uppercase tracking-widest rounded shadow-lg shadow-red-600/40">
                              {pick.reason}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Box Office Legends */}
            <section className="animate-fade-in">
              <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
                <div className="flex items-center gap-4">
                  <Award className="w-6 h-6 text-red-600" />
                  <h2 className="text-3xl font-black italic uppercase tracking-tighter">Box Office Legends</h2>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
                  {decades.map((decade) => (
                    <button
                      key={decade}
                      onClick={() => handleDecadeChange(decade)}
                      className={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all border ${
                        selectedDecade === decade
                          ? "bg-red-600 border-red-600 text-white shadow-lg shadow-red-600/20"
                          : "bg-white/5 border-white/5 text-white/40 hover:text-white hover:border-white/20"
                      }`}
                    >
                      {decade}s
                    </button>
                  ))}
                </div>
                <button 
                  onClick={() => navigate(`/view-all?type=decade&decade=${selectedDecade}&sort=revenue`)}
                  className="text-red-500 hover:text-red-400 text-[10px] font-black uppercase tracking-widest flex items-center group whitespace-nowrap"
                >
                  <span>Grossing Archives</span>
                  <ChevronRight className="w-4 h-4 ml-1 transform group-hover:translate-x-1 transition-transform" />
                </button>
              </div>

              {decadeLoading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="aspect-[2/3] bg-white/[0.02] rounded-xl animate-pulse"></div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
                  {highestGrossingMovies[selectedDecade]?.slice(0, 12).map((movie) => (
                    <div key={movie.id} className="relative group">
                      <MovieCard movie={movie} />
                      {movie.revenue && movie.revenue > 0 && (
                        <div className="absolute top-2 left-2 z-20 pointer-events-none">
                           <span className="px-2 py-1 bg-black/80 backdrop-blur-md text-[7px] font-black uppercase tracking-widest rounded border border-white/10 text-green-500">
                             ${(movie.revenue / 1000000).toFixed(0)}M
                           </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Trending Now */}
            <section>
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                  <TrendingUp className="w-6 h-6 text-red-600" />
                  <h2 className="text-3xl font-black italic uppercase tracking-tighter">Trending Now</h2>
                </div>
                <button 
                  onClick={() => navigate('/view-all?type=trending')}
                  className="text-red-500 hover:text-red-400 text-[10px] font-black uppercase tracking-widest flex items-center group"
                >
                  <span>View All</span>
                  <ChevronRight className="w-4 h-4 ml-1 transform group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
                {trendingMovies.slice(0, 12).map((movie) => (
                  <MovieCard key={movie.id} movie={movie} />
                ))}
              </div>
            </section>

            {/* Trending TV Series */}
            <section>
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                  <Play className="w-6 h-6 text-red-600" />
                  <h2 className="text-3xl font-black italic uppercase tracking-tighter">Trending TV Series</h2>
                </div>
                <button 
                  onClick={() => navigate('/view-all?type=trendingTV')}
                  className="text-red-500 hover:text-red-400 text-[10px] font-black uppercase tracking-widest flex items-center group"
                >
                  <span>Explore All</span>
                  <ChevronRight className="w-4 h-4 ml-1 transform group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
                {trendingTV.slice(0, 12).map((show) => (
                  <MovieCard key={show.id} movie={{ ...show, media_type: 'tv' }} />
                ))}
              </div>
            </section>

            {/* Admin Picks Section */}
            {customMovies.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-4">
                    <Award className="w-6 h-6 text-red-600" />
                    <h2 className="text-3xl font-black italic uppercase tracking-tighter">Admin Picks</h2>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
                  {customMovies.map((movie) => (
                    <MovieCard key={movie.id} movie={movie} />
                  ))}
                </div>
              </section>
            )}

            {/* Popular Section */}
            <section>
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                  <Award className="w-6 h-6 text-red-600" />
                  <h2 className="text-3xl font-black italic uppercase tracking-tighter">Global Hits</h2>
                </div>
                <button 
                  onClick={() => navigate('/view-all?type=popular')}
                  className="text-red-500 hover:text-red-400 text-[10px] font-black uppercase tracking-widest flex items-center group"
                >
                  <span>Explore All</span>
                  <ChevronRight className="w-4 h-4 ml-1 transform group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
                {popularMovies.slice(0, 12).map((movie) => (
                  <MovieCard key={movie.id} movie={movie} />
                ))}
              </div>
            </section>

            {/* Popular TV Shows */}
            <section>
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                  <Sparkles className="w-6 h-6 text-red-600" />
                  <h2 className="text-3xl font-black italic uppercase tracking-tighter">Binge-Worthy TV</h2>
                </div>
                <button 
                  onClick={() => navigate('/view-all?type=popularTV')}
                  className="text-red-500 hover:text-red-400 text-[10px] font-black uppercase tracking-widest flex items-center group"
                >
                  <span>Explore All</span>
                  <ChevronRight className="w-4 h-4 ml-1 transform group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
                {popularTV.slice(0, 12).map((show) => (
                  <MovieCard key={show.id} movie={{ ...show, media_type: 'tv' }} />
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
