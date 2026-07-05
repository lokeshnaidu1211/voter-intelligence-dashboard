import React, { useState, useMemo, useEffect } from "react";
import { Voter } from "../types";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from "recharts";
import {
  Users,
  Search,
  Sparkles,
  MapPin,
  TrendingUp,
  PieChart as PieIcon,
  Info,
  SlidersHorizontal,
  ArrowUpDown,
  Send,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Globe,
  Sliders
} from "lucide-react";

interface VoterDatabaseDashboardProps {
  voters: Voter[];
  onRefresh?: () => void;
}

// Helper to resolve Mandal from mock or real voter records
const getVoterMandal = (voter: Voter): string => {
  const text = `${voter.pollingSector} ${voter.address} ${voter.notes}`.toUpperCase();
  if (text.includes("KOWDIPALLY")) return "KOWDIPALLY";
  if (text.includes("HATHNOORA")) return "HATHNOORA";
  if (text.includes("CHILIPCHED")) return "CHILIPCHED";
  if (text.includes("YELDURTHY") || text.includes("YELDURTI")) return "YELDURTHY";
  if (text.includes("NARSAPUR")) return "NARSAPUR";
  if (text.includes("SHIVAMPET") || text.includes("SIVAMPET")) return "SHIVAMPET";
  
  // Mock data fallbacks to Narsapur Assembly Mandals
  if (voter.pollingSector.includes("Ward 1")) return "NARSAPUR";
  if (voter.pollingSector.includes("Ward 2")) return "KOWDIPALLY";
  if (voter.pollingSector.includes("Ward 3")) return "HATHNOORA";
  if (voter.pollingSector.includes("Ward 4")) return "CHILIPCHED";
  if (voter.pollingSector.includes("Ward 5")) return "YELDURTHY";
  
  return "NARSAPUR"; // Default fallback
};

// Helper to resolve Village from mock or real voter records
const getVoterVillage = (voter: Voter): string => {
  const addrParts = voter.address.split(",");
  if (addrParts.length > 1) {
    // Take second to last or last part representing village/locality
    const possibleVillage = addrParts[addrParts.length - 1].replace(/\d+/g, "").trim();
    if (possibleVillage && possibleVillage.length > 2) return possibleVillage;
  }
  
  const sectorParts = voter.pollingSector.split("-");
  if (sectorParts.length > 1) {
    return sectorParts[1].trim();
  }
  
  return voter.pollingSector || "Narsapur Town";
};

export default function VoterDatabaseDashboard({ voters, onRefresh }: VoterDatabaseDashboardProps) {
  // Filters
  const [selectedMandal, setSelectedMandal] = useState<string>("All");
  const [searchVillage, setSearchVillage] = useState<string>("");
  const [selectedGender, setSelectedGender] = useState<string>("All");
  const [selectedAgeGroup, setSelectedAgeGroup] = useState<string>("All");
  const [selectedStatus, setSelectedStatus] = useState<string>("All");

  // Map state
  const [activeMapQuery, setActiveMapQuery] = useState<string>("Narsapur, Medak, Telangana");
  const [activeMapZoom, setActiveMapZoom] = useState<number>(11);

  // Gemini AI state
  const [promptInput, setPromptInput] = useState<string>("");
  const [aiResponse, setAiResponse] = useState<string>("");
  const [loadingAi, setLoadingAi] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Pre-configured high-performing campaign prompts
  const RECOMMEND_PROMPTS = [
    {
      label: "🚀 Target Youth Voters",
      prompt: "Analyze the youth demographic (< 30 years old) in Narsapur. Provide an offline campaign roadmap focusing on local employment, skill centers, and digital outreach."
    },
    {
      label: "🌾 Rural Agriculture Pitch",
      prompt: "Draft a localized Telugu-friendly canvassing speech for farmers in Hathnoora Mandal addressing irrigation subsidies, cold-storages, and MSP guarantees."
    },
    {
      label: "👩 Women Voter Turnout",
      prompt: "Our database shows critical support among female voters. Propose 3 tailored self-help group (SHG) micro-initiatives and door-to-door messages for women in Kowdipally."
    },
    {
      label: "📊 Swinger/Undecided Plan",
      prompt: "Create a persuasion playbook for 'Undecided' voters in the assembly. What touchpoints work best to pull voters away from leaning opponents?"
    }
  ];

  // Derive all active mandals
  const mandalsList = useMemo(() => {
    const list = new Set<string>();
    voters.forEach(v => list.add(getVoterMandal(v)));
    return Array.from(list).sort();
  }, [voters]);

  // Transform Voters into enriched models
  const enrichedVoters = useMemo(() => {
    return voters.map(v => ({
      ...v,
      mandal: getVoterMandal(v),
      village: getVoterVillage(v)
    }));
  }, [voters]);

  // Filter Pipeline
  const filteredVoters = useMemo(() => {
    return enrichedVoters.filter(v => {
      if (selectedMandal !== "All" && v.mandal !== selectedMandal) return false;
      if (searchVillage.trim() !== "" && !v.village.toLowerCase().includes(searchVillage.toLowerCase())) return false;
      if (selectedGender !== "All" && v.gender !== selectedGender) return false;
      
      // Age grouping filter
      if (selectedAgeGroup !== "All") {
        if (selectedAgeGroup === "Youth" && v.age >= 30) return false;
        if (selectedAgeGroup === "Adults" && (v.age < 30 || v.age > 49)) return false;
        if (selectedAgeGroup === "Seniors" && v.age < 50) return false;
      }

      // Canvass Status filter
      if (selectedStatus !== "All" && v.canvassStatus !== selectedStatus) return false;

      return true;
    });
  }, [enrichedVoters, selectedMandal, searchVillage, selectedGender, selectedAgeGroup, selectedStatus]);

  // Overall statistics of the filtered voter cohort
  const stats = useMemo(() => {
    const total = filteredVoters.length;
    if (total === 0) {
      return {
        total: 0,
        maleCount: 0,
        femaleCount: 0,
        otherCount: 0,
        malePct: 0,
        femalePct: 0,
        avgAge: 0,
        supportIndex: 0,
        reachedCount: 0,
        reachedPct: 0
      };
    }

    let males = 0;
    let females = 0;
    let others = 0;
    let ageSum = 0;
    let supportive = 0; // Strong + Leaning supporters
    let reached = 0;

    filteredVoters.forEach(v => {
      if (v.gender === "Male") males++;
      else if (v.gender === "Female") females++;
      else others++;

      ageSum += v.age;

      if (v.canvassStatus === "Strong Supporter" || v.canvassStatus === "Leaning Supporter") {
        supportive++;
      }

      if (v.canvassStatus !== "Unreached") {
        reached++;
      }
    });

    return {
      total,
      maleCount: males,
      femaleCount: females,
      otherCount: others,
      malePct: Math.round((males / total) * 100),
      femalePct: Math.round((females / total) * 100),
      avgAge: Math.round(ageSum / total),
      supportIndex: Math.round((supportive / total) * 100),
      reachedCount: reached,
      reachedPct: Math.round((reached / total) * 100)
    };
  }, [filteredVoters]);

  // Village-wise Breakdown
  const villageWiseVoters = useMemo(() => {
    const counts: Record<string, { total: number; males: number; females: number; supporters: number }> = {};
    filteredVoters.forEach(v => {
      if (!counts[v.village]) {
        counts[v.village] = { total: 0, males: 0, females: 0, supporters: 0 };
      }
      counts[v.village].total++;
      if (v.gender === "Male") counts[v.village].males++;
      else if (v.gender === "Female") counts[v.village].females++;
      
      if (v.canvassStatus === "Strong Supporter" || v.canvassStatus === "Leaning Supporter") {
        counts[v.village].supporters++;
      }
    });

    return Object.entries(counts)
      .map(([village, val]) => ({
        name: village,
        voters: val.total,
        males: val.males,
        females: val.females,
        supporters: val.supporters,
        mandal: filteredVoters.find(fv => fv.village === village)?.mandal || ""
      }))
      .sort((a, b) => b.voters - a.voters);
  }, [filteredVoters]);

  // Mandal-wise Breakdown
  const mandalChartData = useMemo(() => {
    const list = mandalsList.map(mandal => {
      const mandalVoters = enrichedVoters.filter(v => v.mandal === mandal);
      const total = mandalVoters.length;
      const males = mandalVoters.filter(v => v.gender === "Male").length;
      const females = mandalVoters.filter(v => v.gender === "Female").length;
      const supportive = mandalVoters.filter(v => v.canvassStatus === "Strong Supporter" || v.canvassStatus === "Leaning Supporter").length;
      
      return {
        name: mandal,
        Voters: total,
        Males: males,
        Females: females,
        Supporters: supportive
      };
    });
    return list;
  }, [enrichedVoters, mandalsList]);

  // Gender Chart Data
  const genderChartData = useMemo(() => {
    return [
      { name: "Male", value: stats.maleCount, color: "#2563EB" },
      { name: "Female", value: stats.femaleCount, color: "#EC4899" },
      { name: "Other", value: stats.otherCount, color: "#8B5CF6" }
    ].filter(item => item.value > 0);
  }, [stats]);

  // Age Distribution brackets
  const ageDistributionData = useMemo(() => {
    const brackets = [
      { range: "18-29 (Youth)", count: 0, color: "#F43F5E" },
      { range: "30-39 (Young Adults)", count: 0, color: "#3B82F6" },
      { range: "40-49 (Mid-Age)", count: 0, color: "#10B981" },
      { range: "50-59 (Mature)", count: 0, color: "#F59E0B" },
      { range: "60+ (Seniors)", count: 0, color: "#8B5CF6" }
    ];

    filteredVoters.forEach(v => {
      if (v.age <= 29) brackets[0].count++;
      else if (v.age <= 39) brackets[1].count++;
      else if (v.age <= 49) brackets[2].count++;
      else if (v.age <= 59) brackets[3].count++;
      else brackets[4].count++;
    });

    return brackets;
  }, [filteredVoters]);

  // Fly Map to location
  const handleLocationFocus = (name: string, type: "mandal" | "village") => {
    let query = `${name}, Medak, Telangana`;
    if (type === "mandal") {
      query = `${name} Mandal, Medak, Telangana`;
      setActiveMapZoom(12);
    } else {
      query = `${name}, Narsapur, Medak, Telangana`;
      setActiveMapZoom(14);
    }
    setActiveMapQuery(query);
  };

  // Trigger Gemini AI Call
  const handleCallAI = async (promptText: string) => {
    if (!promptText.trim()) return;
    setLoadingAi(true);
    setAiError(null);
    setAiResponse("");

    // Package voter demographics to seed model's context
    const demographicsSummary = {
      totalVoters: stats.total,
      males: stats.maleCount,
      females: stats.femaleCount,
      avgAge: stats.avgAge,
      supportRate: `${stats.supportIndex}%`,
      reachedRate: `${stats.reachedPct}%`,
      mandalCounts: mandalChartData.map(m => `${m.name}: ${m.Voters} voters (${m.Supporters} supporters)`),
      topVillages: villageWiseVoters.slice(0, 5).map(v => `${v.name} (${v.mandal}): ${v.voters} voters`)
    };

    try {
      const response = await fetch("/api/voters/ai-analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          prompt: promptText,
          demographics: demographicsSummary
        })
      });

      if (!response.ok) {
        throw new Error("Failed to consult AI Campaign Strategist. Check connection.");
      }

      const resData = await response.json();
      setAiResponse(resData.text || "No strategy generated.");
    } catch (err: any) {
      console.error(err);
      setAiError(err.message || "An unexpected error occurred during AI planning.");
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300">
      
      {/* Title & Stats Ribbon */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
            <Users className="w-5 h-5 text-pink-600" />
            <span>Voter Database & Demographics Hub</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Dynamic distribution breakdown, male/female ratios, and aging indexes linked directly to Google Maps coordinates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => {
              setSelectedMandal("All");
              setSearchVillage("");
              setSelectedGender("All");
              setSelectedAgeGroup("All");
              setSelectedStatus("All");
              setActiveMapQuery("Narsapur, Medak, Telangana");
              setActiveMapZoom(11);
            }}
            className="px-3 py-1.5 border border-slate-200 hover:border-slate-300 rounded-lg text-xs font-bold text-slate-500 hover:bg-slate-50 transition cursor-pointer"
          >
            Clear Filters
          </button>
          
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer transition-all shadow-xs"
            >
              <Globe className="w-4 h-4 text-pink-500 animate-spin" />
              <span>Refresh Records</span>
            </button>
          )}
        </div>
      </div>

      {/* FILTER CONTROL PANEL */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 text-slate-300 shadow-sm flex flex-col gap-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
          <Sliders className="w-4 h-4 text-pink-500" />
          <span className="text-xs font-bold uppercase tracking-wider font-mono">Cohort Targeting Filters</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          
          {/* Mandal Filter */}
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Mandal District</label>
            <select
              value={selectedMandal}
              onChange={(e) => {
                setSelectedMandal(e.target.value);
                if (e.target.value !== "All") handleLocationFocus(e.target.value, "mandal");
              }}
              className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2 text-xs focus:border-pink-500 focus:outline-hidden"
            >
              <option value="All">All Mandals (Entire Region)</option>
              {mandalsList.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          {/* Village Filter */}
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Village Suffix</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                value={searchVillage}
                onChange={(e) => {
                  setSearchVillage(e.target.value);
                  if (e.target.value.length > 2) handleLocationFocus(e.target.value, "village");
                }}
                placeholder="Search Village (e.g. Kowdipally)"
                className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs focus:border-pink-500 focus:outline-hidden placeholder-slate-600"
              />
            </div>
          </div>

          {/* Gender Filter */}
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Gender Division</label>
            <select
              value={selectedGender}
              onChange={(e) => setSelectedGender(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2 text-xs focus:border-pink-500 focus:outline-hidden"
            >
              <option value="All">All Genders</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* Age Group Filter */}
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Age Cohort</label>
            <select
              value={selectedAgeGroup}
              onChange={(e) => setSelectedAgeGroup(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2 text-xs focus:border-pink-500 focus:outline-hidden"
            >
              <option value="All">All Ages</option>
              <option value="Youth">Youth (&lt; 30 years)</option>
              <option value="Adults">Middle-Aged (30 - 49 years)</option>
              <option value="Seniors">Seniors (50+ years)</option>
            </select>
          </div>

          {/* Support Score / Canvass Status */}
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Canvass Disposition</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2 text-xs focus:border-pink-500 focus:outline-hidden"
            >
              <option value="All">All Dispositions</option>
              <option value="Strong Supporter">Strong Supporter</option>
              <option value="Leaning Supporter">Leaning Supporter</option>
              <option value="Undecided">Undecided</option>
              <option value="Leaning Opponent">Leaning Opponent</option>
              <option value="Strong Opponent">Strong Opponent</option>
              <option value="Unreached">Unreached</option>
            </select>
          </div>

        </div>
      </div>

      {/* CORE STATS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* KPI 1: Target Cohort size */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider font-mono">Cohort Count</p>
            <h3 className="text-xl font-black text-slate-800 mt-0.5">{stats.total.toLocaleString()}</h3>
            <p className="text-[10px] text-slate-400 mt-1 font-semibold">{((stats.total / voters.length) * 100).toFixed(1)}% of total registry</p>
          </div>
        </div>

        {/* KPI 2: Gender Ratio */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-pink-50 text-pink-600 rounded-xl">
            <PieIcon className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <p className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider font-mono">Male / Female Ratio</p>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xl font-black text-slate-800">{stats.femalePct}%</span>
              <span className="text-xs text-pink-500 font-bold">Female</span>
              <span className="text-slate-300 mx-1">/</span>
              <span className="text-sm font-bold text-slate-500">{stats.malePct}% M</span>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-2">
              <div className="bg-pink-500 h-full" style={{ width: `${stats.femalePct}%` }} />
            </div>
          </div>
        </div>

        {/* KPI 3: Aging Index */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider font-mono">Average Cohort Age</p>
            <h3 className="text-xl font-black text-slate-800 mt-0.5">{stats.avgAge} <span className="text-xs text-slate-400 font-normal">years old</span></h3>
            <p className="text-[10px] text-slate-400 mt-1 font-semibold">
              {stats.avgAge < 35 ? "💡 Youth Skewed Demographic" : stats.avgAge > 50 ? "🏛️ Senior Slipped Demographic" : "⚖️ Uniform Generational Cohort"}
            </p>
          </div>
        </div>

        {/* KPI 4: Support Score Index */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider font-mono">Affiliated Support</p>
            <h3 className="text-xl font-black text-slate-800 mt-0.5">{stats.supportIndex}% <span className="text-xs text-emerald-500 font-bold">Loyal</span></h3>
            <p className="text-[10px] text-slate-400 mt-1 font-semibold">{stats.reachedPct}% voter outreach coverage rate</p>
          </div>
        </div>

      </div>

      {/* MID SECTION: CHARTS BREAKDOWN */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Mandal & Village Distribution (Left 7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          
          {/* Chart 1: Mandal Breakdown */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col h-[320px]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-black uppercase tracking-wider font-mono text-slate-700 flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-pink-600" />
                <span>Mandal-wise Voter Registry & Supporters</span>
              </h3>
              <span className="text-[9px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded font-black font-mono">
                {mandalsList.length} mandals
              </span>
            </div>
            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mandalChartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                  <Tooltip contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '11px' }} />
                  <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
                  <Bar dataKey="Voters" fill="#4B5563" radius={[4, 4, 0, 0]} name="Registered Voters" />
                  <Bar dataKey="Supporters" fill="#EC4899" radius={[4, 4, 0, 0]} name="Supporters" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Table: Village Wise Voters list */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col h-[380px]">
            <div className="flex items-center justify-between mb-4 border-b border-slate-50 pb-3">
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider font-mono text-slate-700 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-pink-600" />
                  <span>Village-wise Voter Densities ({villageWiseVoters.length})</span>
                </h3>
                <p className="text-[10px] text-slate-400 mt-0.5">Click any village row to fly Google Maps directly to its region.</p>
              </div>
              <span className="text-[9px] bg-pink-50 text-pink-700 border border-pink-100 px-2 py-0.5 rounded font-black font-mono">
                Active Count
              </span>
            </div>

            <div className="flex-1 overflow-y-auto pr-1">
              {villageWiseVoters.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  No villages match the active filter pipeline.
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[10px] text-slate-400 font-extrabold uppercase font-mono">
                      <th className="py-2.5 px-3">Village Name</th>
                      <th className="py-2.5 px-2">Mandal</th>
                      <th className="py-2.5 px-2 text-center">Males</th>
                      <th className="py-2.5 px-2 text-center">Females</th>
                      <th className="py-2.5 px-2 text-center">Supporters</th>
                      <th className="py-2.5 px-3 text-right">Registered</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {villageWiseVoters.map((vill) => (
                      <tr
                        key={vill.name}
                        onClick={() => handleLocationFocus(vill.name, "village")}
                        className="hover:bg-pink-50/50 cursor-pointer transition-colors group"
                      >
                        <td className="py-2.5 px-3 font-bold text-slate-700 group-hover:text-pink-700 flex items-center gap-1.5 truncate max-w-[150px]">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 group-hover:text-pink-500 transition-colors" />
                          <span>{vill.name}</span>
                        </td>
                        <td className="py-2.5 px-2 font-semibold text-slate-500 uppercase text-[10px]">{vill.mandal}</td>
                        <td className="py-2.5 px-2 text-center text-slate-500 font-medium">{vill.males}</td>
                        <td className="py-2.5 px-2 text-center text-slate-500 font-medium">{vill.females}</td>
                        <td className="py-2.5 px-2 text-center">
                          <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-bold">
                            {vill.supporters}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-extrabold text-slate-900 font-mono">{vill.voters}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

        </div>

        {/* Map Panel, Gender and Age Details (Right 5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          
          {/* Google Maps Embed (Fly to coordinates) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col h-[320px]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-black uppercase tracking-wider font-mono text-slate-700 flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-blue-600 animate-pulse" />
                <span>Geospatial Alignment</span>
              </h3>
              <span className="text-[9px] text-slate-400 truncate max-w-[180px] font-mono bg-slate-100 px-2 py-0.5 rounded" title={activeMapQuery}>
                q: {activeMapQuery.split(",")[0]}
              </span>
            </div>

            <div className="flex-1 bg-slate-950 rounded-xl overflow-hidden relative border border-slate-200/50">
              <iframe
                title="Voter Demographics Map"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer"
                src={`https://maps.google.com/maps?q=${encodeURIComponent(activeMapQuery)}&t=k&z=${activeMapZoom}&ie=UTF8&iwloc=&output=embed`}
              />
              <div className="absolute bottom-3 left-3 bg-slate-900/90 backdrop-blur-xs border border-slate-800 rounded px-2.5 py-1.5 text-[9px] text-slate-300 pointer-events-none">
                <p className="font-bold text-white uppercase text-[8px] text-pink-500">Google Satellite Overlay</p>
                <p className="mt-0.5">Tracking voter registry densities</p>
              </div>
            </div>
          </div>

          {/* Demographics Split details (Gender ratio & Age Distribution) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col h-[380px]">
            <div className="flex items-center justify-between border-b border-slate-50 pb-2 mb-4">
              <h3 className="text-xs font-black uppercase tracking-wider font-mono text-slate-700 flex items-center gap-1.5">
                <PieIcon className="w-4 h-4 text-pink-600" />
                <span>Aging Details & Gender ratios</span>
              </h3>
            </div>

            <div className="grid grid-cols-5 gap-4 flex-1 min-h-0">
              {/* Gender ratio pie */}
              <div className="col-span-2 flex flex-col items-center justify-center">
                <div className="h-[120px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={genderChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={28}
                        outerRadius={45}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {genderChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v) => [`${v} Voters`, 'Count']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                
                <div className="flex flex-col gap-1.5 text-[10px] font-bold text-slate-500 w-full px-1">
                  {genderChartData.map(gc => (
                    <div key={gc.name} className="flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: gc.color }} />
                        <span>{gc.name}</span>
                      </div>
                      <span className="font-mono text-slate-800">{gc.value} ({Math.round((gc.value / stats.total) * 100)}%)</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Aging bar chart */}
              <div className="col-span-3 flex flex-col justify-between">
                <p className="text-[10px] font-black uppercase tracking-wider font-mono text-slate-400 mb-2">Generational Curve</p>
                <div className="flex-1 min-h-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={ageDistributionData} margin={{ top: 5, right: 5, left: -32, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="range" tickFormatter={(val) => val.split(" ")[0]} tick={{ fill: '#64748b', fontSize: 8 }} />
                      <YAxis tick={{ fill: '#64748b', fontSize: 8 }} />
                      <Tooltip contentStyle={{ fontSize: '10px' }} />
                      <Area type="monotone" dataKey="count" stroke="#8B5CF6" fill="#8B5CF6" fillOpacity={0.12} strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-150/80 text-[10px] mt-2">
                  <div className="flex items-center gap-1.5 text-slate-700 font-bold">
                    <Info className="w-3.5 h-3.5 text-pink-600 shrink-0" />
                    <span>Demographic Insight</span>
                  </div>
                  <p className="text-slate-500 mt-1 leading-relaxed">
                    Average age of this cohort is <strong>{stats.avgAge}</strong>. 
                    {stats.avgAge < 35 
                      ? " The youthful voter base suggests campaigns focusing on digital empowerment and jobs will have high conversion." 
                      : " Focus on healthcare security, pensions, and local water infra pitches to appeal to these mature residents."}
                  </p>
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* GEMINI AI PROMPTER FOR CAMPAIGN STRATEGY */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col gap-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <Sparkles className="w-5 h-5 animate-pulse text-indigo-600" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800 flex items-center gap-1.5">
                <span>AI Demographics Strategist</span>
                <span className="text-[10px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-bold">Powered by Gemini 2.5</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Consult the strategic engine to draft speeches, campaign flyers, and specific outreach models based on this cohort.</p>
            </div>
          </div>
          <HelpCircle className="w-5 h-5 text-slate-300 hidden sm:block" />
        </div>

        {/* Suggestion prompts */}
        <div>
          <p className="text-[10px] font-black uppercase tracking-wider font-mono text-slate-400 mb-2">Recommended Prompts for Best Campaign Outcomes</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {RECOMMEND_PROMPTS.map((rp, index) => (
              <button
                key={index}
                onClick={() => {
                  setPromptInput(rp.prompt);
                  handleCallAI(rp.prompt);
                }}
                className="text-left p-3 border border-slate-150 hover:border-indigo-200 rounded-xl hover:bg-indigo-50/20 text-xs transition-all duration-200 cursor-pointer group flex flex-col gap-1"
              >
                <span className="font-bold text-indigo-600 group-hover:text-indigo-800 flex items-center gap-1">
                  {rp.label}
                </span>
                <p className="text-slate-500 font-medium truncate max-w-[500px] leading-relaxed">{rp.prompt}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Input Text Box */}
        <div className="flex flex-col gap-3 mt-1">
          <div className="flex gap-3">
            <textarea
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder="Ask the AI Strategist anything about this voter cohort... (e.g., Draft a door-to-door canvas script in Telugu for senior women in Hathnoora village)"
              className="flex-1 min-h-[75px] bg-slate-50 border border-slate-200 focus:border-indigo-500 hover:border-slate-300 rounded-xl px-4 py-3 text-xs text-slate-800 focus:outline-hidden placeholder-slate-400 transition"
            />
            
            <button
              onClick={() => handleCallAI(promptInput)}
              disabled={loadingAi || !promptInput.trim()}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-300 text-white font-extrabold text-xs px-5 rounded-xl shadow-xs hover:shadow-md hover:shadow-indigo-500/10 transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer shrink-0 min-w-[100px]"
            >
              {loadingAi ? (
                <div className="w-5 h-5 border-2 border-white/35 border-t-white animate-spin rounded-full" />
              ) : (
                <Send className="w-5 h-5" />
              )}
              <span>Plan Strategy</span>
            </button>
          </div>

          {aiError && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3.5 flex items-start gap-2.5 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="font-semibold">{aiError}</p>
            </div>
          )}

          {/* AI Response Output Block */}
          {aiResponse && (
            <div className="bg-slate-950 border border-slate-900 rounded-xl p-5 text-slate-300 text-xs shadow-inner animate-in fade-in duration-300">
              <div className="flex items-center gap-1.5 border-b border-slate-900 pb-2.5 mb-3 text-[10px] text-indigo-400 font-extrabold uppercase tracking-wider font-mono">
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Strategic Recommendation Playbook</span>
              </div>
              <div className="prose prose-invert prose-xs leading-relaxed max-w-none whitespace-pre-line font-medium text-slate-300">
                {aiResponse}
              </div>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
