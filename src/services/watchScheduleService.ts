import { 
  doc, 
  setDoc, 
  deleteDoc, 
  getDocs, 
  collection, 
  query, 
  orderBy, 
  getDoc,
  serverTimestamp,
  updateDoc
} from 'firebase/firestore';
import { db, auth } from '../firebase/firebase';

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

export interface WatchSchedule {
  id?: string;
  movieId: string;
  movieTitle: string;
  poster: string;
  backdrop: string;
  genre: string;
  rating: number;
  year: string;
  overview: string;
  source: 'tmdb' | 'custom';
  watchDate: string;
  watchTime: string;
  watchingMood: string;
  watchingWith: string;
  reminderNote: string;
  aiSuggestion?: string;
  status: 'scheduled' | 'watched' | 'cancelled';
  createdAt?: any;
  updatedAt?: any;
  feedback?: string;
}

export const watchScheduleService = {
  async createWatchSchedule(userId: string, scheduleData: Omit<WatchSchedule, 'id' | 'createdAt' | 'updatedAt'>) {
    const schedulesRef = collection(db, `users/${userId}/watchSchedules`);
    const newDocRef = doc(schedulesRef);
    const path = newDocRef.path;
    
    try {
      await setDoc(newDocRef, {
        ...scheduleData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return newDocRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async getUserWatchSchedules(userId: string) {
    const path = `users/${userId}/watchSchedules`;
    try {
      const q = query(collection(db, path), orderBy('watchDate', 'asc'), orderBy('watchTime', 'asc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as WatchSchedule));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async getWatchScheduleById(userId: string, scheduleId: string) {
    const path = `users/${userId}/watchSchedules/${scheduleId}`;
    try {
      const docRef = doc(db, path);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as WatchSchedule;
      }
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async updateWatchSchedule(userId: string, scheduleId: string, updateData: Partial<WatchSchedule>) {
    const path = `users/${userId}/watchSchedules/${scheduleId}`;
    try {
      const docRef = doc(db, path);
      await updateDoc(docRef, {
        ...updateData,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteWatchSchedule(userId: string, scheduleId: string) {
    const path = `users/${userId}/watchSchedules/${scheduleId}`;
    try {
      await deleteDoc(doc(db, path));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async markScheduleAsWatched(userId: string, scheduleId: string, feedback?: string) {
    return this.updateWatchSchedule(userId, scheduleId, { 
      status: 'watched',
      feedback: feedback || ''
    });
  },

  generateCalendarReminder(schedule: WatchSchedule) {
    const title = `Movie Night: ${schedule.movieTitle}`;
    const description = `Reminder to watch ${schedule.movieTitle} on MovieVerse AI. Note: ${schedule.reminderNote || 'No note'}`;
    const text = `MovieVerse AI Reminder: Watch ${schedule.movieTitle} on ${schedule.watchDate} at ${schedule.watchTime}.`;
    
    return {
      text,
      title,
      description
    };
  }
};
