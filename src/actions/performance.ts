
'use server';

import { db } from '@/lib/firebase';
import {
  collection,
  getDocs,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  Timestamp,
  query,
  where,
  orderBy,
} from 'firebase/firestore';
import type { PerformanceReview, KpiDefinition } from '@/lib/types';
import { createActivityLog } from './logs';

// --- KPI Definitions ---

export async function getKpiDefinitions(): Promise<KpiDefinition[]> {
  try {
    const q = query(collection(db, 'kpiDefinitions'), orderBy('name'));
    const querySnapshot = await getDocs(q);
    const kpis: KpiDefinition[] = [];
    querySnapshot.forEach((doc) => {
      kpis.push({ id: doc.id, ...doc.data() } as KpiDefinition);
    });
    return kpis;
  } catch (error) {
    console.error("Error fetching KPI definitions:", error);
    return [];
  }
}

export async function createKpiDefinition(data: Omit<KpiDefinition, 'id'>): Promise<string> {
  const docRef = await addDoc(collection(db, 'kpiDefinitions'), {
      ...data,
      weight: Number(data.weight) || 0,
  });
  return docRef.id;
}

export async function updateKpiDefinition(id: string, updates: Partial<KpiDefinition>): Promise<void> {
  const docRef = doc(db, 'kpiDefinitions', id);
  const dataToUpdate: { [key: string]: any } = { ...updates };
  if(updates.weight) {
      dataToUpdate.weight = Number(updates.weight);
  }
  await updateDoc(docRef, dataToUpdate);
}

export async function deleteKpiDefinition(id: string): Promise<void> {
  const docRef = doc(db, 'kpiDefinitions', id);
  await deleteDoc(docRef);
}


// --- Performance Reviews ---

export async function submitPerformanceReview(review: Omit<PerformanceReview, 'id' | 'reviewDate'>): Promise<string> {
    const dataToSave = {
        ...review,
        reviewDate: new Date(),
    };
    const docRef = await addDoc(collection(db, 'performanceReviews'), dataToSave);

    await createActivityLog({
        userId: review.reviewerId,
        userName: review.reviewerName,
        userRole: review.reviewerRole,
        action: 'SUBMIT_REVIEW',
        description: `Submitted performance review for period ${review.period}.`,
    });

    return docRef.id;
}

export async function getReviewsForEmployee(employeeId: string, period?: string): Promise<PerformanceReview[]> {
  try {
    let conditions: any[] = [where('revieweeId', '==', employeeId)];
    if (period) {
        conditions.push(where('period', '==', period));
    }
    const q = query(collection(db, 'performanceReviews'), ...conditions);
    const querySnapshot = await getDocs(q);
    const reviews: PerformanceReview[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      reviews.push({ 
          id: doc.id,
          ...data,
          reviewDate: (data.reviewDate as Timestamp).toDate(),
       } as PerformanceReview);
    });
    return reviews;
  } catch (error) {
    console.error(`Error fetching reviews for employee ${employeeId}:`, error);
    return [];
  }
}
