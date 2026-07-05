import React, { useState, useMemo } from 'react';
import { BoothResult } from '../types/narsapur';
import { CANDIDATE_NAMES, CANDIDATE_PARTIES, MANDAL_COLORS } from '../data/narsapurData';
import { 
  Target, TrendingUp, ShieldAlert, Zap, Users, ArrowRight, Lightbulb, CheckSquare,
  Instagram, Facebook, CheckCircle2, MessageSquare, AlertTriangle, Eye, Radio, Globe, Calendar, Award
} from 'lucide-react';

interface CampaignStrategyProps {
  booths: BoothResult[];
}

export default function CampaignStrategy({ booths }: CampaignStrategyProps) {
  // Allow the campaign manager to select which party they represent to tailor all suggestions!
  const [selectedPartyKey, setSelectedPartyKey] = useState<string>('VAKITI_SUNITHA_LAXMA_REDDY'); // Default BRS (Winner)
  const [socialTab, setSocialTab] = useState<'profiles' | 'charts'>('profiles');

  const activePartyInfo = useMemo(() => {
    return CANDIDATE_PARTIES[selectedPartyKey];
  }, [selectedPartyKey]);

  const candidateName = useMemo(() => {
    return CANDIDATE_NAMES[selectedPartyKey];
  }, [selectedPartyKey]);

  // Dynamic calculations based on selected party
  const stats = useMemo(() => {
    let wonCount = 0;
    let lostCount = 0;
    let strongholdCount = 0; // Won by > 200
    let vulnerableCount = 0; // Won by < 50
    let opportunityCount = 0; // Lost by < 50
    let majorLossCount = 0; // Lost by > 200

    const swingBoothsList: BoothResult[] = [];
    const opportunityBoothsList: BoothResult[] = [];
    const vulnerableBoothsList: BoothResult[] = [];

    booths.forEach(b => {
      const isWinner = b.winner === selectedPartyKey;
      const margin = b.margin;

      if (isWinner) {
        wonCount++;
        if (margin >= 200) strongholdCount++;
        if (margin < 50) {
          vulnerableCount++;
          vulnerableBoothsList.push(b);
        }
      } else {
        lostCount++;
        if (margin >= 200) majorLossCount++;
        // Check if our selected party is the runner up and lost by < 50
        const isRunnerUp = b.runnerUp === selectedPartyKey;
        if (isRunnerUp && margin < 50) {
          opportunityCount++;
          opportunityBoothsList.push(b);
        }
      }

      if (margin < 50) {
        swingBoothsList.push(b);
      }
    });

    // Sort opportunities by lowest margin to make them high priority
    opportunityBoothsList.sort((a, b) => a.margin - b.margin);
    vulnerableBoothsList.sort((a, b) => a.margin - b.margin);
    swingBoothsList.sort((a, b) => a.margin - b.margin);

    return {
      wonCount,
      lostCount,
      strongholdCount,
      vulnerableCount,
      opportunityCount,
      majorLossCount,
      vulnerableBooths: vulnerableBoothsList.slice(0, 5),
      opportunityBooths: opportunityBoothsList.slice(0, 5),
      swingBooths: swingBoothsList.slice(0, 5)
    };
  }, [booths, selectedPartyKey]);

  // Action playbook recommendations
  const recommendations = useMemo(() => {
    if (selectedPartyKey === 'VAKITI_SUNITHA_LAXMA_REDDY') {
      // BRS Campaign Playbook (The Winner - Consolidate & Defend)
      return [
        {
          title: "Protect Close Battlegrounds",
          desc: `We have ${stats.vulnerableCount} booths won by under 50 votes. Deploy Senior Cadres to lock in voter relations and guarantee localized development promises.`,
          type: "critical"
        },
        {
          title: "Target Weak Opposition Holdouts",
          desc: `There are ${stats.opportunityCount} booths where we lost to INC by under 50 votes. A coordinated door-to-door drive focusing on women's self-help groups can easily swing these to BRS.`,
          type: "opportunity"
        },
        {
          title: "Sustain High Turnout in Strongholds",
          desc: `Maintain active communication in our ${stats.strongholdCount} stronghold booths. Ensure local youth committees are formed to prevent complacency during the off-season.`,
          type: "sustain"
        }
      ];
    } else if (selectedPartyKey === 'AAVULA_RAJI_REDDY') {
      // INC Campaign Playbook (The Challenger - Offensive Surge)
      return [
        {
          title: "Capture Vulnerable BRS Booths",
          desc: `BRS barely held on in ${stats.opportunityCount} booths with margins below 50 votes. Target these booths with focused town halls highlighting agricultural issues and welfare assurances.`,
          type: "critical"
        },
        {
          title: "Defend Tiny Leads",
          desc: `We won ${stats.vulnerableCount} booths by razor-thin margins. Setup booth-level committees with at least 15 volunteers per station to guard our support base against BRS pushbacks.`,
          type: "defend"
        },
        {
          title: "Neutralize BJP Pockets",
          desc: "In areas with high BJP presence, emphasize local developmental issues to consolidate the secular vote directly behind INC candidates.",
          type: "opportunity"
        }
      ];
    } else {
      // BJP/Other Playbook (The Disruptor - Grassroots Mobilization)
      return [
        {
          title: "Identify Low-Bar Swing Points",
          desc: `Focus on ${stats.swingBooths.length} micro-margin swing booths. Run hyper-local campaigns focusing on central welfare schemes directly touching beneficiaries.`,
          type: "critical"
        },
        {
          title: "Deploy Booth Page-Incharges (Panna Pramukhs)",
          desc: "Map every single voter family to a specific BJP worker in close proximity to drive up the vote share from the current baseline.",
          type: "mobilize"
        }
      ];
    }
  }, [selectedPartyKey, stats]);

  return (
    <div id="campaign-strategy-panel" className="flex flex-col gap-6">
      
      {/* Configuration Header Card */}
      <div className="text-white rounded-xl p-5 border border-slate-800 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ backgroundColor: '#253863' }}>
        <div>
          <span className="text-[10px] bg-pink-500/20 text-pink-300 border border-pink-500/30 font-bold uppercase px-2.5 py-0.5 rounded-full tracking-wider">
            Incharge Strategic Terminal
          </span>
          <h3 className="font-extrabold text-lg text-white mt-1.5 tracking-tight flex items-center gap-1.5">
            <Target className="w-5 h-5 text-pink-500" />
            <span>Constituency Campaign Strategy Console</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1" style={{ color: '#ffffff' }}>
            Dynamic strategic insights and actionable suggestions calculated directly from booth-level data.
          </p>
        </div>

        {/* Party Selector for Incharge */}
        <div className="flex flex-col gap-1.5 shrink-0">
          <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider" style={{ color: '#ffffff' }}>Select Your Party Focus</label>
          <div className="flex bg-slate-850 p-1 rounded-lg border border-slate-800">
            <button
              onClick={() => setSelectedPartyKey('VAKITI_SUNITHA_LAXMA_REDDY')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${selectedPartyKey === 'VAKITI_SUNITHA_LAXMA_REDDY' ? 'bg-pink-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              🚗 BRS
            </button>
            <button
              onClick={() => setSelectedPartyKey('AAVULA_RAJI_REDDY')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${selectedPartyKey === 'AAVULA_RAJI_REDDY' ? 'shadow-sm' : 'text-slate-400 hover:text-white'}`}
              style={selectedPartyKey === 'AAVULA_RAJI_REDDY' ? { backgroundColor: '#00b132', color: '#000000' } : undefined}
            >
              ✋ INC
            </button>
            <button
              onClick={() => setSelectedPartyKey('ARRA_GOLLA_MURLIDHAR_YADAV')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${selectedPartyKey === 'ARRA_GOLLA_MURLIDHAR_YADAV' ? 'shadow-sm' : 'text-slate-400 hover:text-white'}`}
              style={selectedPartyKey === 'ARRA_GOLLA_MURLIDHAR_YADAV' ? { backgroundColor: '#ff8300', color: '#000000' } : undefined}
            >
              🪷 BJP
            </button>
          </div>
        </div>
      </div>

      {/* Grid of Key Performance Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm" style={{ backgroundColor: '#ffffff' }}>
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-[10px] font-bold uppercase tracking-wider">Booths Won</span>
            <div className="p-1 rounded-md" style={{ backgroundColor: `${activePartyInfo?.color}15`, color: activePartyInfo?.color }}>
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <h4 className="text-2xl font-black text-slate-900 mt-2">{stats.wonCount}</h4>
          <p className="text-[10px] text-slate-400 mt-1 font-medium">Out of 304 total polling stations</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-[10px] font-bold uppercase tracking-wider">Stronghold Booths</span>
            <div className="p-1 bg-emerald-50 text-emerald-600 rounded-md">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <h4 className="text-2xl font-black text-slate-900 mt-2">{stats.strongholdCount}</h4>
          <p className="text-[10px] text-slate-400 mt-1 font-medium">Won with a margin &gt; 200 votes</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-[10px] font-bold uppercase tracking-wider">Vulnerable Leads</span>
            <div className="p-1 bg-red-50 text-red-600 rounded-md">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <h4 className="text-2xl font-black text-slate-900 mt-2">{stats.vulnerableCount}</h4>
          <p className="text-[10px] text-slate-400 mt-1 font-medium">Won by under 50 votes (At Risk)</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-[10px] font-bold uppercase tracking-wider">Flip Opportunities</span>
            <div className="p-1 bg-indigo-50 text-indigo-600 rounded-md">
              <Target className="w-4 h-4" />
            </div>
          </div>
          <h4 className="text-2xl font-black text-slate-900 mt-2">{stats.opportunityCount}</h4>
          <p className="text-[10px] text-slate-400 mt-1 font-medium">Lost by under 50 votes (Target Areas)</p>
        </div>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Playbook Play-by-play (Col span 7) */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col gap-4">
          <h4 className="font-bold text-sm text-slate-800 flex items-center gap-1.5">
            <Lightbulb className="w-4.5 h-4.5 text-pink-600" />
            <span>Tailored Campaign Playbook ({activePartyInfo?.party})</span>
          </h4>
          <div className="flex flex-col gap-4">
            {recommendations.map((rec, idx) => (
              <div 
                key={idx} 
                className="p-4 rounded-xl border flex gap-3.5 items-start transition hover:shadow-xs"
                style={{ 
                  backgroundColor: rec.type === 'critical' ? '#FFF5F5' : '#F8FAFC',
                  borderColor: rec.type === 'critical' ? '#FEE2E2' : '#E2E8F0'
                }}
              >
                <div className={`p-2 rounded-lg shrink-0 ${rec.type === 'critical' ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-600'}`}>
                  {rec.type === 'critical' ? <ShieldAlert className="w-4.5 h-4.5" /> : <CheckSquare className="w-4.5 h-4.5" />}
                </div>
                <div>
                  <h5 className={`font-bold text-xs ${rec.type === 'critical' ? 'text-red-900' : 'text-slate-800'}`}>{rec.title}</h5>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed font-medium">{rec.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-100 pt-4 mt-1 flex flex-col gap-2 text-xs text-slate-500">
            <h5 className="font-bold text-slate-700">General Voter Trend Analysis for {activePartyInfo?.party}:</h5>
            <ul className="list-disc pl-4 space-y-1.5 font-medium">
              <li>Mandal leadership is highly polarized. <strong className="text-slate-700">Kowdipally</strong> and <strong className="text-slate-700">Shivampet</strong> show strong party consistency, while <strong className="text-slate-700">Kulcharam</strong> acts as a major swing zone.</li>
              <li>Winning margins are frequently dictated by local leader endorsements. Concentrating efforts on village panchayat sarpanchs has proven to sway up to 10% of total polled votes.</li>
              <li>Strategic mobilization of neutral voters is critical. Polling booths with less than 500 total votes have higher swing probabilities due to tightly-knit community blocks.</li>
            </ul>
          </div>
        </div>

        {/* Dynamic Targets Table (Col span 5) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          
          {/* Section 1: Flip Targets (Lost with razor-thin margin) */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col gap-3">
            <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <Zap className="w-4 h-4 text-pink-600" />
              <span>High-Priority Flip Targets</span>
            </h4>
            
            {stats.opportunityBooths.length > 0 ? (
              <div className="flex flex-col gap-2.5">
                {stats.opportunityBooths.map(b => (
                  <div key={b.boothNo} className="flex justify-between items-center p-2 rounded-lg bg-slate-50 border border-slate-100 hover:bg-slate-100/50 transition">
                    <div>
                      <h5 className="font-bold text-xs text-slate-800">Booth #{b.boothNo} • {b.village}</h5>
                      <p className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[190px]">{b.stationName}</p>
                      <p className="text-[9px] text-slate-500 font-semibold uppercase tracking-wider mt-0.5">{b.mandal} Mandal</p>
                    </div>
                    <div className="text-right">
                      <span className="inline-flex items-center text-[10px] bg-red-50 text-red-600 border border-red-100 px-2 py-0.5 rounded font-black">
                        -{b.margin} votes
                      </span>
                      <p className="text-[8px] text-slate-400 mt-1 font-mono">{b.totalVotesCast} votes cast</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 text-center py-6">No close loss opportunities found. Great job defending!</p>
            )}
          </div>

          {/* Section 2: Defend Targets (Won with razor-thin margin) */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col gap-3">
            <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <ShieldAlert className="w-4 h-4 text-amber-500" />
              <span>Vulnerable Leads to Defend</span>
            </h4>
            
            {stats.vulnerableBooths.length > 0 ? (
              <div className="flex flex-col gap-2.5">
                {stats.vulnerableBooths.map(b => (
                  <div key={b.boothNo} className="flex justify-between items-center p-2 rounded-lg bg-slate-50 border border-slate-100 hover:bg-slate-100/50 transition">
                    <div>
                      <h5 className="font-bold text-xs text-slate-800">Booth #{b.boothNo} • {b.village}</h5>
                      <p className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[190px]">{b.stationName}</p>
                      <p className="text-[9px] text-slate-500 font-semibold uppercase tracking-wider mt-0.5">{b.mandal} Mandal</p>
                    </div>
                    <div className="text-right">
                      <span className="inline-flex items-center text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded font-black">
                        +{b.margin} votes
                      </span>
                      <p className="text-[8px] text-slate-400 mt-1 font-mono">{b.totalVotesCast} votes cast</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 text-center py-6">No vulnerable thin leads. Strong constituency base!</p>
            )}
          </div>

        </div>

      </div>

      {/* Constituency Incharge Operational Headquarters */}
      <div id="incharge-operational-hq" className="border-t border-slate-200/80 pt-6 mt-2 flex flex-col gap-6">
        
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 bg-gradient-to-r from-slate-900 to-slate-950 p-5 rounded-xl border border-slate-800 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-pink-500/10 border border-pink-500/20 flex items-center justify-center text-pink-500">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-sm text-white tracking-tight flex items-center gap-2">
                <span>Constituency Incharge Operational Headquarters</span>
                <span className="text-[9px] bg-emerald-500/25 text-emerald-400 font-bold px-2 py-0.5 rounded-full uppercase tracking-widest border border-emerald-500/20 animate-pulse">Live Dashboard</span>
              </h4>
              <p className="text-xs text-slate-400 mt-0.5">Real-time local leader intelligence, digital social counters, and tactical social media metrics for Narsapur.</p>
            </div>
          </div>

          {/* Social Profiles Monitored Indicator */}
          <div className="flex items-center gap-2 text-xs bg-slate-900/60 border border-slate-800 p-2.5 rounded-lg font-bold">
            <span className="text-slate-400">Social Footprint:</span>
            <span className="text-pink-400 font-mono">2 Active Profiles Monitored</span>
          </div>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Column 1: social media intelligence (8 cols for maximum width of metrics table) */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-2">
              <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <Instagram className="w-4.5 h-4.5 text-pink-600 animate-pulse" />
                <span>Narsapur Local Leader Social Media Intelligence</span>
              </h4>
              
              <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => setSocialTab('profiles')}
                  className={`px-3 py-1 rounded-md text-[10px] font-black transition-all cursor-pointer ${socialTab === 'profiles' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  Leader Directives
                </button>
                <button
                  type="button"
                  onClick={() => setSocialTab('charts')}
                  className={`px-3 py-1 rounded-md text-[10px] font-black transition-all cursor-pointer ${socialTab === 'charts' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  Metrics & Charts
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed font-semibold">
              Strategic analysis of similar local political profiles active across the Narsapur constituency. Leverage the counter-plays generated in real-time below according to your active party focus <strong className="text-slate-700">({activePartyInfo?.party})</strong>:
            </p>

            {socialTab === 'profiles' ? (
              /* Profile Grid */
              <div className="flex flex-col gap-4 mt-1">
                {[
                  {
                    name: "Sunitha Vakiti (BRS)",
                    role: "Sitting MLA • Veteran Leader",
                    narrative: "Developmental Progress (Narsapur Pragathi)",
                    description: "Focuses heavily on infrastructural work, village community hall inaugurations, distributing official welfare benefits (Kalyan Lakshmi), and direct interactions with rural women.",
                    counters: {
                      'VAKITI_SUNITHA_LAXMA_REDDY': "Highlight & Amplify: Regularly post localized village-level project budgets. Repost her welfare reels on village WhatsApp groups with high-contrast infographics.",
                      'AAVULA_RAJI_REDDY': "Counter-Strike: Expose delay backlogs in Kalyan Lakshmi disbursal schedules at village secretariats. Record ground interview reels with affected families.",
                      'ARRA_GOLLA_MURLIDHAR_YADAV': "Pivot: Emphasize that central government direct benefit transfers (DBT) are funding these projects, bypassing her local state claims."
                    },
                    instagram: {
                      handle: "@sunitavakiti",
                      url: "https://www.instagram.com/sunitavakiti?igsh=MXJvYzMzeWlwZHNzOA==",
                      followers: "8,951",
                      posts: 1074,
                      following: 21,
                      joined: "January 2023",
                      verified: true,
                      verifiedDate: "October 2024"
                    },
                    facebook: {
                      handle: "Sunitha Vakiti",
                      followers: "1.9K",
                      following: 9,
                      lastActive: "26-06-2026",
                      verified: false,
                      verifiedDate: "Not Verified"
                    }
                  },
                  {
                    name: "Aavula Raji Reddy (INC)",
                    role: "INC Constituency Leader • MLA Challenger",
                    narrative: "Public Grievance & Agitation (Prajala Gontuka)",
                    description: "Highly engaging with youth. Showcases energetic walking marches, protests regarding canal repairs/dry fields, and village townhall assemblies.",
                    counters: {
                      'VAKITI_SUNITHA_LAXMA_REDDY': "Counter-Strike: Counter his water-grievance reels with direct physical completion video proof of community pipelines in those specific villages.",
                      'AAVULA_RAJI_REDDY': "Highlight & Amplify: Boost his local protest reels. Combine his localized village tours with centralized state Congress guarantee announcements.",
                      'ARRA_GOLLA_MURLIDHAR_YADAV': "Pivot: Challenge him on local municipal road delays, highlighting that both Congress state and BRS failed to utilize central funds."
                    },
                    instagram: {
                      handle: "@aavularajireddy",
                      url: "https://www.instagram.com/aavularajireddy?igsh=dXlwbjh6c2Vra3p0",
                      followers: "11.5K",
                      posts: 2610,
                      following: 17,
                      joined: "May 2021",
                      verified: true,
                      verifiedDate: "March 2026"
                    },
                    facebook: {
                      handle: "Aavula Raji Reddy",
                      followers: "5.8K",
                      following: 74,
                      lastActive: "19-March-2026",
                      verified: false,
                      verifiedDate: "Not Verified"
                    }
                  }
                ].map((prof, idx) => {
                  const counterPlay = prof.counters[selectedPartyKey as keyof typeof prof.counters] || "Develop a balanced ground strategy.";
                  const isWinnerProfile = selectedPartyKey === 'VAKITI_SUNITHA_LAXMA_REDDY' && prof.name.includes("Sunitha");
                  const isIncActive = selectedPartyKey === 'AAVULA_RAJI_REDDY' && !prof.name.includes("Sunitha");
                  const isHighlight = isWinnerProfile || isIncActive;

                  return (
                    <div 
                      key={idx} 
                      className={`p-4 rounded-xl border transition-all ${
                        isHighlight 
                          ? 'bg-emerald-50/40 border-emerald-200/80' 
                          : 'bg-slate-50/50 border-slate-200/80 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h5 className="font-extrabold text-xs text-slate-900 flex items-center gap-1.5 flex-wrap">
                            <span>{prof.name}</span>
                            <span className="inline-flex items-center gap-0.5 bg-blue-50 text-blue-700 text-[8px] font-black px-1.5 py-0.2 rounded-full border border-blue-200">
                              ✓ Insta Verified
                            </span>
                          </h5>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">{prof.role}</p>
                        </div>

                        <span className="text-[9px] font-extrabold px-2 py-0.5 rounded bg-slate-200 text-slate-700 border border-slate-300">
                          {prof.name.includes("BRS") ? "BRS" : "INC"}
                        </span>
                      </div>

                      {/* Side-by-side Platforms */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 bg-white p-3 rounded-lg border border-slate-100 shadow-2xs">
                        {/* Instagram Block */}
                        <div className="flex flex-col gap-1.5 border-r border-slate-100 pr-2 last:border-0">
                          <div className="flex items-center gap-1.5">
                            <Instagram className="w-3.5 h-3.5 text-pink-600" />
                            <span className="text-[11px] font-black text-slate-700">Instagram</span>
                            {prof.instagram.verified && (
                              <span className="bg-blue-100 text-blue-700 text-[8px] px-1 py-0.2 rounded font-extrabold border border-blue-200 flex items-center gap-0.5" title={`Verified ${prof.instagram.verifiedDate}`}>
                                <span>✓</span>
                                <span className="hidden sm:inline">Meta Verified</span>
                              </span>
                            )}
                          </div>
                          
                          <div className="text-[11px] text-slate-600 font-semibold space-y-1">
                            <div>
                              <span className="text-slate-400 text-[9px] block">Handle</span>
                              <a href={prof.instagram.url} target="_blank" rel="noreferrer" className="text-pink-600 hover:underline font-bold inline-flex items-center gap-0.5">
                                {prof.instagram.handle} <Globe className="w-2.5 h-2.5" />
                              </a>
                            </div>
                            <div className="grid grid-cols-3 gap-1 bg-slate-50 p-1.5 rounded text-center text-[10px]">
                              <div>
                                <span className="text-[8px] text-slate-400 block uppercase">Followers</span>
                                <strong className="text-slate-800 font-extrabold font-mono">{prof.instagram.followers}</strong>
                              </div>
                              <div>
                                <span className="text-[8px] text-slate-400 block uppercase">Posts</span>
                                <strong className="text-slate-800 font-extrabold font-mono">{prof.instagram.posts}</strong>
                              </div>
                              <div>
                                <span className="text-[8px] text-slate-400 block uppercase">Following</span>
                                <strong className="text-slate-800 font-extrabold font-mono">{prof.instagram.following}</strong>
                              </div>
                            </div>
                            <div className="text-[9px] text-slate-400 flex justify-between pt-1">
                              <span>Joined: <strong className="text-slate-600">{prof.instagram.joined}</strong></span>
                              <span>Verified: <strong className="text-blue-600 font-bold">{prof.instagram.verifiedDate}</strong></span>
                            </div>
                          </div>
                        </div>

                        {/* Facebook Block */}
                        <div className="flex flex-col gap-1.5 pl-1">
                          <div className="flex items-center gap-1.5">
                            <Facebook className="w-3.5 h-3.5 text-blue-600" />
                            <span className="text-[11px] font-black text-slate-700">Facebook</span>
                            <span className="bg-slate-100 text-slate-500 text-[8px] px-1 py-0.2 rounded font-extrabold border border-slate-200">
                              Unverified
                            </span>
                          </div>

                          <div className="text-[11px] text-slate-600 font-semibold space-y-1">
                            <div>
                              <span className="text-slate-400 text-[9px] block">Account Name</span>
                              <span className="text-slate-800 font-bold">{prof.facebook.handle}</span>
                            </div>
                            <div className="grid grid-cols-2 gap-1 bg-slate-50 p-1.5 rounded text-center text-[10px]">
                              <div>
                                <span className="text-[8px] text-slate-400 block uppercase">Followers</span>
                                <strong className="text-slate-800 font-extrabold font-mono">{prof.facebook.followers}</strong>
                              </div>
                              <div>
                                <span className="text-[8px] text-slate-400 block uppercase">Following</span>
                                <strong className="text-slate-800 font-extrabold font-mono">{prof.facebook.following}</strong>
                              </div>
                            </div>
                            <div className="text-[9px] text-slate-400 flex justify-between pt-1">
                              <span>Last Active Post: <strong className="text-slate-600 font-bold">{prof.facebook.lastActive}</strong></span>
                              <span>Verified: <strong className="text-slate-400 font-bold">No</strong></span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-col gap-1.5 text-xs">
                        <div>
                          <span className="text-slate-400 block text-[9px] uppercase font-bold">Narrative Focus</span>
                          <p className="text-slate-800 font-bold">{prof.narrative}</p>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[9px] uppercase font-bold">Activity Description</span>
                          <p className="text-slate-600 font-semibold text-[11px] leading-relaxed">{prof.description}</p>
                        </div>

                        {/* Tailored Tactical Counter-play */}
                        <div 
                          className="mt-2.5 p-3 rounded-lg border text-[11px] font-bold"
                          style={{ 
                            backgroundColor: `${activePartyInfo?.color}06`,
                            borderColor: `${activePartyInfo?.color}20`,
                            color: activePartyInfo?.color 
                          }}
                        >
                          <div className="flex items-center gap-1 text-[9px] uppercase tracking-wider font-extrabold mb-1">
                            <Radio className="w-3 h-3" />
                            <span>Dynamic Counter-Play Directive ({activePartyInfo?.party})</span>
                          </div>
                          <p className="leading-relaxed">{counterPlay}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Charts & Metrics Tab */
              <div className="flex flex-col gap-6 mt-1 transition-all duration-300 animate-fadeIn">
                {/* Visual Bar Charts comparing followers */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Instagram Chart */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                    <span className="text-[10px] text-pink-600 uppercase tracking-wider font-extrabold block mb-3 flex items-center gap-1">
                      <Instagram className="w-3.5 h-3.5" />
                      <span>Instagram Followers Comparison</span>
                    </span>
                    
                    <div className="flex flex-col gap-3.5">
                      {[
                        { name: "Aavula Raji Reddy (INC)", followersVal: 11500, label: "11.5K", color: "#10b981", handle: "@aavularajireddy", leading: true },
                        { name: "Sunitha Vakiti (BRS)", followersVal: 8951, label: "8,951", color: "#ec4899", handle: "@sunitavakiti", leading: false }
                      ].map((item, idx) => {
                        const maxVal = 11500;
                        const percentage = Math.round((item.followersVal / maxVal) * 100);
                        
                        return (
                          <div key={idx} className="flex flex-col gap-1">
                            <div className="flex justify-between items-center text-xs">
                              <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
                                {item.name} 
                                {item.leading && (
                                  <span className="bg-amber-100 text-amber-700 font-extrabold text-[9px] px-1.5 py-0.2 rounded-full border border-amber-200">
                                    👑 Leader
                                  </span>
                                )}
                              </span>
                              <span className="font-mono text-slate-900 font-bold">{item.label}</span>
                            </div>
                            
                            <div className="w-full bg-slate-200 h-4 rounded-md overflow-hidden relative shadow-inner">
                              <div 
                                className="h-full rounded-md transition-all duration-500 shadow-sm"
                                style={{ 
                                  width: `${percentage}%`,
                                  backgroundColor: item.color 
                                }}
                              />
                              <span className="absolute inset-y-0 left-2 flex items-center text-[9px] text-white font-bold tracking-wider pointer-events-none drop-shadow-md">
                                {item.handle} ({percentage}%)
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Facebook Chart */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                    <span className="text-[10px] text-blue-600 uppercase tracking-wider font-extrabold block mb-3 flex items-center gap-1">
                      <Facebook className="w-3.5 h-3.5" />
                      <span>Facebook Followers Comparison</span>
                    </span>
                    
                    <div className="flex flex-col gap-3.5">
                      {[
                        { name: "Aavula Raji Reddy (INC)", followersVal: 5800, label: "5.8K", color: "#06b6d4", handle: "Aavula Raji Reddy", leading: true },
                        { name: "Sunitha Vakiti (BRS)", followersVal: 1900, label: "1.9K", color: "#3b82f6", handle: "Sunitha Vakiti", leading: false }
                      ].map((item, idx) => {
                        const maxVal = 5800;
                        const percentage = Math.round((item.followersVal / maxVal) * 100);
                        
                        return (
                          <div key={idx} className="flex flex-col gap-1">
                            <div className="flex justify-between items-center text-xs">
                              <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
                                {item.name} 
                                {item.leading && (
                                  <span className="bg-amber-100 text-amber-700 font-extrabold text-[9px] px-1.5 py-0.2 rounded-full border border-amber-200">
                                    👑 Leader
                                  </span>
                                )}
                              </span>
                              <span className="font-mono text-slate-900 font-bold">{item.label}</span>
                            </div>
                            
                            <div className="w-full bg-slate-200 h-4 rounded-md overflow-hidden relative shadow-inner">
                              <div 
                                className="h-full rounded-md transition-all duration-500 shadow-sm"
                                style={{ 
                                  width: `${percentage}%`,
                                  backgroundColor: item.color 
                                }}
                              />
                              <span className="absolute inset-y-0 left-2 flex items-center text-[9px] text-white font-bold tracking-wider pointer-events-none drop-shadow-md">
                                {item.handle} ({percentage}%)
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Analytical Detailed Matrix Grid */}
                <div className="overflow-x-auto border border-slate-200 rounded-xl shadow-xs">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[10px] text-slate-400 uppercase font-black">
                        <th className="py-2.5 px-3">Candidate / Party</th>
                        <th className="py-2.5 px-3 text-center">Platform</th>
                        <th className="py-2.5 px-3">Handle / Account Name</th>
                        <th className="py-2.5 px-3 text-center">Verified Tick</th>
                        <th className="py-2.5 px-3 text-center">Verification Date</th>
                        <th className="py-2.5 px-3 text-center">Date Joined / Last Active</th>
                        <th className="py-2.5 px-3 text-center">Following</th>
                        <th className="py-2.5 px-3 text-center">Posts Count</th>
                        <th className="py-2.5 px-3 text-right">Followers</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                      {[
                        {
                          name: "Aavula Raji Reddy",
                          party: "INC",
                          platform: "Instagram",
                          handle: "@aavularajireddy",
                          verified: true,
                          verifiedDate: "March 2026",
                          timeDetail: "Joined May 2021",
                          following: 17,
                          posts: "2,610",
                          followers: "11.5K",
                          isLeader: true,
                          colorClass: "text-emerald-600 bg-emerald-50",
                          icon: <Instagram className="w-3.5 h-3.5 text-pink-600 inline-block mr-1" />
                        },
                        {
                          name: "Aavula Raji Reddy",
                          party: "INC",
                          platform: "Facebook",
                          handle: "Aavula Raji Reddy",
                          verified: false,
                          verifiedDate: "",
                          timeDetail: "Last Post: 19-March-2026",
                          following: 74,
                          posts: "N/A",
                          followers: "5.8K",
                          isLeader: true,
                          colorClass: "text-emerald-600 bg-emerald-50",
                          icon: <Facebook className="w-3.5 h-3.5 text-blue-600 inline-block mr-1" />
                        },
                        {
                          name: "Sunitha Vakiti",
                          party: "BRS",
                          platform: "Instagram",
                          handle: "@sunitavakiti",
                          verified: true,
                          verifiedDate: "October 2024",
                          timeDetail: "Joined January 2023",
                          following: 21,
                          posts: "1,074",
                          followers: "8,951",
                          isLeader: false,
                          colorClass: "text-pink-600 bg-pink-50",
                          icon: <Instagram className="w-3.5 h-3.5 text-pink-600 inline-block mr-1" />
                        },
                        {
                          name: "Sunitha Vakiti",
                          party: "BRS",
                          platform: "Facebook",
                          handle: "Sunitha Vakiti",
                          verified: false,
                          verifiedDate: "",
                          timeDetail: "Last Post: 26-06-2026",
                          following: 9,
                          posts: "N/A",
                          followers: "1.9K",
                          isLeader: false,
                          colorClass: "text-pink-600 bg-pink-50",
                          icon: <Facebook className="w-3.5 h-3.5 text-blue-600 inline-block mr-1" />
                        }
                      ].map((row, idx) => (
                        <tr 
                          key={idx} 
                          className={`hover:bg-slate-50/80 transition-colors ${row.isLeader ? 'bg-emerald-50/20 font-bold text-slate-900' : ''}`}
                        >
                          <td className="py-3 px-3">
                            <span className="block font-extrabold text-slate-900">{row.name}</span>
                            <span className="text-[10px] text-slate-400 block">{row.party} Campaigner</span>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className="inline-flex items-center gap-1 font-bold">
                              {row.icon}
                              <span>{row.platform}</span>
                            </span>
                          </td>
                          <td className="py-3 px-3 font-bold text-slate-800">
                            {row.handle}
                          </td>
                          <td className="py-3 px-3 text-center">
                            {row.verified ? (
                              <span className="inline-flex items-center gap-1 bg-blue-100 text-blue-700 text-[9px] font-extrabold px-2.5 py-0.5 rounded-full border border-blue-200" title={`Verified on ${row.verifiedDate}`}>
                                <span>Verified</span>
                                <span className="text-blue-500 font-bold">✓</span>
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Unverified</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-center text-slate-700 text-[11px] font-bold">
                            {row.verified ? (
                              <span className="text-blue-700 font-extrabold">{row.verifiedDate}</span>
                            ) : (
                              <span className="text-slate-400 font-medium">—</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-center text-slate-600 text-[11px] font-bold">
                            {row.timeDetail}
                          </td>
                          <td className="py-3 px-3 text-center font-mono text-slate-800 font-bold">
                            {row.following}
                          </td>
                          <td className="py-3 px-3 text-center font-mono text-slate-800 font-semibold">
                            {row.posts}
                          </td>
                          <td className="py-3 px-3 text-right text-slate-900 font-black">
                            <div className="flex items-center justify-end gap-1">
                              {row.isLeader && row.platform === "Instagram" && <span className="text-xs">👑</span>}
                              <span>{row.followers}</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Tactical Social Leadership Summary Card */}
                <div className="p-4 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl">
                  <h5 className="font-extrabold text-xs text-emerald-900 uppercase tracking-wide flex items-center gap-1.5 mb-1.5">
                    <span>🏆 Social Media Leadership Diagnosis</span>
                  </h5>
                  <div className="text-xs text-emerald-800 leading-relaxed font-semibold space-y-2">
                    <p>
                      <strong>Aavula Raji Reddy</strong> dominates the overall social footprint in Narsapur with <strong>11.5K Instagram followers</strong> (2,610 posts, 17 following, joined May 2021, verified March 2026) and <strong>5.8K Facebook followers</strong> (74 following, last active March 19, 2026). Both of his profiles hold strong reach, especially among local youth.
                    </p>
                    <p>
                      <strong>Sunitha Vakiti</strong> retains a solid digital presence with <strong>8,951 Instagram followers</strong> (1,074 posts, 21 following, joined January 2023, verified October 2024) and <strong>1.9K Facebook followers</strong> (9 following, last active June 26, 2026). Notably, her Facebook profile exhibits the most recent publication activity, remaining a direct channel for village welfare updates.
                    </p>
                  </div>
                </div>

              </div>
            )}
          </div>

          {/* Column 2: mandal directives (4 cols) */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            
            {/* Mandal Specific Directives */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col gap-3">
              <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-3">
                <Target className="w-4.5 h-4.5 text-pink-600" />
                <span>Narsapur Mandal Tactical Target Matrix</span>
              </h4>

              <div className="flex flex-col gap-2.5 text-xs mt-1">
                {[
                  { mandal: "Kulcharam", focus: "Extreme Swing Zone", directive: "Coordinate water pipelines outreach. INC leads here by narrow margins; deploy central schemes awareness." },
                  { mandal: "Kowdipally", focus: "BRS Stronghold Defense", directive: "BRS holds deep roots. Maintain high welfare campaign intensity to prevent INC youth-outreach erosion." },
                  { mandal: "Yeldurthy", focus: "Close Fight Battleground", directive: "Perform extensive micro-booth verification. Engage regional community heads directly." },
                  { mandal: "Shivampet", focus: "INC Offensive Target", directive: "INC holds strong local pockets. Deploy localized public townhalls to address farming and crop loans." }
                ].map((man, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                    <div className="flex items-center justify-between font-bold">
                      <span className="text-slate-900">{man.mandal} Mandal</span>
                      <span className="text-[9px] bg-pink-100 text-pink-700 px-1.5 py-0.2 rounded uppercase font-extrabold">{man.focus}</span>
                    </div>
                    <p className="text-[10.5px] text-slate-500 font-medium mt-1 leading-normal">{man.directive}</p>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
