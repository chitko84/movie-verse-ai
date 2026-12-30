import { doc, getDoc, setDoc, deleteDoc, collection, getCountFromServer, query, serverTimestamp } from "firebase/firestore";
import { db, auth } from "../firebase/firebase";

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

export const endorsementService = {
  async endorseMovie(movieId: string, userId: string, movieTitle: string) {
    const path = `endorsements/${movieId}/users/${userId}`;
    try {
      const docRef = doc(db, "endorsements", movieId, "users", userId);
      await setDoc(docRef, {
        userId,
        movieId,
        movieTitle,
        endorsedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async removeEndorsement(movieId: string, userId: string) {
    const path = `endorsements/${movieId}/users/${userId}`;
    try {
      const docRef = doc(db, "endorsements", movieId, "users", userId);
      await deleteDoc(docRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async hasUserEndorsed(movieId: string, userId: string): Promise<boolean> {
    const path = `endorsements/${movieId}/users/${userId}`;
    try {
      const docRef = doc(db, "endorsements", movieId, "users", userId);
      const docSnap = await getDoc(docRef);
      return docSnap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
      return false;
    }
  },

  async getEndorsementCount(movieId: string): Promise<number> {
    const path = `endorsements/${movieId}/users`;
    try {
      const collRef = collection(db, "endorsements", movieId, "users");
      const q = query(collRef);
      const snapshot = await getCountFromServer(q);
      return snapshot.data().count;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return 0;
    }
  }
};
