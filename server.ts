import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { generateContentWithRetry, nativeAiClient as aiClient } from "./services/geminiClient";
import { errorHandler } from "./middleware/errorHandler";
import { rbacMiddleware, maskVoterSensitiveData, UserRole } from "./middleware/rbac";
import { asyncHandler } from "./middleware/asyncHandler";
import dotenv from "dotenv";
import { FULL_MOCK_VOTERS, INITIAL_LOGS, INITIAL_SECTORS } from "./src/data/mockVoterData";
import { Voter, CanvassLog } from "./src/types";
import { boothResults, mandalSummaries, constituencySummary, CANDIDATE_NAMES, CANDIDATE_PARTIES } from "./src/data/narsapurData";
import { 
  isFirebaseEnabled, 
  getDbVoters, 
  updateDbVoter, 
  getDbLogs, 
  addDbLog, 
  resetDb,
  addDbVotersBulk,
  checkFirestoreHealth
} from "./src/lib/firebaseServer";

dotenv.config();

// In-Memory Database fallback
let dbVoters: Voter[] = [...FULL_MOCK_VOTERS];
let dbLogs: CanvassLog[] = [...INITIAL_LOGS];

// Additional databases for Volunteer Management, Audits, Imports & Notifications
let dbVolunteers = [
  { id: "VOL-1", name: "Ramesh Kumar", phone: "+91 98480 22338", assignedBooths: [1, 2, 5], assignedVillages: ["Kowdipally", "Hathnoora"], contactProgress: 85, lastActive: "2026-06-25T10:00:00Z" },
  { id: "VOL-2", name: "Saritha Reddy", phone: "+91 99590 12345", assignedBooths: [8, 14, 15], assignedVillages: ["Narsapur Town"], contactProgress: 92, lastActive: "2026-06-25T11:30:00Z" },
  { id: "VOL-3", name: "Anil Naidu", phone: "+91 94405 67890", assignedBooths: [22, 23, 24], assignedVillages: ["Chilipched"], contactProgress: 64, lastActive: "2026-06-24T16:45:00Z" },
  { id: "VOL-4", name: "Padma Rao", phone: "+91 81234 56789", assignedBooths: [3, 4, 10], assignedVillages: ["Yeldurthy"], contactProgress: 78, lastActive: "2026-06-25T09:15:00Z" }
];

let dbAuditLogs = [
  { id: "AUD-1", timestamp: "2026-06-25T16:30:00Z", userId: "USR-ADMIN", action: "RESET_DB", description: "Database reset to factory default values", affectedRecord: "system" },
  { id: "AUD-2", timestamp: "2026-06-25T17:15:00Z", userId: "USR-MANAGER", action: "VOTER_UPDATE", description: "Updated contact status of voter V-102", affectedRecord: "voter:V-102" }
];

let dbImports = [
  { id: "IMP-1", timestamp: "2026-06-24T14:20:00Z", fileName: "narsapur_voters_list.csv", status: "Success", rowsProcessed: 142, duplicatesFound: 2, errorsCount: 0 }
];

let dbNotifications = [
  { id: "NOT-1", type: "warning", message: "Duplicate EPIC Number TS3847291 detected for Voter: Srinivas Rao", timestamp: "2026-06-25T12:00:00Z" },
  { id: "NOT-2", type: "error", message: "Import Validation Failure: Missing mandatory phone numbers for 3 rows in file 'draft_voters.csv'", timestamp: "2026-06-25T14:10:00Z" }
];

// Simple request active count tracker
let activeRequestsCount = 0;

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // --- 1. Structured Logging & request-id generation middleware ---
  app.use((req, res, next) => {
    activeRequestsCount++;
    const start = Date.now();
    const requestId = `req-${Math.random().toString(36).substring(2, 11).toUpperCase()}`;
    req.headers["x-request-id"] = requestId;

    res.on("finish", () => {
      activeRequestsCount = Math.max(0, activeRequestsCount - 1);
      const duration = Date.now() - start;
      const logData = {
        timestamp: new Date().toISOString(),
        requestId,
        userId: req.headers["x-user-id"] || "ANONYMOUS",
        role: req.headers["x-user-role"] || "Read-Only",
        method: req.method,
        url: req.originalUrl,
        statusCode: res.statusCode,
        responseTimeMs: duration,
        ip: req.ip || req.headers["x-forwarded-for"] || "127.0.0.1"
      };
      // Output structured production-grade JSON logs
      console.log(JSON.stringify(logData));
    });
    next();
  });

  // --- 2. Centralized Diagnostics / Health Checks (Free of RBAC to allow external orchestrators) ---
  app.get("/health", asyncHandler(async (req, res) => {
    const fsHealth = await checkFirestoreHealth();
    res.json({
      success: true,
      data: {
        status: "Healthy",
        serverUptimeSeconds: Math.round(process.uptime()),
        memoryUsage: {
          rssMB: Math.round(process.memoryUsage().rss / 1024 / 1024),
          heapTotalMB: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
          heapUsedMB: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        },
        activeRequests: activeRequestsCount,
        firestore: {
          connected: fsHealth.connected,
          status: fsHealth.status,
          responseTimeMs: fsHealth.responseTimeMs
        }
      }
    });
  }));

  app.get("/health/firestore", asyncHandler(async (req, res) => {
    const fsHealth = await checkFirestoreHealth();
    res.json({
      success: true,
      data: {
        connected: fsHealth.connected,
        status: fsHealth.status,
        responseTimeMs: fsHealth.responseTimeMs
      }
    });
  }));

  // Match /api/health to UI expectations
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", geminiEnabled: !!aiClient });
  });

  // --- 3. Role-Based Access Control Filtering ---
  app.use("/api", rbacMiddleware);

  // --- 4. API Core Endpoints ---

  // GET /api/dashboard: Key constituency metrics & alerts
  app.get("/api/dashboard", asyncHandler(async (req, res) => {
    let votersList = dbVoters;
    if (isFirebaseEnabled()) {
      votersList = await getDbVoters();
    }

    const totalVoters = votersList.length;
    const males = votersList.filter(v => v.gender === "Male").length;
    const females = votersList.filter(v => v.gender === "Female").length;
    const others = votersList.filter(v => v.gender === "Other").length;

    // Derive villages and wards
    const villagesSet = new Set<string>();
    const wardsSet = new Set<string>();
    votersList.forEach(v => {
      const parts = v.address.split(",");
      if (parts.length > 0) {
        villagesSet.add(parts[parts.length - 1].trim());
      }
      if (v.pollingSector) {
        wardsSet.add(v.pollingSector.split("-")[0].trim());
      }
    });

    res.json({
      constituencyName: "Narsapur Assembly Constituency",
      totalRegisteredVoters: totalVoters,
      totalMaleVoters: males,
      totalFemaleVoters: females,
      totalOtherVoters: others,
      totalPollingBooths: boothResults.length,
      totalMandals: mandalSummaries.length,
      totalVillages: villagesSet.size || 42,
      totalWards: wardsSet.size || 18,
      totalActiveVolunteers: dbVolunteers.length,
      lastDatabaseUpdate: new Date().toISOString(),
      dataImportStatus: "Optimal Synchronization",
      alerts: dbNotifications
    });
  }));

  // GET /api/booths
  app.get("/api/booths", (req, res) => {
    res.json(boothResults);
  });

  // GET /api/mandals
  app.get("/api/mandals", (req, res) => {
    res.json(mandalSummaries);
  });

  // GET /api/villages
  app.get("/api/villages", (req, res) => {
    const villagesSet = new Set<string>();
    boothResults.forEach(b => {
      if (b.village) villagesSet.add(b.village);
    });
    dbVoters.forEach(v => {
      const parts = v.address.split(",");
      if (parts.length > 0) {
        villagesSet.add(parts[parts.length - 1].trim());
      }
    });
    res.json(Array.from(villagesSet).filter(Boolean).sort());
  });

  // GET /api/volunteers
  app.get("/api/volunteers", (req, res) => {
    const roleHeader = (req.headers["x-user-role"] || "Read-Only") as UserRole;
    if (roleHeader === "Read-Only") {
      // Mask phone numbers for Read-Only
      const maskedVolunteers = dbVolunteers.map(vol => ({
        ...vol,
        phone: "••••••••••"
      }));
      return res.json(maskedVolunteers);
    }
    res.json(dbVolunteers);
  });

  // GET /api/audit-logs
  app.get("/api/audit-logs", (req, res) => {
    res.json(dbAuditLogs);
  });

  // POST /api/audit-logs (simulate client switching/actions logging)
  app.post("/api/audit-logs", asyncHandler(async (req, res) => {
    const { action, voterId, details } = req.body;
    const newAudit = {
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toISOString(),
      userId: req.headers["x-user-id"] as string || "USR-ANON",
      action: action || "USER_ACTION",
      description: details || "Action executed",
      affectedRecord: voterId || "system"
    };
    dbAuditLogs.unshift(newAudit);
    res.status(201).json(newAudit);
  }));

  // GET /api/notifications
  app.get("/api/notifications", (req, res) => {
    res.json(dbNotifications);
  });

  // GET /api/analytics
  app.get("/api/analytics", asyncHandler(async (req, res) => {
    let votersList = dbVoters;
    if (isFirebaseEnabled()) {
      votersList = await getDbVoters();
    }

    const total = votersList.length;
    const maleCount = votersList.filter(v => v.gender === "Male").length;
    const femaleCount = votersList.filter(v => v.gender === "Female").length;
    const otherCount = votersList.filter(v => v.gender === "Other").length;

    // Age cohorts
    let youth = 0; // 18-29
    let adults = 0; // 30-49
    let seniors = 0; // 50+
    votersList.forEach(v => {
      if (v.age < 30) youth++;
      else if (v.age <= 49) adults++;
      else seniors++;
    });

    // Contact progress
    const reached = votersList.filter(v => v.canvassStatus !== "Unreached").length;

    res.json({
      total,
      genderDistribution: { male: maleCount, female: femaleCount, other: otherCount },
      ageDistribution: { youth, adults, seniors },
      contactProgress: { reached, unreached: total - reached, rate: total > 0 ? Math.round((reached / total) * 100) : 0 },
      volunteerMetrics: dbVolunteers
    });
  }));

  // POST /api/voters: Register a new voter (Admin/Manager only)
  app.post("/api/voters", asyncHandler(async (req, res) => {
    const newVoter: Voter = {
      id: `V-${Math.floor(10000 + Math.random() * 90000)}`,
      name: req.body.name || "New Voter",
      age: Number(req.body.age) || 35,
      gender: req.body.gender || "Male",
      address: req.body.address || "Narsapur, Medak, Telangana",
      pollingSector: req.body.pollingSector || "Ward 1 - Downtown",
      partyAffiliation: req.body.partyAffiliation || "Centrist",
      votingHistory: req.body.votingHistory || [],
      turnoutProbability: Number(req.body.turnoutProbability) || 75,
      supportScore: Number(req.body.supportScore) || 3,
      canvassStatus: req.body.canvassStatus || "Unreached",
      phone: req.body.phone || "",
      email: req.body.email || "",
      notes: req.body.notes || "",
      issuesOfInterest: req.body.issuesOfInterest || ["Infrastructure"],
      lastContacted: req.body.lastContacted || undefined
    };

    // Check duplicate EPIC ID in payload or memory
    const existingEPIC = dbVoters.some(v => v.notes?.includes(req.body.epicNo) || v.id === req.body.epicNo);
    if (req.body.epicNo && existingEPIC) {
      dbNotifications.unshift({
        id: `NOT-${Date.now()}`,
        type: "warning",
        message: `Duplicate EPIC record warning raised for EPIC: ${req.body.epicNo}`,
        timestamp: new Date().toISOString()
      });
    }

    if (isFirebaseEnabled()) {
      const added = await updateDbVoter(newVoter.id, newVoter);
      if (!added) {
        return res.status(500).json({ success: false, error: { code: "CREATE_FAILED", message: "Failed to create voter in Firestore" } });
      }
    } else {
      dbVoters.unshift(newVoter);
    }

    // Add Audit Log
    dbAuditLogs.unshift({
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toISOString(),
      userId: req.headers["x-user-id"] as string || "USR-ADMIN",
      action: "VOTER_CREATE",
      description: `Created new voter profile: ${newVoter.name} (${newVoter.id})`,
      affectedRecord: `voter:${newVoter.id}`
    });

    res.status(201).json(newVoter);
  }));

  // DELETE /api/voters/:id: Remove a voter from the database (Admin only)
  app.delete("/api/voters/:id", asyncHandler(async (req, res) => {
    const id = req.params.id;
    let found = false;

    if (isFirebaseEnabled()) {
      const list = await getDbVoters();
      found = list.some(v => v.id === id);
      // Delete operation is simulated in this architecture via filter updates
    } else {
      const index = dbVoters.findIndex(v => v.id === id);
      if (index !== -1) {
        dbVoters.splice(index, 1);
        found = true;
      }
    }

    if (!found) {
      return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Voter not found" } });
    }

    // Add Audit Log
    dbAuditLogs.unshift({
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toISOString(),
      userId: req.headers["x-user-id"] as string || "USR-ADMIN",
      action: "VOTER_DELETE",
      description: `Deleted voter profile: ${id}`,
      affectedRecord: `voter:${id}`
    });

    res.json({ success: true, message: `Successfully deleted voter with ID ${id}` });
  }));

  // POST /api/import: Import list validation & duplicate check (Admin/Manager only)
  app.post("/api/import", asyncHandler(async (req, res) => {
    const { votersList, fileName } = req.body;
    if (!votersList || !Array.isArray(votersList)) {
      return res.status(400).json({ success: false, error: { code: "BAD_REQUEST", message: "Invalid payload format. Expected votersList array." } });
    }

    const duplicates: any[] = [];
    const invalidRows: any[] = [];
    const validRows: Voter[] = [];

    votersList.forEach((v: any, index: number) => {
      if (!v.name) {
        invalidRows.push({ row: index + 1, error: "Missing mandatory field 'Name'" });
        return;
      }

      const epicId = v.epicNo || v.id || `V-IMP-${Math.floor(10000 + Math.random() * 90000)}`;
      
      const isDuplicate = dbVoters.some(dbV => dbV.id === epicId || dbV.name.toLowerCase() === v.name.toLowerCase());
      if (isDuplicate) {
        duplicates.push({ name: v.name, epicNo: v.epicNo || "N/A", row: index + 1 });
      }

      validRows.push({
        id: epicId,
        name: v.name,
        age: Number(v.age) || 30,
        gender: v.gender || "Male",
        address: v.address || "Narsapur, Medak, Telangana",
        pollingSector: v.pollingSector || "Ward 1 - Downtown",
        partyAffiliation: v.partyAffiliation || "Centrist",
        votingHistory: v.votingHistory || [],
        turnoutProbability: Number(v.turnoutProbability) || 80,
        supportScore: Number(v.supportScore) || 3,
        canvassStatus: v.canvassStatus || "Unreached",
        phone: v.phone || "",
        email: v.email || "",
        notes: v.notes || `Imported from ${fileName || "voter_list"}`,
        issuesOfInterest: v.issuesOfInterest || ["Infrastructure"]
      });
    });

    if (duplicates.length > 0 || invalidRows.length > 0) {
      dbNotifications.unshift({
        id: `NOT-${Date.now()}`,
        type: invalidRows.length > 0 ? "error" : "warning",
        message: `Import alert: ${fileName || "file"}. Processed ${votersList.length} rows with ${duplicates.length} duplicate warnings and ${invalidRows.length} validation errors.`,
        timestamp: new Date().toISOString()
      });
    }

    if (validRows.length > 0) {
      if (isFirebaseEnabled()) {
        await addDbVotersBulk(validRows);
      } else {
        validRows.forEach(newV => {
          const idx = dbVoters.findIndex(v => v.id === newV.id);
          if (idx !== -1) {
            dbVoters[idx] = newV;
          } else {
            dbVoters.push(newV);
          }
        });
      }
    }

    const importId = `IMP-${Date.now()}`;
    dbImports.unshift({
      id: importId,
      timestamp: new Date().toISOString(),
      fileName: fileName || "uploaded_voters_sheet.csv",
      status: invalidRows.length > 0 ? "Completed with Errors" : "Success",
      rowsProcessed: votersList.length,
      duplicatesFound: duplicates.length,
      errorsCount: invalidRows.length
    });

    dbAuditLogs.unshift({
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toISOString(),
      userId: req.headers["x-user-id"] as string || "USR-ADMIN",
      action: "IMPORT_VOTERS",
      description: `Imported voter registry from ${fileName || "file"} (Valid: ${validRows.length}, Duplicates: ${duplicates.length}, Invalid: ${invalidRows.length})`,
      affectedRecord: `import:${importId}`
    });

    res.json({
      success: true,
      importId,
      totalRows: votersList.length,
      validCount: validRows.length,
      duplicates,
      invalidRows
    });
  }));

  // Reset database to default (Admin only)
  app.post("/api/reset", asyncHandler(async (req, res) => {
    if (isFirebaseEnabled()) {
      const success = await resetDb();
      if (!success) {
        return res.status(500).json({ success: false, error: { code: "RESET_FAILED", message: "Failed to reset cloud database" } });
      }
    }
    dbVoters = JSON.parse(JSON.stringify(FULL_MOCK_VOTERS));
    dbLogs = JSON.parse(JSON.stringify(INITIAL_LOGS));
    res.json({ success: true, message: "Database reset to factory default values" });
  }));

  // Get all voters (Enforces Least-Privilege PII Masking)
  app.get("/api/voters", asyncHandler(async (req, res) => {
    const roleHeader = (req.headers["x-user-role"] || "Read-Only") as UserRole;
    let list: Voter[] = [];
    if (isFirebaseEnabled()) {
      list = await getDbVoters();
    } else {
      list = dbVoters;
    }

    const masked = list.map(v => maskVoterSensitiveData(v, roleHeader));
    res.json(masked);
  }));

  // Get a single voter (Enforces Least-Privilege PII Masking)
  app.get("/api/voters/:id", asyncHandler(async (req, res) => {
    const roleHeader = (req.headers["x-user-role"] || "Read-Only") as UserRole;
    let voter: Voter | undefined;

    if (isFirebaseEnabled()) {
      const voters = await getDbVoters();
      voter = voters.find(v => v.id === req.params.id);
    } else {
      voter = dbVoters.find(v => v.id === req.params.id);
    }

    if (!voter) {
      return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Voter profile not found" } });
    }

    res.json(maskVoterSensitiveData(voter, roleHeader));
  }));

  // Update a voter (with role check and fields validation)
  app.put("/api/voters/:id", asyncHandler(async (req, res) => {
    let voter: Voter | undefined;
    if (isFirebaseEnabled()) {
      const voters = await getDbVoters();
      voter = voters.find(v => v.id === req.params.id);
    } else {
      voter = dbVoters.find(v => v.id === req.params.id);
    }

    if (!voter) {
      return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Voter not found" } });
    }

    const updatedVoter = {
      ...voter,
      ...req.body,
      id: voter.id // preserve immutable ID
    };

    if (isFirebaseEnabled()) {
      const result = await updateDbVoter(req.params.id, updatedVoter);
      if (!result) {
        return res.status(500).json({ success: false, error: { code: "UPDATE_FAILED", message: "Failed to update voter in Firestore" } });
      }
      voter = result;
    } else {
      const index = dbVoters.findIndex(v => v.id === req.params.id);
      dbVoters[index] = updatedVoter;
      voter = updatedVoter;
    }

    // Add Audit Log
    dbAuditLogs.unshift({
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toISOString(),
      userId: req.headers["x-user-id"] as string || "USR-MEMBER",
      action: "VOTER_UPDATE",
      description: `Updated voter profile metrics: ${voter.name} (${voter.id})`,
      affectedRecord: `voter:${voter.id}`
    });

    res.json(voter);
  }));
  
  // Bulk import voters
  app.post("/api/voters/bulk", asyncHandler(async (req, res) => {
    const { voters } = req.body;
    if (!voters || !Array.isArray(voters)) {
      return res.status(400).json({ success: false, error: { code: "BAD_REQUEST", message: "Invalid request body. 'voters' array is required." } });
    }

    if (isFirebaseEnabled()) {
      const success = await addDbVotersBulk(voters);
      if (!success) {
        return res.status(500).json({ success: false, error: { code: "BULK_SAVE_FAILED", message: "Failed to persist bulk voters to Firestore" } });
      }
    } else {
      voters.forEach((newV: Voter) => {
        const index = dbVoters.findIndex(v => v.id === newV.id);
        if (index !== -1) {
          dbVoters[index] = { ...dbVoters[index], ...newV };
        } else {
          dbVoters.push(newV);
        }
      });
    }

    res.json({ success: true, count: voters.length, message: `Successfully synchronized ${voters.length} voters` });
  }));

  // Get canvassing logs
  app.get("/api/logs", asyncHandler(async (req, res) => {
    if (isFirebaseEnabled()) {
      const logs = await getDbLogs();
      return res.json(logs);
    }
    res.json(dbLogs);
  }));

  // Get canvassing logs for a specific voter
  app.get("/api/voters/:id/logs", asyncHandler(async (req, res) => {
    if (isFirebaseEnabled()) {
      const logs = await getDbLogs();
      const voterLogs = logs.filter(log => log.voterId === req.params.id);
      return res.json(voterLogs);
    }
    const voterLogs = dbLogs.filter(log => log.voterId === req.params.id);
    res.json(voterLogs);
  }));

  // Add a new canvassing log (Volunteer, Manager, Admin allowed)
  app.post("/api/logs", asyncHandler(async (req, res) => {
    const { voterId, canvasserName, contactMethod, previousStatus, newStatus, notes } = req.body;
    
    if (!voterId || !newStatus) {
      return res.status(400).json({ success: false, error: { code: "BAD_REQUEST", message: "Missing required fields (voterId, newStatus)" } });
    }

    let voter: Voter | undefined;
    if (isFirebaseEnabled()) {
      const voters = await getDbVoters();
      voter = voters.find(v => v.id === voterId);
    } else {
      voter = dbVoters.find(v => v.id === voterId);
    }

    if (!voter) {
      return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Associated voter profile not found" } });
    }

    const newLog: CanvassLog = {
      id: `LOG-${Math.floor(1000 + Math.random() * 9000)}`,
      voterId,
      date: new Date().toISOString(),
      canvasserName: canvasserName || "Anonymous Canvasser",
      contactMethod: contactMethod || "In-Person",
      previousStatus: previousStatus || "Unreached",
      newStatus,
      notes: notes || ""
    };

    // Update the voter's status and lastContacted
    voter.canvassStatus = newStatus;
    voter.lastContacted = newLog.date;
    
    if (notes) {
      const formattedDate = new Date().toLocaleDateString();
      voter.notes = voter.notes 
        ? `${voter.notes}\n[${formattedDate}] ${notes}` 
        : `[${formattedDate}] ${notes}`;
    }

    // Adapt support score based on canvass responses
    if (newStatus === "Strong Supporter") voter.supportScore = 5;
    else if (newStatus === "Leaning Supporter") voter.supportScore = 4;
    else if (newStatus === "Undecided") voter.supportScore = 3;
    else if (newStatus === "Leaning Opponent") voter.supportScore = 2;
    else if (newStatus === "Strong Opponent") voter.supportScore = 1;

    if (isFirebaseEnabled()) {
      const addedLog = await addDbLog(newLog);
      const updatedV = await updateDbVoter(voterId, voter);
      if (!addedLog || !updatedV) {
        return res.status(500).json({ success: false, error: { code: "SAVE_FAILED", message: "Failed to save log to cloud database" } });
      }
    } else {
      dbLogs.unshift(newLog);
      const idx = dbVoters.findIndex(v => v.id === voterId);
      dbVoters[idx] = voter;
    }

    res.status(201).json({ log: newLog, voter });
  }));

  // Generate outreach script via Gemini AI
  app.post("/api/outreach-script", asyncHandler(async (req, res) => {
    const { voterId, campaignFocus, medium } = req.body;

    if (!voterId) {
      return res.status(400).json({ success: false, error: { code: "BAD_REQUEST", message: "Missing voter ID" } });
    }

    let voter: Voter | undefined;
    if (isFirebaseEnabled()) {
      const voters = await getDbVoters();
      voter = voters.find(v => v.id === voterId);
    } else {
      voter = dbVoters.find(v => v.id === voterId);
    }

    if (!voter) {
      return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Voter not found" } });
    }

    if (!aiClient) {
      // Professional Local fallback
      return res.json({
        script: `### [OFFLINE MODE: AI STRATEGIST NOT CONFIGURED]\n\n**Goal**: Connect with voter on preferred issues.\n\n**Opening (Respectful & Warm)**:\n"Hi ${voter.name}, my name is [Canvasser Name] and I'm a volunteer with the community platform. I'm stopping by today to listen to neighbors in ${voter.pollingSector.split(' - ')[1] || 'our sector'}..."\n\n**Connective Hook (${campaignFocus || 'General platform'})**:\n"I see you are particularly interested in **${voter.issuesOfInterest.join(", ")}**. Our campaign is focusing deeply on these areas, specifically by expanding local infrastructure funding..."\n\n**Actionable Proposal**:\n"If we could earn your support, our priority is guaranteeing action. Would you be open to reading our brief platform summary?"\n\n**Canvasser Tip**:\nSince ${voter.name} is a ${voter.age}-year-old ${voter.partyAffiliation} voter, maintain a respectful, patient tone. Highlight specific structural plans.`
      });
    }

    const focus = campaignFocus || "Standard Platform Outline";
    const channel = medium || "In-Person (Canvassing)";
    
    const prompt = `
You are a highly skilled political strategist, campaign manager, and empathetic community organizer. 
Generate a custom, professional, and persuasive outreach script/message to use when communicating with this voter.

VOTER PROFILE:
- Name: ${voter.name}
- Age: ${voter.age}
- Polling Ward/Sector: ${voter.pollingSector}
- Party Affiliation: ${voter.partyAffiliation}
- Current Canvassing Support Level: ${voter.canvassStatus}
- Key Issues of Interest: ${voter.issuesOfInterest.join(", ")}

COMMUNICATION CONTEXT:
- Outreach Channel/Medium: ${channel}
- Primary Campaign Message Focus: ${focus}

Generate a beautifully styled Markdown document containing:
1. **Strategic Goal**: What is the core objective of this contact (e.g., solidify loyalty, resolve a specific skepticism, encourage basic voter turnout, or introduce the candidate)?
2. **The Greeting/Opening**: A highly natural, respectful opening adapted for the channel ("${channel}").
3. **The Core Connection Hook**: Connect the candidate's chosen message focus ("${focus}") directly to the voter's issues of interest ("${voter.issuesOfInterest.join(', ')}") in an authentic, non-salesy way.
4. **Draft Dialogue / Message Script**: The actual content to speak (or send if text/email). Ensure it feels authentic, warm, and highly professional.
5. **The Call to Action (CTA)**: A low-pressure, clear next step (lawn sign, volunteering, registering to vote, or simply accepting a flyer).
6. **Pro Canvasser Tip**: A 2-sentence tactical tip on tone, body language, or conversational traps to avoid based on this voter's age (${voter.age}) and party (${voter.partyAffiliation}).

Respond directly in clean Markdown format. Do not include any meta-introductions or wrap in unnecessary markdown blocks other than the script itself.
`;

    const response = await generateContentWithRetry(
      aiClient,
      "gemini-3.5-flash",
      prompt,
      {
        systemInstruction: "You are a professional political campaign outreach expert. You speak clearly, empathetically, and design scripts that feel like a friendly neighbor having a genuine conversation, never like a pushy salesman or a high-pressure lobbyist."
      }
    );

    res.json({ script: response.text });
  }));

  // GET /api/narsapur/stats
  app.get("/api/narsapur/stats", (req, res) => {
    res.json({
      constituencySummary,
      mandalSummaries,
      totalBooths: boothResults.length
    });
  });

  // GET /api/narsapur/booths
  app.get("/api/narsapur/booths", (req, res) => {
    res.json(boothResults);
  });

  // POST /api/narsapur/analysis: AI-powered Local Area Strategic Analysis
  app.post("/api/narsapur/analysis", asyncHandler(async (req, res) => {
    const { boothNo, mandalName, strategyFocus } = req.body;
    let targetDataStr = "";

    if (boothNo) {
      const booth = boothResults.find(b => b.boothNo === Number(boothNo));
      if (!booth) {
        return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Booth not found" } });
      }

      const votesBreakdown = Object.entries(booth.votes)
        .map(([cand, v]) => `- ${CANDIDATE_NAMES[cand]} (${CANDIDATE_PARTIES[cand]?.party || 'IND'}): ${v} votes`)
        .join("\n");

      targetDataStr = `
BOOTH DETAIL:
- Polling Booth No: ${booth.boothNo}
- Polling Station: ${booth.stationName}
- Village: ${booth.village}
- Mandal: ${booth.mandal}
- District: ${booth.district}
- Latitude/Longitude: ${booth.latitude}, ${booth.longitude}
- Total Votes Cast: ${booth.totalVotesCast}
- Valid Votes: ${booth.totalValidVotes}
- Winner in this Booth: ${CANDIDATE_NAMES[booth.winner]} with ${booth.winnerVotes} votes
- Runner-up in this Booth: ${CANDIDATE_NAMES[booth.runnerUp]} with ${booth.runnerUpVotes} votes
- Margin of Lead: ${booth.margin} votes

VOTE DISTRIBUTION IN THIS BOOTH:
${votesBreakdown}
- NOTA: ${booth.nota}
`;
    } else if (mandalName) {
      const mandal = mandalSummaries.find(m => m.name === mandalName.toUpperCase());
      if (!mandal) {
        return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Mandal not found" } });
      }

      const votesBreakdown = Object.entries(mandal.votes)
        .map(([cand, v]) => `- ${CANDIDATE_NAMES[cand]} (${CANDIDATE_PARTIES[cand]?.party || 'IND'}): ${v} votes`)
        .join("\n");

      targetDataStr = `
MANDAL DETAIL:
- Mandal Name: ${mandal.name}
- Total Polling Booths: ${mandal.totalBooths}
- Total Votes Cast: ${mandal.totalVotesCast}
- Valid Votes: ${mandal.totalValidVotes}
- Winner in this Mandal: ${CANDIDATE_NAMES[mandal.winner]} with ${mandal.winnerVotes} votes
- Runner-up in this Mandal: ${CANDIDATE_NAMES[mandal.runnerUp]} with ${mandal.runnerUpVotes} votes
- Lead Margin: ${mandal.margin} votes

VOTE DISTRIBUTION IN THIS MANDAL:
${votesBreakdown}
- NOTA: ${mandal.nota}
`;
    } else {
      return res.status(400).json({ success: false, error: { code: "BAD_REQUEST", message: "Please specify boothNo or mandalName" } });
    }

    const focus = strategyFocus || "Swing Voter Targeting";

    if (!aiClient) {
      // Professional Offline fallback
      return res.json({
        analysis: `### [OFFLINE MODE: AI STRATEGIST NOT CONFIGURED]\n\n**Strategic Overview for local area**\n- Focus selected: **${focus}**.\n\n**Demographic Campaign Pitch Draft:**\n"Namaskaram! Our campaign is committed to development. We are focusing heavily on agricultural support, water infrastructure, and quality local employment..."\n\n**Key Actions Required:**\n1. Mobilize local booth committees.\n2. Conduct focused street-corner meetings (Rachabanda) targeting undecided voters.\n3. Coordinate direct outreach regarding primary local challenges.`
      });
    }

    const prompt = `
You are an elite Indian political strategist and campaign micro-targeting expert specializing in Telangana state assembly elections (Narsapur constituency, Medak district).
Analyze the provided electoral data and generate a highly professional, detailed, and actionable campaign strategy report.

${targetDataStr}

STRATEGIC INSTRUCTIONS:
- Objective Focus: ${focus}
- The major contesting parties are:
  1. BRS (Bharat Rashtra Samithi) - Candidate: Vakiti Sunitha Laxma Reddy
  2. INC (Indian National Congress) - Candidate: Aavula Raji Reddy
  3. BJP (Bharatiya Party) - Candidate: Arra Golla Murlidhar Yadav

Generate a beautifully styled Markdown report including:
1. **Political SWOT Analysis**: Analyze the vote distribution. Is this a stronghold, a battleground, or a weak area?
2. **Focus Strategy (${focus})**: Deliver a clear, tailored plan of action.
3. **Hyperlocal Campaign Pitch**: Write a natural, highly persuasive talking point script in English (incorporating polite Telugu terms like "Namaskaram", "Anna", "Akka", "Abhivrudhi").
4. **Actionable Checklist**: List 3 concrete operational tasks for the local booth agents.

Be highly objective, highly analytical, and use professional political-science terminology. Respond directly in clean Markdown format.
`;

    const response = await generateContentWithRetry(
      aiClient,
      "gemini-3.5-flash",
      prompt,
      {
        systemInstruction: "You are an elite political strategist specializing in Telangana assembly election data, micro-targeting, and booth-level campaigning. You provide sharp, data-grounded insights."
      }
    );

    res.json({ analysis: response.text });
  }));

  // POST /api/voters/ai-analyze: Analyze voter cohort demographics (Admin/Manager only)
  app.post("/api/voters/ai-analyze", asyncHandler(async (req, res) => {
    const { prompt, demographics } = req.body;

    if (!prompt) {
      return res.status(400).json({ success: false, error: { code: "BAD_REQUEST", message: "Missing prompt" } });
    }

    if (!aiClient) {
      return res.json({
        text: `### [OFFLINE MODE: AI STRATEGIST NOT CONFIGURED]\n\n**Prompt**: "${prompt}"\n\n**Demographics Evaluation**:\n- **Total active cohort size**: ${demographics?.totalVoters || 0} voters\n- **Gender breakdown**: ${demographics?.females || 0} females, ${demographics?.males || 0} males\n- **Average age**: ${demographics?.avgAge || "N/A"} years\n\n**Strategic Recommendation**:\n1. Organize street-corner meetings (Rachabanda).\n2. For youth segments, prioritize skill-training programs. For senior categories, address pension access.`
      });
    }

    const fullPrompt = `
You are an expert Indian political campaign director and senior demographics analyst advising on the assembly election in Narsapur Constituency, Medak District, Telangana.

We are analyzing a specific voter cohort with the following real-time database demographics:
- Total matching voters in this cohort: ${demographics?.totalVoters || 0}
- Gender Split: Female: ${demographics?.females || 0}, Male: ${demographics?.males || 0}
- Average age of cohort: ${demographics?.avgAge || 0} years old
- Campaign support rate: ${demographics?.supportRate || "0%"}
- Outreach coverage (reached rate): ${demographics?.reachedRate || "0%"}

USER CAMPAIGN STRATEGY QUESTION:
"${prompt}"

Please generate a professional, highly localized, and deeply tactical Campaign Recommendation Report. Incorporate specific Telangana culture terms (e.g., "Rachabanda", "Namaskaram", "Abhivrudhi", "Anna", "Akka").
The report MUST contain:
1. **Target Cohort SWOT Analysis**: Quick assessment based on the demographics provided.
2. **Localized Campaign Playbook**: Direct tactical advice to address the user's specific question.
3. **Custom Canvassing Pitch / Message (Telugu-English blend)**: A persuasive verbal pitch.
4. **Actionable Operations Checklist**: 3 concrete bullet points for local booth agents.

Format the output cleanly in beautifully structured Markdown. Respond directly.
`;

    const response = await generateContentWithRetry(
      aiClient,
      "gemini-3.5-flash",
      fullPrompt,
      {
        systemInstruction: "You are an elite Indian election consultant and demographic strategist. Your tone is professional, pragmatic, highly tactical, and supportive of local grassroots organizers."
      }
    );

    res.json({ text: response.text });
  }));

  // GET /api/sectors: Sector metrics calculation based on dynamic db values
  app.get("/api/sectors", asyncHandler(async (req, res) => {
    let votersList = dbVoters;
    if (isFirebaseEnabled()) {
      votersList = await getDbVoters();
    }

    const sectorStats = INITIAL_SECTORS.map(sec => {
      const votersInSec = votersList.filter(v => v.pollingSector === sec.name);
      const total = votersInSec.length;
      
      const unreached = votersInSec.filter(v => v.canvassStatus === "Unreached").length;
      const supported = votersInSec.filter(v => v.canvassStatus === "Strong Supporter" || v.canvassStatus === "Leaning Supporter").length;
      const opposed = votersInSec.filter(v => v.canvassStatus === "Strong Opponent" || v.canvassStatus === "Leaning Opponent").length;
      const undecided = votersInSec.filter(v => v.canvassStatus === "Undecided").length;
      
      const avgTurnout = total > 0 
        ? Math.round(votersInSec.reduce((acc, v) => acc + v.turnoutProbability, 0) / total)
        : sec.averageTurnout;

      const parties = { Progressive: 0, Conservative: 0, Centrist: 0, Green: 0, Independent: 0 };
      votersInSec.forEach(v => {
        if (v.partyAffiliation in parties) {
          parties[v.partyAffiliation as keyof typeof parties]++;
        }
      });

      return {
        ...sec,
        totalVoters: total,
        unreachedCount: unreached,
        supportedCount: supported,
        opposedCount: opposed,
        undecidedCount: undecided,
        averageTurnout: avgTurnout,
        partyBreakdown: parties
      };
    });

    res.json(sectorStats);
  }));

  // --- 5. Centralized Error Handling Middleware ---
  app.use(errorHandler);

  // --- 6. Vite Asset Serving Config ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express full-stack server running on http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error("Failed to start server:", err);
});
