import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Users, Plus, Search, Calendar, Clock, Smile, Globe, 
  ChevronRight, Loader2, Info, ArrowLeft, Clapperboard, 
  Layers, Ghost, Heart, Flame, Zap, Coffee, ShieldAlert, Frown, Sparkles
} from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { cineSyncService, CineSyncRoom } from "../services/cineSyncService";

const moodOptions = [
  { label: "Chill", icon: Coffee },
  { label: "Happy", icon: Smile },
  { label: "Stressed", icon: ShieldAlert },
  { label: "Romantic", icon: Heart },
  { label: "Adventurous", icon: Flame },
  { label: "Nostalgic", icon: Zap },
  { label: "Family Night", icon: Users },
  { label: "Horror Night", icon: Ghost }
];

const timeOptions = ["Under 90 minutes", "Around 2 hours", "Long movie is okay", "Whole night"];
const languageOptions = ["Any", "English", "Malay", "Korean", "Japanese", "Hindi", "Arabic", "Other"];
const genreOptions = ["Action", "Comedy", "Romance", "Horror", "Sci-fi", "Animation", "Drama", "Thriller", "Family", "Documentary"];

export default function CineSync() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [rooms, setRooms] = useState<CineSyncRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    groupMood: "Chill",
    availableTime: "Around 2 hours",
    preferredLanguage: "Any",
    preferredGenres: [] as string[]
  });

  useEffect(() => {
    fetchRooms();
  }, [user]);

  const fetchRooms = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const data = await cineSyncService.getUserCineSyncRooms(user.uid);
      setRooms(data);
    } catch (error) {
      console.error(error);
      showToast("Failed to load your rooms.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast("Please login to create a room.", "error");
      return;
    }
    if (!formData.title.trim()) {
      showToast("Room title is required.", "error");
      return;
    }

    setCreating(true);
    try {
      const roomId = await cineSyncService.createCineSyncRoom(user.uid, user.email || "", formData);
      showToast("Room created successfully!", "success");
      navigate(`/cinesync/${roomId}`);
    } catch (error) {
      console.error(error);
      showToast("Failed to create room. Try again.", "error");
    } finally {
      setCreating(false);
    }
  };

  const toggleGenre = (genre: string) => {
    setFormData(prev => ({
      ...prev,
      preferredGenres: prev.preferredGenres.includes(genre)
        ? prev.preferredGenres.filter(g => g !== genre)
        : [...prev.preferredGenres, genre]
    }));
  };

  return (
    <div className="min-h-screen pt-32 pb-20 px-6 max-w-7xl mx-auto space-y-16">
      {/* Hero Section */}
      <section className="text-center space-y-8 py-10 relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-red-600/10 blur-[120px] rounded-full -z-10 animate-pulse"></div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <h1 className="text-6xl md:text-8xl font-black uppercase tracking-tighter text-white leading-none">
            CineSync <span className="text-red-600">Room</span>
          </h1>
          <p className="text-white/40 text-sm md:text-base font-medium max-w-2xl mx-auto uppercase tracking-[0.2em] leading-relaxed">
            Create a movie night room, invite friends, vote together, and let AI pick the best movie for the group. No more arguments, just cinema.
          </p>
        </motion.div>

        {!showCreateForm && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowCreateForm(true)}
            className="px-12 py-5 bg-red-600 text-white rounded-2xl font-black uppercase tracking-[0.3em] text-xs transition-all hover:bg-red-700 hover:shadow-[0_0_30px_rgba(220,38,38,0.4)] active:scale-95"
          >
            Create New Room
          </motion.button>
        )}
      </section>

      <AnimatePresence>
        {showCreateForm && (
          <motion.section
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="max-w-4xl mx-auto"
          >
            <div className="bg-white/[0.02] border border-white/5 backdrop-blur-3xl rounded-[2.5rem] p-8 md:p-12 space-y-12 relative overflow-hidden">
              <button 
                onClick={() => setShowCreateForm(false)}
                className="absolute top-8 right-8 p-3 bg-white/5 border border-white/5 hover:border-white/10 rounded-xl text-white/40 hover:text-white transition-all"
              >
                <Plus className="w-5 h-5 rotate-45" />
              </button>

              <div className="space-y-4">
                <h2 className="text-xs font-black text-red-600 uppercase tracking-[0.5em] flex items-center gap-4">
                  <span className="w-8 h-px bg-red-600"></span>
                  Start a Movie Night
                </h2>
                <input
                  type="text"
                  placeholder="ROOM TITLE (E.G., FRIDAY FRIGHT NIGHT)"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value.toUpperCase() })}
                  className="w-full bg-white/5 border border-white/5 rounded-2xl p-6 text-xl font-black text-white uppercase tracking-wider placeholder:text-white/10 focus:border-red-600 focus:outline-none transition-all"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                {/* Mood Selection */}
                <div className="space-y-6">
                  <label className="text-[10px] font-black uppercase tracking-widest text-white/30 flex items-center gap-3">
                    <Smile className="w-4 h-4" /> Group Mood
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {moodOptions.map((opt) => (
                      <button
                        key={opt.label}
                        onClick={() => setFormData({ ...formData, groupMood: opt.label })}
                        className={`p-4 rounded-xl border flex items-center gap-3 transition-all ${
                          formData.groupMood === opt.label
                            ? "bg-red-600 border-red-600 text-white"
                            : "bg-white/5 border-white/5 text-white/40 hover:border-white/20"
                        }`}
                      >
                        <opt.icon className="w-5 h-5" />
                        <span className="text-[10px] font-bold uppercase tracking-widest">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Time Selection */}
                <div className="space-y-6">
                  <label className="text-[10px] font-black uppercase tracking-widest text-white/30 flex items-center gap-3">
                    <Clock className="w-4 h-4" /> Available Time
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    {timeOptions.map((opt) => (
                      <button
                        key={opt}
                        onClick={() => setFormData({ ...formData, availableTime: opt })}
                        className={`p-4 rounded-xl border flex items-center justify-between transition-all ${
                          formData.availableTime === opt
                            ? "bg-red-600 border-red-600 text-white"
                            : "bg-white/5 border-white/5 text-white/40 hover:border-white/20"
                        }`}
                      >
                        <span className="text-[10px] font-bold uppercase tracking-widest">{opt}</span>
                        {formData.availableTime === opt && <Sparkles className="w-4 h-4" />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Genre Selection */}
              <div className="space-y-6">
                <label className="text-[10px] font-black uppercase tracking-widest text-white/30 flex items-center gap-3">
                  <Clapperboard className="w-4 h-4" /> Preferred Genres
                </label>
                <div className="flex flex-wrap gap-3">
                  {genreOptions.map((genre) => {
                    const isSelected = formData.preferredGenres.includes(genre);
                    return (
                      <button
                        key={genre}
                        onClick={() => toggleGenre(genre)}
                        className={`px-6 py-3 rounded-full border text-[10px] font-black uppercase tracking-widest transition-all ${
                          isSelected
                            ? "bg-white text-black border-white"
                            : "bg-white/5 border-white/5 text-white/40 hover:border-white/20"
                        }`}
                      >
                        {genre}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-6">
                <button
                  disabled={creating}
                  onClick={handleCreateRoom}
                  className="w-full h-16 bg-red-600 text-white rounded-2xl flex items-center justify-center gap-3 font-black uppercase tracking-[0.3em] text-xs hover:bg-red-700 transition-all active:scale-95 disabled:opacity-50"
                >
                  {creating ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Creating Room...
                    </>
                  ) : (
                    <>
                      <Plus className="w-5 h-5" />
                      Initialize CineSync Room
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* User Rooms Section */}
      <section className="space-y-10">
        <h2 className="text-xs font-black text-white/20 uppercase tracking-[0.8em] text-center">Your Active Decisions</h2>
        
        {loading ? (
          <div className="flex items-center justify-center p-20">
            <Loader2 className="w-8 h-8 text-red-600 animate-spin" />
          </div>
        ) : !user ? (
          <div className="text-center p-20 bg-white/[0.02] border border-dashed border-white/5 rounded-[2.5rem] space-y-6">
            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto text-white/10">
              <Users className="w-8 h-8" />
            </div>
            <p className="text-white/20 uppercase font-black text-[10px] tracking-widest uppercase">Login to manage your cineSync rooms</p>
            <Link to="/login" className="inline-block px-8 py-3 bg-white text-black rounded-full font-black text-[10px] uppercase tracking-widest">Sign In</Link>
          </div>
        ) : rooms.length === 0 ? (
          <div className="text-center p-20 bg-white/[0.02] border border-dashed border-white/5 rounded-[2.5rem] space-y-4">
            <p className="text-white/20 uppercase font-black text-[10px] tracking-widest uppercase italic">You have no active CineSync rooms yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {rooms.map((room) => (
              <motion.div
                key={room.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="group relative bg-white/[0.02] border border-white/5 rounded-[2rem] p-6 hover:bg-white/[0.04] transition-all"
              >
                <div className="absolute top-6 right-6 px-3 py-1 bg-white/5 border border-white/5 rounded-full">
                   <span className="text-[8px] font-black uppercase tracking-widest text-white/40">{room.status}</span>
                </div>

                <div className="space-y-6 mt-4">
                  <div className="space-y-2">
                    <h3 className="text-xl font-black text-white uppercase tracking-widest group-hover:text-red-500 transition-colors">
                      {room.title}
                    </h3>
                    <p className="text-[10px] text-white/20 uppercase tracking-widest font-bold">
                      Created on {room.createdAt?.toDate ? room.createdAt.toDate().toLocaleDateString() : 'Just now'}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <span className="px-3 py-1.5 bg-white/5 rounded-lg text-[8px] font-black uppercase tracking-widest text-white/40">
                      {room.groupMood}
                    </span>
                    <span className="px-3 py-1.5 bg-white/5 rounded-lg text-[8px] font-black uppercase tracking-widest text-white/40">
                      {room.availableTime}
                    </span>
                  </div>

                  <Link
                    to={`/cinesync/${room.id}`}
                    className="w-full h-12 border border-white/5 rounded-xl flex items-center justify-center gap-3 font-black text-[10px] uppercase tracking-widest text-white/40 hover:bg-white hover:text-black hover:border-white transition-all"
                  >
                    Enter Room <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
