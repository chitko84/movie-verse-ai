/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Film, Mail, Lock, User, Github, Chrome, Loader2, AlertCircle } from "lucide-react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Get requested redirect path or home
  const from = location.state?.from?.pathname || "/";
  const redirectMessage = location.state?.message;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isLogin) {
        await login(email, password);
      } else {
        if (password.length < 6) {
          throw new Error("Password should be at least 6 characters long.");
        }
        await register(email, password);
      }
      navigate(from, { replace: true });
    } catch (err: any) {
      setError(err.message || "Failed to authenticate. Please check your credentials.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4 selection:bg-red-600 overflow-hidden relative">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-20 w-[500px] h-[500px] bg-red-600/10 rounded-full blur-[150px] animate-pulse"></div>
        <div className="absolute bottom-1/4 -right-20 w-[500px] h-[500px] bg-red-600/10 rounded-full blur-[150px] animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.02)_0%,transparent_70%)]"></div>
      </div>

      <div className="relative w-full max-w-[440px] animate-scale-in">
        <div className="bg-zinc-900/80 backdrop-blur-3xl border border-white/10 rounded-[40px] p-10 shadow-[0_0_100px_rgba(0,0,0,0.5)] space-y-10 relative overflow-hidden group">
          <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-red-600/50 to-transparent"></div>
          
          {/* Logo */}
          <div className="text-center space-y-4">
            <div className="relative inline-block group/logo">
              <div className="absolute -inset-4 bg-red-600 opacity-20 blur-2xl rounded-full animate-pulse"></div>
              <div className="relative inline-flex p-5 bg-red-600 rounded-[24px] shadow-2xl shadow-red-600/40 transform transition-transform group-hover/logo:rotate-12 duration-500">
                <Film className="w-10 h-10 text-white" />
              </div>
            </div>
            <div className="space-y-1">
              <h1 className="text-4xl font-black tracking-tighter uppercase italic text-white leading-none">
                Movie<span className="text-red-600">Verse</span>
              </h1>
              <div className="flex items-center justify-center gap-2">
                <span className="w-8 h-px bg-white/10"></span>
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30">
                  {isLogin ? "Sign In" : "Create Account"}
                </p>
                <span className="w-8 h-px bg-white/10"></span>
              </div>
            </div>
          </div>

          {redirectMessage && (
            <div className="bg-blue-600/10 border border-blue-500/20 p-4 rounded-2xl flex items-center gap-4 text-blue-500 animate-slide-up">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span className="text-[10px] font-black uppercase tracking-[0.1em] leading-tight">{redirectMessage}</span>
            </div>
          )}

          {error && (
            <div className="bg-red-600/10 border border-red-500/20 p-4 rounded-2xl flex items-center gap-4 text-red-500 animate-slide-up">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span className="text-[10px] font-black uppercase tracking-[0.1em] leading-tight">{error}</span>
            </div>
          )}

          {/* Form */}
          <form className="space-y-5" onSubmit={handleSubmit}>
            {!isLogin && (
              <div className="group relative">
                <div className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500 group-focus-within:text-red-500 transition-colors">
                  <User className="w-full h-full" />
                </div>
                <input
                  type="text"
                  placeholder="FULL NAME"
                  required={!isLogin}
                  className="w-full bg-white/[0.03] border border-white/5 focus:border-red-600/50 rounded-2xl py-5 pl-14 pr-6 text-white text-xs font-bold uppercase tracking-widest focus:outline-none transition-all placeholder:text-zinc-700"
                />
              </div>
            )}
            <div className="group relative">
              <div className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500 group-focus-within:text-red-500 transition-colors">
                <Mail className="w-full h-full" />
              </div>
              <input
                type="email"
                placeholder="EMAIL ADDRESS"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/[0.03] border border-white/5 focus:border-red-600/50 rounded-2xl py-5 pl-14 pr-6 text-white text-xs font-bold uppercase tracking-widest focus:outline-none transition-all placeholder:text-zinc-700"
              />
            </div>
            <div className="group relative">
              <div className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500 group-focus-within:text-red-500 transition-colors">
                <Lock className="w-full h-full" />
              </div>
              <input
                type="password"
                placeholder="PASSWORD"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/[0.03] border border-white/5 focus:border-red-600/50 rounded-2xl py-5 pl-14 pr-6 text-white text-xs font-bold uppercase tracking-widest focus:outline-none transition-all placeholder:text-zinc-700"
              />
            </div>
 
            <button 
              disabled={loading}
              className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black text-xs uppercase tracking-[0.4em] py-5 rounded-2xl transition-all shadow-2xl shadow-red-600/30 active:scale-95 flex items-center justify-center gap-3 group/btn relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000"></div>
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
              <span>{isLogin ? "SIGN IN" : "CREATE ACCOUNT"}</span>
            </button>
          </form>

          {/* Toggle */}
          <div className="space-y-6 pt-4">
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="w-full text-zinc-500 text-[10px] font-black uppercase tracking-widest hover:text-white transition-colors group"
            >
              {isLogin ? (
                <>New to the matrix? <span className="text-red-500 group-hover:underline ml-1">REGISTER CORE</span></>
              ) : (
                <>Already archived? <span className="text-red-500 group-hover:underline ml-1">ESTABLISH LINK</span></>
              )}
            </button>

            <div className="flex items-center gap-4">
              <div className="h-px flex-1 bg-white/5"></div>
              <Link to="/" className="text-[10px] text-zinc-600 hover:text-red-500 font-black uppercase tracking-[0.3em] transition-colors">
                EXIT PORTAL
              </Link>
              <div className="h-px flex-1 bg-white/5"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
