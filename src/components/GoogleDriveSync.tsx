import React, { useState, useEffect } from "react";
import { 
  initAuth, 
  signInWithGoogle, 
  logoutGoogle, 
  getCachedAccessToken 
} from "../lib/firebaseClient";
import { listFolderFiles, getFileContent, DriveFile } from "../lib/googleDrive";
import { Voter } from "../types";
import { 
  FolderOpen, 
  FileSpreadsheet, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  UserCheck, 
  LogOut, 
  ArrowRight, 
  Download, 
  Sparkles, 
  ShieldAlert,
  Sliders
} from "lucide-react";

interface GoogleDriveSyncProps {
  onSyncComplete?: () => void;
}

export default function GoogleDriveSync({ onSyncComplete }: GoogleDriveSyncProps) {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [selectedFile, setSelectedFile] = useState<DriveFile | null>(null);
  const [downloadingFile, setDownloadingFile] = useState(false);
  const [fileContent, setFileContent] = useState<string | null>(null);
  
  // Parsed results preview
  const [parsedVoters, setParsedVoters] = useState<Voter[]>([]);
  const [previewHeaders, setPreviewHeaders] = useState<string[]>([]);
  const [previewRows, setPreviewRows] = useState<string[][]>([]);
  
  // Syncing state
  const [syncingToDb, setSyncingToDb] = useState(false);
  const [syncSuccess, setSyncSuccess] = useState<string | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Initialize Auth state
  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        if (!isDemoMode) {
          setCurrentUser(user);
          setAccessToken(token);
        }
        setLoadingAuth(false);
      },
      () => {
        if (!isDemoMode) {
          setCurrentUser(null);
          setAccessToken(null);
        }
        setLoadingAuth(false);
      }
    );
    return () => unsubscribe();
  }, [isDemoMode]);

  // Fetch files when token is available
  useEffect(() => {
    if (accessToken) {
      fetchFolderContents(accessToken);
    } else {
      setFiles([]);
    }
  }, [accessToken, isDemoMode]);

  const fetchFolderContents = async (token: string) => {
    setLoadingFiles(true);
    setError(null);
    try {
      if (isDemoMode) {
        await new Promise(resolve => setTimeout(resolve, 500));
        setFiles([
          { id: "demo-file-1", name: "narsapur_booth_1_to_20_voters.csv", mimeType: "text/csv", size: "20480", createdTime: new Date().toISOString() },
          { id: "demo-file-2", name: "hathnoora_mandal_voters_final.csv", mimeType: "text/csv", size: "15360", createdTime: new Date().toISOString() },
          { id: "demo-file-3", name: "kowdipally_village_surveys.csv", mimeType: "text/csv", size: "18432", createdTime: new Date().toISOString() },
        ]);
      } else {
        const driveFiles = await listFolderFiles(token);
        setFiles(driveFiles);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to list files in Google Drive folder.");
    } finally {
      setLoadingFiles(false);
    }
  };

  const handleLogin = async () => {
    setError(null);
    try {
      const result = await signInWithGoogle();
      if (result) {
        setCurrentUser(result.user);
        setAccessToken(result.accessToken);
        setIsDemoMode(false);
      }
    } catch (err: any) {
      console.error("Sign-in error:", err);
      const isNetworkError = err?.code === "auth/network-request-failed" || 
                            err?.message?.includes("network-request-failed") ||
                            String(err).includes("network-request-failed");
      const isPopupBlocked = err?.code === "auth/popup-blocked" ||
                            err?.message?.includes("popup-blocked") ||
                            String(err).includes("popup-blocked");
      
      if (isNetworkError) {
        setError(
          "Network Error (auth/network-request-failed): Connection to Firebase Authentication servers was blocked. " +
          "This is usually caused by an ad-blocker (such as uBlock Origin, Brave Shield, or AdBlock) blocking Firebase endpoints, " +
          "or the browser blocking third-party authentication frames in an iframe. " +
          "Please try: 1) Disabling your ad-blocker for this site, 2) Opening the app in a 'New Tab' using the button in AI Studio, or 3) Enabling Sandbox Demo Mode below to test the synchronization workflow."
        );
      } else if (isPopupBlocked) {
        setError("Popup Blocked: Your browser blocked the Google authentication popup. Please allow popups for this site and try again, or use Sandbox Demo Mode below.");
      } else {
        setError(`Failed to sign in with Google: ${err?.message || err}. You can also use Sandbox Demo Mode below to preview this feature.`);
      }
    }
  };

  const handleLogout = async () => {
    try {
      if (!isDemoMode) {
        await logoutGoogle();
      }
      setCurrentUser(null);
      setAccessToken(null);
      setSelectedFile(null);
      setFileContent(null);
      setParsedVoters([]);
      setSyncSuccess(null);
      setIsDemoMode(false);
    } catch (err: any) {
      setError("Failed to log out.");
    }
  };

  const enableDemoMode = () => {
    setIsDemoMode(true);
    setCurrentUser({
      displayName: "Demo Campaign Manager",
      email: "demo-strategist@narsapur-election.in",
      photoURL: ""
    });
    setAccessToken("demo-token-12345");
    setError(null);
    setSyncSuccess(null);
  };

  // Basic CSV simple parser helper
  const parseCSV = (csvText: string) => {
    const lines = csvText.split(/\r?\n/).filter(line => line.trim() !== "");
    if (lines.length === 0) return { headers: [], rows: [], voters: [] };

    // Function to parse a CSV row handling commas inside quotes
    const parseCSVRow = (rowText: string): string[] => {
      const result: string[] = [];
      let currentVal = "";
      let inQuotes = false;
      for (let i = 0; i < rowText.length; i++) {
        const char = rowText[i];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === "," && !inQuotes) {
          result.push(currentVal.trim().replace(/^"|"$/g, ""));
          currentVal = "";
        } else {
          currentVal += char;
        }
      }
      result.push(currentVal.trim().replace(/^"|"$/g, ""));
      return result;
    };

    const headers = parseCSVRow(lines[0]).map(h => h.trim());
    const rows = lines.slice(1, 11).map(line => parseCSVRow(line));

    // Convert CSV lines into schema-compatible Voter objects
    const voters: Voter[] = lines.slice(1).map((line, index) => {
      const values = parseCSVRow(line);
      const rowMap: Record<string, string> = {};
      headers.forEach((header, colIndex) => {
        rowMap[header.toLowerCase()] = values[colIndex] || "";
      });

      // Try matching standard keys
      const rawId = rowMap["id"] || rowMap["voter id"] || rowMap["voterid"] || rowMap["card no"] || rowMap["card_no"];
      const id = rawId ? rawId : `VT-${20000 + index}`;
      const name = rowMap["name"] || rowMap["voter name"] || rowMap["candidate"] || `Voter #${id}`;
      const rawAge = parseInt(rowMap["age"] || "", 10);
      const age = !isNaN(rawAge) ? rawAge : Math.floor(22 + Math.random() * 55);

      const rawGender = (rowMap["gender"] || rowMap["sex"] || "Male").toLowerCase();
      const gender: "Male" | "Female" | "Other" = 
        rawGender.startsWith("f") ? "Female" : rawGender.startsWith("o") ? "Other" : "Male";

      const address = rowMap["address"] || rowMap["location"] || rowMap["village"] || "Narsapur Constituency";
      const pollingSector = rowMap["polling sector"] || rowMap["sector"] || rowMap["booth"] || rowMap["ward"] || "Sector 1 - Core Narsapur";
      
      const rawParty = rowMap["party"] || rowMap["affiliation"] || rowMap["party affiliation"];
      const parties: Array<"Progressive" | "Conservative" | "Centrist" | "Green" | "Independent"> = [
        "Progressive", "Conservative", "Centrist", "Green", "Independent"
      ];
      const partyAffiliation = parties.find(p => p.toLowerCase() === String(rawParty).toLowerCase()) || "Centrist";

      const rawTurnout = parseInt(rowMap["turnout"] || rowMap["turnout probability"] || "", 10);
      const turnoutProbability = !isNaN(rawTurnout) ? rawTurnout : Math.floor(45 + Math.random() * 45);

      const rawSupport = parseInt(rowMap["support"] || rowMap["support score"] || "", 10);
      const supportScore = !isNaN(rawSupport) && rawSupport >= 1 && rawSupport <= 5 
        ? rawSupport 
        : Math.floor(1 + Math.random() * 5);

      const statuses: Array<"Strong Supporter" | "Leaning Supporter" | "Undecided" | "Leaning Opponent" | "Strong Opponent" | "Unreached"> = [
        "Strong Supporter", "Leaning Supporter", "Undecided", "Leaning Opponent", "Strong Opponent", "Unreached"
      ];
      const rawStatus = rowMap["status"] || rowMap["canvass status"];
      const canvassStatus = statuses.find(s => s.toLowerCase() === String(rawStatus).toLowerCase()) || "Unreached";

      const phone = rowMap["phone"] || rowMap["mobile"] || rowMap["contact"] || "+91 98480" + Math.floor(10000 + Math.random() * 90000);
      const email = rowMap["email"] || `${name.toLowerCase().replace(/\s+/g, "")}@example.com`;
      const notes = rowMap["notes"] || rowMap["remarks"] || "Imported dynamically from Google Drive record.";

      const rawIssues = rowMap["issues"] || rowMap["interests"] || rowMap["issues of interest"];
      const issuesOfInterest = rawIssues 
        ? rawIssues.split(";").map(i => i.trim()) 
        : ["Infrastructure", "Agriculture", "Employment"];

      return {
        id,
        name,
        age,
        gender,
        address,
        pollingSector,
        partyAffiliation,
        votingHistory: ["2023 General"],
        turnoutProbability,
        supportScore,
        canvassStatus,
        phone,
        email,
        notes,
        issuesOfInterest
      };
    });

    return { headers, rows, voters };
  };

  const handleSelectFile = async (file: DriveFile) => {
    if (!accessToken) return;
    setSelectedFile(file);
    setDownloadingFile(true);
    setError(null);
    setSyncSuccess(null);
    setFileContent(null);
    setParsedVoters([]);
    
    try {
      let content = "";
      if (isDemoMode) {
        await new Promise(resolve => setTimeout(resolve, 800));
        const demoCsvContents: Record<string, string> = {
          "demo-file-1": "Name,EPIC,Age,Gender,Phone,Mandal,Village,CanvassStatus\n" +
                         "Anil Kumar,TS8291038,34,Male,+91 98480 11223,Narsapur,Kowdipally,Strong Supporter\n" +
                         "Kalyani Dev,TS8291039,29,Female,+91 98480 11224,Narsapur,Hathnoora,Undecided\n" +
                         "Muralidhar Rao,TS8291040,62,Male,+91 98480 11225,Narsapur,Chilipched,Leaning Opponent\n" +
                         "Sailaja Reddy,TS8291041,45,Female,+91 98480 11226,Narsapur,Yeldurthy,Strong Supporter",
          "demo-file-2": "Name,EPIC,Age,Gender,Phone,Mandal,Village,CanvassStatus\n" +
                         "Suresh Goud,TS4839201,28,Male,+91 99590 55661,Hathnoora,Hathnoora Town,Leaning Supporter\n" +
                         "Bhagya Lakshmi,TS4839202,48,Female,+91 99590 55662,Hathnoora,Hathnoora Town,Strong Supporter\n" +
                         "Ramchander Rao,TS4839203,50,Male,+91 99590 55663,Hathnoora,Hathnoora Town,Undecided\n" +
                         "Krishna Murthy,TS4839204,67,Male,+91 99590 55664,Hathnoora,Hathnoora Town,Strong Opponent",
          "demo-file-3": "Name,EPIC,Age,Gender,Phone,Mandal,Village,CanvassStatus\n" +
                         "Venkatiah Chary,TS7482910,53,Male,+91 94405 99881,Kowdipally,Kowdipally Village,Undecided\n" +
                         "Radha Bai,TS7482911,41,Female,+91 94405 99882,Kowdipally,Kowdipally Village,Strong Supporter\n" +
                         "Prabhakar Reddy,TS7482912,38,Male,+91 94405 99883,Kowdipally,Kowdipally Village,Leaning Opponent\n" +
                         "Satyavathi,TS7482913,60,Female,+91 94405 99884,Kowdipally,Kowdipally Village,Strong Supporter",
        };
        content = demoCsvContents[file.id] || demoCsvContents["demo-file-1"];
      } else {
        content = await getFileContent(accessToken, file);
      }
      setFileContent(content);
      
      const parsed = parseCSV(content);
      setPreviewHeaders(parsed.headers);
      setPreviewRows(parsed.rows);
      setParsedVoters(parsed.voters);
    } catch (err: any) {
      console.error(err);
      setError(`Failed to read/download selected file. Details: ${err.message}`);
    } finally {
      setDownloadingFile(false);
    }
  };

  const executeBulkImport = async () => {
    if (parsedVoters.length === 0) return;
    setSyncingToDb(true);
    setError(null);
    setShowConfirmModal(false);

    try {
      const response = await fetch("/api/voters/bulk", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ voters: parsedVoters })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Import service failed (${response.status}): ${errText}`);
      }

      const resData = await response.json();
      setSyncSuccess(`Success! ${resData.count} voter records from "${selectedFile?.name}" have been successfully merged & saved to your database.`);
      
      if (onSyncComplete) {
        onSyncComplete();
      }
    } catch (err: any) {
      console.error(err);
      setError(`Failed to import voters: ${err.message}`);
    } finally {
      setSyncingToDb(false);
    }
  };

  if (loadingAuth) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center flex flex-col items-center justify-center min-h-[300px]">
        <RefreshCw className="w-8 h-8 text-pink-600 animate-spin mb-4" />
        <p className="text-slate-600 font-medium">Validating Google Drive permissions...</p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
      {/* Header Banner */}
      <div className="bg-slate-950 p-6 text-white border-b border-slate-900 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight flex items-center gap-2">
            <FolderOpen className="w-5 h-5 text-pink-500" />
            <span>Narsapur Booth Voters Sync</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            Authorize and sync real-time booth-level voter listings directly from the verified Narsapur Google Drive folder.
          </p>
        </div>

        {currentUser ? (
          <div className="flex items-center gap-3 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 self-start md:self-auto">
            {currentUser.photoURL ? (
              <img 
                src={currentUser.photoURL} 
                alt={currentUser.displayName} 
                className="w-8 h-8 rounded-full border border-pink-500/30"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-pink-600 flex items-center justify-center text-xs font-bold text-white">
                {currentUser.displayName ? currentUser.displayName[0] : "U"}
              </div>
            )}
            <div className="text-left">
              <p className="text-xs font-bold text-slate-200">{currentUser.displayName || "Google Operator"}</p>
              <p className="text-[10px] text-slate-400 font-mono">{currentUser.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="text-slate-400 hover:text-red-400 transition-colors p-1 rounded-lg ml-2 cursor-pointer"
              title="Disconnect Google Account"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={handleLogin}
            className="gsi-material-button self-start md:self-auto shadow-sm cursor-pointer"
          >
            <div className="gsi-material-button-state"></div>
            <div className="gsi-material-button-content-wrapper">
              <div className="gsi-material-button-icon">
                <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                </svg>
              </div>
              <span className="gsi-material-button-contents font-semibold">Sign in with Google</span>
            </div>
          </button>
        )}
      </div>

      {/* Main Interface */}
      <div className="p-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 flex items-start gap-3 mb-6">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold">Operation Error</p>
              <p className="text-xs mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {syncSuccess && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-5 flex items-start gap-3 mb-6">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold">Sync Successful</p>
              <p className="text-xs mt-1 leading-relaxed">{syncSuccess}</p>
            </div>
          </div>
        )}

        {!currentUser ? (
          <div className="py-12 text-center max-w-xl mx-auto flex flex-col items-center">
            <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-500 mx-auto mb-4 border border-slate-200/80">
              <FolderOpen className="w-8 h-8" />
            </div>
            <h3 className="font-bold text-slate-800 text-sm">Connect Google Drive Folder</h3>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed max-w-md">
              To proceed with syncing, please connect your authorized Google account. This secures read-only access to files in the Narsapur assembly data folder.
            </p>
            
            <div className="flex flex-wrap items-center justify-center gap-4 mt-5">
              <button
                onClick={handleLogin}
                className="inline-flex items-center gap-2 bg-pink-600 hover:bg-pink-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs shadow-md shadow-pink-500/10 cursor-pointer"
              >
                <span>Connect Drive Directory</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              
              <button
                onClick={enableDemoMode}
                className="inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-5 py-2.5 rounded-xl text-xs border border-slate-200/80 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-pink-500 animate-pulse" />
                <span>Try Sandbox Demo Mode</span>
              </button>
            </div>

            {error && (error.includes("network-request-failed") || error.includes("Network Error")) && (
              <div className="mt-8 p-5 bg-slate-50 border border-slate-200 rounded-xl text-left max-w-md w-full animate-in fade-in slide-in-from-bottom-2 duration-200">
                <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5 mb-2">
                  <ShieldAlert className="w-4 h-4 text-pink-500" />
                  <span>Troubleshooting Authentication</span>
                </p>
                <ul className="text-[11px] text-slate-500 list-disc list-inside space-y-1.5 leading-relaxed">
                  <li><strong>Ad Blockers / Brave Shield</strong>: Extensions like uBlock Origin or Brave's built-in shield block Firebase identity domains. Try turning them off for this page.</li>
                  <li><strong>Iframe Environment</strong>: Browsers restrict cookie access inside sandboxed iframes. Try clicking the <strong>"Open in New Tab"</strong> button in the upper right corner.</li>
                  <li><strong>Bypass Auth</strong>: You can click the <strong>Try Sandbox Demo Mode</strong> button above to load local mock CSVs and fully experience the sync behavior.</li>
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* File list pane (Left 5/12) */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Folder File Directory</span>
                <button
                  onClick={() => accessToken && fetchFolderContents(accessToken)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                  title="Refresh File List"
                  disabled={loadingFiles}
                >
                  <RefreshCw className={`w-4 h-4 ${loadingFiles ? "animate-spin" : ""}`} />
                </button>
              </div>

              {loadingFiles ? (
                <div className="border border-slate-200 rounded-xl p-8 text-center flex flex-col items-center justify-center bg-slate-50/50">
                  <RefreshCw className="w-6 h-6 text-slate-400 animate-spin mb-2" />
                  <p className="text-xs text-slate-500 font-medium">Scanning Google Drive files...</p>
                </div>
              ) : files.length === 0 ? (
                <div className="border border-slate-200/80 border-dashed rounded-xl p-8 text-center bg-slate-50/50">
                  <p className="text-xs text-slate-400 font-semibold">No booth voters data files found in folder.</p>
                  <p className="text-[10px] text-slate-400 mt-1">Ensure spreadsheets or CSV documents are uploaded to the folder.</p>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-[350px] overflow-y-auto">
                  {files.map((file) => {
                    const isSelected = selectedFile?.id === file.id;
                    return (
                      <button
                        key={file.id}
                        onClick={() => handleSelectFile(file)}
                        className={`w-full text-left p-3.5 flex items-center gap-3 transition-colors ${
                          isSelected 
                            ? "bg-pink-50/75 hover:bg-pink-50" 
                            : "hover:bg-slate-50/50"
                        }`}
                      >
                        <div className={`p-2 rounded-lg shrink-0 ${
                          isSelected ? "bg-pink-100 text-pink-700" : "bg-slate-100 text-slate-500"
                        }`}>
                          <FileSpreadsheet className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className={`text-xs font-bold truncate ${
                            isSelected ? "text-pink-900" : "text-slate-800"
                          }`}>
                            {file.name}
                          </p>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            {file.size ? `${(parseInt(file.size, 10) / 1024).toFixed(1)} KB` : "Google Sheet"} 
                            <span className="mx-1">•</span> 
                            {file.createdTime ? new Date(file.createdTime).toLocaleDateString() : "Unknown date"}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Parsing/Import Details Panel (Right 7/12) */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              {!selectedFile ? (
                <div className="border border-slate-200/80 border-dashed rounded-2xl p-12 text-center flex flex-col items-center justify-center bg-slate-50/30 h-full min-h-[300px]">
                  <FileSpreadsheet className="w-10 h-10 text-slate-300 mb-3" />
                  <h4 className="font-bold text-slate-700 text-xs">No File Selected</h4>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm">
                    Select any voter register sheet from the directory to download, parse, and review records before syncing.
                  </p>
                </div>
              ) : downloadingFile ? (
                <div className="border border-slate-200 rounded-2xl p-12 text-center flex flex-col items-center justify-center bg-slate-50/50 h-full min-h-[300px]">
                  <Download className="w-8 h-8 text-pink-500 animate-bounce mb-3" />
                  <h4 className="font-bold text-slate-700 text-xs">Downloading & Parsing File</h4>
                  <p className="text-xs text-slate-400 mt-1 font-medium font-mono">{selectedFile.name}</p>
                </div>
              ) : (
                <div className="flex flex-col gap-5">
                  {/* File Metadata Card */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">Selected Data File</p>
                      <h4 className="font-bold text-slate-800 text-xs mt-0.5">{selectedFile.name}</h4>
                      <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-pink-500" />
                        <span>Parsed <strong>{parsedVoters.length}</strong> voter records successfully.</span>
                      </p>
                    </div>

                    <button
                      onClick={() => setShowConfirmModal(true)}
                      className="bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-sm shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>Sync to Intelligence Hub</span>
                    </button>
                  </div>

                  {/* Voters Preview Table */}
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="bg-slate-100 border-b border-slate-200/80 px-4 py-2.5 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                        <Sliders className="w-3.5 h-3.5 text-pink-500" />
                        <span>File Preview (First 10 records)</span>
                      </span>
                      <span className="text-[10px] bg-slate-200 text-slate-600 px-2 py-0.5 rounded font-bold uppercase font-mono">
                        {previewHeaders.length} Columns
                      </span>
                    </div>

                    <div className="overflow-x-auto max-h-[220px]">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-[10px] text-slate-400 font-bold uppercase font-mono">
                            {previewHeaders.map((header, idx) => (
                              <th key={idx} className="p-2.5 font-bold whitespace-nowrap">{header}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-[11px] text-slate-600 font-medium">
                          {previewRows.map((row, rowIdx) => (
                            <tr key={rowIdx} className="hover:bg-slate-50/50">
                              {row.map((cell, cellIdx) => (
                                <td key={cellIdx} className="p-2.5 truncate max-w-[150px]" title={cell}>
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full shadow-xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="bg-slate-950 p-4 border-b border-slate-900 flex items-center gap-2.5 text-white">
              <ShieldAlert className="w-5 h-5 text-pink-500" />
              <h3 className="font-bold text-sm">Constituency Sync Confirmation</h3>
            </div>
            
            <div className="p-6">
              <div className="p-3.5 bg-pink-50/50 border border-pink-100 rounded-xl text-pink-800 text-xs mb-4">
                <p className="font-bold">Important Notice</p>
                <p className="mt-1 leading-relaxed">
                  You are about to merge and overwrite existing data profiles with <strong>{parsedVoters.length}</strong> new voter listings from <strong>"{selectedFile?.name}"</strong>.
                </p>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                This operation is authorized under your connected Google account. Voter history, turnouts, and polling sector statistics will update dynamically across all Medak and Narsapur dashboards.
              </p>
            </div>

            <div className="bg-slate-50 border-t border-slate-100 px-6 py-4 flex items-center justify-end gap-3">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 px-4 py-2 border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={executeBulkImport}
                disabled={syncingToDb}
                className="bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-md shadow-pink-500/10 flex items-center gap-1.5 cursor-pointer"
              >
                {syncingToDb ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Syncing...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirm & Sync Data</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
