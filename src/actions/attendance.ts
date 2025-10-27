
'use server';

import { db } from '@/lib/firebase';
import { collection, getDocs, doc, setDoc, getDoc, query, where, writeBatch, Timestamp } from 'firebase/firestore';
import type { AttendanceRecord } from '@/lib/types';
import { getEmployees } from './employees';
import { createActivityLog } from './logs';

// Helper to convert Firestore Timestamps to Dates in a document
function convertTimestampsToDates(docData: any) {
    if (!docData) return docData;
    const data = { ...docData };
    for (const key in data) {
        if (data[key] instanceof Timestamp) {
            data[key] = data[key].toDate().toISOString();
        }
    }
    return data;
}

// Get all attendance records for a specific period (YYYY-MM), optionally filtered by siteId
export async function getAttendanceByPeriod(period: string, { siteId }: { siteId?: string } = {}): Promise<AttendanceRecord[]> {
  try {
    let q = query(collection(db, 'attendance'), where('period', '==', period));
    const querySnapshot = await getDocs(q);
    const records: AttendanceRecord[] = [];
    querySnapshot.forEach((doc) => {
        const data = convertTimestampsToDates(doc.data());
        records.push({ id: doc.id, ...data } as AttendanceRecord);
    });

    if (siteId) {
        // Since attendance records don't have a siteId, we filter by employees belonging to that site.
        const siteEmployees = await getEmployees({ siteId });
        const employeeIds = new Set(siteEmployees.map(emp => emp.id));
        return records.filter(record => employeeIds.has(record.employeeId));
    }
    
    return records;
  } catch (error) {
      console.error(`Error fetching attendance for period ${period}, returning empty array:`, error);
      return [];
  }
}


// Get a single attendance record for a specific employee and period
export async function getAttendanceByEmployeeAndPeriod(employeeId: string, period: string): Promise<AttendanceRecord | null> {
    try {
        const docId = `${employeeId}_${period}`;
        const docRef = doc(db, 'attendance', docId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const data = convertTimestampsToDates(docSnap.data());
            return { id: docSnap.id, ...data } as AttendanceRecord;
        } else {
            return null;
        }
    } catch (error) {
        console.error(`Error fetching attendance for employee ${employeeId} and period ${period}, returning null:`, error);
        return null;
    }
}


// Create or update an attendance record
export async function saveAttendanceRecord(data: Omit<AttendanceRecord, 'id'>, actor: { id: string; name: string; role: string }): Promise<void> {
  const { employeeId, period } = data;
  const docId = `${employeeId}_${period}`;
  const docRef = doc(db, 'attendance', docId);

  // Filter out any empty otherDeductions before saving
  const cleanData = { ...data };
  if (cleanData.otherDeductions) {
      cleanData.otherDeductions = cleanData.otherDeductions.filter(
          d => d.description && d.description.trim() !== '' && d.amount > 0
      );
  }

  const dateFromPeriod = new Date(period + '-01');
  await setDoc(docRef, { ...cleanData, date: dateFromPeriod }, { merge: true });

  await createActivityLog({
    userId: actor.id,
    userName: actor.name,
    userRole: actor.role,
    action: 'UPDATE_ATTENDANCE',
    description: `Updated attendance for ${data.employeeName} for period ${period}.`,
  });
}

export async function saveAttendanceRecordsBatch(records: Omit<AttendanceRecord, 'id'>[], actor: { id: string; name: string; role: string }): Promise<{ success: boolean }> {
  const batch = writeBatch(db);
  const period = records[0]?.period;

  records.forEach(record => {
    const { employeeId, period } = record;
    const docId = `${employeeId}_${period}`;
    const docRef = doc(db, 'attendance', docId);
    const dateFromPeriod = new Date(period + '-01');

    const cleanData: any = { ...record };
    if (cleanData.otherDeductions) {
      cleanData.otherDeductions = cleanData.otherDeductions.filter(
        (d: any) => d.description && d.description.trim() !== '' && d.amount > 0
      );
    }
    
    batch.set(docRef, { ...cleanData, date: dateFromPeriod }, { merge: true });
  });

  try {
    await batch.commit();
    await createActivityLog({
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      action: 'UPDATE_ATTENDANCE_BATCH',
      description: `Saved ${records.length} attendance records for period ${period}.`,
    });
    return { success: true };
  } catch (error) {
    console.error("Error saving attendance records batch:", error);
    return { success: false };
  }
}

// Import multiple attendance records
export async function importAttendanceRecords(records: Omit<AttendanceRecord, 'id'>[], actor: { id: string; name: string; role: string }): Promise<void> {
    const batch = writeBatch(db);
    
    records.forEach(record => {
        const docId = `${record.employeeId}_${record.period}`;
        const docRef = doc(db, 'attendance', docId);
        const dateFromPeriod = new Date(record.period + '-01');
        batch.set(docRef, { ...record, date: dateFromPeriod }, { merge: true });
    });

    await batch.commit();

    await createActivityLog({
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        action: 'IMPORT_ATTENDANCE',
        description: `Imported ${records.length} attendance records.`,
    });
}
