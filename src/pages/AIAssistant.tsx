/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from "react";
import { Sparkles, Send, Bot, User, Trash2, HelpCircle, Loader2, Info, AlertTriangle } from "lucide-react";
import { geminiService } from "../services/geminiService";
import { tmdbService } from "../services/tmdbService";
import { getUserWatchlist } from "../services/watchlistService";
import { useAuth } from "../contexts/AuthContext";

interface Message {
  id: string;
  role: "assistant" | "user";
  content: string;
}

export default function AIAssistant() {
  const { currentUser } = useAuth();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "assistant",
      content: "Hello! I'm your MovieVerse AI Assistant. I have full access to our movie database. Ask me for recommendations based on your mood, specific genres, or even complex criteria like 'Mind-bending sci-fi with a noir atmosphere'!",
    }
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const [trending, setTrending] = useState<string[]>([]);
  const [watchlist, setWatchlist] = useState<string[]>([]);

  const promptChips = [
    "High-energy action for a weekend vibe",
    "Family-friendly movies for movie night",
    "Study-break movie suggestions",
    "Mind-bending sci-fi like Interstellar",
    "Hidden gem horror movies from the 80s",
  ];

  useEffect(() => {
    async function fetchContext() {
      try {
        const trendingMovies = await tmdbService.getTrendingMovies();
        setTrending(trendingMovies.slice(0, 10).map(m => m.title));
        
        if (currentUser) {
          const savedMovies = await getUserWatchlist(currentUser.uid);
          setWatchlist(savedMovies.map(m => m.title));
        }
      } catch (err) {
        console.error("Failed to fetch cinematic context:", err);
      }
    }
    fetchContext();
  }, [currentUser]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = async (text: string) => {
    if (!text.trim() || isTyping) return;
    
    setError(null);
    const userMessage: Message = { id: Date.now().toString(), role: "user", content: text };
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsTyping(true);
    
    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      const response = await geminiService.chat(text, history, { trending, watchlist });
      
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: response || "I'm sorry, I encountered an error processing your request."
      };
      setMessages(prev => [...prev, aiMessage]);
    } catch (err: any) {
      console.error(err);
      let errorMessage = "System connection lost. Please verify your connection and try again.";
      
      if (err.message === "GEMINI_API_KEY_MISSING") {
        errorMessage = "Authentication failed: Gemini API Key is missing from the system configuration.";
      } else if (err.message.includes("quota")) {
        errorMessage = "Transmission bandwidth exceeded. Please wait for the system to recharge.";
      }
      
      setError(errorMessage);
      setMessages(prev => [...prev, {
        id: (Date.now() + 2).toString(),
        role: "assistant",
        content: "ERROR: Connection interrupted."
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-base text-white pt-24 pb-12 flex flex-col">
      <div className="max-w-4xl mx-auto px-4 w-full flex-1 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-red-600 rounded-2xl shadow-lg shadow-red-600/20 rotate-3 transition-transform hover:rotate-0">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tighter uppercase italic">AI Guide</h1>
              <div className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                <span className="text-[9px] font-black text-white/20 uppercase tracking-[0.2em]">System Status: Operational</span>
              </div>
            </div>
          </div>
          <button 
            onClick={() => {
              setMessages([messages[0]]);
              setError(null);
            }}
            className="p-3 bg-white/5 hover:bg-red-600/10 rounded-xl text-white/20 hover:text-red-500 transition-all border border-white/5 flex items-center gap-2 group"
            title="Clear Buffer"
          >
            <Trash2 className="w-4 h-4" />
            <span className="text-[8px] font-black uppercase tracking-widest hidden group-hover:block">Clear Chat</span>
          </button>
        </div>

        {/* Error Alert Box */}
        {error && (
          <div className="mb-6 p-4 bg-red-600/20 border border-red-600/50 rounded-2xl flex items-start gap-4 animate-in fade-in slide-in-from-top-4 duration-300">
             <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
             <div className="space-y-1">
                <p className="text-xs font-black uppercase tracking-widest text-red-500">System Alert</p>
                <p className="text-sm text-white/80">{error}</p>
             </div>
          </div>
        )}

        {/* Chat Area */}
        <div className="flex-1 bg-white/[0.02] rounded-[40px] border border-white/5 p-6 md:p-8 overflow-y-auto mb-6 min-h-[450px] relative scrollbar-hide no-scrollbar flex flex-col gap-6" ref={scrollRef}>
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div className={`flex gap-4 max-w-[85%] md:max-w-[80%] ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border transition-all ${
                  msg.role === "user" 
                    ? "bg-white/5 border-white/10 text-white shadow-xl" 
                    : "bg-red-600 border-red-500 text-white shadow-lg shadow-red-600/20"
                }`}>
                  {msg.role === "user" ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                </div>
                <div className={`p-5 rounded-3xl text-sm leading-relaxed ${
                  msg.role === "user" 
                    ? "bg-red-600 text-white font-bold rounded-tr-none shadow-xl shadow-red-600/10" 
                    : "bg-[#1A1A1A] text-white/90 border border-white/10 rounded-tl-none prose prose-invert prose-sm"
                }`}>
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="flex justify-start">
              <div className="flex gap-4 items-center">
                <div className="w-10 h-10 rounded-2xl bg-red-600 flex items-center justify-center animate-pulse">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div className="bg-[#1A1A1A] p-4 rounded-3xl border border-white/10 flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-red-600 rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 bg-red-600 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                  <div className="w-1.5 h-1.5 bg-red-600 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Quick Prompts */}
        {!isTyping && (
          <div className="mb-6 flex flex-wrap gap-2">
            {promptChips.map((chip) => (
              <button
                key={chip}
                onClick={() => handleSend(chip)}
                className="px-5 py-2.5 bg-white/[0.03] border border-white/10 hover:border-red-600 rounded-2xl text-[10px] font-black uppercase tracking-widest text-white/40 hover:text-white transition-all flex items-center space-x-2"
              >
                <HelpCircle className="w-3.5 h-3.5 text-red-500" />
                <span>{chip}</span>
              </button>
            ))}
          </div>
        )}

        {/* Input Area */}
        <div className="relative group">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend(input)}
            disabled={isTyping}
            placeholder={isTyping ? "AI is thinking..." : "Ask me anything about movies..."}
            className="w-full bg-[#1A1A1A] border border-white/10 focus:border-red-600 rounded-[30px] py-6 pl-8 pr-20 text-white focus:outline-none transition-all shadow-2xl disabled:opacity-50 placeholder:text-white/10 placeholder:uppercase placeholder:font-black placeholder:text-[10px] placeholder:tracking-[0.2em]"
          />
          <button 
            onClick={() => handleSend(input)}
            disabled={isTyping || !input.trim()}
            className="absolute right-4 top-1/2 -translate-y-1/2 bg-red-600 hover:bg-red-700 disabled:bg-white/5 p-3.5 rounded-2xl transition-all shadow-lg shadow-red-600/20 active:scale-95"
          >
            {isTyping ? <Loader2 className="w-5 h-5 text-white/20 animate-spin" /> : <Send className="w-5 h-5 text-white" />}
          </button>
        </div>

        <div className="mt-8 flex flex-col items-center gap-4">
           <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                 <Info className="w-3 h-3 text-red-500" />
                 <span className="text-[8px] font-black text-white/20 uppercase tracking-widest">Full Library Search Enabled</span>
              </div>
              <div className="flex items-center gap-2">
                 <Sparkles className="w-3 h-3 text-red-500" />
                 <span className="text-[8px] font-black text-white/20 uppercase tracking-widest">AI Recommendation Engine Optimized</span>
              </div>
           </div>
           
           <div className="flex items-center gap-2 bg-white/5 px-4 py-1.5 rounded-full border border-white/10">
              <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]"></div>
              <span className="text-[9px] font-black uppercase tracking-widest text-white/40">Powered by Gemini AI Engine</span>
           </div>
        </div>
      </div>
    </div>
  );
}
