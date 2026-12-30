/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { motion } from "motion/react";
import { 
  Clock, Smile, Zap, Users, Sparkles, Loader2, Save, Trash2, 
  ChevronRight, Calendar, Coffee, Ghost, Play
} from "lucide-react";
import { useToast } from "../contexts/ToastContext";
import { useAuth } from "../contexts/AuthContext";
import { watchPlanService, WatchPlan } from "../services/watchPlanService";
import { geminiService } from "../services/geminiService";
import { useNavigate } from "react-router-dom";

const timeOptions = ["30 minutes", "1 hour", "2 hours", "3+ hours", "Whole weekend"];
const moodOptions = ["Relaxed", "Tired", "Excited", "Sad", "Stressed", "Focused"];
const genreOptions = ["Any", "Action", "Comedy", "Romance", "Horror", "Sci-fi", "Animation", "Drama", "Thriller"];
const withOptions = ["Alone", "Friends", "Family", "Partner"];

export default function WatchPlanPage() {
  const [formData, setFormData] = useState({
    availableTime: "2 hours",
    mood: "Relaxed",
    genre: "Any",
    watchingWith: "Alone"
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generatedPlan, setGeneratedPlan] = useState<any>(null);
  const { showToast } = useToast();
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const data = await geminiService.generateWatchPlan(formData);
      setGeneratedPlan(data);
    } catch (error: any) {
      console.error(error);
      if (error.message === "GEMINI_API_KEY_MISSING") {
        showToast("Gemini API key is missing. Please check Settings > Secrets.", "error");
      } else {
        showToast("Generation failed. Please try again.", "error");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!currentUser) {
      showToast("Access restricted. Login to save plans.", "info");
      navigate("/login");
      return;
    }

    if (!generatedPlan) return;

    setSaving(true);
    try {
      await watchPlanService.saveWatchPlan(currentUser.uid, {
        title: generatedPlan.title,
        mood: formData.mood,
        availableTime: formData.availableTime,
        genre: formData.genre,
        watchingWith: formData.watchingWith,
        planText: JSON.stringify(generatedPlan)
      });
      showToast("Watch plan saved to your profile.", "success");
      setTimeout(() => navigate("/saved-plans"), 1500);
    } catch (error) {
      showToast("Storage failure. Try again.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-base text-white pt-32 pb-20 px-4 sm:px-8">
      <div className="max-w-7xl mx-auto space-y-12">
        {/* Header */}
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-red-500">
             <Calendar className="w-5 h-5" />
             <span className="text-[10px] font-black uppercase tracking-[0.5em]">Personal Daily Plan</span>
          </div>
          <h1 className="text-6xl md:text-8xl font-black italic uppercase tracking-tighter leading-[0.8] mb-8">
            Daily <span className="text-red-600">Plan</span>
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
          {/* Form Left */}
          <section className="bg-white/[0.02] border border-white/10 rounded-[40px] p-8 md:p-12 space-y-10">
            <div className="space-y-8">
              {/* Time */}
              <div className="space-y-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-white/40 flex items-center gap-2">
                  <Clock className="w-4 h-4" /> Available Window
                </label>
                <div className="flex flex-wrap gap-3">
                  {timeOptions.map(opt => (
                    <button
                      key={opt}
                      onClick={() => setFormData({...formData, availableTime: opt})}
                      className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${
                        formData.availableTime === opt ? "bg-red-600 border-red-600 shadow-lg shadow-red-600/20" : "bg-white/5 border border-white/5 hover:bg-white/10"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mood */}
              <div className="space-y-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-white/40 flex items-center gap-2">
                  <Smile className="w-4 h-4" /> Current Mood
                </label>
                <div className="flex flex-wrap gap-3">
                  {moodOptions.map(opt => (
                    <button
                      key={opt}
                      onClick={() => setFormData({...formData, mood: opt})}
                      className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${
                        formData.mood === opt ? "bg-red-600 border-red-600 shadow-lg shadow-red-600/20" : "bg-white/5 border border-white/5 hover:bg-white/10"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Genre */}
              <div className="space-y-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-white/40 flex items-center gap-2">
                  <Ghost className="w-4 h-4" /> Movie Preference
                </label>
                <div className="flex flex-wrap gap-3">
                  {genreOptions.map(opt => (
                    <button
                      key={opt}
                      onClick={() => setFormData({...formData, genre: opt})}
                      className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${
                        formData.genre === opt ? "bg-red-600 border-red-600 shadow-lg shadow-red-600/20" : "bg-white/5 border border-white/5 hover:bg-white/10"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* With */}
              <div className="space-y-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-white/40 flex items-center gap-2">
                  <Users className="w-4 h-4" /> Audience Size
                </label>
                <div className="flex flex-wrap gap-3">
                  {withOptions.map(opt => (
                    <button
                      key={opt}
                      onClick={() => setFormData({...formData, watchingWith: opt})}
                      className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${
                        formData.watchingWith === opt ? "bg-red-600 border-red-600 shadow-lg shadow-red-600/20" : "bg-white/5 border border-white/5 hover:bg-white/10"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={handleGenerate}
              disabled={loading}
              className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 h-20 rounded-[24px] font-black text-xs uppercase tracking-[0.4em] flex items-center justify-center gap-4 transition-all active:scale-95 shadow-2xl shadow-red-600/30 group"
            >
              {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : (
                <>
                  <span>Create Plan</span>
                  <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </section>

          {/* Result Right */}
          <section className="min-h-[600px] flex flex-col">
            {!generatedPlan ? (
              <div className="flex-1 border-2 border-dashed border-white/5 rounded-[40px] flex flex-col items-center justify-center text-center p-12 space-y-6">
                <div className="p-8 bg-white/[0.02] rounded-full">
                  <Sparkles className="w-12 h-12 text-white/10" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-black uppercase tracking-tighter text-white/20">Waiting for Input...</h3>
                  <p className="text-white/10 text-xs font-medium max-w-xs">Configure your parameters and start the engine to generate your personalized watch plan.</p>
                </div>
              </div>
            ) : (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white/[0.02] border border-red-600/30 rounded-[40px] p-8 md:p-12 space-y-10 relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 p-8">
                   <div className="w-32 h-32 bg-red-600/10 rounded-full blur-3xl"></div>
                </div>

                <div className="space-y-4 relative z-10">
                  <div className="px-4 py-1.5 bg-red-600/10 border border-red-600/20 rounded-full inline-block">
                    <span className="text-[8px] font-black text-red-500 uppercase tracking-[0.3em]">Plan Confirmed</span>
                  </div>
                  <h2 className="text-5xl font-black italic uppercase tracking-tighter leading-none">{generatedPlan.title}</h2>
                </div>

                <div className="space-y-8 relative z-10">
                  <div className="space-y-4">
                    {generatedPlan.steps.map((step: string, i: number) => (
                      <div key={i} className="flex gap-4 group">
                        <div className="flex flex-col items-center pt-1">
                          <div className="w-6 h-6 rounded-full bg-red-600 flex items-center justify-center">
                            <span className="text-[10px] font-black">{i + 1}</span>
                          </div>
                          {i < generatedPlan.steps.length - 1 && <div className="w-px flex-1 bg-white/10 my-2"></div>}
                        </div>
                        <div className="pb-4">
                          <p className="text-white/80 font-medium leading-relaxed">{step}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="p-6 bg-white/5 rounded-3xl space-y-2">
                      <p className="text-[9px] font-black text-red-500 uppercase tracking-widest">Why it works</p>
                      <p className="text-xs text-white/60 leading-relaxed font-medium">{generatedPlan.why}</p>
                    </div>
                    <div className="p-6 bg-white/5 rounded-3xl space-y-2">
                      <p className="text-[9px] font-black text-red-500 uppercase tracking-widest">Suggested Vibe</p>
                      <p className="text-xs text-white/60 leading-relaxed font-medium">{generatedPlan.snackVibe}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-6 pt-8 border-t border-white/5">
                    <div className="flex items-center gap-3">
                       <Coffee className="w-5 h-5 text-white/20" />
                       <div className="flex flex-col">
                         <span className="text-[8px] font-black text-white/20 uppercase tracking-widest">Optimal Slot</span>
                         <span className="text-[10px] font-black text-white/60 uppercase">{generatedPlan.bestTime}</span>
                       </div>
                    </div>
                    <div className="flex items-center gap-3">
                       <Zap className="w-5 h-5 text-white/20" />
                       <div className="flex flex-col">
                         <span className="text-[8px] font-black text-white/20 uppercase tracking-widest">Alternative</span>
                         <span className="text-[10px] font-black text-white/60 uppercase">{generatedPlan.backup}</span>
                       </div>
                    </div>
                  </div>

                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="w-full h-16 bg-white text-black hover:bg-red-600 hover:text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.3em] flex items-center justify-center gap-3 transition-all active:scale-95"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>Save Watch Plan</span>
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
