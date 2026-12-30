import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  serverTimestamp, 
  deleteDoc, 
  onSnapshot,
  updateDoc,
  type Unsubscribe 
} from "firebase/firestore";
import { db } from "../firebase/firebase";

export interface CineSyncRoom {
  id?: string;
  title: string;
  creatorId: string;
  creatorEmail: string;
  groupMood: string;
  availableTime: string;
  preferredLanguage?: string;
  preferredGenres: string[];
  finalMovieId?: string;
  finalMovieTitle?: string;
  status: "open" | "finalized";
  createdAt: any;
  updatedAt: any;
}

export interface CineSyncMovie {
  id: string;
  title: string;
  poster: string;
  backdrop?: string;
  rating?: number;
  year?: number;
  genre?: string;
  overview?: string;
  source: "tmdb" | "custom";
  addedBy: string;
  addedAt: any;
  voteCount?: number;
}

export interface CineSyncVote {
  userId: string;
  userEmail: string;
  movieId: string;
  movieTitle: string;
  voteType: "upvote";
  votedAt: any;
}

export const cineSyncService = {
  async createCineSyncRoom(userId: string, userEmail: string, roomData: Partial<CineSyncRoom>) {
    const roomsRef = collection(db, "cinesyncRooms");
    const newRoomRef = doc(roomsRef);
    const roomId = newRoomRef.id;

    const room: CineSyncRoom = {
      title: roomData.title || "Movie Night",
      creatorId: userId,
      creatorEmail: userEmail,
      groupMood: roomData.groupMood || "Chill",
      availableTime: roomData.availableTime || "Around 2 hours",
      preferredLanguage: roomData.preferredLanguage || "Any",
      preferredGenres: roomData.preferredGenres || [],
      status: "open",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(newRoomRef, room);
    return roomId;
  },

  async getUserCineSyncRooms(userId: string) {
    const q = query(collection(db, "cinesyncRooms"), where("creatorId", "==", userId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CineSyncRoom));
  },

  async getCineSyncRoom(roomId: string) {
    const docRef = doc(db, "cinesyncRooms", roomId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as CineSyncRoom;
    }
    return null;
  },

  subscribeToRoom(roomId: string, callback: (room: CineSyncRoom) => void): Unsubscribe {
    return onSnapshot(doc(db, "cinesyncRooms", roomId), (doc) => {
      if (doc.exists()) {
        callback({ id: doc.id, ...doc.data() } as CineSyncRoom);
      }
    });
  },

  async addMovieToRoom(roomId: string, movie: Partial<CineSyncMovie>, userId: string) {
    const moviesRef = collection(db, "cinesyncRooms", roomId, "movies");
    const docId = String(movie.id);
    const movieRef = doc(moviesRef, docId);

    const movieOption: CineSyncMovie = {
      id: docId,
      title: movie.title || "Unknown",
      poster: movie.poster || "",
      backdrop: movie.backdrop || "",
      rating: movie.rating || 0,
      year: movie.year || 0,
      genre: movie.genre || "",
      overview: movie.overview || "",
      source: movie.source || "tmdb",
      addedBy: userId,
      addedAt: serverTimestamp(),
    };

    await setDoc(movieRef, movieOption);
  },

  async removeMovieFromRoom(roomId: string, movieId: string) {
    const movieRef = doc(db, "cinesyncRooms", roomId, "movies", movieId);
    await deleteDoc(movieRef);
  },

  subscribeToRoomMovies(roomId: string, callback: (movies: CineSyncMovie[]) => void): Unsubscribe {
    return onSnapshot(collection(db, "cinesyncRooms", roomId, "movies"), (snapshot) => {
      callback(snapshot.docs.map(doc => doc.data() as CineSyncMovie));
    });
  },

  async toggleVote(roomId: string, movieId: string, movieTitle: string, user: { uid: string, email: string }) {
    const voteId = `${user.uid}_${movieId}`;
    const voteRef = doc(db, "cinesyncRooms", roomId, "votes", voteId);
    const voteSnap = await getDoc(voteRef);

    if (voteSnap.exists()) {
      await deleteDoc(voteRef);
      return false; // Removed
    } else {
      const vote: CineSyncVote = {
        userId: user.uid,
        userEmail: user.email,
        movieId,
        movieTitle,
        voteType: "upvote",
        votedAt: serverTimestamp(),
      };
      await setDoc(voteRef, vote);
      return true; // Added
    }
  },

  subscribeToVotes(roomId: string, callback: (votes: CineSyncVote[]) => void): Unsubscribe {
    return onSnapshot(collection(db, "cinesyncRooms", roomId, "votes"), (snapshot) => {
      callback(snapshot.docs.map(doc => doc.data() as CineSyncVote));
    });
  },

  async finalizeRoomMovie(roomId: string, movie: { id: string, title: string }) {
    const roomRef = doc(db, "cinesyncRooms", roomId);
    await updateDoc(roomRef, {
      finalMovieId: movie.id,
      finalMovieTitle: movie.title,
      status: "finalized",
      updatedAt: serverTimestamp(),
    });
  },

  async joinCineSyncRoom(roomId: string, user: { uid: string, email: string }) {
    const participantRef = doc(db, "cinesyncRooms", roomId, "participants", user.uid);
    await setDoc(participantRef, {
      userId: user.uid,
      email: user.email,
      joinedAt: serverTimestamp(),
    }, { merge: true });
  },

  async createRoomFromMatchResult(userId: string, userEmail: string, matchTitle: string, groupMood: string, genres: string[]) {
    const roomId = await this.createCineSyncRoom(userId, userEmail, {
      title: `WatchTogether: ${matchTitle}`,
      groupMood: groupMood,
      preferredGenres: genres,
    });
    return roomId;
  }
};
