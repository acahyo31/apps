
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
import { createActivityLog } from './logs';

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
    const logsRef = collection(db, 'workLogs');
    let q;

    if (userId) {
      q = query(logsRef, where('userId', '==', userId));
    } else {
      q = query(logsRef);
    }
    
    const querySnapshot = await getDocs(q);
    const logs: WorkLog[] = [];
    querySnapshot.forEach((doc) => {
        const data = convertTimestampsToDates(doc.data());
        logs.push({ id: doc.id, ...data } as WorkLog);
    });

    // Sort logs by date in descending order in the application code
    return logs.sort((a, b) => new Date(b.date as string).getTime() - new Date(a.date as string).getTime());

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

  await createActivityLog({
    userId: log.userId,
    userName: log.userName,
    userRole: log.userRole,
    action: 'CREATE_WORK_LOG',
    description: `Created new work log: "${log.title}".`,
  });

  return docRef.id;
}

// Update an existing work log
export async function updateWorkLog(id: string, updates: Partial<WorkLog>, actor: { id: string; name: string; role: string }): Promise<void> {
  const docRef = doc(db, 'workLogs', id);
  const updateData: { [key: string]: any } = { ...updates };
  if(updateData.date) {
    updateData.date = new Date(updateData.date);
  }
  await updateDoc(docRef, updateData);

  await createActivityLog({
    userId: actor.id,
    userName: actor.name,
    userRole: actor.role,
    action: 'UPDATE_WORK_LOG',
    description: `Updated work log (ID: ${id}).`,
  });
}

// Delete a work log
export async function deleteWorkLog(id: string, actor: { id: string; name: string; role: string }): Promise<void> {
  const docRef = doc(db, 'workLogs', id);
  await deleteDoc(docRef);

  await createActivityLog({
    userId: actor.id,
    userName: actor.name,
    userRole: actor.role,
    action: 'DELETE_WORK_LOG',
    description: `Deleted work log (ID: ${id}).`,
  });
}
