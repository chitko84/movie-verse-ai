import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  deleteDoc, 
  doc, 
  serverTimestamp,
  orderBy
} from "firebase/firestore";
import { db } from "../firebase/firebase";

export interface BudgetPlanData {
  id?: string;
  movieId: string;
  movieTitle: string;
  poster: string;
  genre: string;
  year: string;
  totalBudget: string;
  currency: string;
  groupSize: string;
  watchingStyle: string;
  mood: string;
  snackPreference: string;
  planText: string;
  createdAt?: any;
}

export const budgetPlanService = {
  async saveBudgetPlan(userId: string, planData: Omit<BudgetPlanData, 'id' | 'createdAt'>) {
    const plansRef = collection(db, "users", userId, "budgetPlans");
    const docRef = await addDoc(plansRef, {
      ...planData,
      createdAt: serverTimestamp()
    });
    return docRef.id;
  },

  async getUserBudgetPlans(userId: string) {
    const plansRef = collection(db, "users", userId, "budgetPlans");
    const q = query(plansRef, orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as BudgetPlanData[];
  },

  async deleteBudgetPlan(userId: string, planId: string) {
    const planRef = doc(db, "users", userId, "budgetPlans", planId);
    await deleteDoc(planRef);
  }
};
