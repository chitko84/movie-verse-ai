/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { watchPlanService, WatchPlan } from "../services/watchPlanService";
import { Trash2, Calendar, Clock, Smile, Users, Ghost, Loader2, Sparkles, ChevronLeft } from "lucide-react";
import { Link } from "react-router-dom";

export default function SavedWatchPlans() {
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const [plans, setPlans] = useState<WatchPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchPlans() {
      if (!currentUser) return;
      try {
        const data = await watchPlanService.getUserWatchPlans(currentUser.uid);
        setPlans(data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }
    fetchPlans();
  }, [currentUser]);

  const handleDelete = async (planId: string) => {
    if (!currentUser || !planId) return;
    setDeletingId(planId);
    try {
      await watchPlanService.deleteWatchPlan(currentUser.uid, planId);
      setPlans(plans.filter(p => p.id !== planId));
      showToast("Plan deleted.", "success");
    } catch (error) {
      showToast("Failed to delete plan.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-bg-base flex flex-col items-center justify-center p-8 text-center pt-32">
        <h2 className="text-4xl font-black italic uppercase tracking-tighter mb-4">Access Denied</h2>
        <p className="text-white/40 mb-8 max-w-md">Please login to view your saved watch plans.</p>
        <Link to="/login" className="px-10 py-4 bg-red-600 rounded-2xl font-black text-xs uppercase tracking-[0.3em] shadow-xl shadow-red-600/20">Login Now</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-base text-white pt-32 pb-20 px-4 sm:px-8">
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-4">
            <Link to="/profile" className="text-red-500 hover:text-red-400 flex items-center gap-2 group mb-4">
              <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              <span className="text-[10px] font-black uppercase tracking-widest">Back to Profile</span>
            </Link>
            <h1 className="text-6xl md:text-8xl font-black italic uppercase tracking-tighter leading-[0.8]">
              Saved <span className="text-red-600">Plans</span>
            </h1>
          </div>
          <p className="text-white/40 text-xs font-medium uppercase tracking-[0.2em]">{plans.length} ARCHIVES SECURED</p>
        </div>

        {loading ? (
          <div className="py-24 flex justify-center">
            <Loader2 className="w-8 h-8 text-red-600 animate-spin" />
          </div>
        ) : plans.length === 0 ? (
          <div className="py-24 border-2 border-dashed border-white/5 rounded-[40px] flex flex-col items-center justify-center text-center p-12 space-y-6">
            <div className="p-8 bg-white/[0.02] rounded-full">
              <Sparkles className="w-12 h-12 text-white/10" />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-black uppercase tracking-tighter text-white/20">No Plans Found</h3>
              <p className="text-white/10 text-xs font-medium max-w-xs">You haven't saved any watch plans yet. Head to the generator to create one.</p>
            </div>
            <Link to="/daily-plan" className="px-8 py-3 bg-white/5 border border-white/5 hover:bg-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest text-white/60 hover:text-white transition-all">Generate Now</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {plans.map((p) => {
              const planContent = JSON.parse(p.planText);
              return (
                <div key={p.id} className="bg-white/[0.02] border border-white/10 rounded-[32px] p-8 space-y-8 hover:bg-white/[0.04] transition-all group overflow-hidden relative">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-red-500 uppercase tracking-widest px-3 py-1 bg-red-600/10 border border-red-600/20 rounded-lg italic">
                      {p.availableTime}
                    </span>
                    <button 
                      onClick={() => p.id && handleDelete(p.id)}
                      disabled={deletingId === p.id}
                      className="p-2 text-white/20 hover:text-red-500 transition-colors disabled:opacity-50"
                    >
                      {deletingId === p.id ? <Loader2 className="w-5 h-5 animate-spin" /> : <Trash2 className="w-5 h-5" />}
                    </button>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-3xl font-black italic uppercase tracking-tighter leading-[0.9]">{p.title}</h3>
                    <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em]">{new Date(p.createdAt?.toDate()).toLocaleDateString()}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-2 text-white/40">
                      <Smile className="w-4 h-4" />
                      <span className="text-[9px] font-black uppercase tracking-widest">{p.mood}</span>
                    </div>
                    <div className="flex items-center gap-2 text-white/40">
                      <Users className="w-4 h-4" />
                      <span className="text-[9px] font-black uppercase tracking-widest">{p.watchingWith}</span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {planContent.steps.slice(0, 2).map((step: string, i: number) => (
                      <div key={i} className="flex gap-3">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-600 mt-1.5 shrink-0"></div>
                        <p className="text-xs text-white/60 line-clamp-2">{step}</p>
                      </div>
                    ))}
                    {planContent.steps.length > 2 && <p className="text-[10px] font-black text-red-500/50 uppercase tracking-widest">+ {planContent.steps.length - 2} More Steps</p>}
                  </div>

                  <Link 
                    to="/daily-plan" 
                    className="w-full h-14 border border-white/5 bg-white/[0.02] rounded-2xl flex items-center justify-center font-black text-[10px] uppercase tracking-[0.3em] text-white/40 hover:bg-red-600 hover:text-white hover:border-red-600 transition-all active:scale-95"
                  >
                    Load Plan
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
