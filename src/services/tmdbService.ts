/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const BASE_URL = 'https://api.themoviedb.org/3';
const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w500';
const BACKDROP_BASE_URL = 'https://image.tmdb.org/t/p/original';

export const TMDB_CONFIG = {
  IMAGE_BASE_URL,
  BACKDROP_BASE_URL,
};

// Types for TMDB responses
export interface TMDBMovie {
  id: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  vote_count?: number;
  popularity?: number;
  release_date: string;
  genre_ids: number[];
  overview: string;
  tagline?: string;
  runtime?: number;
  genres?: { id: number; name: string }[];
  revenue?: number;
  budget?: number;
  original_language?: string;
  media_type?: 'movie';
}

export interface TMDBTVShow {
  id: number;
  name: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  vote_count?: number;
  popularity?: number;
  first_air_date: string;
  genre_ids: number[];
  overview: string;
  tagline?: string;
  number_of_episodes?: number;
  number_of_seasons?: number;
  genres?: { id: number; name: string }[];
  original_language?: string;
  media_type?: 'tv';
}

export interface TMDBPerson {
  id: number;
  name: string;
  profile_path: string | null;
  media_type: 'person';
  known_for_department: string;
  popularity: number;
}

export type TMDBMultiSearchResult = 
  | (TMDBMovie & { media_type: 'movie' }) 
  | (TMDBTVShow & { media_type: 'tv' }) 
  | (TMDBPerson & { media_type: 'person' });

async function fetchFromTMDB(endpoint: string, params: Record<string, string | number> = {}) {
  if (!API_KEY || API_KEY === "" || API_KEY.includes("YOUR_TMDB_API_KEY")) {
    console.error("TMDB API Key is missing or not configured in environment variables.");
    throw new Error("TMDB_KEY_MISSING");
  }

  const queryParams = new URLSearchParams({
    api_key: API_KEY,
    language: 'en-US',
    ...Object.entries(params).reduce((acc, [key, value]) => ({ ...acc, [key]: String(value) }), {}),
  });

  const response = await fetch(`${BASE_URL}${endpoint}?${queryParams}`);
  if (!response.ok) {
    throw new Error(`TMDB API error: ${response.statusText}`);
  }
  return response.json();
}

/**
 * For production, these requests should be moved to a backend proxy or Firebase Functions
 * to keep the API key completely hidden from the client bundle.
 */

export const tmdbService = {
  async getPopularMovies(page = 1) {
    const data = await fetchFromTMDB('/movie/popular', { page });
    return data.results as TMDBMovie[];
  },

  async getTrendingMovies(page = 1) {
    const data = await fetchFromTMDB('/trending/movie/day', { page });
    return data.results as TMDBMovie[];
  },

  async searchMovies(query: string, page = 1) {
    const data = await fetchFromTMDB('/search/movie', { query, page });
    return data.results as TMDBMovie[];
  },

  async multiSearch(query: string, page = 1) {
    const data = await fetchFromTMDB('/search/multi', { query, page });
    return data.results as TMDBMultiSearchResult[];
  },

  async getMovieDetails(movieId: string | number) {
    return await fetchFromTMDB(`/movie/${movieId}`) as TMDBMovie;
  },

  async getMovieVideos(movieId: string | number) {
    const data = await fetchFromTMDB(`/movie/${movieId}/videos`);
    return data.results;
  },

  async getMovieCredits(movieId: string | number) {
    const data = await fetchFromTMDB(`/movie/${movieId}/credits`);
    return data.cast;
  },

  async getMovieReleaseDates(movieId: string | number) {
    const data = await fetchFromTMDB(`/movie/${movieId}/release_dates`);
    return data.results;
  },

  async getGenres() {
    const data = await fetchFromTMDB('/genre/movie/list');
    return data.genres as { id: number; name: string }[];
  },

  async discoverMoviesByGenre(genreId: number, page = 1) {
    const data = await fetchFromTMDB('/discover/movie', { with_genres: genreId, page, sort_by: 'popularity.desc' });
    return data.results as TMDBMovie[];
  },

  async discoverMoviesByDecade(year: number, page = 1) {
    const startYear = year;
    const endYear = year + 9;
    const data = await fetchFromTMDB('/discover/movie', {
      'primary_release_date.gte': `${startYear}-01-01`,
      'primary_release_date.lte': `${endYear}-12-31`,
      sort_by: 'popularity.desc',
      page
    });
    return data.results as TMDBMovie[];
  },

  async getHighestGrossingByDecade(year: number, page = 1) {
    const startYear = year;
    const endYear = year + 9;
    const data = await fetchFromTMDB('/discover/movie', {
      'primary_release_date.gte': `${startYear}-01-01`,
      'primary_release_date.lte': `${endYear}-12-31`,
      sort_by: 'revenue.desc',
      page
    });
    return data.results as TMDBMovie[];
  },

  async getPersonDetails(id: string | number) {
    const data = await fetchFromTMDB(`/person/${id}`);
    return data;
  },

  async getPersonMovieCredits(id: string | number) {
    const data = await fetchFromTMDB(`/person/${id}/movie_credits`);
    return data.cast as TMDBMovie[];
  },

  async getPersonTVCredits(id: string | number) {
    const data = await fetchFromTMDB(`/person/${id}/tv_credits`);
    return data.cast as TMDBTVShow[];
  },

  async getPopularTVShows(page = 1) {
    const data = await fetchFromTMDB('/tv/popular', { page });
    return data.results as TMDBTVShow[];
  },

  async getTrendingTVShows(page = 1) {
    const data = await fetchFromTMDB('/trending/tv/day', { page });
    return data.results as TMDBTVShow[];
  },

  async getTVShowDetails(tvId: string | number) {
    return await fetchFromTMDB(`/tv/${tvId}`) as TMDBTVShow;
  },

  async getTVShowVideos(tvId: string | number) {
    const data = await fetchFromTMDB(`/tv/${tvId}/videos`);
    return data.results;
  },

  async getTVShowCredits(tvId: string | number) {
    const data = await fetchFromTMDB(`/tv/${tvId}/credits`);
    return data.cast;
  },

  async getTVShowReleaseDates(tvId: string | number) {
    const data = await fetchFromTMDB(`/tv/${tvId}/content_ratings`);
    return data.results;
  },

  async findMovieIdByTitle(title: string): Promise<number | null> {
    try {
      const data = await fetchFromTMDB('/search/movie', { query: title });
      const results = data.results as TMDBMovie[];
      if (results && results.length > 0) {
        return results[0].id;
      }
      return null;
    } catch (error) {
      console.error("Search failed:", error);
      return null;
    }
  }
};
