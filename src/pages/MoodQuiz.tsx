/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Plus, Check, Info, Share2, Sparkles, Loader2, Play, ChevronRight, ChevronLeft,
  Smile, Frown, ShieldAlert, Heart, Flame, Ghost, Zap, Coffee,
  History, Calendar, RotateCcw, Infinity, Tv, Clapperboard
} from "lucide-react";
import { geminiService } from "../services/geminiService";
import { useToast } from "../contexts/ToastContext";
import { useAuth } from "../contexts/AuthContext";
import { addToWatchlist, isMovieInWatchlist } from "../services/watchlistService";
import { Movie } from "../data/movies";
import { useNavigate } from "react-router-dom";
import { sanitizeMovieId } from "../utils/movieUtils";
import { transmitMovie } from "../utils/shareUtils";
import { tmdbService } from "../services/tmdbService";

const questions = [
  {
    id: "mood",
    question: "What's the vibe today?",
    options: [
      { label: "Happy", icon: Smile },
      { label: "Sad", icon: Frown },
      { label: "Stressed", icon: ShieldAlert },
      { label: "Bored", icon: Coffee },
      { label: "Romantic", icon: Heart },
      { label: "Motivated", icon: Flame },
      { label: "Scared", icon: Ghost },
      { label: "Nostalgic", icon: Zap },
    ]
  },
  {
    id: "time",
    question: "How much time do you have?",
    options: [
      { label: "Under 90 minutes" },
      { label: "Around 2 hours" },
      { label: "Long movie is okay" },
      { label: "Series/long watch is okay" },
    ]
  },
  {
    id: "with",
    question: "Who are you watching with?",
    options: [
      { label: "Alone" },
      { label: "Friends" },
      { label: "Family" },
      { label: "Partner" },
      { label: "Kids" },
    ]
  },
  {
    id: "genre",
    question: "What type of movie do you want?",
    options: [
      { label: "Action" },
      { label: "Comedy" },
      { label: "Romance" },
      { label: "Horror" },
      { label: "Sci-fi" },
      { label: "Animation" },
      { label: "Drama" },
      { label: "Thriller" },
    ]
  },
  {
    id: "era",
    question: "Which era are you looking for?",
    options: [
      { label: "Modern (2020+)", icon: Sparkles },
      { label: "2010s", icon: Tv },
      { label: "2000s", icon: Clapperboard },
      { label: "90s / Classics", icon: History },
      { label: "80s Hits", icon: RotateCcw },
      { label: "Any year is fine", icon: Infinity },
    ]
  },
  {
    id: "deep",
    question: "Do you want something light or serious?",
    options: [
      { label: "Light and easy" },
      { label: "Balanced" },
      { label: "Serious and deep" },
    ]
  }
];

interface Recommendation {
  title: string;
  genre: string;
  why: string;
  bestTime: string;
  score: number;
  reason: string;
}

export default function MoodQuiz() {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState<Recommendation[] | null>(null);
  const { showToast } = useToast();
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const handleOptionSelect = (option: string) => {
    const questionId = questions[currentStep].id;
    setAnswers({ ...answers, [questionId]: option });
  };

  const handleNext = () => {
    if (currentStep < questions.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      generateRecommendations();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const generateRecommendations = async () => {
    setLoading(true);
    try {
      const data = await geminiService.getQuizRecommendations(answers);
      setRecommendations(data);
    } catch (error: any) {
      console.error(error);
      if (error.message === "GEMINI_API_KEY_MISSING") {
        showToast("Gemini API key is missing. Please check Settings > Secrets.", "error");
      } else {
        showToast("Failed to match movies. Please try again.", "error");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTransmit = async (rec: Recommendation) => {
    try {
      const result = await transmitMovie({ title: rec.title, overview: rec.reason });
      if (result.success) {
        showToast(result.method === "share" ? "Shared successfully!" : "Link copied to clipboard!", "success");
      }
    } catch (error) {
       showToast("Failed to share.", "error");
    }
  };

  const handleViewDetails = async (title: string) => {
    try {
      const id = await tmdbService.findMovieIdByTitle(title);
      if (id) {
        navigate(`/movie/${id}`);
      } else {
        showToast("Movie details not found in database.", "info");
      }
    } catch (error) {
      showToast("Error searching for movie.", "error");
    }
  };

  const handleAddToWatchlist = async (rec: Recommendation) => {
    if (!currentUser) {
      showToast("Login required to save movies.", "info");
      navigate("/login");
      return;
    }

    try {
      const movieId = sanitizeMovieId(rec.title);
      const inWatchlist = await isMovieInWatchlist(currentUser.uid, movieId);
      if (inWatchlist) {
        showToast("This movie is already in your library.", "info");
        return;
      }

      // We'll try to find a real ID first if possible for better data
      const realId = await tmdbService.findMovieIdByTitle(rec.title);

      const movieToSave: Movie = {
        id: realId ? String(realId) : movieId,
        title: rec.title,
        poster: "", 
        banner: "",
        rating: rec.score / 10,
        year: new Date().getFullYear(),
        genre: rec.genre.split(","),
        overview: rec.reason
      };

      await addToWatchlist(currentUser.uid, movieToSave);
      showToast("Added to library!", "success");
    } catch (error) {
      showToast("Failed to save movie.", "error");
    }
  };

  return (
    <div className="min-h-screen bg-bg-base text-white pt-32 pb-20 px-4 sm:px-8">
      <div className="max-w-4xl mx-auto">
        
        {/* Header */}
        <div className="text-center space-y-4 mb-16">
          <div className="flex items-center justify-center gap-3 text-red-500">
             <div className="w-12 h-px bg-red-600"></div>
             <Sparkles className="w-6 h-6 animate-pulse" />
             <span className="text-[10px] font-black uppercase tracking-[0.5em]">Personal Movie Matcher</span>
             <div className="w-12 h-px bg-red-600"></div>
          </div>
          <h1 className="text-6xl md:text-8xl font-black italic uppercase tracking-tighter leading-[0.8]">
            Movie <span className="text-red-600">Match</span>
          </h1>
        </div>

        {!recommendations ? (
          <div className="bg-white/[0.02] border border-white/10 rounded-[40px] p-8 md:p-16 relative overflow-hidden">
            {/* Progress Bar */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-white/5">
              <motion.div 
                className="h-full bg-red-600"
                initial={{ width: 0 }}
                animate={{ width: `${((currentStep + 1) / questions.length) * 100}%` }}
              />
            </div>

            <div className="space-y-12">
              <div className="space-y-4">
                <p className="text-red-500 font-black text-xs uppercase tracking-[0.3em]">Step {currentStep + 1} of {questions.length}</p>
                <h2 className="text-3xl md:text-5xl font-black italic uppercase tracking-tighter leading-none">
                  {questions[currentStep].question}
                </h2>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {questions[currentStep].options.map((opt) => {
                  const Icon = opt.icon;
                  const isSelected = answers[questions[currentStep].id] === opt.label;
                  return (
                    <button
                      key={opt.label}
                      onClick={() => handleOptionSelect(opt.label)}
                      className={`p-6 rounded-3xl border transition-all flex flex-col items-center gap-4 group ${
                        isSelected 
                          ? "bg-red-600 border-red-500 shadow-xl shadow-red-600/20" 
                          : "bg-white/5 border-white/5 hover:border-white/20 hover:bg-white/[0.08]"
                      }`}
                    >
                      {Icon ? (
                        <Icon className={`w-8 h-8 ${isSelected ? "text-white" : "text-white/40 group-hover:text-red-500"}`} />
                      ) : (
                        <div className={`w-8 h-8 flex items-center justify-center ${isSelected ? "text-white" : "text-white/20"}`}>
                          <div className="w-2 h-2 rounded-full bg-current" />
                        </div>
                      )}
                      <span className={`text-[10px] font-black uppercase tracking-widest text-center ${isSelected ? "text-white" : "text-white/60"}`}>
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-8 border-t border-white/5">
                <button
                  onClick={handleBack}
                  disabled={currentStep === 0}
                  className="flex items-center gap-2 text-white/40 hover:text-white transition-colors disabled:opacity-0"
                >
                  <ChevronLeft className="w-5 h-5" />
                  <span className="text-[10px] font-black uppercase tracking-widest">Back</span>
                </button>
                <button
                  onClick={handleNext}
                  disabled={!answers[questions[currentStep].id] || loading}
                  className="bg-red-600 hover:bg-red-700 text-white px-10 py-4 rounded-2xl font-black text-xs uppercase tracking-[0.3em] flex items-center gap-3 transition-all active:scale-95 shadow-xl shadow-red-600/20 disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                    <>
                      <span>{currentStep === questions.length - 1 ? "Get My Match" : "Next Step"}</span>
                      <ChevronRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-12 animate-slide-up">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-black italic uppercase tracking-tighter">Your Movie Matches</h2>
              <button 
                onClick={() => { setRecommendations(null); setCurrentStep(0); setAnswers({}); }}
                className="text-red-500 hover:text-red-400 text-[10px] font-black uppercase tracking-widest"
              >
                Retake Quiz
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {recommendations.map((rec, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-white/[0.02] border border-white/10 rounded-[32px] p-8 space-y-6 hover:bg-white/[0.04] transition-all relative overflow-hidden group"
                >
                  <div className="absolute top-0 right-0 p-6">
                    <div className="bg-red-600/10 border border-red-600/20 px-3 py-1 rounded-lg">
                      <span className="text-[10px] font-black text-red-500">{rec.score}% MATCH</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[8px] font-black text-white/30 uppercase tracking-[0.3em]">{rec.genre}</p>
                    <h3 className="text-3xl font-black italic uppercase tracking-tighter leading-none group-hover:text-red-500 transition-colors">
                      {rec.title}
                    </h3>
                  </div>

                  <div className="space-y-4">
                    <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                      <p className="text-[10px] font-black text-red-500 uppercase tracking-widest mb-1 italic">Why it matches:</p>
                      <p className="text-white/60 text-sm leading-relaxed">{rec.why}</p>
                    </div>
                    <div className="flex items-center gap-2 text-white/40">
                      <Coffee className="w-4 h-4" />
                      <span className="text-[9px] font-black uppercase tracking-widest">Best Time: {rec.bestTime}</span>
                    </div>
                  </div>

                  <p className="text-xs text-white/40 italic font-medium">"{rec.reason}"</p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-white/5">
                    <button 
                      onClick={() => handleAddToWatchlist(rec)}
                      className="flex items-center justify-center gap-2 py-3 bg-red-600/10 border border-red-600/20 rounded-xl hover:bg-red-600 transition-all group/btn"
                    >
                      <Plus className="w-4 h-4 text-red-500 group-hover/btn:text-white" />
                      <span className="text-[9px] font-black uppercase tracking-widest group-hover/btn:text-white">Save</span>
                    </button>
                    <button 
                      onClick={() => handleViewDetails(rec.title)}
                      className="flex items-center justify-center gap-2 py-3 bg-white/5 border border-white/5 rounded-xl hover:bg-white/10 transition-all font-black text-[9px] uppercase tracking-widest"
                    >
                      <Info className="w-4 h-4 text-white/40" />
                      Details
                    </button>
                    <button 
                      onClick={() => handleTransmit(rec)}
                      className="flex items-center justify-center gap-2 py-3 bg-white/5 border border-white/5 rounded-xl hover:bg-white/10 transition-all font-black text-[9px] uppercase tracking-widest"
                    >
                      <Share2 className="w-4 h-4 text-white/40" />
                      Share
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
