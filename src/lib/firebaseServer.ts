import fs from "fs";
import path from "path";
import { initializeApp, getApps, getApp } from "firebase/app";
import { 
  getFirestore, 
  collection, 
  getDocs, 
  doc
} from "firebase/firestore";
import { setDoc, updateDoc, writeBatch } from "../../lib/firestoreMiddleware";
import { FULL_MOCK_VOTERS, INITIAL_LOGS } from "../data/mockVoterData";
import { Voter, CanvassLog } from "../types";
import { waitWithBackoff } from "../../utils/backoff";

let firebaseConfig: any = null;
try {
  const configPath = path.join(process.cwd(), "firebase-applet-config.json");
  if (fs.existsSync(configPath)) {
    firebaseConfig = JSON.parse(fs.readFileSync(configPath, "utf-8"));
  }
} catch (e) {
  console.error("Error reading firebase-applet-config.json:", e);
}

let db: any = null;

if (firebaseConfig) {
  try {
    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    db = firebaseConfig.firestoreDatabaseId 
      ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
      : getFirestore(app);
    console.log("Firebase initialized successfully with project ID:", firebaseConfig.projectId);
  } catch (err) {
    console.error("Error during Firebase initialization:", err);
  }
} else {
  console.warn("Firebase config not found! Falling back to in-memory store.");
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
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

/**
 * Maps and sanitizes Firestore exceptions into descriptive JSON payloads for error standardization.
 */
export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null,
      emailVerified: null,
      isAnonymous: null,
      tenantId: null,
      providerInfo: []
    },
    operationType,
    path
  };
  console.error('Firestore Error Captured:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Checks whether an error is transient (e.g. network timeout) and should be retried,
 * or permanent (e.g. permission-denied or validation fail) and should fail fast.
 */
export function isFirestoreRetryableError(err: any): boolean {
  if (!err) return false;
  const msg = (err.message || String(err)).toLowerCase();
  const code = err.code || "";
  
  // Permanent errors shouldn't retry
  if (
    msg.includes("permission") || 
    msg.includes("insufficient permissions") || 
    msg.includes("unauthorized") ||
    msg.includes("forbidden") ||
    msg.includes("invalid-argument") ||
    code === "permission-denied" ||
    code === "invalid-argument"
  ) {
    return false;
  }
  
  // Transient failures are fully retryable
  if (
    msg.includes("unavailable") ||
    msg.includes("timeout") ||
    msg.includes("deadline exceeded") ||
    msg.includes("network") ||
    msg.includes("aborted") ||
    msg.includes("cancelled") ||
    code === "unavailable" ||
    code === "deadline-exceeded" ||
    code === "aborted" ||
    code === "cancelled" ||
    code === "resource-exhausted"
  ) {
    return true;
  }
  
  // Default to non-retryable to prevent infinite loops for developers
  return false; 
}

/**
 * Orchestrates running a database operation with exponential backoff on transient errors.
 */
export async function runFirestoreOperation<T>(
  operation: () => Promise<T>,
  operationType: OperationType,
  path: string | null,
  maxRetries = 3
): Promise<T> {
  let lastError: any = null;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (err: any) {
      lastError = err;
      
      // Check if we should retry
      if (!isFirestoreRetryableError(err) || attempt === maxRetries) {
        break;
      }
      
      console.warn(`[Firestore Attempt ${attempt}/${maxRetries} Transient Failure] Type: ${operationType}, Path: ${path}. Waiting for backoff...`);
      await waitWithBackoff(attempt, 500, 3000);
    }
  }
  
  handleFirestoreError(lastError, operationType, path);
}

export function isFirebaseEnabled(): boolean {
  return db !== null;
}

/**
 * Performs connection health check.
 */
export async function checkFirestoreHealth(): Promise<{ connected: boolean; status: string; responseTimeMs: number }> {
  if (!db) {
    return { connected: false, status: "No config file / disabled", responseTimeMs: 0 };
  }
  const start = Date.now();
  try {
    const votersCol = collection(db, "voters");
    // Get just a small snapshot to assert connectivity
    await getDocs(votersCol);
    const duration = Date.now() - start;
    return { connected: true, status: "Online & Connected", responseTimeMs: duration };
  } catch (err: any) {
    const duration = Date.now() - start;
    return { connected: false, status: `Connection error: ${err.message || err}`, responseTimeMs: duration };
  }
}

export async function getDbVoters(): Promise<Voter[]> {
  if (!db) {
    console.log("Using in-memory voters fallback");
    return [...FULL_MOCK_VOTERS];
  }
  return runFirestoreOperation(async () => {
    const votersCol = collection(db, "voters");
    const snapshot = await getDocs(votersCol);
    if (snapshot.empty) {
      console.log("Firestore 'voters' collection is empty. Seeding with mock data...");
      const batch = writeBatch(db);
      FULL_MOCK_VOTERS.forEach(v => {
        const d = doc(db, "voters", v.id);
        batch.set(d, v);
      });
      await batch.commit();
      console.log("Firestore 'voters' collection seeded successfully.");
      return [...FULL_MOCK_VOTERS];
    }
    const voters: Voter[] = [];
    snapshot.forEach(doc => {
      voters.push(doc.data() as Voter);
    });
    return voters.sort((a, b) => a.id.localeCompare(b.id));
  }, OperationType.GET, "voters");
}

export async function updateDbVoter(id: string, updateData: Partial<Voter>): Promise<Voter | null> {
  if (!db) return null;
  return runFirestoreOperation(async () => {
    const voterDoc = doc(db, "voters", id);
    await updateDoc(voterDoc, updateData);
    
    // Retrieve the updated voter document
    const votersCol = collection(db, "voters");
    const snapshot = await getDocs(votersCol);
    const docData = snapshot.docs.find(d => d.id === id);
    return docData ? (docData.data() as Voter) : null;
  }, OperationType.UPDATE, `voters/${id}`);
}

export async function getDbLogs(): Promise<CanvassLog[]> {
  if (!db) {
    console.log("Using in-memory logs fallback");
    return [...INITIAL_LOGS];
  }
  return runFirestoreOperation(async () => {
    const logsCol = collection(db, "logs");
    const snapshot = await getDocs(logsCol);
    if (snapshot.empty) {
      console.log("Firestore 'logs' collection is empty. Seeding with mock data...");
      const batch = writeBatch(db);
      INITIAL_LOGS.forEach(log => {
        const d = doc(db, "logs", log.id);
        batch.set(d, log);
      });
      await batch.commit();
      console.log("Firestore 'logs' collection seeded successfully.");
      return [...INITIAL_LOGS];
    }
    const logs: CanvassLog[] = [];
    snapshot.forEach(doc => {
      logs.push(doc.data() as CanvassLog);
    });
    return logs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, OperationType.GET, "logs");
}

export async function addDbLog(log: CanvassLog): Promise<boolean> {
  if (!db) return true;
  return runFirestoreOperation(async () => {
    const logDoc = doc(db, "logs", log.id);
    await setDoc(logDoc, log);
    return true;
  }, OperationType.CREATE, `logs/${log.id}`);
}

export async function addDbVotersBulk(voters: Voter[]): Promise<boolean> {
  if (!db) return true;
  return runFirestoreOperation(async () => {
    const chunks: Voter[][] = [];
    for (let i = 0; i < voters.length; i += 500) {
      chunks.push(voters.slice(i, i + 500));
    }
    for (const chunk of chunks) {
      const batch = writeBatch(db);
      chunk.forEach(v => {
        const d = doc(db, "voters", v.id);
        batch.set(d, v, { merge: true });
      });
      await batch.commit();
    }
    console.log(`Successfully batch saved ${voters.length} voters to Firestore.`);
    return true;
  }, OperationType.WRITE, "voters/bulk");
}

export async function resetDb(): Promise<boolean> {
  if (!db) return true;
  return runFirestoreOperation(async () => {
    // Reset voters
    const votersSnapshot = await getDocs(collection(db, "voters"));
    const votersBatch = writeBatch(db);
    votersSnapshot.forEach(d => {
      votersBatch.delete(d.ref);
    });
    await votersBatch.commit();

    const seedVotersBatch = writeBatch(db);
    FULL_MOCK_VOTERS.forEach(v => {
      seedVotersBatch.set(doc(db, "voters", v.id), v);
    });
    await seedVotersBatch.commit();

    // Reset logs
    const logsSnapshot = await getDocs(collection(db, "logs"));
    const logsBatch = writeBatch(db);
    logsSnapshot.forEach(d => {
      logsBatch.delete(d.ref);
    });
    await logsBatch.commit();

    const seedLogsBatch = writeBatch(db);
    INITIAL_LOGS.forEach(log => {
      seedLogsBatch.set(doc(db, "logs", log.id), log);
    });
    await seedLogsBatch.commit();

    console.log("Firestore database successfully reset to factory defaults.");
    return true;
  }, OperationType.WRITE, "db/reset");
}
