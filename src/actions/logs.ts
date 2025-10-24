
'use server';

import { db } from '@/lib/firebase';
import { collection, addDoc, query, orderBy, getDocs, Timestamp } from 'firebase/firestore';
import type { ActivityLog } from '@/lib/types';

// Helper to convert Firestore Timestamps
function convertTimestampsToDates(data: any): any {
    if (!data) return data;
    const newData = { ...data };
    for (const key in newData) {
        if (newData[key] instanceof Timestamp) {
            newData[key] = newData[key].toDate();
        }
    }
    return newData;
}


// Create a new activity log
export async function createActivityLog(logData: Omit<ActivityLog, 'id' | 'timestamp'>): Promise<void> {
  try {
    const dataToSave = {
        ...logData,
        timestamp: new Date(),
    };
    // Ensure location is either a GeoPoint-like object or removed
    if(dataToSave.location && (typeof dataToSave.location.latitude !== 'number' || typeof dataToSave.location.longitude !== 'number')) {
        delete dataToSave.location;
    }

    await addDoc(collection(db, 'activityLogs'), dataToSave);
  } catch (error) {
    console.error("Error creating activity log:", error);
    // Fail silently so as not to interrupt the user's action
  }
}

// Get all activity logs
export async function getActivityLogs(): Promise<ActivityLog[]> {
  try {
    const q = query(collection(db, 'activityLogs'), orderBy('timestamp', 'desc'));
    const querySnapshot = await getDocs(q);
    const logs: ActivityLog[] = [];
    querySnapshot.forEach((doc) => {
        const data = convertTimestampsToDates(doc.data());
        logs.push({ id: doc.id, ...data } as ActivityLog);
    });
    return logs;
  } catch (error) {
    console.error("Error fetching activity logs:", error);
    return [];
  }
}
