
'use server';

import { db, storage } from '@/lib/firebase';
import {
  collection,
  getDocs,
  doc,
  setDoc,
  updateDoc,
  Timestamp,
  orderBy,
  query,
  runTransaction,
  increment
} from 'firebase/firestore';
import type { IncomingLetter, OutgoingLetter } from '@/lib/types';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { format } from 'date-fns';

// Helper to upload base64 file to Firebase Storage and get URL
async function uploadFile(base64Data: string, path: string): Promise<{ downloadURL: string; fileName: string }> {
  if (!base64Data.startsWith('data:')) {
    throw new Error('Invalid file data provided. Must be a data URI.');
  }
  
  const mimeType = base64Data.match(/data:(.*);base64,/)?.[1];
  const extension = mimeType?.split('/')[1] || 'pdf';
  const fileName = `${path.split('/').pop()}-${Date.now()}.${extension}`;
  const storageRef = ref(storage, `letters/${fileName}`);
  const uploadResult = await uploadString(storageRef, base64Data, 'data_url');
  const downloadURL = await getDownloadURL(uploadResult.ref);
  return { downloadURL, fileName };
}

// --- Incoming Letters ---

export async function addIncomingLetter(
  data: Omit<IncomingLetter, 'id' | 'createdAt' | 'documentUrl' | 'documentName'> & { documentDataUri: string }
): Promise<string> {
  const { documentDataUri, ...letterData } = data;
  const { downloadURL, fileName } = await uploadFile(documentDataUri, `incoming-${data.letterNumber}`);

  const newDocRef = doc(collection(db, 'incomingLetters'));
  
  const finalData: Omit<IncomingLetter, 'id'> = {
    ...letterData,
    documentUrl: downloadURL,
    documentName: fileName,
    createdAt: new Date(),
  };

  await setDoc(newDocRef, finalData);
  return newDocRef.id;
}

export async function getIncomingLetters(): Promise<IncomingLetter[]> {
  const q = query(collection(db, 'incomingLetters'), orderBy('dateReceived', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
      ...data,
      dateReceived: (data.dateReceived as Timestamp).toDate().toISOString(),
      createdAt: (data.createdAt as Timestamp).toDate().toISOString(),
    } as IncomingLetter;
  });
}


// --- Outgoing Letters ---

const getRomanNumeral = (month: number): string => {
  const numerals = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  return numerals[month];
};

export async function generateOutgoingLetterNumber(
  data: Omit<OutgoingLetter, 'id' | 'status' | 'createdAt' | 'qrCodeUrl'>
): Promise<OutgoingLetter> {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth(); // 0-indexed
    const romanMonth = getRomanNumeral(month);

    const counterRef = doc(db, 'counters', `outgoingLetters_${year}`);

    const newNumber = await runTransaction(db, async (transaction) => {
        const counterDoc = await transaction.get(counterRef);
        if (!counterDoc.exists()) {
            transaction.set(counterRef, { count: 1 });
            return 1;
        }
        const newCount = counterDoc.data().count + 1;
        transaction.update(counterRef, { count: newCount });
        return newCount;
    });
    
    const formattedNumber = `${String(newNumber).padStart(3, '0')}/EXT-IRN/${romanMonth}/${year}`;
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(formattedNumber)}`;

    const newLetterData: OutgoingLetter = {
        ...data,
        id: formattedNumber,
        status: 'Generated',
        createdAt: now,
        qrCodeUrl,
    };
    
    const newDocRef = doc(db, 'outgoingLetters', formattedNumber);
    await setDoc(newDocRef, newLetterData);
    
    return newLetterData;
}

export async function markOutgoingLetterAsUsed(
  letterId: string,
  userId: string,
  documentDataUri: string
): Promise<void> {
  const { downloadURL, fileName } = await uploadFile(documentDataUri, `outgoing-${letterId.replace(/\//g, '-')}`);
  
  const docRef = doc(db, 'outgoingLetters', letterId);
  await updateDoc(docRef, {
    status: 'Used',
    usedAt: new Date(),
    usedBy: userId,
    documentUrl: downloadURL,
    documentName: fileName,
  });
}

export async function getOutgoingLetters(): Promise<OutgoingLetter[]> {
  const q = query(collection(db, 'outgoingLetters'), orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
      ...data,
      createdAt: (data.createdAt as Timestamp).toDate().toISOString(),
      usedAt: data.usedAt ? (data.usedAt as Timestamp).toDate().toISOString() : undefined,
    } as OutgoingLetter;
  });
}

    