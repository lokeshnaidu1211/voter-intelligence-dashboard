import React, { useMemo } from 'react';
import { BoothResult, MandalSummary } from '../types/narsapur';
import { CANDIDATE_NAMES, CANDIDATE_PARTIES, MANDAL_COLORS } from '../data/narsapurData';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { BarChart3, PieChart as PieIcon, TrendingUp, Sparkles } from 'lucide-react';

interface AnalyticsChartsProps {
  booths: BoothResult[];
  mandalSummaries: MandalSummary[];
}

export default function AnalyticsCharts({ booths, mandalSummaries }: AnalyticsChartsProps) {
  // 1. Compute Overall Constituency Candidate Votes
  const candidatesList = Object.keys(CANDIDATE_NAMES);
  const candidateTotals: Record<string, number> = {};
  candidatesList.forEach(c => { candidateTotals[c] = 0; });

  let totalValidVotes = 0;
  booths.forEach(b => {
    totalValidVotes += b.totalValidVotes;
    candidatesList.forEach(c => {
      candidateTotals[c] += b.votes[c as keyof typeof b.votes] || 0;
    });
  });

  // Consolidate minor candidates into "Others" for cleaner Pie rendering
  const majorCandidates = ['VAKITI_SUNITHA_LAXMA_REDDY', 'AAVULA_RAJI_REDDY', 'ARRA_GOLLA_MURLIDHAR_YADAV'];
  let othersCount = 0;

  const pieDataRaw: { name: string; value: number; color: string; party: string }[] = [];

  Object.entries(candidateTotals).forEach(([cand, val]) => {
    if (majorCandidates.includes(cand)) {
      const partyInfo = CANDIDATE_PARTIES[cand];
      pieDataRaw.push({
        name: `${partyInfo?.symbol || ''} ${CANDIDATE_NAMES[cand]}`,
        value: val,
        color: partyInfo?.color || '#94A3B8',
        party: partyInfo?.party || 'IND'
      });
    } else {
      othersCount += val;
    }
  });

  // Add Others
  pieDataRaw.push({
    name: '👤 Others',
    value: othersCount,
    color: '#94A3B8',
    party: 'IND'
  });

  // Sort by votes
  pieDataRaw.sort((a, b) => b.value - a.value);

  // 2. Mandal Performance Data (comparing BRS, INC, BJP)
  const mandalChartData = mandalSummaries.map(m => {
    return {
      mandal: m.name,
      BRS: m.votes['VAKITI_SUNITHA_LAXMA_REDDY'] || 0,
      INC: m.votes['AAVULA_RAJI_REDDY'] || 0,
      BJP: m.votes['ARRA_GOLLA_MURLIDHAR_YADAV'] || 0,
      winner: m.winner === 'VAKITI_SUNITHA_LAXMA_REDDY' ? 'BRS' : m.winner === 'AAVULA_RAJI_REDDY' ? 'INC' : 'BJP'
    };
  });

  // 3. Margin of Victory Distribution
  const marginBrackets = [
    { range: 'Close (< 50)', count: 0, color: '#EF4444' },
    { range: '50 - 150', count: 0, color: '#F59E0B' },
    { range: '150 - 300', count: 0, color: '#3B82F6' },
    { range: 'High (> 300)', count: 0, color: '#10B981' }
  ];

  booths.forEach(b => {
    const margin = b.margin;
    if (margin < 50) marginBrackets[0].count++;
    else if (margin <= 150) marginBrackets[1].count++;
    else if (margin <= 300) marginBrackets[2].count++;
    else marginBrackets[3].count++;
  });

  const sortedMandalVotes = useMemo(() => {
    return [...mandalSummaries].sort((a, b) => b.totalVotesCast - a.totalVotesCast);
  }, [mandalSummaries]);

  return (
    <div id="analytics-charts-grid" className="grid grid-cols-1 md:grid-cols-2 gap-6">
      
      {/* Chart 1: Total Ballots Polled by Mandal */}
      <div id="chart-mandal-votes" className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col h-[320px]">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="w-4 h-4 text-pink-600" />
          <h4 className="font-bold text-sm text-slate-800">Total Ballots Polled by Mandal</h4>
        </div>
        <div className="flex-1 min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={sortedMandalVotes} margin={{ top: 10, right: 10, left: -15, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 9 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} formatter={(v) => `${Number(v) / 1000}k`} />
              <Tooltip 
                cursor={{ fill: 'rgba(148, 163, 184, 0.05)' }}
                contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                formatter={(value: any) => [`${Number(value).toLocaleString()} votes`, 'Total Polled']}
              />
              <Bar dataKey="totalVotesCast" radius={[4, 4, 0, 0]}>
                {sortedMandalVotes.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={MANDAL_COLORS[entry.name.toUpperCase()] || '#94a3b8'} 
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Candidate Vote Share Ratio */}
      <div id="chart-candidate-share" className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col h-[320px]">
        <div className="flex items-center gap-2 mb-4">
          <PieIcon className="w-4 h-4 text-pink-600" />
          <h4 className="font-bold text-sm text-slate-800">Constituency Vote Share</h4>
        </div>
        <div className="flex-1 min-h-0 flex items-center justify-between">
          <div className="w-[180px] h-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieDataRaw}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={75}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieDataRaw.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value: any) => [`${Number(value).toLocaleString()} votes`, 'Votes']}
                  contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex-1 pl-4 flex flex-col justify-center gap-2.5">
            {pieDataRaw.map((entry) => (
              <div key={entry.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                  <span className="font-semibold text-slate-600">{entry.name} <span className="text-[10px] text-slate-400">({entry.party})</span></span>
                </div>
                <span className="font-bold text-slate-900">
                  {((entry.value / totalValidVotes) * 100).toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Chart 2: Margin of Victory Bracket Frequencies */}
      <div id="chart-margin-distribution" className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col h-[320px]">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-4 h-4 text-indigo-600" />
          <h4 className="font-bold text-sm text-slate-800">Booth Lead Margin Distribution</h4>
        </div>
        <div className="flex-1 min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={marginBrackets} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="range" tick={{ fill: '#64748b', fontSize: 10 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} allowDecimals={false} />
              <Tooltip 
                cursor={{ fill: 'rgba(148, 163, 184, 0.05)' }}
                contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {marginBrackets.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 3: Mandal Performance Bar chart */}
      <div id="chart-mandal-performance" className="col-span-1 md:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col h-[380px]">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="w-4 h-4 text-pink-600" />
          <h4 className="font-bold text-sm text-slate-800 font-sans">Mandal-wise Candidate Performance (2023 Election)</h4>
        </div>
        <div className="flex-1 min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={mandalChartData} margin={{ top: 10, right: 15, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="mandal" tick={{ fill: '#64748b', fontSize: 10 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} formatter={(v) => `${Number(v) / 1000}k`} />
              <Tooltip
                contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              <Bar dataKey="BRS" fill="#FF007F" radius={[4, 4, 0, 0]} name="🚗 BRS (Vakiti Sunitha Laxma Reddy)" />
              <Bar dataKey="INC" fill="#138808" radius={[4, 4, 0, 0]} name="✋ INC (Aavula Raji Reddy)" />
              <Bar dataKey="BJP" fill="#FF9933" radius={[4, 4, 0, 0]} name="🪷 BJP (Arra Golla Murlidhar Yadav)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
}
