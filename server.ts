/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { GoogleGenAI } from "@google/genai";

const MODEL_NAME = "gemini-3-flash-preview";
const QUOTA_ERROR_MSG =
  "AI rate limit exceeded. Please wait a moment before trying again as we process other neural requests.";

function getApiKey(): string {
  return process.env.GEMINI_API_KEY?.trim() || "";
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = getApiKey();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function isQuotaError(error: unknown): boolean {
  const status = (error as { status?: number })?.status;
  const message = error instanceof Error ? error.message : String(error ?? "");
  let serialized = "";
  try {
    serialized = JSON.stringify(error ?? "").toLowerCase();
  } catch {
    serialized = "";
  }
  const lowerMsg = message.toLowerCase();
  return (
    status === 429 ||
    lowerMsg.includes("429") ||
    lowerMsg.includes("quota") ||
    lowerMsg.includes("resource_exhausted") ||
    serialized.includes("429") ||
    serialized.includes("quota") ||
    serialized.includes("resource_exhausted")
  );
}

function sendGeminiError(res: Response, error: unknown, context: string, fallbackMessage: string) {
  if (isQuotaError(error)) {
    console.warn(`Gemini API: Quota exceeded in ${context}`);
    res.status(429).json({ error: QUOTA_ERROR_MSG, code: "QUOTA_EXCEEDED" });
    return;
  }
  console.error(`Gemini API Error in ${context}:`, error instanceof Error ? error.message : String(error));
  res.status(500).json({ error: fallbackMessage, code: "GEMINI_ERROR" });
}

function requireAi(res: Response): GoogleGenAI | null {
  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: "Gemini API key is not configured on the server.",
      code: "GEMINI_API_KEY_MISSING",
    });
    return null;
  }
  return ai;
}

function asString(value: unknown, maxLength = 2000, fallback = ""): string {
  if (typeof value !== "string") return fallback;
  return value.trim().slice(0, maxLength);
}

function asStringArray(value: unknown, maxItems = 50, maxItemLength = 200): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim().slice(0, maxItemLength))
    .filter(Boolean)
    .slice(0, maxItems);
}

function parseJsonResponse(text: string | undefined): unknown {
  const raw = (text ?? "").trim();
  if (!raw) {
    throw new Error("Empty response from Gemini API.");
  }
  const fenced = raw.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return JSON.parse(fenced ? fenced[1] : raw);
}

function formatGenres(movie: Record<string, unknown>): string {
  if (Array.isArray(movie.genre)) {
    return asStringArray(movie.genre, 15, 50).join(", ");
  }
  if (typeof movie.genre === "string") {
    return asString(movie.genre, 200);
  }
  if (Array.isArray(movie.genres)) {
    return movie.genres
      .slice(0, 15)
      .map((g) => {
        if (typeof g === "string") return g.trim();
        if (g && typeof g === "object" && typeof (g as { name?: unknown }).name === "string") {
          return ((g as { name: string }).name).trim();
        }
        return "";
      })
      .filter(Boolean)
      .join(", ");
  }
  return "";
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "1mb" }));

  const api = express.Router();

  // 1. Movie Recommendation
  api.post("/movie-recommendation", async (req: Request, res: Response) => {
    const ai = requireAi(res);
    if (!ai) return;

    const body = isPlainObject(req.body) ? req.body : {};
    const userMessage = asString(body.userMessage, 4000);
    if (!userMessage) {
      res.status(400).json({ error: "userMessage is required." });
      return;
    }
    const movieContext = isPlainObject(body.movieContext) ? body.movieContext : {};
    const trending = asStringArray(movieContext.trending, 30, 120);
    const watchlist = asStringArray(movieContext.watchlist, 30, 120);

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: userMessage,
        config: {
          systemInstruction: `You are the MovieVerse AI Assistant, a cinematic expert with deep matrix-level knowledge of all films.
          
          CONTEXT:
          - Trending/Popular right now: ${trending.join(", ")}
          - User's current watchlist: ${watchlist.join(", ")}
          
          GUIDELINES:
          1. Recommend REAL movies only. Do not invent fake titles.
          2. If user Message is vague, ask ONE follow-up question.
          3. If user is logged in (watchlist provided), avoid recommending movies already in their watchlist unless they specifically ask for similar ones.
          4. Stay focused on movies and entertainment.
          5. Use simple, friendly, but cinematic language.
          6. No spoilers unless specifically requested.
          7. Be helpful for various age groups, moods, and specific Malaysian cultural contexts if relevant.
          
          RESPONSE FORMAT (MANDATORY):
          Recommended Movies:
          1. [Movie Title]
             Genre: [Genres]
             Why it fits: [Brief explanation]
             Mood match: [Percentage or mood description]
             Where to start: [Short hook or entry point]

          2. [Movie Title]
             Genre: [Genres]
             Why it fits: [Brief explanation]
             Mood match: [Percentage or mood description]
             Where to start: [Short hook or entry point]

          Extra Tip:
          [Short friendly advice or cinematic fact]`,
          tools: [{ googleSearch: {} }],
        },
      });

      res.json({ text: response.text ?? "" });
    } catch (error) {
      sendGeminiError(res, error, "getMovieRecommendation", "Failed to get response from AI Assistant.");
    }
  });

  // 2. Multi-turn Chat
  api.post("/chat", async (req: Request, res: Response) => {
    const ai = requireAi(res);
    if (!ai) return;

    const body = isPlainObject(req.body) ? req.body : {};
    const message = asString(body.message, 4000);
    if (!message) {
      res.status(400).json({ error: "message is required." });
      return;
    }

    const rawHistory = Array.isArray(body.history) ? body.history.slice(-30) : [];
    const formattedHistory = rawHistory
      .filter((msg): msg is Record<string, unknown> => isPlainObject(msg) && typeof msg.content === "string")
      .map((msg) => ({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: asString(msg.content, 4000) }],
      }));

    const movieContext = isPlainObject(body.movieContext) ? body.movieContext : {};
    const trending = asStringArray(movieContext.trending, 30, 120);
    const watchlist = asStringArray(movieContext.watchlist, 30, 120);

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: [
          ...formattedHistory,
          { role: "user", parts: [{ text: message }] },
        ],
        config: {
          systemInstruction: `You are the MovieVerse AI Assistant. 
          Expert cinematic archive searcher.
          Context of current trends: ${trending.join(", ")}
          User's saved archives (watchlist): ${watchlist.join(", ")}
          
          Respond in a clean structured format for recommendations.
          Always be professional and cinematic.`,
          tools: [{ googleSearch: {} }],
        },
      });

      res.json({ text: response.text ?? "" });
    } catch (error) {
      sendGeminiError(res, error, "chat", "Failed to get response from AI Assistant.");
    }
  });

  // 3. Mood Quiz Recommendations
  api.post("/quiz-recommendations", async (req: Request, res: Response) => {
    const ai = requireAi(res);
    if (!ai) return;

    const body = isPlainObject(req.body) ? req.body : {};
    const answers = isPlainObject(body.answers) ? body.answers : {};

    try {
      const prompt = `
        User Mood Quiz Answers:
        - Mood: ${asString(answers.mood, 200)}
        - Available Time: ${asString(answers.time, 200)}
        - Watching with: ${asString(answers.with, 200)}
        - Preferred Genre: ${asString(answers.genre, 200)}
        - Preferred Era/Year: ${asString(answers.era, 200)}
        - Depth: ${asString(answers.deep, 200)}
        
        Recommended 3 to 5 real movies based on these answers. 
        Return ONLY as a JSON array of objects. Do not include markdown formatting.
        
        FORMAT:
        [
          {
            "title": "Movie Title",
            "genre": "Genre list",
            "why": "Why it matches this specific mood and situation",
            "bestTime": "Evening, Weekend, Afternoon, etc",
            "score": 95,
            "reason": "Short no-spoiler teaser"
          }
        ]
      `;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      const data = parseJsonResponse(response.text);
      res.json({ data });
    } catch (error) {
      sendGeminiError(res, error, "getQuizRecommendations", "Failed to match movies. Please try again.");
    }
  });

  // 4. Watch Plan Generator
  api.post("/watch-plan", async (req: Request, res: Response) => {
    const ai = requireAi(res);
    if (!ai) return;

    const body = isPlainObject(req.body) ? req.body : {};
    const formData = isPlainObject(body.formData) ? body.formData : {};

    try {
      const prompt = `
        Create a personalized cinematic watch plan based on these parameters:
        - Time: ${asString(formData.availableTime, 200)}
        - Mood: ${asString(formData.mood, 200)}
        - Genre: ${asString(formData.genre, 200)}
        - Watching with: ${asString(formData.watchingWith, 200)}
        
        Generate a creative watch plan.
        Return ONLY as a JSON object. Do not include markdown formatting.
        
        FORMAT:
        {
          "title": "Short creative title for the plan",
          "steps": ["Step 1 description", "Step 2 description", ...],
          "why": "Brief explanation of why this fits",
          "snackVibe": "Suggested snack or setting for this watch",
          "bestTime": "Suggested time of day",
          "backup": "A backup movie title just in case",
          "note": "Short no-spoiler note"
        }
      `;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      const data = parseJsonResponse(response.text);
      res.json({ data });
    } catch (error) {
      sendGeminiError(res, error, "generateWatchPlan", "Failed to generate watch plan.");
    }
  });

  // 5. CineSync Group Pick
  api.post("/group-pick", async (req: Request, res: Response) => {
    const ai = requireAi(res);
    if (!ai) return;

    const body = isPlainObject(req.body) ? req.body : {};
    const room = isPlainObject(body.room) ? body.room : {};
    const rawMovies = Array.isArray(body.movies) ? body.movies.slice(0, 40) : [];
    const rawVotes = Array.isArray(body.votes) ? body.votes.slice(0, 500) : [];

    if (rawMovies.length === 0) {
      res.status(400).json({ error: "movies array must not be empty." });
      return;
    }

    const movieVotes = rawMovies
      .filter((m): m is Record<string, unknown> => isPlainObject(m))
      .map((m) => {
        const movieId = String(m.id ?? "");
        const count = rawVotes.filter(
          (v) => isPlainObject(v) && String(v.movieId ?? "") === movieId
        ).length;
        return {
          title: asString(m.title, 200),
          genre: formatGenres(m),
          rating: typeof m.rating === "number" ? m.rating : undefined,
          year: typeof m.year === "number" || typeof m.year === "string" ? String(m.year).slice(0, 10) : undefined,
          overview: asString(m.overview, 600),
          voteCount: count,
        };
      });

    try {
      const prompt = `
        You are an AI movie night decision assistant.
        Your job is to choose the best movie for a group based on their shared mood, available time, preferred genres, movie options, and votes.

        Do not invent fake movies.
        Only choose from the provided movie options.
        Avoid spoilers.
        Keep the explanation friendly, short, and useful.

        Room details:
        - Group mood: ${asString(room.groupMood, 200)}
        - Available time: ${asString(room.availableTime, 200)}
        - Preferred genres: ${asStringArray(room.preferredGenres, 20, 50).join(", ")}
        - Preferred language: ${asString(room.preferredLanguage, 100, "Any")}

        Movie options (ranked by popularity):
        ${JSON.stringify(movieVotes, null, 2)}

        Return your answer as a JSON object with this structure:
        {
          "winner": "Movie Title",
          "winnerId": "The ID of the movie if possible, or null",
          "why": "Brief explanation of why this fits",
          "moodMatch": "90% (string format)",
          "timeFit": "Excellent/Good/Fair",
          "genreFit": "High/Medium/Low",
          "voteConsideration": "How the votes influenced this pick",
          "backupPick": "A second best choice",
          "friendlyNote": "A short note to the group"
        }
      `;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      const data = parseJsonResponse(response.text);
      res.json({ data });
    } catch (error) {
      sendGeminiError(res, error, "askGeminiForGroupPick", "AI was unable to decide.");
    }
  });

  // 6. Best Watch Time Suggestion
  api.post("/watch-time-suggestion", async (req: Request, res: Response) => {
    const ai = requireAi(res);
    if (!ai) return;

    const body = isPlainObject(req.body) ? req.body : {};
    const movie = isPlainObject(body.movie) ? body.movie : {};
    const scheduleInputs = isPlainObject(body.scheduleInputs) ? body.scheduleInputs : {};

    try {
      const prompt = `
        You are an AI movie planning assistant.
        Your job is to suggest the best watching time and vibe for a user based on their selected movie, genre, mood, watching partner, and available schedule.

        Do not include spoilers.
        Keep the response short, friendly, and useful.

        Movie:
        - Title: ${asString(movie.title, 200)}
        - Genre: ${formatGenres(movie)}
        - Overview: ${asString(movie.overview, 1000)}
        - Rating: ${String(movie.rating ?? "").slice(0, 20)}
        - Year: ${String(movie.year ?? "").slice(0, 10)}

        User plan:
        - Selected date: ${asString(scheduleInputs.date, 50)}
        - Selected time: ${asString(scheduleInputs.time, 50)}
        - Mood: ${asString(scheduleInputs.mood, 100)}
        - Watching with: ${asString(scheduleInputs.with, 100)}
        - Reminder note: ${asString(scheduleInputs.note, 500)}

        Return your answer in this exact structure:

        Best Watch Suggestion:
        Recommended Time: [Your suggestion based on movie length and mood]
        Why this fits: [Brief explanation]
        Snack/Vibe: [Snack and environment suggestion]
        Preparation Tip: [Brief tip]
        Short Note: [Friendly sign-off]
      `;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
      });

      res.json({ text: response.text ?? "" });
    } catch (error) {
      sendGeminiError(res, error, "getBestWatchTimeSuggestion", "Failed to get AI watch suggestion.");
    }
  });

  // 7. SafeWatch Guide
  api.post("/safe-watch-guide", async (req: Request, res: Response) => {
    const ai = requireAi(res);
    if (!ai) return;

    const body = isPlainObject(req.body) ? req.body : {};
    const movie = isPlainObject(body.movie) ? body.movie : {};
    const certification = asString(body.certification, 50);

    const releaseYear =
      movie.year ??
      (typeof movie.release_date === "string" ? movie.release_date.split("-")[0] : undefined) ??
      (typeof movie.first_air_date === "string" ? movie.first_air_date.split("-")[0] : undefined) ??
      "Unknown";

    const title = asString(movie.title, 200) || asString(movie.name, 200);

    try {
      const prompt = `
        You are a spoiler-free movie suitability assistant.
        Your job is to create a SafeWatch Guide for a movie based on the provided title, genre, overview, rating, year, and available details.

        Important rules:
        - Do not include spoilers.
        - Do not reveal plot twists.
        - Keep the guide simple and useful.
        - If official age rating is not provided, say the guide is an estimate.
        - Focus on family suitability, kids suitability, violence, scary scenes, mature content, emotional intensity, best audience, and spoiler-free warnings.

        Movie details:
        Title: ${title}
        Year: ${String(releaseYear).slice(0, 10)}
        Genre: ${formatGenres(movie)}
        Rating: ${String(movie.rating ?? movie.vote_average ?? "").slice(0, 20)}
        Overview: ${asString(movie.overview, 1500)}
        Runtime: ${movie.runtime ? `${String(movie.runtime).slice(0, 10)} mins` : "Unknown"}
        TMDB certification if available: ${certification || "Not provided"}

        Return your answer exactly in this structure:

        SafeWatch Guide:
        Family Suitability: [Suitable / Maybe / Not recommended]
        Kids Suitability: [e.g., Good for 13+ / Better for adults / Family-friendly]
        Violence Level: [Low / Medium / High]
        Scary or Intense Scenes: [Low / Medium / High]
        Romance or Mature Content: [Low / Medium / High]
        Emotional Intensity: [Light / Moderate / Heavy]
        Best Audience: [e.g., Sci-fi fans, families with teenagers, action lovers, casual viewers]
        Who Should Be Careful: [e.g., Younger children, viewers sensitive to violence, viewers avoiding sad themes]
        Spoiler-Free Warning: [A short warning without revealing plot details]
        Final Recommendation: [A short recommendation in simple friendly language]
      `;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
      });

      res.json({ text: response.text ?? "" });
    } catch (error) {
      sendGeminiError(res, error, "getSafeWatchGuide", "Failed to generate SafeWatch Guide.");
    }
  });

  // 8. Movie Budget Plan
  api.post("/budget-plan", async (req: Request, res: Response) => {
    const ai = requireAi(res);
    if (!ai) return;

    const body = isPlainObject(req.body) ? req.body : {};
    const movie = isPlainObject(body.movie) ? body.movie : {};
    const inputs = isPlainObject(body.inputs) ? body.inputs : {};

    const movieTitle = asString(movie.title, 200);
    const releaseYear =
      movie.year ??
      (typeof movie.release_date === "string" ? movie.release_date.split("-")[0] : "") ??
      "";
    const totalBudget = String(inputs.totalBudget ?? "").slice(0, 50);
    const currency = asString(inputs.currency, 20);
    const groupSize = String(inputs.groupSize ?? "").slice(0, 20);

    try {
      const prompt = `
        You are an AI movie budget planning assistant.
        Your job is to help users choose the best way to watch a movie based on their budget, group size, mood, and snack preference.

        Do not invent exact cinema ticket prices unless the user provides them.
        Use reasonable estimated costs only.
        Clearly say the costs are estimates.
        Keep the answer practical, friendly, and concise.

        Movie:
        - Title: ${movieTitle}
        - Genre: ${formatGenres(movie)}
        - Year: ${String(releaseYear).slice(0, 10)}
        - Overview: ${asString(movie.overview, 1000)}

        User budget:
        - Total budget: ${totalBudget}
        - Currency: ${currency}
        - Number of people: ${groupSize}
        - Preferred watching style: ${asString(inputs.watchingStyle, 100)}
        - Mood: ${asString(inputs.mood, 100)}
        - Snack preference: ${asString(inputs.snackPreference, 200)}

        Return your answer exactly in this structure:

        Movie Budget Plan:
        Selected Movie: ${movieTitle}
        Budget Summary: ${totalBudget} ${currency}
        Group Size: ${groupSize}

        Option 1: Cheapest Watch Plan
        Estimated Cost: [Value]
        Cost Per Person: [Value]
        What to Do: [Brief description]
        Snack Plan: [Brief description]
        Why This Works: [Brief explanation]

        Option 2: Best Value Watch Plan
        Estimated Cost: [Value]
        Cost Per Person: [Value]
        What to Do: [Brief description]
        Snack Plan: [Brief description]
        Why This Works: [Brief explanation]

        Option 3: Premium Watch Plan
        Estimated Cost: [Value]
        Cost Per Person: [Value]
        What to Do: [Brief description]
        Snack Plan: [Brief description]
        Why This Works: [Brief explanation]

        Final Recommendation: [Brief text]
        Money-Saving Tip: [Brief text]
        Best For: [Brief text]
      `;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
      });

      res.json({ text: response.text ?? "" });
    } catch (error) {
      sendGeminiError(res, error, "generateMovieBudgetPlan", "Failed to generate Budget Plan.");
    }
  });

  // 9. WatchTogether Matchmaker
  api.post("/watch-together-match", async (req: Request, res: Response) => {
    const ai = requireAi(res);
    if (!ai) return;

    const body = isPlainObject(req.body) ? req.body : {};
    const viewers = Array.isArray(body.viewers) ? body.viewers.slice(0, 12) : [];
    const rawOptions = Array.isArray(body.movieOptions) ? body.movieOptions.slice(0, 30) : [];

    if (viewers.length < 2) {
      res.status(400).json({ error: "Please add at least 2 viewers to find a group match." });
      return;
    }
    if (rawOptions.length === 0) {
      res.status(400).json({ error: "No movie options provided." });
      return;
    }

    const sanitizedViewers = viewers
      .filter((v): v is Record<string, unknown> => isPlainObject(v))
      .map((v) => ({
        name: asString(v.name, 80),
        favoriteGenres: asStringArray(v.favoriteGenres, 20, 50),
        mood: asString(v.mood, 80),
        dislikes: asStringArray(v.dislikes, 20, 80),
        ageGroup: asString(v.ageGroup, 80),
        length: asString(v.length, 80),
        comfort: asString(v.comfort, 100),
      }));

    const sanitizedMovies = rawOptions
      .filter((m): m is Record<string, unknown> => isPlainObject(m))
      .map((m) => ({
        title: asString(m.title, 200),
        genre: formatGenres(m),
        rating: m.vote_average ?? m.rating,
        year:
          (typeof m.release_date === "string" ? m.release_date.split("-")[0] : undefined) ??
          (typeof m.year === "string" || typeof m.year === "number" ? String(m.year).slice(0, 10) : undefined),
        overview: asString(m.overview, 600),
      }));

    try {
      const prompt = `
        You are an AI group movie matchmaker.
        Your job is to find the best movie for a group of viewers based on their preferences, moods, disliked genres, age groups, and comfort levels.

        Important rules:
        - Only choose from the provided movie options.
        - Do not invent fake movie titles.
        - Avoid spoilers.
        - Consider everyone’s preferences fairly.
        - If a movie may not fit one viewer, mention the concern politely.
        - Give a compatibility score from 0 to 100.
        - Keep the answer practical, friendly, and concise.

        Viewer preferences:
        ${JSON.stringify(sanitizedViewers, null, 2)}

        Available movie options:
        ${JSON.stringify(sanitizedMovies, null, 2)}

        Return your answer exactly in this structure:

        WatchTogether Match Result:

        Best Match:
        Movie Title: [Movie Title]
        Compatibility Score: [Score]%
        Why Everyone May Like It: [Explanation]
        Best Viewer Fit: [Viewer Name(s)]
        Possible Concern: [Concern or 'None']
        Final Recommendation: [Brief text]

        Other Good Options:
        1. Movie Title: [Movie Title]
           Compatibility Score: [Score]%
           Why it works: [Explanation]
           Best for: [Viewer Name(s)]
           Concern: [Concern or 'None']

        2. Movie Title: [Movie Title]
           Compatibility Score: [Score]%
           Why it works: [Explanation]
           Best for: [Viewer Name(s)]
           Concern: [Concern or 'None']

        Group Summary:
        Shared Mood: [Mood]
        Common Genre Match: [Genres]
        What to Avoid: [Dislikes/Concerns]
        Best Watching Situation: [Brief description]
      `;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
      });

      res.json({ text: response.text ?? "" });
    } catch (error) {
      sendGeminiError(res, error, "generateWatchTogetherMatch", "Failed to generate Group Match.");
    }
  });

  // 10. Smart Recommendations
  api.post("/smart-recommendations", async (req: Request, res: Response) => {
    const ai = requireAi(res);
    if (!ai) return;

    const body = isPlainObject(req.body) ? req.body : {};
    const favoriteGenres = asStringArray(body.favoriteGenres, 20, 50);
    const watchlistTitles = asStringArray(body.watchlistTitles, 15, 120);
    const rawTrending = Array.isArray(body.trendingMovies) ? body.trendingMovies.slice(0, 30) : [];

    const trendingList = rawTrending
      .filter((m): m is Record<string, unknown> => isPlainObject(m))
      .map((m) => ({
        id: Number(m.id),
        title: asString(m.title, 200),
      }))
      .filter((m) => Number.isFinite(m.id) && m.title);

    if (trendingList.length === 0) {
      res.status(400).json({ error: "trendingMovies must not be empty." });
      return;
    }

    try {
      const context = `
        User Profile:
        - Favorite Genres: ${favoriteGenres.join(", ")}
        - Watchlist: ${watchlistTitles.join(", ")}
        
        Available Trending Movies:
        ${trendingList.map((m) => `- ${m.title} (ID: ${m.id})`).join("\n")}
      `;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Based on the user profile and available trending movies, pick 6 movies and provide a short smart reason (max 5 words) for each.
        
        CONTEXT:
        ${context}
        
        OUTPUT FORMAT (JSON):
        [
          {"id": 123, "reason": "Because you like Sci-Fi"},
          ...
        ]`,
        config: {
          responseMimeType: "application/json",
        },
      });

      const data = parseJsonResponse(response.text);
      res.json({ data });
    } catch (error) {
      sendGeminiError(res, error, "smartRecommendations", "Failed to generate smart recommendations.");
    }
  });

  app.use("/api/gemini", api);

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
