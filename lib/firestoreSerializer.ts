import { Timestamp, GeoPoint, DocumentReference } from "firebase/firestore";

/**
 * Generic Firestore serializer that:
 * - Recursively traverses every object.
 * - Removes all undefined values before writing.
 * - Preserves: Date, Timestamp, GeoPoint, DocumentReference, and Arrays.
 * - Converts undefined inside arrays to null.
 * - Removes undefined object properties.
 * - Supports nested objects of unlimited depth.
 */
export function sanitizeForFirestore<T = any>(val: T): any {
  if (val === undefined) {
    return null; // Top-level undefined is returned as null, though usually handled
  }

  if (val === null) {
    return null;
  }

  // Preserve Date
  if (val instanceof Date) {
    return val;
  }

  // Preserve Firestore types safely using instance check and structural check
  if (
    val instanceof Timestamp ||
    val instanceof GeoPoint ||
    val instanceof DocumentReference ||
    isFirestoreClass(val)
  ) {
    return val;
  }

  // Handle Arrays
  if (Array.isArray(val)) {
    return val.map(item => {
      if (item === undefined) return null;
      return sanitizeForFirestore(item);
    });
  }

  // Handle standard Objects (excluding special classes/functions)
  if (typeof val === "object") {
    // Ensure we don't accidentally traverse other native or built-in non-plain objects
    const proto = Object.getPrototypeOf(val);
    if (proto !== null && proto !== Object.prototype) {
      // If it's a custom class instance that isn't a plain object or a Firestore class,
      // we can still attempt to serialize its properties, but check if we should return as-is
      // for other native JS objects (e.g., RegExp, Map, Set).
      if (val instanceof RegExp) return val;
      if (val instanceof Map || val instanceof Set) {
        // Map and Set are not natively supported by Firestore directly, but if passed,
        // we can serialize them or leave as is. Usually, plain objects are preferred.
        return val;
      }
    }

    const cleanObj: Record<string, any> = {};
    for (const key of Object.keys(val as any)) {
      const value = (val as any)[key];
      if (value !== undefined) {
        cleanObj[key] = sanitizeForFirestore(value);
      }
    }
    return cleanObj;
  }

  // Primitive values (string, number, boolean, symbol, bigint)
  return val;
}

/**
 * Robust structural inspection helper to detect Firestore classes (like Timestamp, GeoPoint, DocumentReference)
 * to prevent class-checking issues across different builds/packages of Firebase.
 */
function isFirestoreClass(val: any): boolean {
  if (!val || typeof val !== "object") return false;
  
  const constructorName = val.constructor?.name;
  if (
    constructorName === "Timestamp" ||
    constructorName === "GeoPoint" ||
    constructorName === "DocumentReference" ||
    constructorName === "DocumentReferenceImpl" ||
    constructorName === "Query" ||
    constructorName === "CollectionReference"
  ) {
    return true;
  }

  // Structural checks
  // Timestamp check
  if (typeof val.toDate === "function" && typeof val.toMillis === "function" && "seconds" in val && "nanoseconds" in val) {
    return true;
  }
  // GeoPoint check
  if (typeof val.isEqual === "function" && "latitude" in val && "longitude" in val && typeof val.latitude === "number") {
    return true;
  }
  // DocumentReference check
  if ("id" in val && "path" in val && "firestore" in val && typeof val.path === "string" && val.type === "document") {
    return true;
  }

  return false;
}
