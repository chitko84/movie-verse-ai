/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogOut, User, Menu, X } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, logout, userRole } = useAuth();

  const navItems = [
    { name: "Home", path: "/" },
    { name: "AI Guide", path: "/ai-guide" },
    { name: "My Library", path: "/library" },
    { name: "Movie Match", path: "/movie-match" },
    { name: "Daily Plan", path: "/daily-plan" },
    { name: "CineSync", path: "/cinesync" },
    { name: "Scheduler", path: "/watch-scheduler" },
    { name: "Budget Finder", path: "/budget-finder" },
    { name: "Matchmaker", path: "/matchmaker" },
    ...(userRole === "admin" ? [{ name: "Admin", path: "/admin" }] : []),
  ];

  const isActive = (path: string) => location.pathname === path;

  async function handleLogout() {
    try {
      await logout();
      navigate("/login");
    } catch (err) {
      console.error("Failed to log out", err);
    }
  }

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 bg-bg-surface/80 backdrop-blur-md border-b border-white/5 h-16 transition-all duration-300">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-8 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center font-bold text-xl text-white group-hover:bg-red-500 transition-all group-hover:scale-110 shadow-lg shadow-red-600/20">
            M
          </div>
          <span className="text-lg font-black tracking-tighter uppercase text-white hidden sm:block">
            MovieVerse <span className="text-red-600">AI</span>
          </span>
        </Link>
        
        {/* Desktop Nav */}
        <div className="hidden lg:flex items-center gap-2 ml-8">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`px-4 py-2 text-xs font-black uppercase tracking-widest transition-all rounded-lg ${
                isActive(item.path) 
                ? "text-red-500 bg-red-500/10" 
                : "text-white/40 hover:text-white hover:bg-white/5"
              }`}
            >
              {item.name}
            </Link>
          ))}
        </div>

        {/* User & Mobile */}
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-3">
            {currentUser ? (
              <div className="flex items-center gap-3">
                <Link 
                  to="/profile"
                  className="flex items-center gap-3 group px-3 py-1.5 rounded-xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.05] transition-all"
                >
                  <div className="flex flex-col items-end">
                    <span className="text-[9px] font-black text-white uppercase tracking-widest leading-none">
                      {currentUser.displayName || currentUser.email?.split('@')[0]}
                    </span>
                    <span className="text-[7px] font-bold text-red-500 uppercase tracking-widest mt-1">
                      Active
                    </span>
                  </div>
                  <User className="w-4 h-4 text-red-500" />
                </Link>
                <button 
                  onClick={handleLogout}
                  className="p-2.5 bg-white/5 hover:bg-red-600/10 rounded-xl text-white/20 hover:text-red-500 transition-all border border-white/5"
                  title="Logout"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="px-6 py-2 bg-red-600 rounded-full text-[10px] font-black tracking-widest uppercase text-white hover:bg-red-700 transition-all shadow-lg shadow-red-600/20 active:scale-95"
              >
                Login
              </Link>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="lg:hidden p-2.5 rounded-xl bg-white/5 border border-white/10 text-white/40 hover:text-white transition-all active:scale-90"
          >
            {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

    </nav>
    {/* Mobile Nav Overlay */}
    {isMenuOpen && (
      <div className="fixed inset-0 top-16 z-[60] bg-black lg:hidden animate-fade-in overflow-y-auto pb-20">
        <div className="flex flex-col p-6 gap-3">
          <div className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 mb-2 ml-4">Terminal Access</div>
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setIsMenuOpen(false)}
              className={`text-2xl font-black uppercase tracking-[0.2em] transition-all p-6 rounded-2xl border ${
                isActive(item.path) 
                ? "text-red-500 bg-red-500/10 border-red-500/20" 
                : "text-white bg-white/[0.03] border-white/10 hover:bg-white/[0.05]"
              }`}
            >
              {item.name}
            </Link>
          ))}
          
          <div className="h-px bg-white/10 my-6"></div>
          
          {currentUser ? (
            <div className="grid grid-cols-1 gap-4">
              <Link 
                to="/profile" 
                onClick={() => setIsMenuOpen(false)}
                className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between group"
              >
                <div className="flex flex-col">
                  <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40">My Account</span>
                  <span className="text-sm font-black uppercase tracking-widest text-white mt-1">Profile Settings</span>
                </div>
                <User className="w-6 h-6 text-red-500" />
              </Link>
              <button 
                onClick={() => { logout(); setIsMenuOpen(false); }}
                className="p-6 rounded-2xl bg-red-600/10 border border-red-600/20 flex items-center justify-between group"
              >
                <span className="text-sm font-black uppercase tracking-widest text-red-600">Sign Out</span>
                <LogOut className="w-6 h-6 text-red-600" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              onClick={() => setIsMenuOpen(false)}
              className="p-8 rounded-2xl bg-red-600 text-sm font-black uppercase tracking-[0.4em] text-white text-center shadow-2xl shadow-red-600/40"
            >
              Establish Connection
            </Link>
          )}
          
          <div className="mt-12 text-center">
            <p className="text-[8px] font-bold text-white/30 uppercase tracking-[0.4em]">
              MovieVerse AI v4.0
            </p>
          </div>
        </div>
      </div>
    )}
  </>
  );
}
