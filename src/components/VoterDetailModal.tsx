import React, { useState, useEffect } from 'react';
import { BoothResult } from '../types/narsapur';
import { CANDIDATE_NAMES, CANDIDATE_PARTIES } from '../data/narsapurData';
import { X, MapPin, Compass, Award, ExternalLink, RefreshCw, BrainCircuit, Copy, Check, BarChart3, HelpCircle } from 'lucide-react';

interface VoterDetailModalProps {
  booth: BoothResult;
  onClose: () => void;
}

export default function VoterDetailModal({
  booth,
  onClose
}: VoterDetailModalProps) {
  // AI strategist state
  const [strategyFocus, setStrategyFocus] = useState('Swing Voter Targeting');
  const [isGenerating, setIsGenerating] = useState(false);
  const [strategyReport, setStrategyReport] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'results' | 'ai'>('results');

  useEffect(() => {
    setStrategyReport(null);
    setActiveTab('results');
  }, [booth]);

  // Generate customized Strategic Campaign Advice
  const handleGenerateStrategy = async () => {
    setIsGenerating(true);
    setStrategyReport(null);
    
    try {
      const response = await fetch('/api/narsapur/analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boothNo: booth.boothNo,
          strategyFocus
        })
      });

      if (!response.ok) {
        throw new Error('Strategy generation failed');
      }

      const data = await response.json();
      setStrategyReport(data.analysis);
    } catch (err) {
      console.error(err);
      setStrategyReport(`### AI Analysis Generation Failed
There was an issue contacting the Gemini endpoint. Please check the network or server logs.`);
    } finally {
      setIsGenerating(false);
    }
  };

  // Clipboard copy
  const handleCopyReport = () => {
    if (!strategyReport) return;
    navigator.clipboard.writeText(strategyReport);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Markdown parsing helper
  const renderMarkdown = (text: string) => {
    return text.split('\n').map((line, idx) => {
      // Headers
      if (line.startsWith('####')) {
        return <h5 key={idx} className="text-xs font-bold text-slate-800 mt-3 mb-1">{line.replace('####', '').trim()}</h5>;
      }
      if (line.startsWith('###')) {
        return <h4 key={idx} className="text-xs font-black text-pink-700 mt-4 mb-1.5 border-b border-pink-50 pb-0.5 first:mt-0 uppercase tracking-wide">{line.replace('###', '').trim()}</h4>;
      }
      if (line.startsWith('##')) {
        return <h3 key={idx} className="text-sm font-black text-blue-800 mt-4 mb-2 first:mt-0 uppercase tracking-wide">{line.replace('##', '').trim()}</h3>;
      }
      if (line.startsWith('#')) {
        return <h2 key={idx} className="text-base font-black text-slate-900 mt-4 mb-2 first:mt-0 uppercase">{line.replace('#', '').trim()}</h2>;
      }

      // Bullets
      if (line.trim().startsWith('-') || line.trim().startsWith('*')) {
        const lineContent = line.trim().substring(1).trim();
        return (
          <ul key={idx} className="list-disc pl-4 my-1">
            <li className="text-[11px] text-slate-600 leading-relaxed font-semibold">{parseInlineMarkdown(lineContent)}</li>
          </ul>
        );
      }

      // Numbered List
      const numberedMatch = line.trim().match(/^(\d+)\.\s+(.*)/);
      if (numberedMatch) {
        return (
          <ol key={idx} className="list-decimal pl-4 my-1">
            <li className="text-[11px] text-slate-600 leading-relaxed font-semibold">{parseInlineMarkdown(numberedMatch[2])}</li>
          </ol>
        );
      }

      return <p key={idx} className="text-[11px] text-slate-600 leading-relaxed mb-1.5 min-h-[0.5rem] font-semibold">{parseInlineMarkdown(line)}</p>;
    });
  };

  const parseInlineMarkdown = (line: string): React.ReactNode => {
    if (!line.includes('**')) return line;
    const parts = line.split('**');
    return parts.map((part, pIdx) => pIdx % 2 === 1 ? <strong key={pIdx} className="font-extrabold text-slate-950 bg-slate-100 px-1 py-0.2 rounded">{part}</strong> : part);
  };

  const candidatesList = Object.keys(CANDIDATE_NAMES);
  const sortedVotes = Object.entries(booth.votes)
    .map(([candidateKey, votes]) => {
      const partyInfo = CANDIDATE_PARTIES[candidateKey];
      return {
        key: candidateKey,
        name: CANDIDATE_NAMES[candidateKey],
        votes,
        party: partyInfo?.party || 'IND',
        color: partyInfo?.color || '#94A3B8',
        percentage: booth.totalValidVotes > 0 ? (votes / booth.totalValidVotes) * 100 : 0
      };
    })
    .sort((a, b) => b.votes - a.votes);

  const winnerInfo = CANDIDATE_PARTIES[booth.winner];

  return (
    <div id="voter-modal-overlay" className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div
        id="voter-modal-content"
        className="bg-white border border-slate-200 shadow-2xl rounded-2xl w-full max-w-5xl h-[85vh] max-h-[780px] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Header bar */}
        <div className="bg-slate-950 text-white p-5 flex items-center justify-between border-b border-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-pink-500/10 flex items-center justify-center border border-pink-500/20 text-pink-400 font-mono text-sm font-bold">
              #{booth.boothNo}
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">{booth.stationName}</h2>
              <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
                Mandal: {booth.mandal} • Village: {booth.village} • District: {booth.district}
              </p>
            </div>
          </div>
          <button
            id="modal-close-btn"
            onClick={onClose}
            className="p-1.5 hover:bg-white/10 rounded-full transition text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-slate-50 border-b border-slate-200/60 px-5 py-2 flex items-center gap-2">
          <button
            onClick={() => setActiveTab('results')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'results' ? 'bg-slate-900 text-white shadow' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Votes Breakdown
          </button>
          <button
            onClick={() => setActiveTab('ai')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'ai' ? 'bg-slate-900 text-white shadow' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <BrainCircuit className="w-3.5 h-3.5" />
            AI Campaign Strategist
          </button>
        </div>

        {/* Content body layout */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto lg:overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
          
          {/* Left Column (Metadata & Leader cards) - 4/12 width */}
          <div className="lg:col-span-4 p-5 flex flex-col gap-4 overflow-y-auto h-full">
            <div>
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Booth Metadata</h3>
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 flex flex-col gap-3 text-xs font-semibold">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Mandal Name</span>
                    <strong className="text-slate-800 font-bold">{booth.mandal}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Village Name</span>
                    <strong className="text-slate-800 font-bold">{booth.village}</strong>
                  </div>
                </div>

                <div className="border-t border-slate-200/50 pt-2 flex flex-col gap-1">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Ballots Registered</span>
                  <div className="flex items-center gap-3 text-slate-800 font-bold text-sm">
                    <span>{booth.totalVotesCast.toLocaleString()} Total casted</span>
                    <span className="text-xs font-semibold text-slate-400">({booth.totalValidVotes.toLocaleString()} valid)</span>
                  </div>
                </div>

                {booth.latitude && (
                  <div className="border-t border-slate-200/50 pt-2 flex flex-col gap-2">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Geospatial Coordinates</span>
                    <div className="flex items-center gap-2 text-slate-700">
                      <Compass className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-mono text-xs font-semibold">{booth.latitude.toFixed(6)}, {booth.longitude?.toFixed(6)}</span>
                    </div>

                    {/* Integrated Interactive Google Map */}
                    <div className="w-full h-32 rounded-lg overflow-hidden border border-slate-200/60 relative bg-slate-100 shadow-2xs">
                      <iframe
                        title="Booth Location Map"
                        width="100%"
                        height="100%"
                        style={{ border: 0 }}
                        loading="lazy"
                        allowFullScreen
                        referrerPolicy="no-referrer"
                        src={`https://maps.google.com/maps?q=${booth.latitude},${booth.longitude}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                      />
                    </div>

                    {booth.mapsLink && (
                      <a
                        href={booth.mapsLink}
                        target="_blank"
                        referrerPolicy="no-referrer"
                        className="inline-flex items-center gap-1 text-pink-600 hover:text-pink-700 font-bold text-[10px] uppercase transition-colors"
                      >
                        <MapPin className="w-3 h-3" />
                        <span>Open in Google Maps App</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Victory Summary Box */}
            <div className="mt-2">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Booth Winner Outcome</h3>
              <div 
                className="border rounded-xl p-4 flex flex-col gap-2.5 shadow-sm text-xs"
                style={{ 
                  backgroundColor: `${winnerInfo?.color}08`, 
                  borderColor: `${winnerInfo?.color}25` 
                }}
              >
                <div className="flex items-center gap-2">
                  <div 
                    className="p-1.5 rounded-lg text-white"
                    style={{ backgroundColor: winnerInfo?.color }}
                  >
                    <Award className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-xs leading-tight">
                      {CANDIDATE_NAMES[booth.winner]} Won
                    </h4>
                    <p className="text-[10px] text-slate-500 font-semibold uppercase">
                      Party Lead: {winnerInfo?.party}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-2 font-semibold">
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase">Winner Votes</span>
                    <strong className="text-slate-900 font-bold">{booth.winnerVotes.toLocaleString()}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase">Lead Margin</span>
                    <strong className="font-bold text-base" style={{ color: winnerInfo?.color }}>
                      +{booth.margin}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column (Dynamic content based on Tab Selection) - 8/12 width */}
          <div className="lg:col-span-8 p-5 flex flex-col gap-4 overflow-y-auto h-full bg-slate-50/50">
            
            {activeTab === 'results' ? (
              /* RESULTS TAB */
              <div className="flex flex-col gap-3 h-full">
                <div className="flex items-center gap-2 border-b border-slate-200/50 pb-2">
                  <h3 className="font-bold text-slate-800 text-sm">Full Contest Breakdown (11 Candidates)</h3>
                </div>

                <div className="flex-1 overflow-y-auto flex flex-col gap-2.5 pr-2">
                  {sortedVotes.map((cand, idx) => (
                    <div key={cand.key} className="bg-white border border-slate-200/60 p-3 rounded-lg shadow-sm flex flex-col gap-2">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-400 w-5">#{idx + 1}</span>
                          <span className="font-bold text-slate-900 text-xs">{cand.name}</span>
                          <span className="text-[9px] px-1.5 py-0.2 rounded font-bold border" style={{ backgroundColor: `${cand.color}10`, borderColor: `${cand.color}30`, color: cand.color }}>
                            {cand.party}
                          </span>
                        </div>
                        <div className="text-right font-bold text-slate-800">
                          {cand.votes.toLocaleString()} votes{' '}
                          <span className="text-slate-400 font-semibold ml-1">({cand.percentage.toFixed(1)}%)</span>
                        </div>
                      </div>

                      {/* Vote share bar */}
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div 
                          className="h-full rounded-full transition-all duration-500"
                          style={{ 
                            width: `${cand.percentage}%`,
                            backgroundColor: cand.color 
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* AI STRATEGIST TAB */
              <div className="flex flex-col gap-3 h-full">
                <div className="flex items-center gap-2 border-b border-slate-200/50 pb-2">
                  <BrainCircuit className="w-5 h-5 text-pink-600 animate-pulse" />
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">Campaign Strategy Engine</h3>
                    <p className="text-[10px] text-slate-400 font-semibold">Generates booth-level SWOT and targeting blueprints grounded in exact 2023 statistics.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-white border border-slate-100 p-4 rounded-xl shadow-sm items-end shrink-0">
                  <div className="col-span-2">
                    <label className="block text-slate-500 mb-1 font-bold text-[10px] uppercase">Strategic Objective</label>
                    <select
                      value={strategyFocus}
                      onChange={(e) => setStrategyFocus(e.target.value)}
                      className="w-full border border-slate-200 px-2.5 py-1.5 rounded bg-white outline-none focus:border-pink-500 font-semibold text-slate-700"
                    >
                      <option value="Swing Voter Targeting">Swing Voter Targeting & Conversion</option>
                      <option value="Voter Retention">BRS Supporter Loyalty Retention</option>
                      <option value="Countering Opponent Stronghold">Countering Strong opponents (INC/BJP areas)</option>
                      <option value="Local Policy Micro-Targeting">Local Agricultural & Irrigation development</option>
                    </select>
                  </div>

                  <button
                    onClick={handleGenerateStrategy}
                    disabled={isGenerating}
                    className="w-full bg-pink-600 hover:bg-pink-700 text-white font-bold py-2 rounded-lg shadow transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer text-xs"
                  >
                    {isGenerating ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Analysing...</span>
                      </>
                    ) : (
                      <>
                        <BrainCircuit className="w-4 h-4" />
                        <span>Analyze Booth</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Generated Strategic report text-box */}
                <div className="flex-1 bg-white border border-slate-200/60 rounded-xl p-5 shadow-inner overflow-y-auto flex flex-col relative min-h-[220px]">
                  {strategyReport ? (
                    <>
                      <button
                        onClick={handleCopyReport}
                        title="Copy report text"
                        className="absolute top-4 right-4 p-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-500 hover:text-slate-800 transition flex items-center gap-1 text-[10px] font-bold cursor-pointer"
                      >
                        {copied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-600">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Report</span>
                          </>
                        )}
                      </button>

                      <div className="prose prose-sm max-w-none text-slate-800 pr-10">
                        {renderMarkdown(strategyReport)}
                      </div>
                    </>
                  ) : isGenerating ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-400 gap-2.5 py-12">
                      <RefreshCw className="w-8 h-8 animate-spin text-pink-500" />
                      <div className="text-center">
                        <p className="text-xs font-bold text-slate-600 uppercase tracking-wide animate-pulse">Running SWOT analysis on Booth #{booth.boothNo}...</p>
                        <p className="text-[10px] text-slate-400 mt-1 font-semibold">Consulting AI campaign model with 2023 electoral vote records.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-400 py-12 text-center">
                      <BrainCircuit className="w-10 h-10 text-slate-300 mb-2" />
                      <p className="text-xs font-bold text-slate-500">Campaign Strategy Empty</p>
                      <p className="text-[10px] text-slate-400 max-w-[280px] mt-1 font-semibold">
                        Select a campaign focus and trigger the campaign strategist assistant to generate a detailed report.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

          </div>

        </div>
      </div>
    </div>
  );
}
