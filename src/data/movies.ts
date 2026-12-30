/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Movie {
  id: string;
  title: string;
  rating: number;
  year: number;
  genre: string[];
  overview: string;
  poster: string;
  banner: string;
  media_type?: 'movie' | 'tv';
}

export const MOVIES: Movie[] = [
  {
    id: "1",
    title: "Interstellar",
    rating: 8.7,
    year: 2014,
    genre: ["Sci-Fi", "Drama", "Adventure"],
    overview: "When Earth becomes uninhabitable in the future, a farmer and ex-NASA pilot, Joseph Cooper, is tasked to pilot a spacecraft, along with a team of researchers, to find a new planet for humans.",
    poster: "https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&q=80&w=500",
    banner: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&q=80&w=1200",
  },
  {
    id: "2",
    title: "The Dark Knight",
    rating: 9.0,
    year: 2008,
    genre: ["Action", "Crime", "Drama"],
    overview: "When the menace known as the Joker wreaks havoc and chaos on the people of Gotham, Batman must accept one of the greatest psychological and physical tests of his ability to fight injustice.",
    poster: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&q=80&w=500",
    banner: "https://images.unsplash.com/photo-1509248961158-e54f6934749c?auto=format&fit=crop&q=80&w=1200",
  },
  {
    id: "3",
    title: "Inception",
    rating: 8.8,
    year: 2010,
    genre: ["Action", "Sci-Fi", "Adventure"],
    overview: "A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O.",
    poster: "https://images.unsplash.com/photo-1518709779341-56cf4535e94b?auto=format&fit=crop&q=80&w=500",
    banner: "https://images.unsplash.com/photo-1614850523296-d8c1af93d400?auto=format&fit=crop&q=80&w=1200",
  },
  {
    id: "4",
    title: "The Shawshank Redemption",
    rating: 9.3,
    year: 1994,
    genre: ["Drama"],
    overview: "Two imprisoned men bond over a number of years, finding solace and eventual redemption through acts of common decency.",
    poster: "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&q=80&w=500",
    banner: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&q=80&w=1200",
  },
  {
    id: "5",
    title: "Oppenheimer",
    rating: 8.4,
    year: 2023,
    genre: ["Biography", "Drama", "History"],
    overview: "The story of American scientist J. Robert Oppenheimer and his role in the development of the atomic bomb.",
    poster: "https://images.unsplash.com/photo-1542204172-3c1f81706f57?auto=format&fit=crop&q=80&w=500",
    banner: "https://images.unsplash.com/photo-1461360370896-922624d12aa1?auto=format&fit=crop&q=80&w=1200",
  },
  {
    id: "6",
    title: "Dune: Part Two",
    rating: 8.6,
    year: 2024,
    genre: ["Action", "Adventure", "Sci-Fi"],
    overview: "Paul Atreides unites with Chani and the Fremen while on a warpath of revenge against the conspirators who destroyed his family.",
    poster: "https://images.unsplash.com/photo-1509348603464-321000b0601a?auto=format&fit=crop&q=80&w=500",
    banner: "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&q=80&w=1200",
  }
];
