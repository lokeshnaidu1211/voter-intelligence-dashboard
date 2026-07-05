import React, { useState, useMemo } from 'react';
import { BoothResult } from '../types/narsapur';
import { CANDIDATE_NAMES, CANDIDATE_PARTIES, MANDAL_COLORS } from '../data/narsapurData';
import { Search, SlidersHorizontal, ArrowUpDown, ChevronLeft, ChevronRight, Eye, Vote, ShieldAlert } from 'lucide-react';

interface VoterTableProps {
  booths: BoothResult[];
  selectedMandal: string | null;
  onSelectMandal: (mandal: string | null) => void;
  selectedBooth: BoothResult | null;
  onSelectBooth: (booth: BoothResult | null) => void;
}

type SortField = 'boothNo' | 'totalVotesCast' | 'margin';
type SortOrder = 'asc' | 'desc';

export default function VoterTable({
  booths,
  selectedMandal,
  onSelectMandal,
  selectedBooth,
  onSelectBooth
}: VoterTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedWinnerParty, setSelectedWinnerParty] = useState<string>('All');
  const [selectedMarginClass, setSelectedMarginClass] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortField>('boothNo');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Reset page when filters change
  const handleFilterChange = (setter: (v: string) => void, val: string) => {
    setter(val);
    setCurrentPage(1);
  };

  const handleMandalChange = (val: string) => {
    onSelectMandal(val === 'All' ? null : val);
    setCurrentPage(1);
  };

  // Extract unique Mandals from data for filters
  const uniqueMandals = useMemo(() => {
    return Array.from(new Set(booths.map(b => b.mandal))).sort();
  }, [booths]);

  // Filter & Sort Pipeline
  const processedBooths = useMemo(() => {
    let result = [...booths];

    // Search filter
    if (searchTerm.trim() !== '') {
      const query = searchTerm.toLowerCase();
      result = result.filter(b => 
        b.stationName.toLowerCase().includes(query) ||
        b.village.toLowerCase().includes(query) ||
        b.boothNo.toString().includes(query)
      );
    }

    // Mandal filter
    if (selectedMandal) {
      result = result.filter(b => b.mandal === selectedMandal.toUpperCase());
    }

    // Winner Party filter
    if (selectedWinnerParty !== 'All') {
      result = result.filter(b => {
        const p = CANDIDATE_PARTIES[b.winner]?.party;
        return p === selectedWinnerParty;
      });
    }

    // Margin Class filter
    if (selectedMarginClass !== 'All') {
      result = result.filter(b => {
        const margin = b.margin;
        if (selectedMarginClass === 'Close Fight') return margin < 50;
        if (selectedMarginClass === 'Moderate Lead') return margin >= 50 && margin <= 150;
        if (selectedMarginClass === 'Strong Lead') return margin > 150 && margin <= 300;
        if (selectedMarginClass === 'Stronghold') return margin > 300;
        return true;
      });
    }

    // Sorting
    result.sort((a, b) => {
      let valA = a[sortBy];
      let valB = b[sortBy];

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [booths, searchTerm, selectedMandal, selectedWinnerParty, selectedMarginClass, sortBy, sortOrder]);

  // Pagination calculation
  const totalItems = processedBooths.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedBooths = processedBooths.slice(startIndex, startIndex + itemsPerPage);

  const toggleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  };

  // Color helper for winning party badges
  const getPartyBadge = (candidateKey: string) => {
    const pInfo = CANDIDATE_PARTIES[candidateKey];
    if (!pInfo) {
      return { className: 'bg-slate-100 text-slate-700 border-slate-200', style: {} };
    }
    return {
      className: 'border',
      style: {
        backgroundColor: `${pInfo.color}15`,
        borderColor: `${pInfo.color}45`,
        color: pInfo.color,
      }
    };
  };

  const getMarginStyle = (margin: number) => {
    if (margin < 50) return 'text-red-600 font-bold bg-red-50 px-2 py-0.5 rounded border border-red-100';
    if (margin > 300) return 'text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100';
    return 'text-blue-600 font-semibold bg-blue-50 px-2 py-0.5 rounded border border-blue-100';
  };

  // Helper to export CSV
  const handleExportCSV = () => {
    const csvRows = [
      ['Booth_No', 'Polling_Station', 'Village', 'Mandal', 'Total_Votes_Cast', 'Winner', 'Winner_Votes', 'Runner_Up', 'Runner_Up_Votes', 'Margin']
    ];

    processedBooths.forEach(b => {
      csvRows.push([
        b.boothNo,
        `"${b.stationName}"`,
        `"${b.village}"`,
        b.mandal,
        b.totalVotesCast,
        `"${CANDIDATE_NAMES[b.winner]}"`,
        b.winnerVotes,
        `"${CANDIDATE_NAMES[b.runnerUp]}"`,
        b.runnerUpVotes,
        b.margin
      ]);
    });

    const csvContent = "data:text/csv;charset=utf-8," + csvRows.map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `narsapur_booths_filtered.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div id="voter-table-card" className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
      
      {/* Header and Filter Controls */}
      <div className="p-5 border-b border-slate-100 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-slate-800 flex items-center gap-1.5 text-base">
              <span>Polling Stations Directory</span>
              <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-normal">
                {totalItems} matched
              </span>
            </h3>
            <p className="text-xs text-slate-400">Search, filter, and drill-down into specific booth results in Narsapur.</p>
          </div>

          <div className="flex items-center gap-2 max-w-sm w-full sm:w-auto">
            {/* Search bar */}
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="voter-search-input"
                type="text"
                placeholder="Search station, village, No..."
                value={searchTerm}
                onChange={(e) => handleFilterChange(setSearchTerm, e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 text-xs bg-slate-50 hover:bg-slate-100/60 focus:bg-white border border-slate-200 focus:border-pink-500 focus:ring-1 focus:ring-pink-500 outline-none rounded-lg transition-all font-semibold"
              />
            </div>
            
            <button
              onClick={handleExportCSV}
              className="px-3 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold transition cursor-pointer"
            >
              Export CSV
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-3 text-xs border-t border-slate-50 pt-3">
          <div className="flex items-center gap-1 text-slate-500 font-semibold mr-1">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>

          {/* Mandal Dropdown */}
          <div className="flex flex-col gap-1">
            <select
              id="sector-filter-select"
              value={selectedMandal || 'All'}
              onChange={(e) => handleMandalChange(e.target.value)}
              className="border border-slate-200 bg-white rounded-md px-2.5 py-1 text-slate-700 font-semibold hover:border-slate-300 outline-none focus:border-pink-500"
            >
              <option value="All">All Mandals</option>
              {uniqueMandals.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          {/* Leading Party Dropdown */}
          <div className="flex flex-col gap-1">
            <select
              id="party-filter-select"
              value={selectedWinnerParty}
              onChange={(e) => handleFilterChange(setSelectedWinnerParty, e.target.value)}
              className="border border-slate-200 bg-white rounded-md px-2.5 py-1 text-slate-700 font-semibold hover:border-slate-300 outline-none focus:border-pink-500"
            >
              <option value="All">All Winning Parties</option>
              <option value="BRS">BRS (Bharat Rashtra Samithi)</option>
              <option value="INC">INC (Congress)</option>
              <option value="BJP">BJP (Bharatiya Janata Party)</option>
            </select>
          </div>

          {/* Margin Class Dropdown */}
          <div className="flex flex-col gap-1">
            <select
              id="status-filter-select"
              value={selectedMarginClass}
              onChange={(e) => handleFilterChange(setSelectedMarginClass, e.target.value)}
              className="border border-slate-200 bg-white rounded-md px-2.5 py-1 text-slate-700 font-semibold hover:border-slate-300 outline-none focus:border-pink-500"
            >
              <option value="All">All Victory Margins</option>
              <option value="Close Fight">Close Fight (&lt; 50 lead)</option>
              <option value="Moderate Lead">Moderate Lead (50 - 150)</option>
              <option value="Strong Lead">Strong Lead (150 - 300)</option>
              <option value="Stronghold">Stronghold (&gt; 300 lead)</option>
            </select>
          </div>

          {/* Reset All Filters Link */}
          {(selectedMandal || selectedWinnerParty !== 'All' || selectedMarginClass !== 'All' || searchTerm) && (
            <button
              id="reset-table-filters"
              onClick={() => {
                onSelectMandal(null);
                setSelectedWinnerParty('All');
                setSelectedMarginClass('All');
                setSearchTerm('');
                setCurrentPage(1);
              }}
              className="text-pink-600 hover:text-pink-700 font-semibold underline underline-offset-2 ml-auto cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Table Element */}
      <div className="overflow-x-auto w-full">
        <table id="voters-table" className="w-full text-left border-collapse table-fixed">
          <thead>
            <tr className="bg-slate-50/60 border-b border-slate-100 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
              <th className="py-2.5 px-3 cursor-pointer hover:bg-slate-100 transition-colors w-[11%]" onClick={() => toggleSort('boothNo')}>
                <div className="flex items-center gap-1">
                  <span>Booth</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
              <th className="py-2.5 px-3 w-[27%]">Station & Village</th>
              <th className="py-2.5 px-3 w-[15%]">Mandal</th>
              <th className="py-2.5 px-3 cursor-pointer hover:bg-slate-100 transition-colors w-[12%]" onClick={() => toggleSort('totalVotesCast')}>
                <div className="flex items-center gap-1">
                  <span>Votes</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
              <th className="py-2.5 px-3 text-center w-[12%]">Winner</th>
              <th className="py-2.5 px-3 cursor-pointer hover:bg-slate-100 transition-colors w-[13%]" onClick={() => toggleSort('margin')}>
                <div className="flex items-center gap-1">
                  <span>Margin</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
              <th className="py-2.5 px-3 text-right w-[10%]">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700 text-xs font-medium">
            {paginatedBooths.length > 0 ? (
              paginatedBooths.map((booth) => {
                const winnerParty = CANDIDATE_PARTIES[booth.winner];
                return (
                  <tr
                    key={booth.boothNo}
                    className="hover:bg-slate-50/65 transition-colors cursor-pointer"
                    onClick={() => onSelectBooth(booth)}
                  >
                    {/* Booth No */}
                    <td className="py-2 px-3 font-mono text-xs text-slate-500 font-bold truncate">
                      #{booth.boothNo}
                    </td>
                    
                    {/* Polling Station & Village */}
                    <td className="py-2 px-3">
                      <div className="truncate">
                        <div className="font-bold text-slate-900 truncate text-[11px]" title={booth.stationName}>{booth.stationName}</div>
                        <div className="text-[9px] text-slate-400 truncate mt-0.5" title={`Village: ${booth.village}`}>Village: {booth.village}</div>
                      </div>
                    </td>
                    
                    {/* Mandal */}
                    <td className="py-2 px-3">
                      <span 
                        className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider border border-slate-900/10 shadow-3xs truncate max-w-full"
                        style={{ 
                          backgroundColor: MANDAL_COLORS[booth.mandal.toUpperCase()] || '#f1f5f9', 
                          color: '#0f172a' 
                        }}
                      >
                        {booth.mandal}
                      </span>
                    </td>
                    
                    {/* Total Votes Cast */}
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-1 font-bold text-slate-800 text-[11px] truncate">
                        <Vote className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{booth.totalVotesCast.toLocaleString()}</span>
                      </div>
                    </td>
                    
                    {/* Winner Party */}
                    <td className="py-2 px-3 text-center">
                      {(() => {
                        const cName = CANDIDATE_NAMES[booth.winner] || 'Unknown Candidate';
                        const partyLabel = winnerParty?.party || 'IND';
                        
                        let initials = "IND";
                        let gradientClass = "from-slate-500 to-slate-700";
                        
                        if (booth.winner === 'VAKITI_SUNITHA_LAXMA_REDDY') {
                          initials = "BRS";
                          gradientClass = "from-pink-500 to-pink-600 shadow-pink-500/20";
                        } else if (booth.winner === 'AAVULA_RAJI_REDDY') {
                          initials = "INC";
                          gradientClass = "from-emerald-500 to-emerald-600 shadow-emerald-500/20";
                        } else if (booth.winner === 'ARRA_GOLLA_MURLIDHAR_YADAV') {
                          initials = "BJP";
                          gradientClass = "from-orange-500 to-amber-600 shadow-orange-500/20";
                        }

                        return (
                          <div 
                            className="inline-flex items-center justify-center relative group cursor-help"
                            title={`${cName} (${partyLabel}) • Click 'Analyze' to view full split`}
                          >
                            {/* Stylized custom party-colored vector-like badge instead of a raw photo */}
                            <div 
                              className={`w-8 h-8 rounded-full bg-gradient-to-br ${gradientClass} flex items-center justify-center font-black text-[9px] text-white shadow-sm border-2 transition-transform duration-150 group-hover:scale-110`}
                              style={{ 
                                borderColor: winnerParty?.color || '#94a3b8',
                                textShadow: "0 1px 1.5px rgba(0,0,0,0.3)"
                              }}
                            >
                              {initials}
                            </div>
                            {/* Small floating party letter badge */}
                            <span 
                              className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border border-white text-[8px] flex items-center justify-center font-black text-white shadow-xs select-none"
                              style={{ backgroundColor: winnerParty?.color || '#475569' }}
                            >
                              {partyLabel.substring(0, 1)}
                            </span>
                          </div>
                        );
                      })()}
                    </td>
                    
                    {/* Victory Margin */}
                    <td className="py-2 px-3 truncate">
                      <span className={`${getMarginStyle(booth.margin)} text-[10px] py-0.5 px-1 truncate inline-block`}>
                        +{booth.margin} votes
                      </span>
                    </td>
                    
                    {/* Actions */}
                    <td className="py-2 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => onSelectBooth(booth)}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-pink-600 hover:bg-pink-700 text-white rounded text-[9px] font-bold shadow-xs transition-all cursor-pointer"
                      >
                        <Eye className="w-3 h-3 shrink-0" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-400">
                  <ShieldAlert className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                  <p className="text-xs font-bold">No polling booths found matching the filter criteria.</p>
                  <p className="text-[10px] text-slate-400 mt-1">Try relaxing filters or search terms.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      <div className="p-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-semibold">
        <div>
          Showing <span className="font-bold text-slate-700">{totalItems === 0 ? 0 : startIndex + 1}</span> to{' '}
          <span className="font-bold text-slate-700">{Math.min(startIndex + itemsPerPage, totalItems)}</span> of{' '}
          <span className="font-bold text-slate-700">{totalItems}</span> polling stations
        </div>

        <div className="flex items-center gap-1">
          <button
            id="voter-prev-page"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            className="p-1.5 rounded-md border border-slate-200 hover:bg-slate-50 text-slate-600 disabled:opacity-40 disabled:hover:bg-transparent transition cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          
          <span className="px-2.5 py-1 font-bold text-slate-700">
            Page {currentPage} of {totalPages}
          </span>

          <button
            id="voter-next-page"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            className="p-1.5 rounded-md border border-slate-200 hover:bg-slate-50 text-slate-600 disabled:opacity-40 disabled:hover:bg-transparent transition cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

    </div>
  );
}
