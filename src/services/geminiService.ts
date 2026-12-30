/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

async function postGemini<T>(endpoint: string, payload: unknown): Promise<T> {
  const response = await fetch(`/api/gemini/${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (body?.code === "GEMINI_API_KEY_MISSING") {
      throw new Error("GEMINI_API_KEY_MISSING");
    }
    throw new Error(body?.error || "Failed to communicate with AI server.");
  }

  return body as T;
}

export const geminiService = {
  async getMovieRecommendation(
    userMessage: string,
    movieContext: { trending: string[]; watchlist: string[] }
  ) {
    const result = await postGemini<{ text: string }>("movie-recommendation", {
      userMessage,
      movieContext,
    });
    return result.text;
  },

  async chat(
    message: string,
    history: { role: string; content: string }[],
    movieContext: { trending: string[]; watchlist: string[] }
  ) {
    const result = await postGemini<{ text: string }>("chat", {
      message,
      history,
      movieContext,
    });
    return result.text;
  },

  async getQuizRecommendations(answers: Record<string, string>) {
    const result = await postGemini<{ data: any }>("quiz-recommendations", {
      answers,
    });
    return result.data;
  },

  async generateWatchPlan(formData: {
    availableTime: string;
    mood: string;
    genre: string;
    watchingWith: string;
  }) {
    const result = await postGemini<{ data: any }>("watch-plan", {
      formData,
    });
    return result.data;
  },

  async askGeminiForGroupPick(room: any, movies: any[], votes: any[]) {
    const result = await postGemini<{ data: any }>("group-pick", {
      room,
      movies,
      votes,
    });
    return result.data;
  },

  async getBestWatchTimeSuggestion(
    movie: any,
    scheduleInputs: {
      date: string;
      time: string;
      mood: string;
      with: string;
      note: string;
    }
  ) {
    const result = await postGemini<{ text: string }>("watch-time-suggestion", {
      movie,
      scheduleInputs,
    });
    return result.text;
  },

  async getSafeWatchGuide(movie: any, certification?: string) {
    const result = await postGemini<{ text: string }>("safe-watch-guide", {
      movie,
      certification,
    });
    return result.text;
  },

  async generateMovieBudgetPlan(movie: any, inputs: any) {
    const result = await postGemini<{ text: string }>("budget-plan", {
      movie,
      inputs,
    });
    return result.text;
  },

  async generateWatchTogetherMatch(viewers: any[], movieOptions: any[]) {
    const result = await postGemini<{ text: string }>("watch-together-match", {
      viewers,
      movieOptions,
    });
    return result.text;
  },
};
