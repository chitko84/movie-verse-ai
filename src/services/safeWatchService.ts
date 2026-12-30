import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  deleteDoc, 
  doc, 
  serverTimestamp,
  orderBy,
  limit
} from "firebase/firestore";
import { db } from "../firebase/firebase";

export interface SafeWatchGuide {
  id?: string;
  movieId: string;
  movieTitle: string;
  poster: string;
  genre: string;
  year: string;
  certification: string;
  guideText: string;
  createdAt: any;
}

export const safeWatchService = {
  async saveSafeWatchGuide(userId: string, guideData: Omit<SafeWatchGuide, 'id' | 'createdAt'>) {
    const guidesRef = collection(db, "users", userId, "safeWatchGuides");
    const docRef = await addDoc(guidesRef, {
      ...guideData,
      createdAt: serverTimestamp()
    });
    return docRef.id;
  },

  async getSavedGuides(userId: string) {
    const guidesRef = collection(db, "users", userId, "safeWatchGuides");
    const q = query(guidesRef, orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as SafeWatchGuide[];
  },

  async deleteSavedGuide(userId: string, guideId: string) {
    const guideRef = doc(db, "users", userId, "safeWatchGuides", guideId);
    await deleteDoc(guideRef);
  },

  async checkIfGuideSaved(userId: string, movieId: string) {
    const guidesRef = collection(db, "users", userId, "safeWatchGuides");
    const q = query(guidesRef, where("movieId", "==", movieId), limit(1));
    const snapshot = await getDocs(q);
    return !snapshot.empty ? snapshot.docs[0].id : null;
  }
};
