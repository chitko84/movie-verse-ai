import React, { useState, useEffect } from "react";
import { 
  Plus, Edit, Trash2, TrendingUp, Users, Film, Search, 
  X, Save, Loader2, Play, AlertCircle, CheckCircle2 
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { customMovieService, CustomMovie } from "../services/customMovieService";
import { useToast } from "../contexts/ToastContext";

interface MovieFormData {
  title: string;
  poster: string;
  backdrop: string;
  rating: number;
  year: number;
  genre: string;
  overview: string;
  trailerUrl: string;
}

const initialFormData: MovieFormData = {
  title: "",
  poster: "",
  backdrop: "",
  rating: 0,
  year: new Date().getFullYear(),
  genre: "",
  overview: "",
  trailerUrl: ""
};

export default function AdminDashboard() {
  const { currentUser, userRole, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [movies, setMovies] = useState<CustomMovie[]>([]);
  const [stats, setStats] = useState({ total: 0, userTotal: 0, avgRating: 0, latest: null as CustomMovie | null });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<MovieFormData>(initialFormData);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    console.log("AdminDashboard Auth State:", { authLoading, currentUser: !!currentUser, userRole });
    if (!authLoading) {
      if (!currentUser) {
        console.log("No user, redirecting to login");
        navigate("/login");
      } else if (userRole !== "admin") {
        console.log("User is not admin, stopping loader");
        setLoading(false);
      } else {
        console.log("User is admin, fetching data");
        fetchData();
      }
    }
  }, [currentUser, userRole, authLoading, navigate]);

  const fetchData = async () => {
    if (!currentUser) return;
    try {
      setLoading(true);
      console.log("Fetching custom movies...");
      const allMovies = await customMovieService.getCustomMovies();
      console.log("Fetched movies:", allMovies.length);
      setMovies(allMovies);
      
      const userMovies = allMovies.filter(m => m.createdBy === currentUser.uid);
      const avgRating = allMovies.length > 0 
        ? allMovies.reduce((acc, m) => acc + m.rating, 0) / allMovies.length 
        : 0;

      setStats({
        total: allMovies.length,
        userTotal: userMovies.length,
        avgRating: Number(avgRating.toFixed(1)),
        latest: allMovies[0] || null
      });
    } catch (error) {
      console.error("fetchData error:", error);
      showToast("Identity verification failed: Database offline.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setFormData(initialFormData);
    setEditingId(null);
    setShowModal(true);
  };

  const handleOpenEdit = (movie: CustomMovie) => {
    setFormData({
      title: movie.title,
      poster: movie.poster,
      backdrop: movie.banner || "",
      rating: movie.rating,
      year: movie.year,
      genre: movie.genre.join(", "),
      overview: movie.overview,
      trailerUrl: movie.trailerUrl || ""
    });
    setEditingId(movie.id);
    setShowModal(true);
  };

  const handleDeleteMovie = async (movie: CustomMovie) => {
    const movieId = movie.firestoreId || movie.id;

    console.log("Delete clicked for movie:", movie);
    console.log("Resolved Firestore movie ID:", movieId);
    console.log("Current user:", currentUser?.uid);
    console.log("Current user role:", userRole);
    console.log("Attempting to delete Firestore document:", `customMovies/${movieId}`);

    if (!movieId) {
      showToast("Cannot delete this movie because its Firestore document ID is missing.", "error");
      return;
    }

    try {
      setDeletingId(movieId);
      await customMovieService.deleteCustomMovie(movieId);
      
      console.log("Delete successful for:", movieId);
      showToast("Movie deleted successfully.", "success");
      
      // Sync with server to be absolutely sure
      fetchData();
      
      // Fallback local update if needed (already handled by fetchData but good for quick UI)
      setMovies((prevMovies) => {
        const updatedMovies = prevMovies.filter((item) => (item.firestoreId || item.id) !== movieId);
        
        // Recalculate stats based on new list
        const userMovies = updatedMovies.filter(m => m.createdBy === currentUser?.uid);
        const avgRating = updatedMovies.length > 0 
          ? updatedMovies.reduce((acc, m) => acc + m.rating, 0) / updatedMovies.length 
          : 0;

        setStats({
          total: updatedMovies.length,
          userTotal: userMovies.length,
          avgRating: Number(avgRating.toFixed(1)),
          latest: updatedMovies[0] || null
        });

        return updatedMovies;
      });

    } catch (error: any) {
      console.error("Firestore delete failed:", error);
      let message = "Failed to delete movie. Please try again.";
      
      if (error.message?.includes("PERMISSION_DENIED") || error.message?.includes("insufficient permissions")) {
        message = "You do not have permission to delete this movie. Please make sure your user role is admin in Firestore.";
      } else {
        try {
          const errData = JSON.parse(error.message);
          if (errData.error?.includes("permission")) {
            message = "You do not have permission to delete this movie. Please make sure your user role is admin in Firestore.";
          }
        } catch (e) {}
      }
      
      showToast(message, "error");
    } finally {
      setDeletingId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    setSubmitting(true);
    try {
      const movieData = {
        title: formData.title,
        poster: formData.poster,
        banner: formData.backdrop,
        rating: Number(formData.rating),
        year: Number(formData.year),
        genre: formData.genre.split(",").map(g => g.trim()),
        overview: formData.overview,
        trailerUrl: formData.trailerUrl
      };

      if (editingId) {
        await customMovieService.updateCustomMovie(editingId, movieData);
        showToast("Movie updated successfully.", "success");
      } else {
        await customMovieService.addCustomMovie(movieData, currentUser.uid);
        showToast("Movie added successfully.", "success");
      }
      setShowModal(false);
      fetchData();
    } catch (error) {
      showToast("Failed to save movie changes.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredMovies = movies.filter(m => 
    m.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.genre.some(g => g.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-red-600 animate-spin" />
      </div>
    );
  }

  if (userRole !== "admin") {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-zinc-900 border border-white/5 p-12 rounded-[40px] text-center space-y-6">
           <AlertCircle className="w-16 h-16 text-red-600 mx-auto" />
           <h2 className="text-3xl font-black uppercase tracking-tighter italic">Access Denied</h2>
           <p className="text-white/40 text-sm leading-relaxed">
             This area is restricted to administrators. You do not have permission to manage movie data.
           </p>
           <button 
             onClick={() => navigate("/")}
             className="w-full bg-white text-black py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-zinc-200 transition-all"
           >
             Return to Home
           </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-base text-white pt-32 pb-20 px-4 md:px-8 selection:bg-red-600">
      <div className="max-w-7xl mx-auto space-y-16">
        
        {/* Header Section */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10">
           <div className="space-y-4">
              <div className="flex items-center gap-3 text-red-600">
                <span className="w-12 h-px bg-red-600"></span>
                <span className="text-[10px] font-black uppercase tracking-[0.5em] leading-none">Admin Mode</span>
              </div>
              <h1 className="text-6xl md:text-8xl font-black italic uppercase tracking-tighter leading-[0.8] drop-shadow-2xl">
                Admin <span className="text-red-600">Dashboard</span>
              </h1>
              <div className="flex items-center gap-4 text-white/20">
                <p className="text-[10px] font-black uppercase tracking-[0.3em]">Manage Movies</p>
                <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse"></span>
                <p className="text-[10px] font-black uppercase tracking-[0.3em]">Version 1.0</p>
              </div>
           </div>
           <button 
             onClick={handleOpenAdd}
             className="group bg-red-600 hover:bg-red-700 text-white px-10 py-5 rounded-2xl font-black text-xs uppercase tracking-[0.3em] flex items-center justify-center gap-4 transition-all active:scale-95 shadow-2xl shadow-red-600/40 relative overflow-hidden"
           >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
              <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-500" />
              <span>Add New Movie</span>
           </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
           {[
             { label: "Total Movies", value: stats.total, icon: Film, color: "text-blue-500", bg: "bg-blue-500/10", border: "border-blue-500/20" },
             { label: "My Movies", value: stats.userTotal, icon: Users, color: "text-red-600", bg: "bg-red-600/10", border: "border-red-600/20" },
             { label: "Average Rating", value: stats.avgRating, icon: TrendingUp, color: "text-green-500", bg: "bg-green-500/10", border: "border-green-500/20" },
             { label: "System Status", value: "ONLINE", icon: CheckCircle2, color: "text-purple-500", bg: "bg-purple-500/10", border: "border-purple-500/20" }
           ].map((stat, i) => (
             <div key={i} className={`group bg-white/[0.02] border ${stat.border} p-8 rounded-[40px] space-y-6 hover:bg-white/[0.04] hover:scale-[1.02] transition-all duration-500`}>
                <div className={`w-14 h-14 ${stat.bg} rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-500 shadow-lg`}>
                   <stat.icon className={`w-7 h-7 ${stat.color}`} />
                </div>
                <div>
                   <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 mb-1">{stat.label}</p>
                   <p className="text-4xl font-black italic uppercase tracking-tighter">{stat.value}</p>
                </div>
             </div>
           ))}
        </div>

        {/* Management Area */}
        <div className="space-y-8 animate-slide-up">
           <div className="flex flex-col md:flex-row items-center justify-between gap-8">
              <h2 className="text-3xl font-black italic uppercase tracking-tighter flex items-center gap-4">
                <span className="w-1.5 h-8 bg-red-600 rounded-full"></span>
                Active Movies
              </h2>
              <div className="relative w-full md:w-96 group">
                 <div className="absolute -inset-1 bg-red-600/20 rounded-2xl blur opacity-0 group-hover:opacity-100 transition-opacity"></div>
                 <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                 <input 
                   type="text" 
                   value={searchTerm}
                   onChange={(e) => setSearchTerm(e.target.value)}
                   placeholder="SEARCH MOVIES..."
                   className="w-full bg-white/5 border border-white/10 rounded-2xl py-5 pl-14 pr-8 text-xs font-bold uppercase tracking-[0.25em] focus:outline-none focus:border-red-600 transition-all relative z-10"
                 />
              </div>
           </div>

           <div className="bg-white/5 border border-white/10 rounded-[48px] overflow-hidden backdrop-blur-xl relative">
              <div className="overflow-x-auto">
                 <table className="w-full text-left border-collapse">
                    <thead>
                       <tr className="bg-white/[0.02] border-b border-white/5">
                          <th className="p-8 text-[11px] font-black uppercase tracking-[0.3em] text-white/20">Movie Title</th>
                          <th className="p-8 text-[11px] font-black uppercase tracking-[0.3em] text-white/20">Genres</th>
                          <th className="p-8 text-[11px] font-black uppercase tracking-[0.3em] text-white/20">Rating</th>
                          <th className="p-8 text-[11px] font-black uppercase tracking-[0.3em] text-white/20 text-right">Actions</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.03]">
                       {filteredMovies.map((movie) => (
                          <tr key={movie.id} className="group hover:bg-white/[0.03] transition-all duration-500">
                             <td className="p-8">
                                <div className="flex items-center gap-6">
                                   <div className="w-14 h-20 rounded-2xl overflow-hidden border border-white/10 shadow-2xl relative group/img">
                                      <img src={movie.poster || null} alt="" className="w-full h-full object-cover transition-transform duration-700 group-hover/img:scale-110" />
                                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover/img:opacity-100 transition-opacity"></div>
                                   </div>
                                   <div>
                                      <p className="font-black uppercase italic tracking-tight text-lg group-hover:text-red-500 transition-colors">{movie.title}</p>
                                      <p className="text-[10px] font-black text-white/20 tracking-[0.3em] uppercase mt-1">{movie.year} Launch</p>
                                   </div>
                                </div>
                             </td>
                             <td className="p-8">
                                <div className="flex flex-wrap gap-2">
                                   {movie.genre.slice(0, 2).map((g, i) => (
                                      <span key={i} className="text-[8px] font-black px-3 py-1 rounded-lg bg-white/5 border border-white/5 uppercase tracking-[0.2em] text-white/40 group-hover:text-white/60 transition-colors">{g}</span>
                                   ))}
                                </div>
                             </td>
                             <td className="p-8">
                                <div className="flex items-center gap-3">
                                   <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center">
                                      <TrendingUp className="w-4 h-4 text-green-500" />
                                   </div>
                                   <span className="text-lg font-black italic tracking-tighter">{movie.rating}</span>
                                </div>
                             </td>
                             <td className="p-8">
                                <div className="flex items-center justify-end gap-3">
                                   <button 
                                     onClick={() => handleOpenEdit(movie)}
                                     className="p-4 bg-white/5 hover:bg-blue-600 rounded-2xl transition-all shadow-lg hover:shadow-blue-600/20 active:scale-95"
                                   >
                                      <Edit className="w-5 h-5" />
                                   </button>
                                   <button 
                                     onClick={() => handleDeleteMovie(movie)}
                                     disabled={deletingId === (movie.firestoreId || movie.id)}
                                     className="p-4 bg-white/5 hover:bg-red-600 rounded-2xl transition-all shadow-lg hover:shadow-red-600/20 active:scale-95 group/btn disabled:opacity-50"
                                   >
                                      {deletingId === (movie.firestoreId || movie.id) ? (
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                      ) : (
                                        <Trash2 className="w-5 h-5 text-red-500 group-hover/btn:text-white" />
                                      )}
                                   </button>
                                </div>
                             </td>
                          </tr>
                       ))}
                       {filteredMovies.length === 0 && (
                          <tr>
                            <td colSpan={4} className="p-32 text-center">
                               <div className="flex flex-col items-center gap-4 text-white/10">
                                  <Film className="w-16 h-16" />
                                  <p className="text-[11px] font-black uppercase tracking-[0.4em]">Zero Archival Records Detected</p>
                               </div>
                            </td>
                          </tr>
                       )}
                    </tbody>
                 </table>
              </div>
           </div>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
           <div className="absolute inset-0 bg-black/90 backdrop-blur-xl" onClick={() => !submitting && setShowModal(false)}></div>
           <div className="relative w-full max-w-2xl bg-zinc-900 border border-white/10 rounded-[40px] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
              <div className="p-8 border-b border-white/5 flex items-center justify-between">
                 <div>
                    <h3 className="text-2xl font-black italic uppercase tracking-tighter">{editingId ? "Edit Movie" : "Add Movie"}</h3>
                    <p className="text-[10px] font-black text-white/20 uppercase tracking-widest mt-1">Movie Details</p>
                 </div>
                 <button onClick={() => setShowModal(false)} className="p-3 bg-white/5 hover:bg-red-600/10 rounded-2xl transition-all">
                    <X className="w-5 h-5" />
                 </button>
              </div>

              <form onSubmit={handleSubmit} className="p-8 space-y-6 max-h-[70vh] overflow-y-auto no-scrollbar scrollbar-hide">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                       <label className="text-[10px] font-black uppercase tracking-widest text-white/20 md:pl-4">Movie Title</label>
                       <input 
                         type="text" 
                         required
                         value={formData.title}
                         onChange={(e) => setFormData({...formData, title: e.target.value})}
                         className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm font-bold uppercase tracking-widest focus:outline-none focus:border-red-600 transition-all"
                         placeholder="e.g. Blade Runner 2049"
                       />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-white/20 md:pl-4">Rating</label>
                      <input 
                        type="number" 
                        step="0.1"
                        min="0"
                        max="10"
                        required
                        value={formData.rating}
                        onChange={(e) => setFormData({...formData, rating: Number(e.target.value)})}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm font-bold uppercase tracking-widest focus:outline-none focus:border-red-600 transition-all"
                      />
                    </div>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                       <label className="text-[10px] font-black uppercase tracking-widest text-white/20 md:pl-4">Release Year</label>
                       <input 
                         type="number" 
                         required
                         value={formData.year}
                         onChange={(e) => setFormData({...formData, year: Number(e.target.value)})}
                         className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm font-bold uppercase tracking-widest focus:outline-none focus:border-red-600 transition-all"
                       />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-white/20 md:pl-4">Genres</label>
                      <input 
                        type="text" 
                        required
                        value={formData.genre}
                        onChange={(e) => setFormData({...formData, genre: e.target.value})}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm font-bold uppercase tracking-widest focus:outline-none focus:border-red-600 transition-all"
                        placeholder="Action, Sci-Fi, Drama"
                      />
                    </div>
                 </div>

                 <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-white/20 md:pl-4">Poster URL</label>
                    <input 
                      type="url" 
                      required
                      value={formData.poster}
                      onChange={(e) => setFormData({...formData, poster: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm font-bold uppercase tracking-widest focus:outline-none focus:border-red-600 transition-all"
                      placeholder="https://..."
                    />
                 </div>

                 <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-white/20 md:pl-4">Backdrop URL</label>
                    <input 
                      type="url" 
                      value={formData.backdrop}
                      onChange={(e) => setFormData({...formData, backdrop: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm font-bold uppercase tracking-widest focus:outline-none focus:border-red-600 transition-all"
                      placeholder="https://..."
                    />
                 </div>

                 <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-white/20 md:pl-4">Trailer URL (YouTube)</label>
                    <input 
                      type="url" 
                      value={formData.trailerUrl}
                      onChange={(e) => setFormData({...formData, trailerUrl: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm font-bold uppercase tracking-widest focus:outline-none focus:border-red-600 transition-all"
                      placeholder="https://youtube.com/..."
                    />
                 </div>

                 <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-white/20 md:pl-4">Overview</label>
                    <textarea 
                      required
                      rows={4}
                      value={formData.overview}
                      onChange={(e) => setFormData({...formData, overview: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-3xl py-4 px-6 text-sm font-medium leading-relaxed focus:outline-none focus:border-red-600 transition-all overflow-hidden"
                      placeholder="Enter movie description..."
                    />
                 </div>

                 <button 
                   type="submit"
                   disabled={submitting}
                   className="w-full bg-red-600 hover:bg-red-700 py-5 rounded-2xl font-black text-xs uppercase tracking-[0.3em] shadow-xl shadow-red-600/20 transition-all flex items-center justify-center gap-3 active:scale-95"
                 >
                   {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                   {editingId ? "Save Changes" : "Save Movie"}
                 </button>
              </form>
           </div>
        </div>
      )}
    </div>
  );
}

