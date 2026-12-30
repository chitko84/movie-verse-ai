import { doc, getDoc, collection, getDocs, addDoc, updateDoc, deleteDoc, serverTimestamp, query, where, orderBy } from "firebase/firestore";
import { db, auth } from "../firebase/firebase";
import { Movie } from "../data/movies";

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface CustomMovie extends Movie {
  firestoreId?: string;
  trailerUrl?: string;
  createdBy: string;
  createdAt: any;
  updatedAt: any;
}

export const customMovieService = {
  async getCustomMovies(): Promise<CustomMovie[]> {
    const path = "customMovies";
    try {
      const collRef = collection(db, "customMovies");
      const snapshot = await getDocs(collRef);
      const movies = snapshot.docs.map(doc => ({ 
        ...doc.data(),
        id: doc.id, 
        firestoreId: doc.id
      } as CustomMovie));
      
      // Manual sort by createdAt descending
      return movies.sort((a, b) => {
        const timeA = a.createdAt?.seconds || 0;
        const timeB = b.createdAt?.seconds || 0;
        return timeB - timeA;
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async getCustomMovie(id: string): Promise<CustomMovie | null> {
    const path = `customMovies/${id}`;
    try {
      const docRef = doc(db, "customMovies", id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { ...docSnap.data(), id: docSnap.id, firestoreId: docSnap.id } as CustomMovie;
      }
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
      return null;
    }
  },

  async addCustomMovie(movie: Omit<CustomMovie, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>, userId: string) {
    const path = "customMovies";
    try {
      const collRef = collection(db, "customMovies");
      await addDoc(collRef, {
        ...movie,
        createdBy: userId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async updateCustomMovie(movieId: string, data: Partial<Omit<CustomMovie, 'id' | 'createdAt' | 'createdBy'>>) {
    const path = `customMovies/${movieId}`;
    try {
      const docRef = doc(db, "customMovies", movieId);
      await updateDoc(docRef, {
        ...data,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteCustomMovie(movieId: string) {
    const path = `customMovies/${movieId}`;
    try {
      const docRef = doc(db, "customMovies", movieId);
      await deleteDoc(docRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async getCustomMovieStats(userId: string) {
    const path = "customMovies";
    try {
      const movies = await this.getCustomMovies();
      const userMovies = movies.filter(m => m.createdBy === userId);
      const avgRating = movies.length > 0 
        ? movies.reduce((acc, m) => acc + m.rating, 0) / movies.length 
        : 0;

      return {
        total: movies.length,
        userTotal: userMovies.length,
        avgRating: Number(avgRating.toFixed(1)),
        latest: movies[0] || null
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      throw error;
    }
  }
};
