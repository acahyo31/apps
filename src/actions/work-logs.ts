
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
import type { WorkLog } from '@/lib/types';

// Helper to convert Firestore Timestamps to Dates in a document
function convertTimestampsToDates(docData: any) {
    if (!docData) return docData;
    const data = { ...docData };
    for (const key in data) {
        if (data[key] instanceof Timestamp) {
            data[key] = data[key].toDate();
        }
    }
    return data;
}

// Get all work logs, optionally filtered by user ID
export async function getWorkLogs(
    { userId }: { userId?: string } = {}
): Promise<WorkLog[]> {
  try {
    let q = query(collection(db, 'workLogs'), orderBy('date', 'desc'));
    
    if (userId) {
        q = query(q, where('userId', '==', userId));
    }
    
    const querySnapshot = await getDocs(q);
    const logs: WorkLog[] = [];
    querySnapshot.forEach((doc) => {
        const data = convertTimestampsToDates(doc.data());
        logs.push({ id: doc.id, ...data } as WorkLog);
    });
    return logs;
  } catch (error) {
    console.error("Error fetching work logs:", error);
    return [];
  }
}

// Create a new work log
export async function createWorkLog(log: Omit<WorkLog, 'id'>): Promise<string> {
  const logData = {
    ...log,
    date: new Date(log.date),
  };
  const docRef = await addDoc(collection(db, 'workLogs'), logData);
  return docRef.id;
}

// Update an existing work log
export async function updateWorkLog(id: string, updates: Partial<WorkLog>): Promise<void> {
  const docRef = doc(db, 'workLogs', id);
  const updateData: { [key: string]: any } = { ...updates };
  if(updateData.date) {
    updateData.date = new Date(updateData.date);
  }
  await updateDoc(docRef, updateData);
}

// Delete a work log
export async function deleteWorkLog(id: string): Promise<void> {
  const docRef = doc(db, 'workLogs', id);
  await deleteDoc(docRef);
}
