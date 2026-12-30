/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { safeWatchService, SafeWatchGuide } from "../services/safeWatchService";
import { Trash2, ShieldCheck, Loader2, Info, ChevronLeft, Calendar, User, Eye } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

export default function SavedSafeWatchGuides() {
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [guides, setGuides] = useState<SafeWatchGuide[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchGuides() {
      if (!currentUser) return;
      try {
        const data = await safeWatchService.getSavedGuides(currentUser.uid);
        setGuides(data);
      } catch (error) {
        console.error(error);
        showToast("Failed to load saved guides.", "error");
      } finally {
        setLoading(false);
      }
    }
    fetchGuides();
  }, [currentUser]);

  const handleDelete = async (guideId: string) => {
    if (!currentUser || !guideId) return;
    if (!window.confirm("Are you sure you want to delete this guide?")) return;
    
    setDeletingId(guideId);
    try {
      await safeWatchService.deleteSavedGuide(currentUser.uid, guideId);
      setGuides(guides.filter(g => g.id !== guideId));
      showToast("Guide removed from archives.", "success");
    } catch (error) {
      showToast("Failed to delete guide.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-bg-base flex flex-col items-center justify-center p-8 text-center pt-32">
        <h2 className="text-4xl font-black italic uppercase tracking-tighter mb-4">Access Denied</h2>
        <p className="text-white/40 mb-8 max-w-md">Please login to view your saved SafeWatch guides.</p>
        <Link to="/login" className="px-10 py-4 bg-red-600 rounded-2xl font-black text-xs uppercase tracking-[0.3em] shadow-xl shadow-red-600/20">Login Now</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-base text-white pt-32 pb-20 px-4 sm:px-8 font-sans selection:bg-red-600">
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-4">
            <Link to="/profile" className="text-white/40 hover:text-white flex items-center gap-2 group mb-4">
              <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              <span className="text-[10px] font-black uppercase tracking-widest">Back to Profile</span>
            </Link>
            <h1 className="text-6xl md:text-8xl font-black italic uppercase tracking-tighter leading-[0.8]">
              SafeWatch <span className="text-red-600">Archives</span>
            </h1>
            <p className="text-white/30 text-[11px] font-black uppercase tracking-[0.4em] italic">AI Suitability Intelligence Portfolio</p>
          </div>
          <div className="flex flex-col items-end gap-2">
             <div className="px-4 py-2 bg-red-600/10 border border-red-600/20 rounded-full">
                <span className="text-red-500 text-[10px] font-black uppercase tracking-widest">{guides.length} SECURITY RECORDS</span>
             </div>
          </div>
        </div>

        {loading ? (
          <div className="py-24 flex justify-center">
            <Loader2 className="w-12 h-12 text-red-600 animate-spin" />
          </div>
        ) : guides.length === 0 ? (
          <div className="py-24 border-2 border-dashed border-white/5 rounded-[40px] flex flex-col items-center justify-center text-center p-12 space-y-8 animate-fade-in">
            <div className="w-24 h-24 bg-white/[0.02] rounded-full flex items-center justify-center border border-white/5">
              <ShieldCheck className="w-10 h-10 text-white/10" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-black uppercase tracking-tighter text-white/20 italic">No Intelligence Found</h3>
              <p className="text-white/10 text-xs font-black uppercase tracking-widest max-w-xs">You haven't generated any suitability guides yet.</p>
            </div>
            <Link to="/" className="px-10 py-4 bg-red-600 hover:bg-red-700 rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] text-white shadow-xl shadow-red-600/20 transition-all active:scale-95">Explore Archives</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {guides.map((g) => (
              <div key={g.id} className="group relative bg-white/[0.02] border border-white/5 rounded-[32px] overflow-hidden hover:bg-white/[0.05] transition-all duration-500 hover:border-red-600/30">
                 {/* Backdrop/Poster Overlay */}
                 <div className="absolute inset-0 opacity-10 blur-xl scale-125 pointer-events-none group-hover:opacity-20 transition-opacity">
                    <img src={g.poster} className="w-full h-full object-cover" alt="" />
                 </div>

                 <div className="relative p-8 h-full flex flex-col justify-between space-y-8 z-10">
                    <div className="flex items-start justify-between">
                       <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-red-600 flex items-center justify-center shadow-lg shadow-red-600/20 border border-red-500">
                             <ShieldCheck className="w-5 h-5 text-white" />
                          </div>
                          <div>
                             <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">{g.certification || 'NR'}</p>
                             <p className="text-[10px] font-black text-red-500 uppercase tracking-widest">SECURE RECORD</p>
                          </div>
                       </div>
                       <button 
                        onClick={() => g.id && handleDelete(g.id)}
                        disabled={deletingId === g.id}
                        className="p-3 bg-white/5 hover:bg-red-600 border border-white/5 hover:border-red-500 rounded-xl text-white/20 hover:text-white transition-all disabled:opacity-50"
                       >
                         {deletingId === g.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                       </button>
                    </div>

                    <div className="space-y-4">
                       <div className="flex gap-4">
                          <div className="w-16 h-24 rounded-xl overflow-hidden border border-white/10 shrink-0">
                             <img src={g.poster} className="w-full h-full object-cover" alt="" />
                          </div>
                          <div className="space-y-1">
                             <h3 className="text-2xl font-black italic uppercase tracking-tighter leading-none group-hover:text-red-500 transition-colors">{g.movieTitle}</h3>
                             <p className="text-[10px] font-black text-white/30 uppercase tracking-widest">{g.year} • {g.genre}</p>
                             <div className="flex items-center gap-2 mt-2">
                                <Calendar className="w-3 h-3 text-white/20" />
                                <span className="text-[8px] font-black text-white/20 uppercase tracking-widest">Saved {new Date(g.createdAt?.toDate()).toLocaleDateString()}</span>
                             </div>
                          </div>
                       </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                       {/* Extract some ratings from guideText */}
                       {g.guideText.split('\n').filter(l => l.includes('Suitability') || l.includes('Intensity') || l.includes('Violence')).slice(0, 2).map((l, i) => {
                          const [label, val] = l.split(':');
                          return (
                            <div key={i} className="p-3 bg-white/5 rounded-2xl border border-white/5">
                               <p className="text-[7px] font-black text-white/40 uppercase tracking-widest mb-1">{label.trim()}</p>
                               <p className="text-[9px] font-black text-white uppercase tracking-widest truncate">{val.trim()}</p>
                            </div>
                          );
                       })}
                    </div>

                    <Link 
                      to={`/movie/${g.movieId}`}
                      className="w-full h-12 bg-white/5 hover:bg-white/10 rounded-2xl flex items-center justify-center gap-3 font-black text-[9px] uppercase tracking-[0.3em] text-white/60 hover:text-white transition-all group/view"
                    >
                       <Eye className="w-4 h-4 group-hover/view:scale-110 transition-transform" />
                       View Intelligence
                    </Link>
                 </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
