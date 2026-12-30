/**
 * Utility to handle content sharing via Web Share API or Clipboard fallback
 */
export async function transmitMovie(movie: { title: string; overview: string }) {
  const shareData = {
    title: movie.title,
    text: movie.overview,
    url: window.location.href,
  };

  try {
    if (navigator.share) {
      await navigator.share(shareData);
      return { success: true, method: "share" };
    } else {
      await navigator.clipboard.writeText(window.location.href);
      return { success: true, method: "clipboard" };
    }
  } catch (error) {
    if (error instanceof Error && error.name !== "AbortError") {
      console.error("Transmission failed:", error);
      throw error;
    }
    return { success: false, method: "none" };
  }
}
