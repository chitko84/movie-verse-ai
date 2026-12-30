/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TMDBMovie } from "./tmdbService";

export interface SmartRecommendation {
  id: number;
  title: string;
  poster: string;
  rating: number;
  year: number;
  reason: string;
}

function trendingFallback(trendingMovies: TMDBMovie[]): SmartRecommendation[] {
  return trendingMovies.slice(0, 6).map((movie) => ({
    id: movie.id,
    title: movie.title,
    poster: movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : "",
    rating: movie.vote_average,
    year: parseInt(movie.release_date?.slice(0, 4) || "0"),
    reason: "Trending Pick",
  }));
}

export const smartRecommendationService = {
  async getSmartRecommendations(
    _currentUser: any,
    profile: any,
    watchlist: any[],
    trendingMovies: TMDBMovie[]
  ) {
    if (!trendingMovies || trendingMovies.length === 0) {
      return [];
    }

    try {
      const watchlistTitles = watchlist.map((m) => m.title).slice(0, 10);
      const favoriteGenres = profile?.favoriteGenres || [];

      const response = await fetch("/api/gemini/smart-recommendations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          favoriteGenres,
          watchlistTitles,
          trendingMovies: trendingMovies.map((m) => ({ id: m.id, title: m.title })),
        }),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        if (response.status === 429 || body?.code === "QUOTA_EXCEEDED") {
          console.warn("Smart Recommendation: Gemini quota exceeded. Using trending fallback.");
        } else if (body?.code === "GEMINI_API_KEY_MISSING") {
          console.warn("Smart Recommendation: Server Gemini API key not configured. Using trending fallback.");
        } else {
          console.error("Smart Recommendation Error:", body?.error || response.statusText);
        }
        return trendingFallback(trendingMovies);
      }

      const body = await response.json();
      const parsedRecommendations = Array.isArray(body?.data) ? body.data : [];

      const smartPicks: SmartRecommendation[] = [];

      for (const item of parsedRecommendations) {
        const movie = trendingMovies.find((m) => m.id === item.id);
        if (movie && !smartPicks.some((p) => p.id === movie.id)) {
          smartPicks.push({
            id: movie.id,
            title: movie.title,
            poster: movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : "",
            rating: movie.vote_average,
            year: parseInt(movie.release_date?.slice(0, 4) || "0"),
            reason: item.reason,
          });
        }
      }

      if (smartPicks.length < 6) {
        const remaining = 6 - smartPicks.length;
        const usedIds = smartPicks.map((p) => p.id);
        const fillers = trendingMovies
          .filter((m) => !usedIds.includes(m.id))
          .slice(0, remaining)
          .map((m) => ({
            id: m.id,
            title: m.title,
            poster: m.poster_path ? `https://image.tmdb.org/t/p/w500${m.poster_path}` : "",
            rating: m.vote_average,
            year: parseInt(m.release_date?.slice(0, 4) || "0"),
            reason: "Popular Choice",
          }));
        smartPicks.push(...fillers);
      }

      return smartPicks;
    } catch (error) {
      console.error("Smart Recommendation Error:", error);
      return trendingFallback(trendingMovies);
    }
  },
};
