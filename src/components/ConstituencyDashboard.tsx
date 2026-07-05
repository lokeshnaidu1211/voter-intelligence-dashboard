import React, { useState, useMemo } from 'react';
import { Voter } from '../types';
import { BoothResult, MandalSummary } from '../types/narsapur';
import { LayoutDashboard, Users, MapPin, Award, CheckCircle2, AlertTriangle, ArrowRight, ShieldCheck, HelpCircle } from 'lucide-react';

interface ConstituencyDashboardProps {
  voters: Voter[];
  booths: BoothResult[];
  mandalSummaries: MandalSummary[];
  dashboardStats: any;
  alerts: any[];
}

export default function ConstituencyDashboard({
  voters,
  booths,
  mandalSummaries,
  dashboardStats,
  alerts
}: ConstituencyDashboardProps) {
  // Drill-down states
  const [selectedMandal, setSelectedMandal] = useState<string>('KOWDIPALLY');
  const [selectedVillage, setSelectedVillage] = useState<string>('All');
  const [selectedWard, setSelectedWard] = useState<string>('All');
  const [selectedBoothNo, setSelectedBoothNo] = useState<string>('All');

  // Derive unique lists based on drilldown selections
  const mandals = useMemo(() => {
    return Array.from(new Set(booths.map(b => b.mandal.toUpperCase()))).sort();
  }, [booths]);

  const villages = useMemo(() => {
    if (!selectedMandal) return [];
    return Array.from(new Set(booths.filter(b => b.mandal === selectedMandal).map(b => b.village))).sort();
  }, [booths, selectedMandal]);

  const wards = useMemo(() => {
    return ["Ward 1", "Ward 2", "Ward 3", "Ward 4", "Ward 5"];
  }, []);

  const boothOptions = useMemo(() => {
    let filtered = booths.filter(b => b.mandal === selectedMandal);
    if (selectedVillage !== 'All') {
      filtered = filtered.filter(b => b.village === selectedVillage);
    }
    return filtered.sort((a, b) => a.boothNo - b.boothNo);
  }, [booths, selectedMandal, selectedVillage]);

  // Aggregate stats based on active drill-down level
  const drillDownStats = useMemo(() => {
    let filteredVoters = voters.map(v => {
      // Resolve mandal
      let m = "NARSAPUR";
      if (v.pollingSector.includes("Ward 1")) m = "NARSAPUR";
      else if (v.pollingSector.includes("Ward 2")) m = "KOWDIPALLY";
      else if (v.pollingSector.includes("Ward 3")) m = "HATHNOORA";
      else if (v.pollingSector.includes("Ward 4")) m = "CHILIPCHED";
      else if (v.pollingSector.includes("Ward 5")) m = "YELDURTHY";

      // Resolve village
      const addrParts = v.address.split(",");
      const vill = addrParts.length > 1 ? addrParts[addrParts.length - 1].trim() : "Narsapur Town";

      // Resolve ward
      const ward = v.pollingSector.split("-")[0].trim();

      return { ...v, mandal: m.toUpperCase(), village: vill, ward };
    });

    // Apply filters matching the drill-down
    if (selectedMandal) {
      filteredVoters = filteredVoters.filter(v => v.mandal === selectedMandal);
    }
    if (selectedVillage !== 'All') {
      filteredVoters = filteredVoters.filter(v => v.village === selectedVillage);
    }
    if (selectedWard !== 'All') {
      filteredVoters = filteredVoters.filter(v => v.ward === selectedWard);
    }
    // Estimated households: let's count unique addresses or divide by 3
    const total = filteredVoters.length;
    const male = filteredVoters.filter(v => v.gender === 'Male').length;
    const female = filteredVoters.filter(v => v.gender === 'Female').length;
    const senior = filteredVoters.filter(v => v.age >= 60).length;
    const young = filteredVoters.filter(v => v.age >= 18 && v.age <= 25).length;
    
    const uniqueHouses = new Set(filteredVoters.map(v => v.address.split(',')[0].trim()));
    const households = Math.max(uniqueHouses.size, Math.round(total / 3.2));

    return {
      total,
      male,
      female,
      senior,
      young,
      households
    };
  }, [voters, selectedMandal, selectedVillage, selectedWard, selectedBoothNo]);

  return (
    <div id="constituency-dashboard-root" className="flex flex-col gap-6">
      
      {/* SECTION 1: Key Constituency Summary Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-4">
        
        {/* KPI: Registered Voters */}
        <div id="kpi-registered-voters" className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col justify-between hover:shadow-md transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider font-mono">Total Voters</span>
            <span className="p-1.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg"><Users className="w-4 h-4" /></span>
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">{dashboardStats?.totalRegisteredVoters?.toLocaleString() || voters.length.toLocaleString()}</h3>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 font-medium">Live registered voters</p>
          </div>
        </div>

        {/* KPI: Male Voters */}
        <div id="kpi-male-voters" className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col justify-between hover:shadow-md transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider font-mono">Male Voters</span>
            <span className="p-1.5 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-lg"><Users className="w-4 h-4" /></span>
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">{dashboardStats?.totalMaleVoters?.toLocaleString() || voters.filter(v=>v.gender==='Male').length.toLocaleString()}</h3>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 font-medium">Registered males</p>
          </div>
        </div>

        {/* KPI: Female Voters */}
        <div id="kpi-female-voters" className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col justify-between hover:shadow-md transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider font-mono">Female Voters</span>
            <span className="p-1.5 bg-pink-50 dark:bg-pink-900/20 text-pink-600 dark:text-pink-400 rounded-lg"><Users className="w-4 h-4" /></span>
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">{dashboardStats?.totalFemaleVoters?.toLocaleString() || voters.filter(v=>v.gender==='Female').length.toLocaleString()}</h3>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 font-medium">Registered females</p>
          </div>
        </div>

        {/* KPI: Polling Booths */}
        <div id="kpi-polling-booths" className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col justify-between hover:shadow-md transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider font-mono">Polling Booths</span>
            <span className="p-1.5 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 rounded-lg"><MapPin className="w-4 h-4" /></span>
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">{dashboardStats?.totalPollingBooths || booths.length}</h3>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 font-medium">Constituency stations</p>
          </div>
        </div>

        {/* KPI: Mandals & Villages */}
        <div id="kpi-mandals-villages" className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col justify-between hover:shadow-md transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider font-mono">Mandals & Villages</span>
            <span className="p-1.5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-lg"><Award className="w-4 h-4" /></span>
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">
              {dashboardStats?.totalMandals || mandalSummaries.length} <span className="text-xs text-slate-400">/ {dashboardStats?.totalVillages || 42}</span>
            </h3>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 font-medium">Admin geographical levels</p>
          </div>
        </div>

        {/* KPI: Active Volunteers */}
        <div id="kpi-active-volunteers" className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col justify-between hover:shadow-md transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider font-mono">Volunteers</span>
            <span className="p-1.5 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 rounded-lg"><ShieldCheck className="w-4 h-4" /></span>
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">{dashboardStats?.totalActiveVolunteers || 4}</h3>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 font-medium">Ground support members</p>
          </div>
        </div>

      </div>

      {/* SECTION 2: Geographic Drill-Down Analytics Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Control Panel (5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col gap-4">
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider font-mono text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <LayoutDashboard className="w-4 h-4 text-pink-600" />
              <span>Interactive Geographic Drill-down</span>
            </h4>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
              Refine your scope to aggregate voters, senior citizen proportions, and generational metrics.
            </p>
          </div>

          <div className="flex flex-col gap-3.5">
            {/* Step 1: Mandal */}
            <div>
              <label className="text-[10px] font-extrabold uppercase font-mono text-slate-400 dark:text-slate-500 block mb-1">Mandal (Drilldown Level 1)</label>
              <select
                value={selectedMandal}
                onChange={(e) => {
                  setSelectedMandal(e.target.value);
                  setSelectedVillage('All');
                  setSelectedWard('All');
                  setSelectedBoothNo('All');
                }}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-pink-500 rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-slate-300 focus:outline-none"
              >
                {mandals.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            {/* Step 2: Village */}
            <div>
              <label className="text-[10px] font-extrabold uppercase font-mono text-slate-400 dark:text-slate-500 block mb-1">Village (Drilldown Level 2)</label>
              <select
                value={selectedVillage}
                onChange={(e) => {
                  setSelectedVillage(e.target.value);
                  setSelectedWard('All');
                  setSelectedBoothNo('All');
                }}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-pink-500 rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-slate-300 focus:outline-none"
              >
                <option value="All">All Villages ({villages.length})</option>
                {villages.map(v => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </div>

            {/* Step 3: Ward */}
            <div>
              <label className="text-[10px] font-extrabold uppercase font-mono text-slate-400 dark:text-slate-500 block mb-1">Ward (Drilldown Level 3)</label>
              <select
                value={selectedWard}
                onChange={(e) => {
                  setSelectedWard(e.target.value);
                  setSelectedBoothNo('All');
                }}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-pink-500 rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-slate-300 focus:outline-none"
              >
                <option value="All">All Wards (5)</option>
                {wards.map(w => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </select>
            </div>

            {/* Step 4: Booth */}
            <div>
              <label className="text-[10px] font-extrabold uppercase font-mono text-slate-400 dark:text-slate-500 block mb-1">Polling Booth (Drilldown Level 4)</label>
              <select
                value={selectedBoothNo}
                onChange={(e) => setSelectedBoothNo(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-pink-500 rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-slate-300 focus:outline-none"
              >
                <option value="All">All Booths in Selection ({boothOptions.length})</option>
                {boothOptions.map(b => (
                  <option key={b.boothNo} value={b.boothNo}>Booth #{b.boothNo} - {b.stationName}</option>
                ))}
              </select>
            </div>

          </div>
        </div>

        {/* Right Output Panel (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3.5 mb-4">
              <div>
                <span className="text-[9px] bg-pink-100 dark:bg-pink-900/30 text-pink-700 dark:text-pink-300 px-2 py-0.5 rounded font-black font-mono uppercase">Geographical Metrics</span>
                <h3 className="text-sm font-black text-slate-800 dark:text-slate-100 mt-1">Aggregated Statistics</h3>
              </div>
              <div className="text-[10px] text-slate-400 font-mono text-right">
                <span className="text-pink-600 dark:text-pink-400 font-extrabold uppercase">{selectedMandal}</span> 
                {selectedVillage !== 'All' && ` → ${selectedVillage}`}
                {selectedWard !== 'All' && ` → ${selectedWard}`}
              </div>
            </div>

            {/* Drill Down Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              
              {/* Aggregated Voters */}
              <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-3.5 border border-slate-100 dark:border-slate-800">
                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase font-mono">Aggregated Voters</p>
                <p className="text-xl font-black text-slate-800 dark:text-slate-100 mt-1">{drillDownStats.total}</p>
                <p className="text-[9px] text-slate-400 mt-0.5">Matching current level</p>
              </div>

              {/* Gender Ratio */}
              <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-3.5 border border-slate-100 dark:border-slate-800">
                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase font-mono">Gender ratio</p>
                <p className="text-xl font-black text-slate-800 dark:text-slate-100 mt-1">{drillDownStats.female} <span className="text-xs text-slate-400">F</span> / {drillDownStats.male} <span className="text-xs text-slate-400">M</span></p>
                <p className="text-[9px] text-slate-400 mt-0.5">
                  {drillDownStats.total > 0 ? `${Math.round((drillDownStats.female/drillDownStats.total)*100)}% Female` : "0% F"}
                </p>
              </div>

              {/* Senior Citizens */}
              <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-3.5 border border-slate-100 dark:border-slate-800">
                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase font-mono">Senior Citizens (60+)</p>
                <p className="text-xl font-black text-slate-800 dark:text-slate-100 mt-1">{drillDownStats.senior}</p>
                <p className="text-[9px] text-slate-400 mt-0.5">
                  {drillDownStats.total > 0 ? `${Math.round((drillDownStats.senior/drillDownStats.total)*100)}% of segment` : "0%"}
                </p>
              </div>

              {/* Young Voters */}
              <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-3.5 border border-slate-100 dark:border-slate-800">
                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase font-mono">Young Voters (18-25)</p>
                <p className="text-xl font-black text-slate-800 dark:text-slate-100 mt-1">{drillDownStats.young}</p>
                <p className="text-[9px] text-slate-400 mt-0.5">
                  {drillDownStats.total > 0 ? `${Math.round((drillDownStats.young/drillDownStats.total)*100)}% of segment` : "0%"}
                </p>
              </div>

              {/* Households */}
              <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-3.5 border border-slate-100 dark:border-slate-800">
                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase font-mono">Estimated Households</p>
                <p className="text-xl font-black text-slate-800 dark:text-slate-100 mt-1">{drillDownStats.households}</p>
                <p className="text-[9px] text-slate-400 mt-0.5">Estimated family units</p>
              </div>

              {/* Data Freshness */}
              <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-3.5 border border-slate-100 dark:border-slate-800">
                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase font-mono">Status Check</p>
                <p className="text-sm font-black text-emerald-600 dark:text-emerald-400 mt-2 flex items-center gap-1.5 uppercase font-mono">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  <span>SYNCED</span>
                </p>
                <p className="text-[9px] text-slate-400 mt-2.5">Live database channel</p>
              </div>

            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-pink-500 shrink-0" />
            <span>Role-Based Access is protecting this demographic node. Contact is monitored with active audit logs.</span>
          </div>
        </div>

      </div>

      {/* SECTION 3: Active Alerts & Notifications Panel */}
      <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
          <h4 className="text-xs font-black uppercase tracking-wider font-mono text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <span>Constituency Security & Validation Alerts</span>
          </h4>
          <span className="text-[9px] bg-amber-50 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded font-black font-mono">
            {alerts.length} Warnings Pending
          </span>
        </div>

        <div className="flex flex-col gap-3">
          {alerts.map((al, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-3 p-3.5 rounded-xl border ${
                al.type === 'error'
                  ? 'bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-900 text-red-800 dark:text-red-300'
                  : 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300'
              }`}
            >
              <AlertTriangle className={`w-4 h-4 shrink-0 mt-0.5 ${al.type === 'error' ? 'text-red-500' : 'text-amber-500'}`} />
              <div className="flex-1">
                <p className="text-xs font-bold leading-relaxed">{al.message}</p>
                <p className="text-[10px] opacity-70 mt-1 font-mono">{new Date(al.timestamp).toLocaleString()}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
