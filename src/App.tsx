import React, { useState, useEffect } from 'react';
import { BoothResult, MandalSummary } from './types/narsapur';
import { Voter } from './types';
import DashboardStats from './components/DashboardStats';
import ConstituencyMap from './components/ConstituencyMap';
import AnalyticsCharts from './components/AnalyticsCharts';
import VoterTable from './components/VoterTable';
import VoterDetailModal from './components/VoterDetailModal';
import CampaignStrategy from './components/CampaignStrategy';
import GoogleDriveSync from './components/GoogleDriveSync';
import VoterDatabaseDashboard from './components/VoterDatabaseDashboard';

// Import newly created components
import ConstituencyDashboard from './components/ConstituencyDashboard';
import VolunteerManagement from './components/VolunteerManagement';
import ImportExportHub from './components/ImportExportHub';
import PortfolioDPR from './components/PortfolioDPR';

import {
  LayoutDashboard,
  BarChart3,
  Database,
  Sparkles,
  MapPin,
  Layers,
  FileSpreadsheet,
  Target,
  FolderSync,
  Users,
  Sun,
  Moon,
  ShieldCheck,
  Award
} from 'lucide-react';

export default function App() {
  const [booths, setBooths] = useState<BoothResult[]>([]);
  const [mandalSummaries, setMandalSummaries] = useState<MandalSummary[]>([]);
  const [voters, setVoters] = useState<Voter[]>([]);
  const [selectedMandal, setSelectedMandal] = useState<string | null>(null);
  const [selectedBooth, setSelectedBooth] = useState<BoothResult | null>(null);
  
  // Tabs: overview (Dashboard), workspace (Booth explorer), analytics (Constituency charts), voter_db, volunteer, import_export, strategy, drive_sync, portfolio
  const [activeTab, setActiveTab] = useState<'overview' | 'workspace' | 'analytics' | 'voter_db' | 'volunteer' | 'import_export' | 'strategy' | 'drive_sync' | 'portfolio'>('overview');
  
  const [isLoading, setIsLoading] = useState(true);
  const [geminiStatus, setGeminiStatus] = useState<boolean>(false);

  // Theme & Session RBAC State
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [userRole, setUserRole] = useState<'Admin' | 'Manager' | 'Volunteer' | 'Read-Only'>(() => {
    return (localStorage.getItem('userRole') as any) || 'Admin';
  });

  // Track and synchronize chosen role with storage
  useEffect(() => {
    localStorage.setItem('userRole', userRole);
  }, [userRole]);

  // Dashboard Stats & Notifications State
  const [dashboardStats, setDashboardStats] = useState<any>(null);
  const [volunteers, setVolunteers] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Toggle dark/light theme
  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  // Load Narsapur dataset & security alerts
  const loadData = async () => {
    try {
      setIsLoading(true);
      
      // Load general stats
      const statsRes = await fetch('/api/narsapur/stats');
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setMandalSummaries(statsData.mandalSummaries || []);
      }

      // Load all polling booths
      const boothsRes = await fetch('/api/narsapur/booths');
      if (boothsRes.ok) {
        const boothsData = await boothsRes.json();
        setBooths(boothsData || []);
      }

      // Load individual voter listings
      const votersRes = await fetch('/api/voters');
      if (votersRes.ok) {
        const votersData = await votersRes.json();
        setVoters(votersData || []);
      }

      // Load dynamic dashboard statistics
      const dashRes = await fetch('/api/dashboard');
      if (dashRes.ok) {
        const dashData = await dashRes.json();
        setDashboardStats(dashData);
        setNotifications(dashData.alerts || []);
      }

      // Load volunteers
      const volRes = await fetch('/api/volunteers');
      if (volRes.ok) {
        const volData = await volRes.json();
        setVolunteers(volData || []);
      }

      // Load audit logs
      const auditRes = await fetch('/api/audit-logs');
      if (auditRes.ok) {
        const auditData = await auditRes.json();
        setAuditLogs(auditData || []);
      }

      // Check Gemini status
      const healthRes = await fetch('/api/health');
      if (healthRes.ok) {
        const healthData = await healthRes.json();
        setGeminiStatus(healthData.geminiEnabled);
      }
    } catch (err) {
      console.error("Error loading Narsapur dataset:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div id="app-root" className={`min-h-screen flex flex-col font-sans transition-colors duration-200 ${theme === 'dark' ? 'bg-slate-900 text-slate-100 dark' : 'bg-slate-50 text-slate-800'}`}>
      
      {/* Upper Navigation Bar */}
      <header id="main-header" className="bg-slate-950 text-white border-b border-slate-900 sticky top-0 z-40 shadow-sm px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-pink-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-pink-500/10 shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-md font-bold tracking-tight flex flex-wrap items-center gap-2">
              <span>Narsapur Constituency Election Intelligence Hub</span>
              <span className={`inline-flex items-center gap-1 text-[10px] px-2.5 py-0.5 rounded-full font-bold ${
                geminiStatus 
                  ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/20" 
                  : "bg-slate-800 text-slate-400 border border-slate-700"
              }`}>
                <Sparkles className="w-2.5 h-2.5 animate-pulse" />
                {geminiStatus ? "AI Campaign Strategist Active" : "Local Engine Mode"}
              </span>
            </h1>
            <p className="text-[10px] text-slate-400 mt-0.5 max-w-xl">
              Constituency Summary dashboard, Geographic drill-down breakdowns, Role-Based Access controls, and Ground Volunteer coverage indexes.
            </p>
          </div>
        </div>

        {/* Right Header: Theme Toggle & Session RBAC selector */}
        <div className="flex items-center gap-3 shrink-0">
          
          {/* Active Session Role Selector (RBAC Simulation) */}
          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-300">
            <span className="text-[9px] font-black uppercase text-slate-500 font-mono">Role:</span>
            <select
              value={userRole}
              onChange={(e) => {
                setUserRole(e.target.value as any);
                // Log action to server or mock audit
                fetch('/api/audit-logs', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    action: `SWITCH_ROLE`,
                    voterId: `SYSTEM`,
                    details: `User toggled session privilege to ${e.target.value}`
                  })
                }).then(() => loadData());
              }}
              className="bg-transparent border-none text-xs font-bold text-slate-100 outline-none focus:ring-0 cursor-pointer"
            >
              <option value="Admin" className="bg-slate-950 text-slate-100">👑 Admin (Full Access)</option>
              <option value="Manager" className="bg-slate-950 text-slate-100">🛡️ Manager (Write Only)</option>
              <option value="Volunteer" className="bg-slate-950 text-slate-100">💜 Volunteer (Field Only)</option>
              <option value="Read-Only" className="bg-slate-950 text-slate-100">👁️ Read-Only (Masked)</option>
            </select>
          </div>

          {/* Theme Switcher Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 rounded-xl transition text-slate-300 hover:text-white cursor-pointer"
            title="Toggle theme mode"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-400" />}
          </button>

          {/* District badge */}
          <div className="hidden sm:flex items-center gap-2 text-xs bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-400 font-bold uppercase tracking-wider">
            <MapPin className="w-4 h-4 text-pink-500" />
            <span>Medak, Telangana</span>
          </div>
        </div>
      </header>

      {/* Primary Navigation Tabs bar */}
      <div id="tabs-bar" className={`border-b px-6 py-2.5 flex flex-wrap items-center justify-between shadow-xs ${theme === 'dark' ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200/80'}`}>
        <div className="flex flex-wrap items-center gap-2">
          {/* TAB: Overview Dashboard */}
          <button
            id="tab-overview-btn"
            onClick={() => setActiveTab('overview')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'overview'
                ? "bg-slate-900 text-white shadow-sm dark:bg-slate-800"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
            }`}
          >
            <LayoutDashboard className="w-4 h-4 text-pink-600" />
            Overview Dashboard
          </button>

          {/* TAB: Booth-Level Explorer */}
          <button
            id="tab-workspace-btn"
            onClick={() => setActiveTab('workspace')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'workspace'
                ? "bg-slate-900 text-white shadow-sm dark:bg-slate-800"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
            }`}
          >
            <MapPin className="w-4 h-4" />
            Booth-Level Explorer
          </button>

          {/* TAB: Constituency Analytics */}
          <button
            id="tab-analytics-btn"
            onClick={() => setActiveTab('analytics')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'analytics'
                ? "bg-slate-900 text-white shadow-sm dark:bg-slate-800"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Constituency-Wide Analytics
          </button>

          {/* TAB: Voter Database Hub */}
          <button
            id="tab-voter-db-btn"
            onClick={() => setActiveTab('voter_db')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'voter_db'
                ? "bg-slate-900 text-white shadow-sm dark:bg-slate-800"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
            }`}
          >
            <Users className="w-4 h-4 text-pink-500" />
            Voter Database Hub
          </button>

          {/* TAB: Volunteers Directory */}
          <button
            id="tab-volunteer-btn"
            onClick={() => setActiveTab('volunteer')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'volunteer'
                ? "bg-slate-900 text-white shadow-sm dark:bg-slate-800"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Volunteers Directory
          </button>

          {/* TAB: Import & Export Hub */}
          <button
            id="tab-import-export-btn"
            onClick={() => setActiveTab('import_export')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'import_export'
                ? "bg-slate-900 text-white shadow-sm dark:bg-slate-800"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 text-pink-600" />
            Import & Export Hub
          </button>

          {/* TAB: Campaign Strategy */}
          <button
            id="tab-strategy-btn"
            onClick={() => setActiveTab('strategy')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'strategy'
                ? "bg-slate-900 text-white shadow-sm dark:bg-slate-800"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
            }`}
          >
            <Target className="w-4 h-4 text-pink-500" />
            Campaign Strategy
          </button>

          {/* TAB: Google Drive Sync */}
          <button
            id="tab-drive-btn"
            onClick={() => setActiveTab('drive_sync')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'drive_sync'
                ? "bg-slate-900 text-white shadow-sm dark:bg-slate-800"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
            }`}
          >
            <FolderSync className="w-4 h-4 text-pink-500" />
            Drive Sync
          </button>

          {/* TAB: Portfolio & DPR */}
          <button
            id="tab-portfolio-btn"
            onClick={() => setActiveTab('portfolio')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'portfolio'
                ? "bg-slate-900 text-white shadow-sm dark:bg-slate-800"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
            }`}
          >
            <Award className="w-4 h-4 text-pink-500 animate-bounce" />
            DPR & Portfolio
          </button>
        </div>

        {selectedMandal && (
          <div className="flex items-center gap-2 text-xs mt-2 md:mt-0">
            <span className="text-slate-400 font-semibold">Active Mandal Focus:</span>
            <span className="bg-pink-50 dark:bg-pink-900/20 text-pink-700 dark:text-pink-300 font-bold px-2.5 py-1 border border-pink-100 dark:border-pink-800/50 rounded-lg flex items-center gap-1.5">
              <span>{selectedMandal}</span>
              <button
                id="clear-sector-tag"
                onClick={() => setSelectedMandal(null)}
                className="hover:bg-pink-100 dark:hover:bg-pink-900 p-0.5 rounded text-pink-500 hover:text-pink-700 font-bold text-[10px] cursor-pointer"
              >
                ✕
              </button>
            </span>
          </div>
        )}
      </div>

      {/* Main viewport */}
      <main id="main-content" className="flex-1 p-6 flex flex-col gap-6 max-w-7xl mx-auto w-full">
        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-24 text-slate-400 gap-3">
            <Sparkles className="w-8 h-8 animate-spin text-pink-500" />
            <p className="text-sm font-semibold text-slate-700">Parsing Narsapur voter & result metadata...</p>
            <p className="text-xs text-slate-400">Loading booth-level statistics, candidate totals, and geographic coordinates.</p>
          </div>
        ) : (
          <>
            
            {/* VIEWPORT SELECTOR */}
            {activeTab === 'overview' ? (
              /* TAB 0: NEW CONSTITUENCY DASHBOARD */
              <ConstituencyDashboard
                voters={voters}
                booths={booths}
                mandalSummaries={mandalSummaries}
                dashboardStats={dashboardStats}
                alerts={notifications}
              />
            ) : activeTab === 'workspace' ? (
              /* TAB 1: Main workspace with Map & Table */
              <div className="flex flex-col gap-6">
                <DashboardStats booths={booths} selectedMandal={selectedMandal} />
                <div id="tab-workspace-view" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Left block (Sector Map) - 4/12 width */}
                  <div className="lg:col-span-4 h-full">
                    <ConstituencyMap
                      booths={booths}
                      selectedMandal={selectedMandal}
                      onSelectMandal={setSelectedMandal}
                      selectedBooth={selectedBooth}
                      onSelectBooth={setSelectedBooth}
                    />
                  </div>

                  {/* Right block (Roster Table) - 8/12 width */}
                  <div className="lg:col-span-8">
                    <VoterTable
                      booths={booths}
                      selectedMandal={selectedMandal}
                      onSelectMandal={setSelectedMandal}
                      selectedBooth={selectedBooth}
                      onSelectBooth={setSelectedBooth}
                    />
                  </div>
                </div>
              </div>
            ) : activeTab === 'analytics' ? (
              /* TAB 2: Recharts Analytics Insight panels */
              <div id="tab-analytics-view" className="flex flex-col gap-6">
                <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-pink-500" />
                      <span>Constituency Assembly Demographics & Results</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Mandal-wise performance breakdowns, vote margins, and key trends across all contested candidates.
                    </p>
                  </div>
                  <div className="hidden sm:flex items-center gap-1 text-[10px] font-bold text-slate-500 uppercase font-mono">
                    <FileSpreadsheet className="w-4 h-4 text-slate-400" />
                    <span>2023 General Election Dataset</span>
                  </div>
                </div>
                <AnalyticsCharts booths={booths} mandalSummaries={mandalSummaries} />
              </div>
            ) : activeTab === 'voter_db' ? (
              /* TAB 3: Voter Database Demographics Hub */
              <div id="tab-voter-db-view" className="flex flex-col gap-6">
                <VoterDatabaseDashboard voters={voters} onRefresh={loadData} />
              </div>
            ) : activeTab === 'volunteer' ? (
              /* TAB 4: NEW VOLUNTEERS DIRECTORY */
              <VolunteerManagement
                volunteers={volunteers}
                onAddVolunteer={async (vol) => {
                  await fetch('/api/volunteers', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(vol)
                  });
                  loadData();
                }}
                onDeleteVolunteer={async (id) => {
                  await fetch(`/api/volunteers?id=${id}`, { method: 'DELETE' });
                  loadData();
                }}
                onAssignBooth={async (volId, boothNo) => {
                  // Handled locally or on server
                }}
                userRole={userRole}
              />
            ) : activeTab === 'import_export' ? (
              /* TAB 5: NEW IMPORT & EXPORT HUB */
              <ImportExportHub
                voters={voters}
                booths={booths}
                mandalSummaries={mandalSummaries}
                onImportComplete={loadData}
                userRole={userRole}
              />
            ) : activeTab === 'strategy' ? (
              /* TAB 6: Party Incharge suggestions, improvements, and trends playbook */
              <div id="tab-strategy-view" className="flex flex-col gap-6">
                <CampaignStrategy booths={booths} />
              </div>
            ) : activeTab === 'drive_sync' ? (
              /* TAB 7: Google Drive voter register file synchronization */
              <div id="tab-drive-view" className="flex flex-col gap-6">
                <GoogleDriveSync onSyncComplete={loadData} />
              </div>
            ) : (
              /* TAB 8: Portfolio Detailed Project Report and presentation layout */
              <PortfolioDPR />
            )}
          </>
        )}
      </main>

      {/* Footer copyright */}
      <footer id="main-footer" className={`border-t py-5 text-center text-xs text-slate-400 font-semibold ${theme === 'dark' ? 'bg-slate-950 border-slate-900' : 'bg-white border-slate-200'}`}>
        <p>© 2026 Narsapur Assembly Constituency Election Intelligence Dashboard. Powered by Google AI Studio. Verified with actual Medak booth-level outcomes.</p>
      </footer>

      {/* Voter detail & AI script log Modal Drawer */}
      {selectedBooth && (
        <VoterDetailModal
          booth={selectedBooth}
          onClose={() => setSelectedBooth(null)}
        />
      )}

    </div>
  );
}
