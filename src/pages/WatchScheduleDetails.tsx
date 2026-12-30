import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { 
  Calendar, 
  Clock, 
  Loader2, 
  ChevronLeft, 
  Trash2, 
  CheckCircle2, 
  Share2, 
  Download, 
  Edit3,
  Bookmark,
  Star,
  Sparkles,
  Info,
  CalendarDays
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { watchScheduleService, WatchSchedule } from "../services/watchScheduleService";

export default function WatchScheduleDetails() {
  const { scheduleId } = useParams<{ scheduleId: string }>();
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [schedule, setSchedule] = useState<WatchSchedule | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [updating, setUpdating] = useState(false);

  // Edit form state
  const [editForm, setEditForm] = useState({
    watchDate: "",
    watchTime: "",
    watchingMood: "",
    watchingWith: "",
    reminderNote: "",
    status: "" as any
  });

  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function fetchDetails() {
      if (!currentUser || !scheduleId) return;
      try {
        const data = await watchScheduleService.getWatchScheduleById(currentUser.uid, scheduleId);
        if (data) {
          setSchedule(data);
          setEditForm({
            watchDate: data.watchDate,
            watchTime: data.watchTime,
            watchingMood: data.watchingMood,
            watchingWith: data.watchingWith,
            reminderNote: data.reminderNote,
            status: data.status
          });
        } else {
          showToast("Schedule not found.", "error");
          navigate("/watch-scheduler");
        }
      } catch (error) {
        console.error(error);
        showToast("Failed to load details.", "error");
      } finally {
        setLoading(false);
      }
    }
    fetchDetails();
  }, [currentUser, scheduleId]);

  const handleDelete = async () => {
    if (!currentUser || !scheduleId || deleting) return;
    
    setDeleting(true);
    try {
      await watchScheduleService.deleteWatchSchedule(currentUser.uid, scheduleId);
      showToast("Sync entry deleted.", "success");
      navigate("/watch-scheduler");
    } catch (error) {
      console.error("Delete Error:", error);
      showToast("Failed to delete schedule.", "error");
    } finally {
      setDeleting(false);
    }
  };

  const handleMarkWatched = async () => {
    if (!currentUser || !scheduleId) return;
    try {
      await watchScheduleService.markScheduleAsWatched(currentUser.uid, scheduleId);
      setSchedule(prev => prev ? { ...prev, status: 'watched' } : null);
      showToast("Session complete. Archived in history.", "success");
    } catch (error) {
      showToast("Update failed.", "error");
    }
  };

  const handleDownloadCalendar = () => {
    if (!schedule) return;
    const reminder = watchScheduleService.generateCalendarReminder(schedule);
    
    // Copy to clipboard as fallback/primary helper
    navigator.clipboard.writeText(reminder.text);
    showToast("Reminder copied to clipboard!", "success");

    // Simple .ics generation
    const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
SUMMARY:${reminder.title}
DESCRIPTION:${reminder.description}
DTSTART:${schedule.watchDate.replace(/-/g, '')}T${schedule.watchTime.replace(/:/g, '')}00
END:${schedule.watchDate.replace(/-/g, '')}T${(parseInt(schedule.watchTime.split(':')[0]) + 2).toString().padStart(2, '0')}${schedule.watchTime.split(':')[1]}00
END:VEVENT
END:VCALENDAR`;

    const blob = new Blob([icsContent], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${schedule.movieTitle}-reminder.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !scheduleId) return;
    setUpdating(true);
    try {
      await watchScheduleService.updateWatchSchedule(currentUser.uid, scheduleId, editForm);
      setSchedule(prev => prev ? { ...prev, ...editForm } : null);
      setEditing(false);
      showToast("Sync parameters updated.", "success");
    } catch (error) {
      showToast("Update failed.", "error");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-base flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-red-600 animate-spin" />
      </div>
    );
  }

  if (!schedule) return null;

  return (
    <div className="min-h-screen bg-bg-base text-white pt-20 pb-20 selection:bg-red-600">
      {/* Backdrop Header */}
      <div className="relative h-[60vh] overflow-hidden">
        <div className="absolute inset-0">
          <img src={schedule.backdrop || null} className="w-full h-full object-cover" alt="" />
          <div className="absolute inset-0 bg-gradient-to-t from-bg-base via-bg-base/60 to-transparent"></div>
        </div>
        
        <div className="relative h-full max-w-7xl mx-auto px-4 sm:px-8 flex flex-col justify-end pb-12">
          <Link to="/watch-scheduler" className="flex items-center gap-2 text-red-500 text-[10px] font-black uppercase tracking-[0.4em] mb-8 hover:translate-x-[-4px] transition-transform">
            <ChevronLeft className="w-4 h-4" />
            Back to Scheduler
          </Link>

          <div className="flex flex-col md:flex-row md:items-end gap-10">
            <div className="w-48 h-72 rounded-3xl overflow-hidden shadow-2xl border-4 border-white/5 relative z-10 hidden md:block">
              <img src={schedule.poster || null} className="w-full h-full object-cover" alt="" />
            </div>
            
            <div className="flex-1 space-y-6">
              <div className="flex items-center gap-4 flex-wrap">
                <span className="px-5 py-2 bg-red-600 text-[9px] font-black uppercase tracking-widest rounded-xl text-white shadow-xl shadow-red-600/30">
                  {schedule.status === 'scheduled' ? 'SYNC PENDING' : 'SYNC COMPLETED'}
                </span>
                <div className="flex items-center gap-2 px-3 py-2 bg-white/5 border border-white/5 rounded-xl">
                   <Star className="w-3.5 h-3.5 text-yellow-500 fill-current" />
                   <span className="text-[10px] font-black text-white">{schedule.rating} MATCH</span>
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest text-white/40">{schedule.genre}</span>
              </div>
              
              <h1 className="text-6xl md:text-8xl font-black tracking-tighter uppercase italic leading-[0.8] drop-shadow-2xl">
                {schedule.movieTitle}
              </h1>
              
              <div className="flex items-center gap-8 pt-4 border-t border-white/10">
                <div className="flex flex-col">
                  <span className="text-[8px] font-black uppercase tracking-widest text-white/20 mb-1">Target Sync</span>
                  <div className="flex items-center gap-2 text-white">
                    <Calendar className="w-4 h-4 text-red-600" />
                    <span className="text-sm font-black tracking-widest">{schedule.watchDate}</span>
                  </div>
                </div>
                <div className="flex flex-col">
                  <span className="text-[8px] font-black uppercase tracking-widest text-white/20 mb-1">Temporal Anchor</span>
                  <div className="flex items-center gap-2 text-white">
                    <Clock className="w-4 h-4 text-red-600" />
                    <span className="text-sm font-black tracking-widest">{schedule.watchTime}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 mt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Main Info */}
          <div className="lg:col-span-8 space-y-12">
            {!editing ? (
              <div className="space-y-12">
                {/* Summary Section */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  {[
                    { label: 'Intensity', value: schedule.watchingMood, icon: Info },
                    { label: 'Participants', value: schedule.watchingWith, icon: CalendarDays },
                    { label: 'Year', value: schedule.year, icon: Bookmark },
                    { label: 'Source', value: schedule.source === 'tmdb' ? 'TMDB Global' : 'Personal', icon: Share2 }
                  ].map((item, i) => (
                    <div key={i} className="bg-white/[0.03] border border-white/5 p-6 rounded-3xl flex flex-col gap-3 group hover:bg-white/[0.05] transition-all">
                      <item.icon className="w-4 h-4 text-red-600 opacity-50" />
                      <div>
                        <div className="text-xs font-black uppercase text-white truncate">{item.value}</div>
                        <div className="text-[8px] font-black text-white/20 uppercase tracking-widest mt-1">{item.label}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Reminder Note */}
                <div className="space-y-4">
                  <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-red-500">Operation Briefing</h3>
                  <div className="bg-white/[0.02] border border-white/5 rounded-3xl p-8 italic text-sm text-white/60 leading-relaxed">
                    {schedule.reminderNote || "Negative on additional briefing notes."}
                  </div>
                </div>

                {/* AI Suggestion */}
                {schedule.aiSuggestion && (
                  <div className="space-y-4">
                    <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-red-500">AI Optimization Data</h3>
                    <div className="bg-red-600/[0.02] border border-red-600/10 rounded-[40px] p-10 relative overflow-hidden group">
                       <Sparkles className="absolute top-8 right-10 w-12 h-12 text-red-600 opacity-10 group-hover:scale-125 transition-transform duration-1000" />
                       <div className="relative z-10 text-[13px] leading-relaxed text-white/80 whitespace-pre-line italic font-medium">
                        {schedule.aiSuggestion}
                       </div>
                    </div>
                  </div>
                )}

                {/* Overview */}
                <div className="space-y-4">
                  <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-red-500">Plot Summary</h3>
                  <p className="text-white/40 text-sm leading-relaxed max-w-3xl">
                    {schedule.overview}
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleUpdate} className="space-y-8 animate-fade-in bg-white/[0.02] border border-white/5 p-10 rounded-[40px]">
                <h3 className="text-2xl font-black uppercase italic tracking-tighter text-white mb-8">Override Sync Parameters</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30 ml-4">Sync Date</label>
                    <input
                      type="date"
                      value={editForm.watchDate}
                      onChange={(e) => setEditForm({...editForm, watchDate: e.target.value})}
                      className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-xs font-bold text-white focus:outline-none focus:border-red-600/30"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30 ml-4">Sync Time</label>
                    <input
                      type="time"
                      value={editForm.watchTime}
                      onChange={(e) => setEditForm({...editForm, watchTime: e.target.value})}
                      className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-xs font-bold text-white focus:outline-none focus:border-red-600/30"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                   <label className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30 ml-4">Sync Status</label>
                   <select
                      value={editForm.status}
                      onChange={(e) => setEditForm({...editForm, status: e.target.value as any})}
                      className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-xs font-bold text-white focus:outline-none focus:border-red-600/30 appearance-none"
                    >
                      <option value="scheduled">Scheduled</option>
                      <option value="watched">Watched</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                </div>

                <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30 ml-4">Reminder Note Override</label>
                    <textarea
                      value={editForm.reminderNote}
                      onChange={(e) => setEditForm({...editForm, reminderNote: e.target.value})}
                      className="w-full bg-black/40 border border-white/10 rounded-2xl p-6 text-xs font-bold text-white focus:outline-none focus:border-red-600/30 h-32 resize-none"
                    />
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    type="submit"
                    disabled={updating}
                    className="px-10 py-4 bg-red-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-red-700 transition-all disabled:opacity-50"
                  >
                    {updating ? "Processing..." : "Commit Changes"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="px-10 py-4 bg-white/5 text-white/40 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:text-white transition-all"
                  >
                    Abort Edit
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Actions Sidebar */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white/[0.03] border border-white/5 rounded-[40px] p-8 space-y-6">
               <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 mb-4">Command Center</h4>
               
               <div className="flex flex-col gap-4">
                  {schedule.status === 'scheduled' && (
                    <button 
                      onClick={handleMarkWatched}
                      className="w-full flex items-center justify-between p-5 bg-green-600/10 hover:bg-green-600 border border-green-600/20 rounded-2xl text-green-500 hover:text-white font-black text-[11px] uppercase tracking-widest transition-all group"
                    >
                      <span>Complete Mission</span>
                      <CheckCircle2 className="w-5 h-5 group-hover:scale-110 transition-transform" />
                    </button>
                  )}

                  <button 
                    onClick={handleDownloadCalendar}
                    className="w-full flex items-center justify-between p-5 bg-white/5 hover:bg-white/10 border border-white/5 rounded-2xl text-white font-black text-[11px] uppercase tracking-widest transition-all group"
                  >
                    <span>Remind Me</span>
                    <Download className="w-5 h-5 text-red-600 group-hover:translate-y-1 transition-transform" />
                  </button>

                  <button 
                    onClick={() => setEditing(!editing)}
                    className="w-full flex items-center justify-between p-5 bg-white/5 hover:bg-white/10 border border-white/5 rounded-2xl text-white font-black text-[11px] uppercase tracking-widest transition-all group"
                  >
                    <span>Adjust Sync</span>
                    <Edit3 className="w-5 h-5 text-white/20 group-hover:rotate-12 transition-transform" />
                  </button>

                  <div className="h-px bg-white/5 my-2"></div>

                  <button 
                    onClick={handleDelete}
                    disabled={deleting}
                    className="w-full flex items-center justify-between p-5 bg-red-600/5 hover:bg-red-600 border border-red-600/20 rounded-2xl text-red-600 hover:text-white font-black text-[11px] uppercase tracking-widest transition-all group disabled:opacity-50"
                  >
                    <span>{deleting ? "Deleting..." : "Delete Schedule"}</span>
                    {deleting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Trash2 className="w-5 h-5 group-hover:shake transition-transform" />}
                  </button>
               </div>
            </div>

            <div className="bg-white/[0.03] border border-white/5 rounded-[40px] p-8">
               <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 mb-6">Synchronization Status</h4>
               <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-black text-white/40 uppercase tracking-widest">Entry ID</span>
                    <span className="text-[9px] font-black text-white uppercase tracking-widest truncate max-w-[100px]">{scheduleId?.slice(-8)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-black text-white/40 uppercase tracking-widest">Network</span>
                    <span className="text-[9px] font-black text-green-500 uppercase tracking-widest">ENCRYPTED</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-black text-white/40 uppercase tracking-widest">Temporal Lock</span>
                    <span className="text-[9px] font-black text-red-600 uppercase tracking-widest">V4.0</span>
                  </div>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
