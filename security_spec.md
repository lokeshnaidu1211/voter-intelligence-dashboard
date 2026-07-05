# Firestore Security Specification

This document defines the security specification, data invariants, and verification payloads for the Narsapur Constituency Election Intelligence Hub Firestore database.

## 1. Data Invariants

- **Voter Entity**:
  - `id` must be a valid non-empty string.
  - `name` must be a valid non-empty string under 256 characters.
  - `age` must be an integer.
  - `gender` must be a valid string ('Male' | 'Female' | 'Other').
  - `address` and `pollingSector` must be valid strings.
  - `canvassStatus` must be a valid canvassing status.

- **CanvassLog Entity**:
  - `id` must be a valid non-empty string.
  - `voterId` must reference a valid voter ID.
  - `date` must be a valid ISO date string.
  - `canvasserName`, `contactMethod`, `previousStatus`, and `newStatus` must be non-empty strings.

---

## 2. The "Dirty Dozen" Payloads (Denial/Exploitation Test Suite)

Here are 12 specific payloads designed to violate identity, integrity, and state bounds.

### Payload 1: ID Poisoning (Injection attempt in ID field)
- **Path**: `/voters/voter<script>alert(1)</script>`
- **Expected Outcome**: `PERMISSION_DENIED`

### Payload 2: Massive Name Value (Resource Exhaustion)
- **Path**: `/voters/V-99999`
- **Data**: `{ "id": "V-99999", "name": "A".repeat(1000000), "age": 30, "gender": "Male", "address": "Narsapur", "pollingSector": "Sector-1", "partyAffiliation": "Centrist", "canvassStatus": "Unreached" }`
- **Expected Outcome**: `PERMISSION_DENIED`

### Payload 3: Missing Mandatory Fields (Schema Violation)
- **Path**: `/voters/V-11111`
- **Data**: `{ "id": "V-11111", "name": "Missing Age and Gender" }`
- **Expected Outcome**: `PERMISSION_DENIED`

### Payload 4: Invalid Types (Age as String)
- **Path**: `/voters/V-22222`
- **Data**: `{ "id": "V-22222", "name": "John Doe", "age": "thirty", "gender": "Male", "address": "Narsapur", "pollingSector": "Sector-1", "partyAffiliation": "Centrist", "canvassStatus": "Unreached" }`
- **Expected Outcome**: `PERMISSION_DENIED`

### Payload 5: Missing Voter ID reference in Canvass Log
- **Path**: `/logs/L-111`
- **Data**: `{ "id": "L-111", "date": "2026-06-25T12:00:00Z", "canvasserName": "Ramesh", "contactMethod": "Phone", "previousStatus": "Unreached", "newStatus": "Strong Supporter" }`
- **Expected Outcome**: `PERMISSION_DENIED`

### Payload 6: Invalid Log Status
- **Path**: `/logs/L-222`
- **Data**: `{ "id": "L-222", "voterId": "V-101", "date": "2026-06-25T12:00:00Z", "canvasserName": "", "contactMethod": "Phone", "previousStatus": "Unreached", "newStatus": "Strong Supporter" }`
- **Expected Outcome**: `PERMISSION_DENIED`

### Payload 7: Access to undefined metadata files
- **Path**: `/secrets/passwords`
- **Expected Outcome**: `PERMISSION_DENIED`

### Payload 8: Write access to custom system logs
- **Path**: `/system_logs/sys1`
- **Expected Outcome**: `PERMISSION_DENIED`

### Payload 9: Out of bound age range for Voter
- **Path**: `/voters/V-33333`
- **Data**: `{ "id": "V-33333", "name": "Baby", "age": -5, "gender": "Male", "address": "Narsapur", "pollingSector": "Sector-1", "partyAffiliation": "Centrist", "canvassStatus": "Unreached" }`
- **Expected Outcome**: `PERMISSION_DENIED`

### Payload 10: Incomplete log entry missing contactMethod
- **Path**: `/logs/L-333`
- **Data**: `{ "id": "L-333", "voterId": "V-101", "date": "2026-06-25T12:00:00Z", "canvasserName": "Ramesh", "previousStatus": "Unreached", "newStatus": "Strong Supporter" }`
- **Expected Outcome**: `PERMISSION_DENIED`

### Payload 11: Attempt to inject system fields on voter create
- **Path**: `/voters/V-44444`
- **Data**: `{ "id": "V-44444", "name": "John", "age": 25, "gender": "Male", "address": "Narsapur", "pollingSector": "Sector-1", "partyAffiliation": "Centrist", "canvassStatus": "Unreached", "ghostField": "malicious" }`
- **Expected Outcome**: `PERMISSION_DENIED`

### Payload 12: Invalid log action without a valid ID format
- **Path**: `/logs/LOG-***`
- **Data**: `{ "id": "LOG-***", "voterId": "V-101", "date": "2026-06-25T12:00:00Z", "canvasserName": "Ramesh", "contactMethod": "Phone", "previousStatus": "Unreached", "newStatus": "Strong Supporter" }`
- **Expected Outcome**: `PERMISSION_DENIED`

---

## 3. Test Runner Specification

Standard unit tests verify that these operations are rejected at the Firestore layer.
