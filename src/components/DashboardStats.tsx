import React from 'react';
import { BoothResult } from '../types/narsapur';
import { CANDIDATE_NAMES, CANDIDATE_PARTIES } from '../data/narsapurData';
import { Award, TrendingUp, Users, Percent, ShieldCheck } from 'lucide-react';

interface DashboardStatsProps {
  booths: BoothResult[];
  selectedMandal: string | null;
}

export default function DashboardStats({ booths, selectedMandal }: DashboardStatsProps) {
  // Filter booths based on selected Mandal
  const filteredBooths = selectedMandal
    ? booths.filter(b => b.mandal === selectedMandal.toUpperCase())
    : booths;

  const totalValidVotes = filteredBooths.reduce((sum, b) => sum + b.totalValidVotes, 0);
  const totalVotesCast = filteredBooths.reduce((sum, b) => sum + b.totalVotesCast, 0);
  const totalNota = filteredBooths.reduce((sum, b) => sum + b.nota, 0);

  // Compute votes for each candidate in the selection
  const candidateTotals: Record<string, number> = {};
  const candidatesList = Object.keys(CANDIDATE_NAMES);
  candidatesList.forEach(c => { candidateTotals[c] = 0; });

  filteredBooths.forEach(b => {
    candidatesList.forEach(c => {
      candidateTotals[c] += b.votes[c as keyof typeof b.votes] || 0;
    });
  });

  // Find winner and runner-up in active selection
  let winner = '';
  let winnerVotes = -1;
  let runnerUp = '';
  let runnerUpVotes = -1;

  candidatesList.forEach(c => {
    const v = candidateTotals[c];
    if (v > winnerVotes) {
      runnerUpVotes = winnerVotes;
      runnerUp = winner;
      winnerVotes = v;
      winner = c;
    } else if (v > runnerUpVotes) {
      runnerUpVotes = v;
      runnerUp = c;
    }
  });

  const margin = winnerVotes - runnerUpVotes;
  const winnerPct = totalValidVotes > 0 ? (winnerVotes / totalValidVotes) * 100 : 0;
  const runnerUpPct = totalValidVotes > 0 ? (runnerUpVotes / totalValidVotes) * 100 : 0;
  const marginPct = totalValidVotes > 0 ? (margin / totalValidVotes) * 100 : 0;

  const winnerParty = CANDIDATE_PARTIES[winner];
  const runnerUpParty = CANDIDATE_PARTIES[runnerUp];

  const stats = [
    {
      id: "stat-total-votes",
      name: "Total Valid Votes",
      value: totalValidVotes.toLocaleString(),
      subtext: `${totalVotesCast.toLocaleString()} votes casted`,
      icon: Users,
      color: "text-blue-600 bg-blue-50 border-blue-100 dark:border-blue-200",
      isLargeText: true,
    },
    {
      id: "stat-winner",
      name: "Leading Candidate",
      value: CANDIDATE_NAMES[winner] ? CANDIDATE_NAMES[winner] : "None",
      symbol: winnerParty?.symbol || "",
      subtext: `${winnerParty?.party || 'IND'} • ${winnerPct.toFixed(1)}% (${winnerVotes.toLocaleString()} votes)`,
      icon: Award,
      color: winnerParty?.party === 'BRS' 
        ? "text-pink-600 bg-pink-50 border-pink-100" 
        : winnerParty?.party === 'INC'
          ? "text-emerald-600 bg-emerald-50 border-emerald-100"
          : "text-amber-600 bg-amber-50 border-amber-100",
      partyColor: winnerParty?.color,
      isLargeText: false,
    },
    {
      id: "stat-runner-up",
      name: "Runner-Up",
      value: CANDIDATE_NAMES[runnerUp] ? CANDIDATE_NAMES[runnerUp] : "None",
      symbol: runnerUpParty?.symbol || "",
      subtext: `${runnerUpParty?.party || 'IND'} • ${runnerUpPct.toFixed(1)}% (${runnerUpVotes.toLocaleString()} votes)`,
      icon: Percent,
      color: runnerUpParty?.party === 'BRS' 
        ? "text-pink-600 bg-pink-50 border-pink-100" 
        : runnerUpParty?.party === 'INC'
          ? "text-emerald-600 bg-emerald-50 border-emerald-100"
          : "text-amber-600 bg-amber-50 border-amber-100",
      partyColor: runnerUpParty?.color,
      isLargeText: false,
    },
    {
      id: "stat-margin",
      name: "Victory Margin",
      value: margin.toLocaleString(),
      subtext: `${marginPct.toFixed(1)}% lead margin`,
      icon: TrendingUp,
      color: "text-indigo-600 bg-indigo-50 border-indigo-100",
      isLargeText: true,
    },
    {
      id: "stat-nota",
      name: "NOTA Votes",
      value: totalNota.toLocaleString(),
      subtext: `${(totalValidVotes > 0 ? (totalNota / totalValidVotes) * 100 : 0).toFixed(2)}% of total votes`,
      icon: ShieldCheck,
      color: "text-slate-600 bg-slate-50 border-slate-100",
      isLargeText: true,
    }
  ];

  return (
    <div 
      id="narsapur-stats-grid" 
      className="grid grid-cols-2 lg:grid-cols-5 gap-4 p-4 rounded-xl"
      style={{ backgroundColor: '#dfdfdf' }}
    >
      {stats.map((stat) => {
        const IconComponent = stat.icon;
        const hasParty = !!stat.partyColor;

        const customStyle = hasParty
          ? {
              borderColor: stat.partyColor,
              borderWidth: stat.id === 'stat-winner' ? '3.5px' : '2.5px',
              borderRadius: stat.id === 'stat-winner' ? '12px' : undefined,
              boxShadow: `0 4px 16px -4px ${stat.partyColor}40`,
            }
          : stat.id === 'stat-winner'
            ? { borderColor: '#000000', borderWidth: '3.5px', borderRadius: '12px' }
            : stat.id === 'stat-total-votes' || stat.id === 'stat-margin' || stat.id === 'stat-nota'
              ? { borderColor: '#000000', borderWidth: '2px' }
              : undefined;

        return (
          <div
            id={stat.id}
            key={stat.name}
            className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between"
            style={customStyle}
          >
            <div className="flex items-center justify-between mb-3">
              <span 
                className="text-xs font-medium text-slate-500 uppercase tracking-wider"
                style={
                  stat.id === 'stat-winner'
                    ? { fontFamily: 'Georgia', fontWeight: 'bold', color: '#000000' }
                    : stat.id === 'stat-runner-up'
                      ? { fontFamily: 'Georgia', fontWeight: 'bold', fontSize: '14px', color: '#000000' }
                      : stat.id === 'stat-total-votes'
                        ? { fontFamily: 'Georgia', fontWeight: 'bold', fontSize: '13px', color: '#000000' }
                        : stat.id === 'stat-margin' || stat.id === 'stat-nota'
                          ? { fontFamily: 'Georgia', fontWeight: 'bold', color: '#000000' }
                          : undefined
                }
              >
                {stat.name}
              </span>
              <div 
                className={`p-2 rounded-lg border ${stat.color}`}
                style={hasParty ? {
                  color: stat.partyColor,
                  backgroundColor: `${stat.partyColor}12`,
                  borderColor: `${stat.partyColor}33`
                } : undefined}
              >
                <IconComponent className="w-4 h-4" />
              </div>
            </div>
            <div>
              {stat.isLargeText ? (
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">{stat.value}</h3>
              ) : (
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {stat.symbol && (
                      <span 
                        className="text-xs px-1.5 py-0.5 rounded-md font-bold select-none shadow-2xs border"
                        style={{
                          backgroundColor: `${stat.partyColor}18`,
                          borderColor: `${stat.partyColor}35`,
                          color: stat.partyColor
                        }}
                      >
                        {stat.symbol}
                      </span>
                    )}
                    <h3 
                      className="text-xs font-black text-slate-950 tracking-tight leading-tight uppercase"
                      style={
                        stat.id === 'stat-winner'
                          ? { color: '#dd1dcb' }
                          : stat.id === 'stat-runner-up'
                            ? { color: '#0c8400' }
                            : undefined
                      }
                    >
                      {stat.value}
                    </h3>
                  </div>
                </div>
              )}
              <p 
                className="text-[11px] text-slate-500 mt-1.5 font-medium"
                style={
                  stat.id === 'stat-winner'
                    ? { color: '#dd1dcb', fontWeight: 'bold' }
                    : undefined
                }
              >
                {stat.subtext}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
