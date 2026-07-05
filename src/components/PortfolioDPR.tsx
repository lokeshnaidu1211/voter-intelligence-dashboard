import React, { useState } from 'react';
import { 
  Award, FileText, Download, Copy, Printer, CheckCircle2, Shield, Eye, Lock, Server, 
  Database, Cpu, Share2, Sparkles, FolderSync, Users, ArrowRight, Layout, Info, HardDrive
} from 'lucide-react';

export default function PortfolioDPR() {
  const [activeSubTab, setActiveSubTab] = useState<'study' | 'dpr' | 'markdown'>('study');
  const [copied, setCopied] = useState(false);

  const copyMarkdown = () => {
    navigator.clipboard.writeText(markdownContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadMarkdown = () => {
    const element = document.createElement("a");
    const file = new Blob([markdownContent], {type: 'text/markdown'});
    element.href = URL.createObjectURL(file);
    element.download = "Narsapur_Election_Hub_DPR.md";
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handlePrint = () => {
    window.print();
  };

  const markdownContent = `# Detailed Project Report (DPR): Narsapur Election Intelligence Hub

## 1. Project Overview & Context
* **Project Name**: Narsapur Assembly Constituency Election Intelligence Hub
* **Industry Sector**: Government Technology (GovTech) / CivicTech / Election Campaign Management
* **Target Users**: Campaign Strategists, Constituency In-charges, Ground Volunteers, and Political Administrators
* **Core Mandate**: Aggregating historical election outcomes (2023 General Assembly) and integrating real-time ground-level canvassing intelligence to optimize volunteer allocation and secure swing booths.

---

## 2. Executive Summary & Problem Statement
Democratic campaigns operate under massive logistical constraints. Ground campaigns frequently suffer from:
1. **Data Fragmentation**: Historical booth-level records are siloed in printed PDFs or isolated local spreadsheets.
2. **Poor Field Intelligence**: Volunteers are deployed arbitrarily rather than being targeted to high-yield "swing booths."
3. **Security Risks**: Exposing raw voter lists with Personally Identifiable Information (PII) violates privacy guidelines and compromises campaign security.
4. **Integration Overhead**: Synchronizing field surveys with centralized databases requires tedious manual re-entry.

### The Solution:
The **Narsapur Constituency Election Intelligence Hub** resolves these issues by marrying an interactive geographic dashboard with high-security role-based access controls, real-time Google Drive sync, and automated AI strategy formulation driven by Gemini models.

---

## 3. Technology Stack & System Architecture
* **Frontend UI**: React 19, TypeScript, Tailwind CSS, Lucide Icons
* **Data Visualization**: Recharts (fully responsive SVG analytics engine)
* **Backend Services**: Node.js, Express.js (custom microservices)
* **Cloud Storage & Database**: Firebase Firestore (durable cloud state), Google Authentication, Local File Fallbacks
* **APIs & SDKs**: Google Drive API (OAuth 2.0 flow), Google GenAI SDK (Gemini API)
* **Build System**: Vite, ESBuild (bundles backend into single CommonJS file)

---

## 4. Architectural Highlights & Solved Engineering Wins

### A. Strict Role-Based Access Control (RBAC) & PII Protection
Adhering to strict data compliance guidelines, the system implements a server-enforced security middleware:
* **Admin**: Unrestricted read/write access to all voter records, volunteer tables, and system configurations.
* **Manager**: Write-access to voter statuses and volunteer registries. No access to database deletes or credential configuration.
* **Volunteer**: Field-access to update canvassing statuses. Personal contact info (Phone, EPIC IDs) of voters is fully masked with asterisks.
* **Read-Only (Observer)**: Fully masked view with zero edit capabilities. Perfect for external auditors or high-level observers.

### B. Dynamic Google Drive File Synchronization
* **Google OAuth 2.0 Integration**: Implements secure popup-based Google authentication to acquire authorized read-only Drive access tokens.
* **Live CSV Parsing**: Crawls specifically named folders, loads voter registries, parses standard delimited text, and streams clean JSON data directly into the central database.
* **Sandbox Demo Mode**: Implements a robust local sandbox to demonstrate synchronization flows seamlessly even when browser security environments block cross-origin iframes.

### C. Recharts-Driven Analytical Drilling
* **Interactive Mandal Breakdowns**: Provides high-level visual charts representing BRS, INC, and BJP voting trends.
* **Margin Scatterings**: Isolates "Strongholds" vs "Vulnerable Areas" using margin filters, allowing campaign managers to dynamically isolate booths won or lost by under 150 votes.

### D. Gemini-Powered Playbook Generation
Using actual, real-time booth-level aggregate data, the system feeds structural variables to the Gemini API to formulate hyper-localized strategies, including focus regions, targeted demographics, and specific canvassing scripts.

---

## 5. Central Database Schema (Firestore Models)
### Collection: \`booths\`
\`\`\`typescript
interface BoothResult {
  boothNo: number;
  location: string;
  mandal: "Narsapur" | "Hathnoora" | "Kowdipally" | "Chilipched" | "Yeldurthy";
  totalVoters: number;
  votesPolled: number;
  winner: string;
  runnerUp: string;
  margin: number;
  brsVotes: number;
  incVotes: number;
  bjpVotes: number;
  lat: number;
  lng: number;
}
\`\`\`

### Collection: \`voters\`
\`\`\`typescript
interface Voter {
  id: string;
  name: string;
  epicNo: string;
  age: number;
  gender: "Male" | "Female" | "Other";
  phone: string;
  mandal: string;
  village: string;
  boothNo: number;
  canvassStatus: "Strong Supporter" | "Leaning Supporter" | "Undecided" | "Leaning Opponent" | "Strong Opponent";
  assignedVolunteerId?: string;
  updatedAt: string;
}
\`\`\`

### Collection: \`volunteers\`
\`\`\`typescript
interface Volunteer {
  id: string;
  name: string;
  phone: string;
  status: "Active" | "Inactive" | "On-Leave";
  assignedBooths: number[];
  votersCanvassed: number;
}
\`\`\`

---

## 6. Social Impact & Deployment Assessment
* **Ground Acceleration**: Reduces data entry delay from weeks to seconds by syncing directly from Google Sheets.
* **Tactical Precision**: Campaign managers can identify and focus volunteer resources on 23 critical "swing booths" in Hathnoora and Yeldurthy mandals.
* **Privacy Safeguards**: Fully compliant with local election laws by hiding raw citizen contacts from external temporary field-workers.
`;

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto">
      {/* Inject specialized CSS styles for print layouts */}
      <style>{`
        @media print {
          /* General Page Adjustments */
          body {
            background-color: white !important;
            color: black !important;
            font-family: "Georgia", serif !important;
          }
          /* Hide non-printable app navigation elements */
          #app-root, #main-header, #tabs-bar, #main-footer, .no-print, button, select, nav {
            display: none !important;
          }
          /* Show print-only block with full width */
          #print-section {
            display: block !important;
            width: 100% !important;
            position: absolute;
            left: 0;
            top: 0;
            margin: 0;
            padding: 1.5in !important;
            background: white !important;
          }
          /* Page breaking styles */
          .dpr-page {
            page-break-after: always;
            clear: both;
          }
          .dpr-page:last-child {
            page-break-after: avoid;
          }
          h1 {
            font-size: 24pt !important;
            line-height: 1.2 !important;
            margin-bottom: 20pt !important;
          }
          h2 {
            font-size: 16pt !important;
            margin-top: 24pt !important;
            margin-bottom: 12pt !important;
            border-bottom: 1px solid #000 !important;
            padding-bottom: 4pt !important;
          }
          h3 {
            font-size: 13pt !important;
            margin-top: 14pt !important;
            margin-bottom: 8pt !important;
          }
          p, li {
            font-size: 11pt !important;
            line-height: 1.6 !important;
            color: #111 !important;
          }
          table {
            width: 100% !important;
            border-collapse: collapse !important;
            margin-top: 12pt !important;
            margin-bottom: 12pt !important;
          }
          th, td {
            border: 1px solid #444 !important;
            padding: 6pt !important;
            text-align: left !important;
            font-size: 10pt !important;
          }
          th {
            background-color: #f0f0f0 !important;
            font-weight: bold !important;
          }
          code, pre {
            font-family: "Courier New", monospace !important;
            font-size: 9.5pt !important;
            background: #fafafa !important;
            border: 1px solid #ddd !important;
            padding: 8pt !important;
            display: block !important;
            white-space: pre-wrap !important;
          }
        }
      `}</style>

      {/* Main Container */}
      <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm no-print">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400 rounded-xl">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-800 dark:text-slate-100">Portfolio & Detailed Project Report (DPR) Hub</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Present this GovTech election dashboard on your personal portfolio, resume, or GitHub.
              </p>
            </div>
          </div>

          {/* Sub-navigation & Operations */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setActiveSubTab('study')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === 'study'
                  ? "bg-slate-900 text-white dark:bg-slate-800"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
              }`}
            >
              <Layout className="w-4 h-4 inline mr-1.5" />
              Interactive Case Study
            </button>
            <button
              onClick={() => setActiveSubTab('dpr')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === 'dpr'
                  ? "bg-slate-900 text-white dark:bg-slate-800"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
              }`}
            >
              <FileText className="w-4 h-4 inline mr-1.5" />
              PDF Print Preview (DPR)
            </button>
            <button
              onClick={() => setActiveSubTab('markdown')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === 'markdown'
                  ? "bg-slate-900 text-white dark:bg-slate-800"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
              }`}
            >
              <Download className="w-4 h-4 inline mr-1.5" />
              Export Markdown
            </button>
          </div>
        </div>

        {/* ==================== SUB-TAB 1: CASE STUDY VIEW ==================== */}
        {activeSubTab === 'study' && (
          <div className="mt-6 flex flex-col gap-6 animate-in fade-in duration-200">
            {/* Project Quick Overview Banner */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/60 rounded-2xl">
                <span className="text-[10px] font-black uppercase text-pink-600 dark:text-pink-400 block mb-1">Architecture</span>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100 block">Full-Stack (Vite + Express)</span>
                <span className="text-xs text-slate-400 mt-1 block">Separated REST API proxy server & static build</span>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/60 rounded-2xl">
                <span className="text-[10px] font-black uppercase text-pink-600 dark:text-pink-400 block mb-1">Durable Storage</span>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100 block">Firebase Firestore DB</span>
                <span className="text-xs text-slate-400 mt-1 block">Real-time synced collections with robust queries</span>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/60 rounded-2xl">
                <span className="text-[10px] font-black uppercase text-pink-600 dark:text-pink-400 block mb-1">External Integration</span>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100 block">Google Drive & Sheets API</span>
                <span className="text-xs text-slate-400 mt-1 block">OAuth 2.0 token security & instant CSV parsing</span>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/60 rounded-2xl">
                <span className="text-[10px] font-black uppercase text-pink-600 dark:text-pink-400 block mb-1">Artificial Intelligence</span>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100 block">Gemini 1.5 Flash Model</span>
                <span className="text-xs text-slate-400 mt-1 block">Automated polling booth SWOT & localized scripts</span>
              </div>
            </div>

            {/* In-depth Narrative Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column: Solution Narrative */}
              <div className="lg:col-span-2 flex flex-col gap-6">
                <div className="bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800/60 rounded-2xl p-6">
                  <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 mb-3">
                    <Info className="w-4 h-4 text-pink-500" />
                    <span>The Problem & Impact Statement</span>
                  </h3>
                  <div className="text-xs text-slate-500 leading-relaxed space-y-3">
                    <p>
                      In modern political administration and democratic elections, ground campaign coordinators struggle with extreme <strong>data asymmetry</strong>. Historical constituency data (such as the 2023 Telangana assembly outputs) is released in static PDF formats, which cannot easily be filtered, sorted, or dynamically crossed-referenced with live field surveys.
                    </p>
                    <p>
                      Furthermore, field workers frequently have zero coordinate maps to find critical booths, and exposing raw voter records (EPIC numbers, personal phone numbers) to temporary volunteers violates global security principles.
                    </p>
                    <p>
                      This system was engineered as a <strong>GovTech solution</strong>—combining real election results from Medak district with real-time Firestore synchronization, customizable role access, and dynamic file synchronization.
                    </p>
                  </div>
                </div>

                <div className="bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800/60 rounded-2xl p-6">
                  <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 mb-4">
                    <Server className="w-4 h-4 text-indigo-500" />
                    <span>Architectural Engineering Layout</span>
                  </h3>
                  <div className="space-y-4">
                    <div className="flex gap-3">
                      <div className="w-8 h-8 rounded-lg bg-pink-100 dark:bg-pink-900/30 flex items-center justify-center text-pink-600 dark:text-pink-400 shrink-0 font-bold text-xs">
                        1
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">Strict Server-Client Data Separation</h4>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                          All third-party endpoints and API integrations are managed via a Node/Express backend proxying Firestore transactions and securely holding Gemini keys on the server to prevent browser leaks.
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex gap-3">
                      <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0 font-bold text-xs">
                        2
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">Live OAuth crawling with Sandbox Resilience</h4>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                          Integrates Google OAuth flow to fetch voter sheets. Implements an automatic sandbox fallback mechanism when browser environments isolate cookies inside iframes, maintaining uninterrupted product testing.
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 font-bold text-xs">
                        3
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">Dynamic UI Masking Middleware</h4>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                          Implements Role-Based Access Controls (RBAC) reflecting realistic government compliance. Field volunteers see fully masked EPIC numbers and randomized voter contact formats automatically.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Key Metrics & Deliverables */}
              <div className="flex flex-col gap-6">
                <div className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-850 shadow-sm relative overflow-hidden">
                  <div className="absolute right-0 top-0 w-32 h-32 bg-pink-500/10 rounded-full blur-2xl"></div>
                  <h3 className="text-xs font-black uppercase text-pink-500 tracking-wider flex items-center gap-1.5">
                    <Award className="w-4 h-4" />
                    <span>Hiring Manager Quick-Take</span>
                  </h3>
                  <p className="text-sm font-black mt-3 leading-snug">
                    "This project showcases production-ready full-stack competence, focusing on security, strict compliance, and integration mechanics."
                  </p>
                  
                  <div className="mt-6 space-y-3.5 border-t border-slate-800 pt-5">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold block">Engineering Complexity:</span>
                      <span className="text-xs text-slate-200 font-semibold mt-0.5 block">High (RBAC, API Integration, Custom Express Proxy)</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold block">Best Practises Applied:</span>
                      <span className="text-xs text-slate-200 font-semibold mt-0.5 block">Lazy API Initializers, Clean Enums, SVG Map Resizing</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold block">Production Readiness:</span>
                      <span className="text-xs text-slate-200 font-semibold mt-0.5 block">Fully compiles with TypeScript strict mode, optimized build bundle</span>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800/60 rounded-2xl p-5">
                  <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider mb-3">Database Collection Maps</h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between p-2 bg-white dark:bg-slate-950 rounded-xl border border-slate-200/50 dark:border-slate-800/50">
                      <span className="font-mono font-bold text-slate-700 dark:text-slate-300">/voters</span>
                      <span className="text-[10px] bg-pink-50 dark:bg-pink-900/20 text-pink-600 dark:text-pink-400 px-2 py-0.5 rounded font-black">CANVASS STATE</span>
                    </div>
                    <div className="flex items-center justify-between p-2 bg-white dark:bg-slate-950 rounded-xl border border-slate-200/50 dark:border-slate-800/50">
                      <span className="font-mono font-bold text-slate-700 dark:text-slate-300">/booths</span>
                      <span className="text-[10px] bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 px-2 py-0.5 rounded font-black">VOTE SPLITS</span>
                    </div>
                    <div className="flex items-center justify-between p-2 bg-white dark:bg-slate-950 rounded-xl border border-slate-200/50 dark:border-slate-800/50">
                      <span className="font-mono font-bold text-slate-700 dark:text-slate-300">/volunteers</span>
                      <span className="text-[10px] bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded font-black">ASSIGNMENTS</span>
                    </div>
                    <div className="flex items-center justify-between p-2 bg-white dark:bg-slate-950 rounded-xl border border-slate-200/50 dark:border-slate-800/50">
                      <span className="font-mono font-bold text-slate-700 dark:text-slate-300">/audit_logs</span>
                      <span className="text-[10px] bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded font-black">COMPLIANCE</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== SUB-TAB 2: PRINT PREVIEW (DPR) ==================== */}
        {activeSubTab === 'dpr' && (
          <div className="mt-6 flex flex-col gap-6 animate-in fade-in duration-200">
            {/* Control Panel */}
            <div className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Info className="text-pink-500 w-5 h-5 shrink-0" />
                <p className="text-xs text-slate-500 leading-relaxed">
                  This preview renders the official <strong>Detailed Project Report (DPR)</strong> format. Click <strong>Print / Save as PDF</strong> to generate a print-ready A4 document. The browser will automatically hide all UI navigation.
                </p>
              </div>
              <button
                onClick={handlePrint}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-pink-600 hover:bg-pink-700 text-white font-bold px-4 py-2 rounded-xl text-xs shadow-md shadow-pink-500/10 cursor-pointer shrink-0 transition"
              >
                <Printer className="w-4 h-4" />
                <span>Print / Save as PDF</span>
              </button>
            </div>

            {/* Simulated Paper Sheets */}
            <div className="border border-slate-200 dark:border-slate-800 shadow-xl rounded-2xl bg-white text-slate-900 p-8 sm:p-16 max-w-4xl mx-auto w-full font-serif leading-relaxed text-sm">
              
              {/* PAGE 1: TITLE PAGE */}
              <div className="dpr-page flex flex-col justify-between min-h-[8in] border-b border-dashed border-slate-200 pb-12">
                <div className="text-center mt-12">
                  <span className="text-xs font-sans tracking-widest uppercase font-bold text-pink-600 block mb-4">DETAILED PROJECT REPORT (DPR)</span>
                  <h1 className="text-3xl font-bold text-slate-900 tracking-tight leading-tight mt-2">
                    NARSAPUR CONSTITUENCY ELECTION INTELLIGENCE HUB
                  </h1>
                  <p className="text-md text-slate-500 font-sans mt-4 max-w-lg mx-auto leading-relaxed">
                    A High-Security GovTech Platform for Real-Time Canvassing Management, Dynamic Google Drive Synchronization, and Generative Campaign Formulation.
                  </p>
                  <div className="w-16 h-1 bg-pink-600 mx-auto my-8"></div>
                </div>

                <div className="grid grid-cols-2 gap-8 text-xs font-sans text-slate-500 max-w-md mx-auto pt-12">
                  <div>
                    <span className="font-bold text-slate-700 block uppercase tracking-wider mb-1">Prepared For</span>
                    <span>Hiring Directors, GovTech Evaluators, and Technical Campaign Advisors</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-700 block uppercase tracking-wider mb-1">Core Tech Stack</span>
                    <span>React, Express, Firebase Firestore, Google Drive APIs, Gemini LLM SDK</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-700 block uppercase tracking-wider mb-1">Developer Credentials</span>
                    <span>Full-Stack Software Architect</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-700 block uppercase tracking-wider mb-1">Date of Compilation</span>
                    <span>July 2026 (Narsapur Election Model Cycle)</span>
                  </div>
                </div>
              </div>

              {/* PAGE 2: SYNOPSIS & ARCHITECTURE */}
              <div className="dpr-page py-12 border-b border-dashed border-slate-200">
                <h2 className="text-lg font-bold border-b border-slate-900 pb-2 mb-6">1. Executive Synopsis & Structural Challenges</h2>
                <p className="mb-4">
                  Political campaigns in developing democratic regions often navigate severe data siloes. The Election Commission of India publishes booth-level results as static image-based PDFs, which are historically isolated from daily door-to-door ground canvassing databases.
                </p>
                <p className="mb-6">
                  This report outlines the design of the **Narsapur Election Intelligence Hub**, which synchronizes historic polling data with active volunteer operations across the five mandals of Medak district (Narsapur, Hathnoora, Kowdipally, Chilipched, Yeldurthy).
                </p>

                <h3 className="font-bold text-slate-800 mb-3 mt-6">2. Technical Architecture & System Topography</h3>
                <p className="mb-4">
                  The application is engineered on a decoupled, full-stack architecture running inside a cloud-hosted sandbox environment:
                </p>
                
                <table className="w-full text-xs font-sans my-4">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300">
                      <th className="p-2 font-bold text-slate-700">Architectural Tier</th>
                      <th className="p-2 font-bold text-slate-700">Implementation Framework</th>
                      <th className="p-2 font-bold text-slate-700">Engineering Deliverable</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-slate-200">
                      <td className="p-2 font-bold">Client Tier</td>
                      <td className="p-2">React 19, Tailwind CSS</td>
                      <td className="p-2">Responsive Single-Page-App with fluid layout resizing.</td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-2 font-bold">Proxy Server Tier</td>
                      <td className="p-2">Express, Node.js (TSX Compiler)</td>
                      <td className="p-2">API Router managing client state and hiding sensitive API credentials.</td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-2 font-bold">Persistence Database</td>
                      <td className="p-2">Firebase Cloud Firestore</td>
                      <td className="p-2">Normalized document models managing live voter lists and audit logs.</td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-2 font-bold">Intelligence Integration</td>
                      <td className="p-2">Google GenAI SDK (Gemini 1.5)</td>
                      <td className="p-2">Automated SWOT analysis on individual polling stations.</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* PAGE 3: SECURITY & GOVERNANCE */}
              <div className="dpr-page py-12">
                <h2 className="text-lg font-bold border-b border-slate-900 pb-2 mb-6">3. Security Model & Compliance</h2>
                <p className="mb-4">
                  Protecting citizen voter records is paramount. To adhere to standard election privacy regulations, the system integrates server-enforced **Role-Based Access Control (RBAC)**:
                </p>

                <div className="bg-slate-50 p-4 border border-slate-200 rounded-lg space-y-3 my-4 font-sans text-xs">
                  <div className="flex gap-2">
                    <span className="font-bold text-slate-800 w-24 shrink-0">👑 Admin:</span>
                    <span>Full reading and writing capabilities across all collections including audit logs and volunteer schedules.</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="font-bold text-slate-800 w-24 shrink-0">🛡️ Manager:</span>
                    <span>Authorized to register ground volunteers and edit voter statuses, but cannot delete historical databases.</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="font-bold text-slate-800 w-24 shrink-0">💜 Volunteer:</span>
                    <span>Field survey portal. The server automatically masks all sensitive voter credentials (EPIC numbers, mobile numbers).</span>
                  </div>
                </div>

                <h3 className="font-bold text-slate-800 mb-3 mt-6">4. Google Drive Sync Sync-Flow</h3>
                <p className="mb-4">
                  The Google Drive sync utility crawls authorized campaign directories, fetches voter spreadsheets, parses csv data locally, and imports them securely. 
                </p>
                <p>
                  To prevent cross-site cookie blockages common in modern browser iframes, a fully operational **Sandbox Demo Mode** was developed to allow simulated offline crawls of local registers, ensuring testing stays functional at all times.
                </p>
              </div>

            </div>
          </div>
        )}

        {/* ==================== SUB-TAB 3: EXPORT MARKDOWN ==================== */}
        {activeSubTab === 'markdown' && (
          <div className="mt-6 flex flex-col gap-6 animate-in fade-in duration-200">
            <div className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">Export as Portfolio Markdown</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Copy this comprehensive project summary into your GitHub `README.md` or personal portfolio site (e.g. Notion, Dev.to).
                </p>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={copyMarkdown}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-850 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold px-4 py-2 rounded-xl text-xs transition cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                  <span>{copied ? "Copied!" : "Copy Markdown"}</span>
                </button>
                <button
                  onClick={downloadMarkdown}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 bg-pink-600 hover:bg-pink-700 text-white font-bold px-4 py-2 rounded-xl text-xs transition cursor-pointer shadow-md shadow-pink-500/10"
                >
                  <Download className="w-4 h-4" />
                  <span>Download .md</span>
                </button>
              </div>
            </div>

            <div className="relative">
              <pre className="p-6 bg-slate-950 text-slate-200 rounded-2xl border border-slate-900 text-xs font-mono overflow-x-auto max-h-[500px] leading-relaxed">
                {markdownContent}
              </pre>
              <div className="absolute top-3 right-3">
                <button
                  onClick={copyMarkdown}
                  className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg hover:text-white transition cursor-pointer"
                  title="Copy Code"
                >
                  <Copy className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* RENDER ON THE WINDOW PRINT BUFFER ONLY (HIDDEN ON BROWSER PREVIEW) */}
      <div id="print-section" className="hidden">
        {/* Page 1: Title Page */}
        <div className="dpr-page" style={{ height: '9.5in', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ textAlign: 'center', marginTop: '1.5in' }}>
            <p style={{ letterSpacing: '0.15em', textTransform: 'uppercase', fontWeight: 'bold', color: '#db2777', fontSize: '11pt', fontFamily: 'sans-serif', margin: 0 }}>
              DETAILED PROJECT REPORT (DPR)
            </p>
            <h1 style={{ fontSize: '28pt', fontWeight: 'bold', margin: '20px 0 10px 0', fontFamily: 'sans-serif' }}>
              NARSAPUR ASSEMBLY CONSTITUENCY<br />ELECTION INTELLIGENCE HUB
            </h1>
            <p style={{ fontSize: '12pt', color: '#555', maxWidth: '500px', margin: '20px auto', fontFamily: 'sans-serif', lineHeight: '1.6' }}>
              A High-Security GovTech Platform for Real-Time Canvassing Management, Dynamic Google Drive Synchronization, and Generative Campaign Formulation.
            </p>
            <div style={{ width: '80px', height: '4px', backgroundColor: '#db2777', margin: '40px auto' }}></div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px', maxWidth: '500px', margin: '0 auto 1in auto', fontSize: '10pt', fontFamily: 'sans-serif', color: '#555' }}>
            <div>
              <span style={{ fontWeight: 'bold', color: '#333', display: 'block', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>Prepared For</span>
              <span>Hiring Directors, GovTech Evaluators, and Technical Campaign Advisors</span>
            </div>
            <div>
              <span style={{ fontWeight: 'bold', color: '#333', display: 'block', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>Core Tech Stack</span>
              <span>React 19, Express, Firebase Firestore, Google Drive API, Gemini LLM</span>
            </div>
            <div>
              <span style={{ fontWeight: 'bold', color: '#333', display: 'block', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>Developer Credentials</span>
              <span>Full-Stack Software Architect / GovTech Engineer</span>
            </div>
            <div>
              <span style={{ fontWeight: 'bold', color: '#333', display: 'block', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>Date of Compilation</span>
              <span>July 2026 (Narsapur Election Cycle)</span>
            </div>
          </div>
        </div>

        {/* Page 2: Table of Contents & Synopsis */}
        <div className="dpr-page" style={{ paddingTop: '0.5in' }}>
          <h2>1. Project Overview & Problem Statement</h2>
          <p>
            Democratic election campaigns operate under extreme logistical pressures. Resources are scarce, timelines are contracted, and ground surveys are historically prone to fragmentation. In local assembly constituencies—such as the **Narsapur Constituency** in Medak District, Telangana—ground strategists suffer from severe data silos. Historic booth results from previous general elections (such as 2023) are delivered in static scanned formats that are highly isolated from day-to-day active volunteer registries.
          </p>
          <p>
            The **Narsapur Constituency Election Intelligence Hub** was engineered to resolve these friction points. It establishes a centralized GovTech portal uniting three primary pillars: 
          </p>
          <ul>
            <li><strong>Geographic Analytical Insights</strong>: High-resolution SVGs maps and scatter charts dynamically highlighting critical swing booths with under 100 votes margin.</li>
            <li><strong>Data Synchronization Utility</strong>: Direct secure integration crawling specific Google Drive directories to parse voter registries automatically.</li>
            <li><strong>Security and Privacy Safeguards</strong>: Enforcing strict election commission guidelines to protect Personally Identifiable Information (PII) of citizens using dynamic state masking filters.</li>
          </ul>

          <h2>2. Technical Architecture & Component Structure</h2>
          <p>
            To achieve absolute isolation of sensitive keys and high-speed build processing, the platform utilizes a robust full-stack configuration:
          </p>
          <table>
            <thead>
              <tr>
                <th>Tier</th>
                <th>Technology Choices</th>
                <th>System Responsibility</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Frontend Interface</strong></td>
                <td>React 19, Tailwind CSS v4, Lucide React</td>
                <td>Responsive dashboard with high-contrast displays, responsive map widgets, and custom state triggers.</td>
              </tr>
              <tr>
                <td><strong>Proxy Server Backend</strong></td>
                <td>Express.js, Node.js (with TSX)</td>
                <td>Intercepts API requests, hosts secure Google Gemini tokens, and enforces RBAC session policies.</td>
              </tr>
              <tr>
                <td><strong>Central Database</strong></td>
                <td>Firebase Cloud Firestore</td>
                <td>Persistent cloud-hosted tables for voter logs, ground-volunteer assignments, and structural audit trails.</td>
              </tr>
              <tr>
                <td><strong>Machine Intelligence</strong></td>
                <td>Google GenAI SDK (Gemini API)</td>
                <td>Analyzes voter ratios to generate tactical focus directives and doorstep canvassing scripts.</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Page 3: Security, Database Schema & Conclusion */}
        <div className="dpr-page" style={{ paddingTop: '0.5in' }}>
          <h2>3. Security Models & Compliance Systems</h2>
          <p>
            Adhering to strict citizen data-privacy protocols, the system introduces a highly-disciplined, server-validated Role-Based Access Control (RBAC) model. This ensures that ground-level personnel only view the exact data subset required for their task:
          </p>
          <ul>
            <li><strong>Admin</strong>: Complete, non-restricted reading and editing privileges over all voters, volunteers, and central database logs.</li>
            <li><strong>Manager</strong>: Permissions to register and deploy field volunteers and manage canvass rosters. Cannot wipe collections or access server configurations.</li>
            <li><strong>Volunteer</strong>: Designed for field canvassers. Personal details such as voter phone numbers and EPIC cards are fully masked on the UI (e.g. <code>TS*******02</code>).</li>
            <li><strong>Read-Only</strong>: External observers see a fully read-only view with comprehensive masking, preventing data leakages.</li>
          </ul>

          <h2>4. Database Collection Schema Layouts</h2>
          <p>
            Data persistence in Firestore is strictly structured into four normalized models:
          </p>
          <h3>Voters Collection (/voters)</h3>
          <p>
            Tracks Name, Age, Gender, Contact number, Mandal, Village, assigned Polling Station number, and Canvass status (Strong Supporter / Undecided / Opponent).
          </p>
          <h3>Booths Collection (/booths)</h3>
          <p>
            Maintains coordinate coordinates (Latitude/Longitude), total electorate strength, historical voting splits (BRS, INC, BJP), margin of victory, and winner designations.
          </p>
          <h3>Audit Logs Collection (/audit_logs)</h3>
          <p>
            Maintains server-side immutability tracking every security privilege toggle, CSV import action, and canvassing update with precise UTC timestamps.
          </p>

          <h2>5. Conclusion & Strategic Impact</h2>
          <p>
            By consolidating data pipelines, enforcing state-level security compliance, and embedding direct cloud spreadsheet synchronizations, the Narsapur Election Intelligence Hub establishes a state-of-the-art framework for municipal administration and political strategy, illustrating robust technical competence across both frontend visualization and backend security paradigms.
          </p>
        </div>
      </div>
    </div>
  );
}
