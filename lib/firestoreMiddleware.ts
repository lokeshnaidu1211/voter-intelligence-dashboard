import { 
  setDoc as nativeSetDoc, 
  updateDoc as nativeUpdateDoc, 
  writeBatch as nativeWriteBatch,
  runTransaction as nativeRunTransaction,
  DocumentReference,
  WriteBatch,
  Transaction,
  WithFieldValue,
  UpdateData
} from "firebase/firestore";
import { sanitizeForFirestore } from "./firestoreSerializer";

/**
 * Automatically sanitizing wrapper for `setDoc`
 */
export async function setDoc<T>(
  reference: DocumentReference<T>,
  data: WithFieldValue<T>,
  options?: any
): Promise<void> {
  const cleanData = sanitizeForFirestore(data);
  return nativeSetDoc(reference, cleanData, options);
}

/**
 * Automatically sanitizing wrapper for `updateDoc`
 */
export async function updateDoc<T>(
  reference: DocumentReference<T>,
  data: UpdateData<T>
): Promise<void>;
export async function updateDoc(
  reference: DocumentReference<any>,
  field: string | any,
  value?: any,
  ...moreFieldsAndValues: any[]
): Promise<void> {
  if (typeof field === "string") {
    const cleanValue = sanitizeForFirestore(value);
    const cleanMore = moreFieldsAndValues.map(sanitizeForFirestore);
    return nativeUpdateDoc(reference, field, cleanValue, ...cleanMore);
  } else {
    const cleanData = sanitizeForFirestore(field);
    return nativeUpdateDoc(reference, cleanData);
  }
}

/**
 * Automatically sanitizing wrapper for WriteBatch
 */
class WrappedWriteBatch implements WriteBatch {
  private batch: WriteBatch;

  constructor(batch: WriteBatch) {
    this.batch = batch;
  }

  set<T>(documentRef: DocumentReference<T>, data: WithFieldValue<T>, options?: any): this {
    const cleanData = sanitizeForFirestore(data);
    this.batch.set(documentRef, cleanData, options);
    return this;
  }

  update<T>(documentRef: DocumentReference<T>, data: UpdateData<T>): this;
  update(documentRef: DocumentReference<any>, field: string | any, value?: any, ...moreFieldsAndValues: any[]): this {
    if (typeof field === "string") {
      const cleanValue = sanitizeForFirestore(value);
      const cleanMore = moreFieldsAndValues.map(sanitizeForFirestore);
      this.batch.update(documentRef, field, cleanValue, ...cleanMore);
    } else {
      const cleanData = sanitizeForFirestore(field);
      this.batch.update(documentRef, cleanData);
    }
    return this;
  }

  delete(documentRef: DocumentReference<any>): this {
    this.batch.delete(documentRef);
    return this;
  }

  commit(): Promise<void> {
    return this.batch.commit();
  }
}

/**
 * Automatically sanitizing wrapper for `writeBatch`
 */
export function writeBatch(firestore: any): WriteBatch {
  const nativeBatch = nativeWriteBatch(firestore);
  return new WrappedWriteBatch(nativeBatch);
}

/**
 * Automatically sanitizing wrapper for Transaction
 */
class WrappedTransaction implements Transaction {
  private tx: Transaction;

  constructor(tx: Transaction) {
    this.tx = tx;
  }

  get<T>(documentRef: DocumentReference<T>): Promise<any> {
    return this.tx.get(documentRef);
  }

  set<T>(documentRef: DocumentReference<T>, data: WithFieldValue<T>, options?: any): this {
    const cleanData = sanitizeForFirestore(data);
    this.tx.set(documentRef, cleanData, options);
    return this;
  }

  update<T>(documentRef: DocumentReference<T>, data: UpdateData<T>): this;
  update(documentRef: DocumentReference<any>, field: string | any, value?: any, ...moreFieldsAndValues: any[]): this {
    if (typeof field === "string") {
      const cleanValue = sanitizeForFirestore(value);
      const cleanMore = moreFieldsAndValues.map(sanitizeForFirestore);
      this.tx.update(documentRef, field, cleanValue, ...cleanMore);
    } else {
      const cleanData = sanitizeForFirestore(field);
      this.tx.update(documentRef, cleanData);
    }
    return this;
  }

  delete(documentRef: DocumentReference<any>): this {
    this.tx.delete(documentRef);
    return this;
  }
}

/**
 * Automatically sanitizing wrapper for `runTransaction`
 */
export async function runTransaction(
  firestore: any,
  updateFunction: (transaction: Transaction) => Promise<any>
): Promise<any> {
  return nativeRunTransaction(firestore, async (nativeTx) => {
    const wrappedTx = new WrappedTransaction(nativeTx);
    return updateFunction(wrappedTx);
  });
}
