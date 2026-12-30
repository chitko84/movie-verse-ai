import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Loader2, TrendingUp, Award, History, Film } from "lucide-react";
import { tmdbService, TMDBMovie } from "../services/tmdbService";
import MovieCard from "../components/MovieCard";

export default function ViewAll() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const type = searchParams.get("type") || "trending";
  const decade = searchParams.get("decade");
  const genreId = searchParams.get("genreId");
  const genreName = searchParams.get("genreName");
  const sort = searchParams.get("sort");
  
  const [movies, setMovies] = useState<TMDBMovie[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const getTitle = () => {
    switch (type) {
      case "trending": return "Trending Movies";
      case "popular": return "Popular Movies";
      case "trendingTV": return "Trending TV Series";
      case "popularTV": return "Binge-Worthy TV";
      case "decade": return sort === "revenue" ? `${decade}s Box Office Legends` : `${decade}s Collection`;
      case "genre": return `${genreName} Archives`;
      default: return "Movie Archives";
    }
  };

  const getIcon = () => {
    switch (type) {
      case "trending":
      case "trendingTV": return <TrendingUp className="w-8 h-8 text-red-600" />;
      case "popular":
      case "popularTV": return <Award className="w-8 h-8 text-red-600" />;
      case "decade": return <History className="w-8 h-8 text-red-600" />;
      default: return <Film className="w-8 h-8 text-red-600" />;
    }
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [type, decade]);

  useEffect(() => {
    async function fetchMovies() {
      try {
        setLoading(true);
        let results: TMDBMovie[] = [];
        
        if (type === "trending") {
          results = await tmdbService.getTrendingMovies(page);
          setHasMore(results.length > 0);
        } else if (type === "trendingTV") {
          const tvResults = await tmdbService.getTrendingTVShows(page);
          results = tvResults.map(show => ({ ...show, media_type: 'tv' })) as any[];
          setHasMore(tvResults.length > 0);
        } else if (type === "popular") {
          results = await tmdbService.getPopularMovies(page);
          setHasMore(results.length > 0);
        } else if (type === "popularTV") {
          const tvResults = await tmdbService.getPopularTVShows(page);
          results = tvResults.map(show => ({ ...show, media_type: 'tv' })) as any[];
          setHasMore(tvResults.length > 0);
        } else if (type === "decade" && decade) {
          if (sort === "revenue") {
            results = await tmdbService.getHighestGrossingByDecade(parseInt(decade), page);
          } else {
            results = await tmdbService.discoverMoviesByDecade(parseInt(decade), page);
          }
          setHasMore(results.length > 0);
        } else if (type === "genre" && genreId) {
          results = await tmdbService.discoverMoviesByGenre(parseInt(genreId), page);
          setHasMore(results.length > 0);
        }

        if (page === 1) {
          setMovies(results);
        } else {
          setMovies(prev => {
            const combined = [...prev, ...results];
            const unique = Array.from(new Map(combined.map(m => [m.id, m])).values());
            return unique;
          });
        }
        
        setHasMore(results.length > 0);
      } catch (err) {
        console.error("Failed to fetch collections:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchMovies();
  }, [type, decade, page]);

  return (
    <div className="min-h-screen bg-bg-base pt-28 pb-20 px-4 sm:px-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
        <div className="space-y-4">
          <button 
            onClick={() => navigate(-1)}
            className="group flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-white/40 hover:text-red-500 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            Return to HQ
          </button>
          
          <div className="flex items-center gap-4">
            {getIcon()}
            <h1 className="text-4xl sm:text-6xl font-black italic uppercase tracking-tighter leading-none">
              {getTitle()}
            </h1>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center gap-4">
           <div className="text-right">
              <div className="text-[9px] font-black uppercase tracking-widest text-white/20">Archive Status</div>
              <div className="text-sm font-black text-green-500">ENCRYPTED & SYNCED</div>
           </div>
           <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
           </div>
        </div>
      </div>

      {loading && page === 1 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6">
           {[...Array(12)].map((_, i) => (
             <div key={i} className="aspect-[2/3] bg-white/[0.02] rounded-2xl animate-pulse"></div>
           ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6">
          {movies.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      )}

      {!loading && hasMore && (
        <div className="mt-16 flex justify-center">
          <button 
            onClick={() => setPage(prev => prev + 1)}
            className="px-8 py-4 bg-white/5 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] hover:bg-red-600 hover:border-red-600 transition-all"
          >
            Load More Intels
          </button>
        </div>
      )}

      {!loading && movies.length === 0 && (
        <div className="py-40 text-center">
          <div className="text-white/20 text-sm font-black uppercase tracking-widest mb-4">No Data Found In This Sector</div>
          <Link to="/" className="text-red-500 text-xs font-black uppercase tracking-widest underline underline-offset-4">Return Home</Link>
        </div>
      )}
    </div>
  );
}
