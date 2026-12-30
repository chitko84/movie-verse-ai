/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import MovieDetails from "./pages/MovieDetails";
import Watchlist from "./pages/Watchlist";
import AIAssistant from "./pages/AIAssistant";
import Auth from "./pages/Auth";
import AdminDashboard from "./pages/AdminDashboard";
import MyProfile from "./pages/MyProfile";
import MoodQuiz from "./pages/MoodQuiz";
import WatchPlan from "./pages/WatchPlan";
import SavedWatchPlans from "./pages/SavedWatchPlans";
import SavedSafeWatchGuides from "./pages/SavedSafeWatchGuides";
import BudgetFinder from "./pages/BudgetFinder";
import WatchTogetherMatchmaker from "./pages/WatchTogetherMatchmaker";
import CineSync from "./pages/CineSync";
import CineSyncRoom from "./pages/CineSyncRoom";
import WatchScheduler from "./pages/WatchScheduler";
import CreateWatchSchedule from "./pages/CreateWatchSchedule";
import WatchScheduleDetails from "./pages/WatchScheduleDetails";
import ViewAll from "./pages/ViewAll";
import PersonDetails from "./pages/PersonDetails";
import TVDetails from "./pages/TVDetails";
import { AuthProvider } from "./contexts/AuthContext";
import { ToastProvider } from "./contexts/ToastContext";
import ProtectedRoute from "./components/ProtectedRoute";
import { useEffect } from "react";
import { testFirestoreConnection } from "./services/watchlistService";

function App() {
  useEffect(() => {
    testFirestoreConnection();
  }, []);

  return (
    <Router>
      <ToastProvider>
        <AuthProvider>
          <div className="min-h-screen bg-bg-base font-sans selection:bg-red-600 selection:text-white flex flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/movie/:id" element={<MovieDetails />} />
              <Route path="/tv/:id" element={<TVDetails />} />
              <Route path="/library"
                element={
                  <ProtectedRoute>
                    <Watchlist />
                  </ProtectedRoute>
                }
              />
              <Route path="/view-all" element={<ViewAll />} />
              <Route path="/person/:id" element={<PersonDetails />} />
              <Route path="/ai-guide" element={<AIAssistant />} />
              <Route path="/movie-match" element={<MoodQuiz />} />
              <Route path="/daily-plan" element={<WatchPlan />} />
              <Route path="/cinesync" element={<CineSync />} />
              <Route path="/cinesync/:roomId" element={<CineSyncRoom />} />
              <Route
                path="/watch-scheduler"
                element={
                  <ProtectedRoute>
                    <WatchScheduler />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/watch-scheduler/new"
                element={
                  <ProtectedRoute>
                    <CreateWatchSchedule />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/watch-scheduler/:scheduleId"
                element={
                  <ProtectedRoute>
                    <WatchScheduleDetails />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/saved-plans"
                element={
                  <ProtectedRoute>
                    <SavedWatchPlans />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/saved-guides"
                element={
                  <ProtectedRoute>
                    <SavedSafeWatchGuides />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/budget-finder"
                element={
                  <ProtectedRoute>
                    <BudgetFinder />
                  </ProtectedRoute>
                }
              />
              <Route path="/matchmaker" element={<WatchTogetherMatchmaker />} />
              <Route path="/login" element={<Auth />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route path="/profile" element={<ProtectedRoute><MyProfile /></ProtectedRoute>} />
              <Route path="*" element={<Home />} />
            </Routes>
          </main>
          
          {/* Status Bar Footer */}
          <footer className="h-12 border-t border-white/10 bg-bg-surface px-4 sm:px-8 flex items-center justify-between text-[9px] text-white/30 font-black uppercase tracking-[0.2em]">
            <div className="flex gap-6">
              <span>DATABASE: TMDB v3</span>
              <span className="hidden sm:inline">AI ENGINE: GOOGLE GEMINI 1.5</span>
            </div>

            <div className="hidden lg:flex items-center gap-2">
              <span className="text-white/20 italic">Developed by</span>
              <a 
                href="https://my.linkedin.com/in/chit-ko-ko-0b30a3299" 
                target="_blank" 
                rel="noreferrer"
                className="text-white/60 hover:text-red-600 transition-colors border-b border-white/10 hover:border-red-600 pb-0.5"
              >
                Chit Ko Ko
              </a>
            </div>
            
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]"></div>
              <span>CLOUD SYNC ENABLED</span>
            </div>
          </footer>
        </div>
      </AuthProvider>
    </ToastProvider>
  </Router>
  );
}

export default App;
