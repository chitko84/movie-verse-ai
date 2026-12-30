import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  deleteDoc, 
  doc, 
  serverTimestamp,
  orderBy,
  where
} from "firebase/firestore";
import { db, auth } from "../firebase/firebase";

export interface MatchResultData {
  id?: string;
  viewers: any[];
  movieSource: string;
  bestMatchTitle: string;
  compatibilityScore: string;
  resultText: string;
  createdAt?: any;
}

enum OperationType {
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
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const matchmakerService = {
  async saveMatchResult(userId: string, resultData: Omit<MatchResultData, 'id' | 'createdAt'>) {
    const path = `users/${userId}/matchResults`;
    try {
      const resultsRef = collection(db, "users", userId, "matchResults");
      const docRef = await addDoc(resultsRef, {
        ...resultData,
        createdAt: serverTimestamp()
      });
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async getUserMatchResults(userId: string) {
    const path = `users/${userId}/matchResults`;
    try {
      const resultsRef = collection(db, "users", userId, "matchResults");
      const q = query(resultsRef, orderBy("createdAt", "desc"));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as MatchResultData[];
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async deleteMatchResult(userId: string, resultId: string) {
    const path = `users/${userId}/matchResults/${resultId}`;
    try {
      const resultRef = doc(db, "users", userId, "matchResults", resultId);
      await deleteDoc(resultRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
};
