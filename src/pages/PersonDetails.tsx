import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Loader2, Star, Calendar, MapPin, ExternalLink, Film } from "lucide-react";
import { tmdbService, TMDBMovie, TMDB_CONFIG } from "../services/tmdbService";
import MovieCard from "../components/MovieCard";

interface PersonInfo {
  id: number;
  name: string;
  biography: string;
  birthday: string;
  deathday: string | null;
  place_of_birth: string;
  profile_path: string;
  known_for_department: string;
  imdb_id: string;
}

export default function PersonDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [person, setPerson] = useState<PersonInfo | null>(null);
  const [credits, setCredits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    async function fetchData() {
      if (!id) return;
      try {
        setLoading(true);
        const [details, movieCredits, tvCredits] = await Promise.all([
          tmdbService.getPersonDetails(id),
          tmdbService.getPersonMovieCredits(id),
          tmdbService.getPersonTVCredits(id)
        ]);
        setPerson(details);
        
        // Mark media types
        const movies = movieCredits.map(m => ({ ...m, media_type: 'movie' }));
        const tvShows = tvCredits.map(t => ({ ...t, media_type: 'tv' }));
        
        // Combine and sort by popularity
        const allCredits = [...movies, ...tvShows].sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0));
        setCredits(allCredits);
      } catch (err) {
        console.error("Failed to fetch person data:", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-base flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-red-600 animate-spin" />
      </div>
    );
  }

  if (error || !person) {
    return (
      <div className="min-h-screen bg-bg-base pt-32 px-8 text-center">
        <h2 className="text-2xl font-black uppercase text-white/40 mb-4">Subject Not Found</h2>
        <button onClick={() => navigate(-1)} className="text-red-500 underline underline-offset-4 font-black uppercase tracking-widest text-xs">Return to HQ</button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-base pt-28 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Back Button */}
        <button 
          onClick={() => navigate(-1)}
          className="group flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-white/40 hover:text-red-500 transition-colors mb-12"
        >
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
          Back to Archives
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-[300px,1fr] gap-12 lg:gap-20">
          {/* Sidebar / Profile Card */}
          <div className="space-y-8">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-b from-red-600/50 to-transparent rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
              <div className="relative aspect-[2/3] bg-white/5 rounded-2xl overflow-hidden border border-white/10">
                {person.profile_path ? (
                  <img 
                    src={`${TMDB_CONFIG.IMAGE_BASE_URL}${person.profile_path}`}
                    alt={person.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Star className="w-12 h-12 text-white/10" />
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6 space-y-6">
              <div className="space-y-4">
                <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20">Operational Details</h2>
                
                {person.birthday && (
                  <div className="flex items-center gap-3">
                    <Calendar className="w-4 h-4 text-red-600" />
                    <div>
                        <div className="text-[9px] font-black text-white/40 uppercase">Born</div>
                        <div className="text-xs font-bold text-white/80">{person.birthday}</div>
                    </div>
                  </div>
                )}

                {person.place_of_birth && (
                  <div className="flex items-center gap-3">
                    <MapPin className="w-4 h-4 text-red-600" />
                    <div>
                        <div className="text-[9px] font-black text-white/40 uppercase">Sector</div>
                        <div className="text-xs font-bold text-white/80">{person.place_of_birth}</div>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <Film className="w-4 h-4 text-red-600" />
                  <div>
                      <div className="text-[9px] font-black text-white/40 uppercase">Specialization</div>
                      <div className="text-xs font-bold text-white/80">{person.known_for_department}</div>
                  </div>
                </div>
              </div>

              {person.imdb_id && (
                <a 
                  href={`https://www.imdb.com/name/${person.imdb_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all group"
                >
                  <span>IMDb Profile</span>
                  <ExternalLink className="w-3 h-3 text-red-600 group-hover:scale-110 transition-transform" />
                </a>
              )}
            </div>
          </div>

          {/* Main Content */}
          <div className="space-y-12">
            <div className="space-y-2">
               <div className="text-xs font-black uppercase tracking-[0.5em] text-red-600">Personnel File</div>
               <h1 className="text-5xl sm:text-7xl font-black italic uppercase tracking-tighter leading-tight">
                 {person.name}
               </h1>
            </div>

            {person.biography && (
              <div className="space-y-6">
                 <div className="flex items-center gap-3">
                    <div className="h-px flex-1 bg-white/10"></div>
                    <div className="text-[9px] font-black uppercase text-white/20 tracking-[0.4em]">Biography</div>
                    <div className="h-px flex-1 bg-white/10"></div>
                 </div>
                 <p className="text-white/60 text-lg leading-relaxed font-medium">
                   {person.biography}
                 </p>
              </div>
            )}

            <div className="space-y-8 pt-8">
               <div className="flex items-center justify-between">
                   <h3 className="text-2xl font-black uppercase tracking-tighter italic flex items-center gap-3">
                    <span className="w-2 h-8 bg-red-600 rounded-full"></span>
                    Operational History
                  </h3>
                  <div className="text-[10px] font-black uppercase tracking-widest text-white/20">
                    {credits.length} Recorded Projects
                  </div>
               </div>

               <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
                 {credits.slice(0, 12).map((item) => (
                   <MovieCard key={`${item.media_type}-${item.id}`} movie={item} />
                 ))}
               </div>

               {credits.length > 12 && (
                 <div className="pt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                    {credits.slice(12, 24).map(item => (
                      <Link 
                        key={`${item.media_type}-${item.id}`} 
                        to={item.media_type === 'tv' ? `/tv/${item.id}` : `/movie/${item.id}`}
                        className="p-4 bg-white/[0.02] border border-white/5 rounded-xl hover:bg-white/5 transition-all group"
                      >
                         <h4 className="text-xs font-bold text-white group-hover:text-red-500 transition-colors truncate">{item.title || item.name}</h4>
                         <p className="text-[9px] font-black text-white/20 uppercase tracking-widest mt-1">
                           {(item.release_date || item.first_air_date) ? (item.release_date || item.first_air_date).split('-')[0] : 'N/A'}
                         </p>
                      </Link>
                    ))}
                 </div>
               )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
