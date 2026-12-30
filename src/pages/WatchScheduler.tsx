import React, { useState, useEffect } from "react";
import { Calendar, Plus, Loader2, Clock, CheckCircle2, Trash2, ChevronRight, Filter, TrendingUp, History, Info } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { watchScheduleService, WatchSchedule } from "../services/watchScheduleService";

export default function WatchScheduler() {
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const [schedules, setSchedules] = useState<WatchSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'scheduled' | 'watched' | 'cancelled'>('all');

  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function fetchSchedules() {
    if (!currentUser) return;
    setLoading(true);
    try {
      const data = await watchScheduleService.getUserWatchSchedules(currentUser.uid);
      setSchedules(data);
    } catch (error) {
      console.error("Failed to fetch schedules:", error);
      showToast("Failed to load schedules.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchSchedules();
  }, [currentUser]);

  const handleMarkAsWatched = async (id: string) => {
    if (!currentUser) return;
    try {
      await watchScheduleService.markScheduleAsWatched(currentUser.uid, id);
      setSchedules(prev => prev.map(s => s.id === id ? { ...s, status: 'watched' as const } : s));
      showToast("Marked as watched!", "success");
    } catch (error) {
      showToast("Failed to update status.", "error");
    }
  };

  const handleDelete = async (id: string) => {
    if (!currentUser || deletingId) return;
    
    setDeletingId(id);
    try {
      await watchScheduleService.deleteWatchSchedule(currentUser.uid, id);
      setSchedules(prev => prev.filter(s => s.id !== id));
      showToast("Schedule deleted.", "success");
    } catch (error) {
      console.error("Delete Error:", error);
      showToast("Failed to delete schedule.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const filteredSchedules = schedules.filter(s => filter === 'all' || s.status === filter);

  const stats = {
    total: schedules.length,
    upcoming: schedules.filter(s => s.status === 'scheduled').length,
    watched: schedules.filter(s => s.status === 'watched').length,
    next: schedules.find(s => s.status === 'scheduled')
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-base flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 text-red-600 animate-spin" />
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20">Accessing Schedule Grid...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-base text-white pt-32 pb-20 selection:bg-red-600">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Hero Section */}
        <div className="relative mb-16 group">
          <div className="absolute -inset-x-4 -inset-y-4 bg-red-600/5 rounded-[40px] blur-3xl opacity-100 transition-opacity duration-1000"></div>
          <div className="relative flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex flex-col md:flex-row items-center md:items-end gap-8">
              <div className="relative group/icon">
                <div className="absolute -inset-2 bg-red-600 opacity-20 blur-xl rounded-2xl animate-pulse"></div>
                <div className="w-20 h-20 bg-red-600 rounded-2xl flex items-center justify-center rotate-3 border-4 border-red-500/20 shadow-2xl shadow-red-600/40 relative z-10 transition-transform duration-500 group-hover/icon:rotate-0 group-hover/icon:scale-110">
                  <Calendar className="w-10 h-10 text-white -rotate-3 group-hover/icon:rotate-0 transition-transform duration-500" />
                </div>
              </div>
              <div className="text-center md:text-left space-y-2">
                <div className="flex items-center justify-center md:justify-start gap-3 text-red-500">
                  <span className="w-12 h-px bg-red-600/50"></span>
                  <span className="text-[10px] font-black uppercase tracking-[0.4em] italic leading-none">Smart Scheduler</span>
                </div>
                <h1 className="text-6xl md:text-8xl font-black tracking-tighter uppercase italic leading-[0.8] drop-shadow-2xl">
                  Watch <span className="text-red-600">Plan</span>
                </h1>
                <p className="text-white/40 text-xs font-black uppercase tracking-[0.2em] mt-4">
                  Synchronize your life with the cinematic universe.
                </p>
              </div>
            </div>
            
            <Link
              to="/watch-scheduler/new"
              className="group px-8 py-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-black text-xs tracking-[0.4em] transition-all shadow-2xl shadow-red-600/20 active:scale-95 uppercase flex items-center gap-4"
            >
              <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-500" />
              New Schedule
            </Link>
          </div>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-16">
          {[
            { label: 'Total Planned', value: stats.total, icon: Film, color: 'text-white' },
            { label: 'Upcoming', value: stats.upcoming, icon: Clock, color: 'text-red-500' },
            { label: 'Completed', value: stats.watched, icon: CheckCircle2, color: 'text-green-500' },
            { label: 'Next Session', value: stats.next ? stats.next.watchDate : 'None', icon: TrendingUp, color: 'text-blue-500' }
          ].map((stat, i) => (
            <div key={i} className="bg-white/[0.03] border border-white/5 rounded-3xl p-6 flex flex-col gap-4 group hover:bg-white/[0.05] transition-all">
              <div className="flex items-center justify-between">
                <stat.icon className={`w-5 h-5 ${stat.color} opacity-50`} />
                <span className="text-[8px] font-black uppercase tracking-widest text-white/20">Operational Data</span>
              </div>
              <div>
                <div className="text-2xl font-black italic tracking-tighter uppercase text-white">{stat.value}</div>
                <div className="text-[9px] font-black uppercase tracking-widest text-white/30 mt-1">{stat.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-12">
          {(['all', 'scheduled', 'watched', 'cancelled'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${
                filter === f 
                ? "bg-red-600 border-red-600 text-white shadow-lg shadow-red-600/20" 
                : "bg-white/5 border-white/5 text-white/40 hover:text-white hover:bg-white/10"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Content */}
        {filteredSchedules.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSchedules.map((schedule) => (
              <div 
                key={schedule.id}
                className="group bg-white/[0.03] border border-white/5 rounded-[40px] overflow-hidden flex flex-col hover:bg-white/[0.05] transition-all duration-500"
              >
                {/* Image Section */}
                <div className="relative aspect-video overflow-hidden">
                  <img 
                    src={schedule.backdrop || schedule.poster || null} 
                    alt={schedule.movieTitle}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent"></div>
                  
                  {/* Status Badge */}
                  <div className="absolute top-4 right-4">
                    <span className={`px-4 py-1.5 rounded-full text-[8px] font-black uppercase tracking-widest border ${
                      schedule.status === 'scheduled' ? 'bg-blue-500/10 border-blue-500/20 text-blue-500' :
                      schedule.status === 'watched' ? 'bg-green-500/10 border-green-500/20 text-green-500' :
                      'bg-red-500/10 border-red-500/20 text-red-500'
                    }`}>
                      {schedule.status}
                    </span>
                  </div>

                  <div className="absolute bottom-4 left-6">
                    <h3 className="text-2xl font-black italic uppercase tracking-tighter leading-tight drop-shadow-lg line-clamp-1">{schedule.movieTitle}</h3>
                  </div>
                </div>

                {/* Info Section */}
                <div className="p-8 flex-1 flex flex-col gap-6">
                  <div className="flex flex-wrap gap-y-4">
                    <div className="w-1/2 flex flex-col gap-1">
                      <div className="flex items-center gap-2 text-white/20">
                        <Calendar className="w-3 h-3" />
                        <span className="text-[8px] font-black uppercase tracking-widest">Target Date</span>
                      </div>
                      <div className="text-xs font-black uppercase text-white/80 tracking-widest">{schedule.watchDate}</div>
                    </div>
                    <div className="w-1/2 flex flex-col gap-1">
                      <div className="flex items-center gap-2 text-white/20">
                        <Clock className="w-3 h-3" />
                        <span className="text-[8px] font-black uppercase tracking-widest">Time Buffer</span>
                      </div>
                      <div className="text-xs font-black uppercase text-white/80 tracking-widest">{schedule.watchTime}</div>
                    </div>
                    <div className="w-1/2 flex flex-col gap-1">
                      <div className="flex items-center gap-2 text-white/20">
                        <History className="w-3 h-3" />
                        <span className="text-[8px] font-black uppercase tracking-widest">Vibe/Mood</span>
                      </div>
                      <div className="text-xs font-black uppercase text-white/80 tracking-widest truncate">{schedule.watchingMood}</div>
                    </div>
                    <div className="w-1/2 flex flex-col gap-1">
                      <div className="flex items-center gap-2 text-white/20">
                        <Info className="w-3 h-3" />
                        <span className="text-[8px] font-black uppercase tracking-widest">Company</span>
                      </div>
                      <div className="text-xs font-black uppercase text-white/80 tracking-widest truncate">{schedule.watchingWith}</div>
                    </div>
                  </div>

                  {schedule.reminderNote && (
                    <div className="bg-black/40 border border-white/5 rounded-2xl p-4 italic text-[10px] text-white/40 line-clamp-2">
                      "{schedule.reminderNote}"
                    </div>
                  )}

                  <div className="mt-auto pt-4 flex items-center justify-between border-t border-white/5">
                    <div className="flex gap-2">
                      <Link
                        to={`/watch-scheduler/${schedule.id}`}
                        className="p-3 bg-white/5 hover:bg-white/10 rounded-xl text-white/40 hover:text-white transition-all group/btn"
                        title="View Details"
                      >
                        <ChevronRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                      </Link>
                      {schedule.status === 'scheduled' && (
                        <button
                          onClick={() => handleMarkAsWatched(schedule.id!)}
                          className="px-5 bg-green-600/10 hover:bg-green-600 text-green-500 hover:text-white border border-green-600/20 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all"
                        >
                          Mark Watched
                        </button>
                      )}
                    </div>
                  <button 
                    onClick={() => handleDelete(schedule.id!)}
                    disabled={deletingId === schedule.id}
                    className="p-3 bg-red-600/5 hover:bg-red-600 text-red-600 hover:text-white border border-red-600/10 rounded-xl transition-all disabled:opacity-50"
                    title="Delete Schedule"
                  >
                    {deletingId === schedule.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-32 space-y-12 text-center bg-white/[0.02] border border-white/5 rounded-[60px] relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-red-600/20 to-transparent"></div>
            <div className="w-40 h-40 rounded-full bg-white/[0.02] flex items-center justify-center border border-white/10 relative group">
              <Clock className="w-20 h-20 text-white/5 group-hover:text-red-600 transition-colors duration-700" />
            </div>

            <div className="space-y-4 px-6">
              <h2 className="text-4xl font-black uppercase italic tracking-tighter leading-none">
                Zero Schedule Signals
              </h2>
              <p className="text-white/40 max-w-sm text-sm font-medium leading-relaxed mx-auto italic uppercase tracking-wider">
                Establish your first watch session sync. Select a movie from your high-priority archives and plan your next session.
              </p>
            </div>

            <Link
              to="/watch-scheduler/new"
              className="group px-12 py-5 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-black text-xs tracking-[0.4em] transition-all shadow-2xl shadow-red-600/20 active:scale-95 uppercase flex items-center gap-4"
            >
              Plan First Session
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

function Film(props: any) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      {...props}
    >
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M7 3v18" />
      <path d="M17 3v18" />
      <path d="M3 7h4" />
      <path d="M3 12h18" />
      <path d="M3 17h4" />
      <path d="M17 17h4" />
      <path d="M17 7h4" />
    </svg>
  );
}
