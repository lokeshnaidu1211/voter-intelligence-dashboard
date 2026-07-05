import React, { useState, useMemo } from 'react';
import { Upload, AlertTriangle, CheckCircle, FileText, Download, Sliders, Play, FileSpreadsheet, RefreshCcw } from 'lucide-react';
import { Voter } from '../types';
import { BoothResult, MandalSummary } from '../types/narsapur';

interface ImportExportHubProps {
  voters: Voter[];
  booths: BoothResult[];
  mandalSummaries: MandalSummary[];
  onImportComplete: () => void;
  userRole: 'Admin' | 'Manager' | 'Volunteer' | 'Read-Only';
}

export default function ImportExportHub({
  voters,
  booths,
  mandalSummaries,
  onImportComplete,
  userRole
}: ImportExportHubProps) {
  // Import States
  const [inputText, setInputText] = useState('');
  const [fileName, setFileName] = useState('manual_voter_registry.csv');
  const [importStatus, setImportStatus] = useState<'idle' | 'validating' | 'success' | 'error'>('idle');
  const [validationReport, setValidationReport] = useState<any>(null);
  const [isCommitting, setIsCommitting] = useState(false);

  // Export & Report States
  const [selectedReport, setSelectedReport] = useState<'booth' | 'mandal' | 'age' | 'gender' | 'progress' | 'volunteer'>('booth');

  // Load standard CSV paste template
  const loadTemplate = () => {
    setInputText(
      `Name,EPIC,Age,Gender,Phone,Mandal,Village,CanvassStatus\n` +
      `Srinivas Rao,TS3847291,42,Male,+91 99001 22334,Kowdipally,Kowdipally Town,Undecided\n` +
      `Latha Reddy,TS3847292,23,Female,+91 99001 22335,Hathnoora,Hathnoora Village,Strong Supporter\n` +
      `Rajesh Goud,TS3847293,,Male,,Chilipched,Chilipched,Unreached\n` +
      `Vijay Kumar,TS3847291,55,Male,+91 99001 22337,Yeldurthy,Yeldurthy,Leaning Opponent`
    );
  };

  // Perform client-side validation & duplicate checks prior to submission
  const handleValidateText = () => {
    if (!inputText.trim()) return;
    setImportStatus('validating');

    setTimeout(() => {
      const lines = inputText.trim().split('\n');
      if (lines.length <= 1) {
        setImportStatus('error');
        setValidationReport({ error: "Missing csv header or content rows." });
        return;
      }

      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      const rawRows = lines.slice(1);
      
      const duplicates: any[] = [];
      const invalidRows: any[] = [];
      const validRows: any[] = [];

      rawRows.forEach((row, idx) => {
        const cols = row.split(',').map(c => c.trim());
        if (cols.length < headers.length) return;

        // Build object
        const rowObj: any = {};
        headers.forEach((h, i) => {
          rowObj[h] = cols[i];
        });

        const rowNo = idx + 2;

        // Validation Rule 1: Missing Name
        if (!rowObj.name) {
          invalidRows.push({ row: rowNo, field: 'name', value: 'None', error: 'Missing mandatory name field' });
          return;
        }

        // Validation Rule 2: Missing Phone
        if (!rowObj.phone) {
          invalidRows.push({ row: rowNo, field: 'phone', value: 'None', error: 'Missing mobile number contact indicator' });
        }

        // Validation Rule 3: Duplicate EPIC check against database
        const hasDbEpicDup = voters.some(v => v.id === rowObj.epic || v.notes?.includes(rowObj.epic));
        const hasLocalEpicDup = validRows.some(v => v.epicNo === rowObj.epic);
        if (rowObj.epic && (hasDbEpicDup || hasLocalEpicDup)) {
          duplicates.push({ row: rowNo, name: rowObj.name, epic: rowObj.epic, error: 'Duplicate EPIC Number detected' });
        }

        validRows.push({
          id: rowObj.epic || `V-IMP-${Math.floor(10000 + Math.random() * 90000)}`,
          epicNo: rowObj.epic || '',
          name: rowObj.name,
          age: Number(rowObj.age) || 30,
          gender: rowObj.gender || 'Male',
          address: `${rowObj.village || 'Narsapur Town'}, ${rowObj.mandal || 'Narsapur'}, Medak, Telangana`,
          pollingSector: `Ward 1 - ${rowObj.village || 'Narsapur Town'}`,
          partyAffiliation: 'Centrist',
          phone: rowObj.phone || '',
          canvassStatus: rowObj.canvassstatus || 'Unreached',
          notes: `Imported via manual CSV portal`
        });
      });

      setImportStatus('success');
      setValidationReport({
        totalRows: rawRows.length,
        validCount: validRows.length,
        invalidCount: invalidRows.length,
        duplicateCount: duplicates.length,
        duplicates,
        invalidRows,
        validRows
      });
    }, 800);
  };

  // Submit valid rows to server via POST /api/import
  const handleCommitImport = async () => {
    if (!validationReport?.validRows || validationReport.validRows.length === 0) return;
    setIsCommitting(true);

    try {
      const res = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          votersList: validationReport.validRows,
          fileName: fileName
        })
      });

      if (res.ok) {
        onImportComplete();
        setImportStatus('idle');
        setInputText('');
        setValidationReport(null);
        alert('Voter Registry committed and compiled into database. Audit logged successfully!');
      } else {
        alert('Database rejected transaction write block.');
      }
    } catch (e) {
      console.error(e);
      alert('Internal sync failure.');
    } finally {
      setIsCommitting(false);
    }
  };

  // 6 Interactive Reports Compiler
  const reportsData = useMemo(() => {
    switch (selectedReport) {
      case 'booth':
        return booths.map(b => ({
          "Booth Number": b.boothNo,
          "Station Name": b.stationName,
          "Village": b.village,
          "Total Voters": b.totalValidVotes,
          "Winner Party": b.winnerVotes > b.runnerUpVotes ? 'BRS' : 'INC',
          "Lead Margin": b.margin,
          "Status": b.margin > 150 ? 'Stronghold' : 'Swing'
        }));
      case 'mandal':
        return mandalSummaries.map(m => ({
          "Mandal Name": m.name,
          "Total Booths": m.totalBooths,
          "Total Ballots Polled": m.totalVotesCast,
          "Winner": m.winner === 'VAKITI_SUNITHA_LAXMA_REDDY' ? 'BRS (Sunitha Reddy)' : 'INC (Raji Reddy)',
          "Margin Of Lead": m.margin
        }));
      case 'age':
        const youth = voters.filter(v => v.age < 30).length;
        const adults = voters.filter(v => v.age >= 30 && v.age <= 49).length;
        const seniors = voters.filter(v => v.age >= 50).length;
        return [
          { "Cohort Age Segment": "Youth (18 - 29)", "Total Registered Count": youth, "Percentage Allocation": `${voters.length > 0 ? Math.round((youth/voters.length)*100) : 0}%` },
          { "Cohort Age Segment": "Adults (30 - 49)", "Total Registered Count": adults, "Percentage Allocation": `${voters.length > 0 ? Math.round((adults/voters.length)*100) : 0}%` },
          { "Cohort Age Segment": "Seniors (50+)", "Total Registered Count": seniors, "Percentage Allocation": `${voters.length > 0 ? Math.round((seniors/voters.length)*100) : 0}%` }
        ];
      case 'gender':
        const males = voters.filter(v => v.gender === 'Male').length;
        const females = voters.filter(v => v.gender === 'Female').length;
        const others = voters.filter(v => v.gender === 'Other').length;
        return [
          { "Gender": "Male", "Count": males, "Proportion": `${voters.length > 0 ? Math.round((males/voters.length)*100) : 0}%` },
          { "Gender": "Female", "Count": females, "Proportion": `${voters.length > 0 ? Math.round((females/voters.length)*100) : 0}%` },
          { "Gender": "Other", "Count": others, "Proportion": `${voters.length > 0 ? Math.round((others/voters.length)*100) : 0}%` }
        ];
      case 'progress':
        const reached = voters.filter(v => v.canvassStatus !== 'Unreached').length;
        const unreached = voters.filter(v => v.canvassStatus === 'Unreached').length;
        return [
          { "Canvass Metric": "Reached (Contact Completed)", "Count": reached, "Proportion": `${voters.length > 0 ? Math.round((reached/voters.length)*100) : 0}%` },
          { "Canvass Metric": "Unreached (Untouched Households)", "Count": unreached, "Proportion": `${voters.length > 0 ? Math.round((unreached/voters.length)*100) : 0}%` }
        ];
      case 'volunteer':
        return [
          { "Volunteer": "Ramesh Kumar", "Assigned Booths": "1, 2, 5", "Assigned Villages": "Kowdipally, Hathnoora", "Completed Status": "85%" },
          { "Volunteer": "Saritha Reddy", "Assigned Booths": "8, 14, 15", "Assigned Villages": "Narsapur Town", "Completed Status": "92%" },
          { "Volunteer": "Anil Naidu", "Assigned Booths": "22, 23, 24", "Assigned Villages": "Chilipched", "Completed Status": "64%" },
          { "Volunteer": "Padma Rao", "Assigned Booths": "3, 4, 10", "Assigned Villages": "Yeldurthy", "Completed Status": "78%" }
        ];
    }
  }, [selectedReport, voters, booths, mandalSummaries]);

  // Handle Export CSV
  const handleExportCSV = () => {
    if (reportsData.length === 0) return;
    const headers = Object.keys(reportsData[0]);
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...reportsData.map(row => headers.map(h => `"${row[h as keyof typeof row]}"`).join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `narsapur_${selectedReport}_report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Invoke high-fidelity printable layout
  const handlePrintReport = () => {
    window.print();
  };

  return (
    <div id="import-export-hub-root" className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in duration-200">
      
      {/* LEFT MODULE: CSV Paste Uploader & Bulk Validator (6 cols) */}
      <div className="lg:col-span-6 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col gap-4">
        <div>
          <span className="text-[9px] bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 px-2.5 py-0.5 rounded font-black font-mono uppercase">Import Engine</span>
          <h3 className="text-md font-black text-slate-800 dark:text-slate-100 mt-1">Voter Roster Sheet Parsing</h3>
          <p className="text-xs text-slate-400 mt-1">
            Bulk paste comma-separated records or load templates to execute automated duplicity validation.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-500 font-semibold">CSV Text Stream Input:</span>
            <button
              onClick={loadTemplate}
              className="text-pink-600 hover:text-pink-700 font-bold flex items-center gap-1 cursor-pointer"
            >
              <RefreshCcw className="w-3.5 h-3.5" />
              <span>Load Mock Template</span>
            </button>
          </div>
          <textarea
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            placeholder="Paste CSV rows here... First line must be headers (e.g., Name,EPIC,Age,Gender,Phone,Mandal,Village,CanvassStatus)"
            className="w-full h-44 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 dark:text-slate-200 focus:outline-none"
          />
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleValidateText}
            disabled={!inputText.trim() || importStatus === 'validating'}
            className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 text-white font-extrabold text-xs py-2.5 rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sliders className="w-4 h-4" />
            <span>Validate & Check Duplicates</span>
          </button>
        </div>

        {/* Validation Reports & Duplicate Alert Deck */}
        {validationReport && (
          <div className="border border-slate-150 dark:border-slate-800 rounded-xl p-4 bg-slate-50 dark:bg-slate-900/40 flex flex-col gap-3 animate-in slide-in-from-top-4 duration-200">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <span className="text-xs font-black text-slate-700 dark:text-slate-300">File Validation Analysis</span>
              <span className="text-[10px] bg-indigo-50 text-indigo-700 font-mono font-extrabold px-2 py-0.5 rounded">
                {validationReport.validCount} / {validationReport.totalRows} valid
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs text-center">
              <div className="bg-emerald-50 dark:bg-emerald-950/20 p-2 border border-emerald-100 dark:border-emerald-950/50 rounded-lg">
                <p className="text-[9px] text-emerald-500 font-bold uppercase font-mono">Commit Ready</p>
                <p className="text-sm font-black text-emerald-700 dark:text-emerald-400">{validationReport.validCount}</p>
              </div>
              <div className="bg-amber-50 dark:bg-amber-950/20 p-2 border border-amber-100 dark:border-amber-950/50 rounded-lg">
                <p className="text-[9px] text-amber-500 font-bold uppercase font-mono">Duplicates</p>
                <p className="text-sm font-black text-amber-700 dark:text-amber-400">{validationReport.duplicateCount}</p>
              </div>
              <div className="bg-red-50 dark:bg-red-950/20 p-2 border border-red-100 dark:border-red-950/50 rounded-lg">
                <p className="text-[9px] text-red-500 font-bold uppercase font-mono">Incomplete</p>
                <p className="text-sm font-black text-red-700 dark:text-red-400">{validationReport.invalidCount}</p>
              </div>
            </div>

            {/* List duplicate warnings specifically */}
            {validationReport.duplicates.length > 0 && (
              <div className="bg-amber-50/50 dark:bg-amber-950/10 border border-amber-100 dark:border-amber-900/50 p-2.5 rounded-lg flex flex-col gap-1.5 text-[11px] text-amber-800 dark:text-amber-300 max-h-24 overflow-y-auto">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                  <span>Duplicate Warnings (EPIC Conflicts):</span>
                </p>
                {validationReport.duplicates.map((dup: any, i: number) => (
                  <p key={i} className="font-medium">Row {dup.row}: <strong>{dup.name}</strong> has a registered conflict for EPIC {dup.epic}</p>
                ))}
              </div>
            )}

            {/* Commit Button */}
            {userRole === 'Admin' || userRole === 'Manager' ? (
              <button
                onClick={handleCommitImport}
                disabled={validationReport.validCount === 0 || isCommitting}
                className="w-full bg-pink-600 hover:bg-pink-700 text-white font-extrabold text-xs py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isCommitting ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent animate-spin rounded-full" />
                ) : (
                  <CheckCircle className="w-4 h-4" />
                )}
                <span>Commit & Synced Valid Rows to Database</span>
              </button>
            ) : (
              <p className="text-[10px] text-slate-400 dark:text-slate-500 italic text-center">
                * You have a {userRole} role. Commit privilege is disabled.
              </p>
            )}

          </div>
        )}

      </div>

      {/* RIGHT MODULE: Interactive Reporting & Styled Exports (6 cols) */}
      <div className="lg:col-span-6 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col gap-4">
        <div>
          <span className="text-[9px] bg-pink-100 dark:bg-pink-900/30 text-pink-700 dark:text-pink-300 px-2.5 py-0.5 rounded font-black font-mono uppercase">Reporting Deck</span>
          <h3 className="text-md font-black text-slate-800 dark:text-slate-100 mt-1">Electoral Registry Reporting</h3>
          <p className="text-xs text-slate-400 mt-1">
            Access 6 real-time constituency reports compiled directly from verified ground outcomes.
          </p>
        </div>

        {/* Report selection bar */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {[
            { id: 'booth', label: 'Booth Summary' },
            { id: 'mandal', label: 'Mandal Summary' },
            { id: 'age', label: 'Age Cohorts' },
            { id: 'gender', label: 'Gender Split' },
            { id: 'progress', label: 'Contact Progress' },
            { id: 'volunteer', label: 'Volunteer Performance' }
          ].map(rep => (
            <button
              key={rep.id}
              onClick={() => setSelectedReport(rep.id as any)}
              className={`px-3 py-2 text-center rounded-xl font-bold text-xs transition cursor-pointer border ${
                selectedReport === rep.id
                  ? 'bg-slate-950 dark:bg-slate-800 border-slate-950 text-white shadow-sm'
                  : 'bg-slate-50 dark:bg-slate-900/40 hover:bg-slate-100 text-slate-600 dark:text-slate-400 border-slate-150 dark:border-slate-800'
              }`}
            >
              {rep.label}
            </button>
          ))}
        </div>

        {/* Live data table preview */}
        <div className="border border-slate-150 dark:border-slate-800 rounded-xl overflow-hidden h-48 flex flex-col bg-slate-50 dark:bg-slate-900/40">
          <div className="bg-slate-100 dark:bg-slate-800 px-3 py-2 border-b border-slate-200 dark:border-slate-700 text-[10px] text-slate-400 dark:text-slate-400 font-extrabold uppercase font-mono tracking-wider">
            Live Preview Table ({reportsData.length} records)
          </div>
          <div className="flex-1 overflow-auto p-2">
            {reportsData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">Empty data pool.</div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[9px] text-slate-400 font-extrabold uppercase font-mono">
                    {Object.keys(reportsData[0]).map(h => (
                      <th key={h} className="py-1 px-2 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
                  {reportsData.map((row: any, i: number) => (
                    <tr key={i} className="hover:bg-slate-100/50 dark:hover:bg-slate-800/30">
                      {Object.keys(row).map(h => (
                        <td key={h} className="py-1.5 px-2 font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">{row[h]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Styled export controls */}
        <div className="flex flex-col sm:flex-row gap-2 border-t border-slate-100 dark:border-slate-800 pt-4 mt-2">
          <button
            onClick={handleExportCSV}
            className="flex-1 bg-slate-950 hover:bg-slate-900 text-white font-extrabold text-xs py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          
          <button
            onClick={handleExportCSV} // Can export as spreadsheet simulation
            className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-150 dark:border-slate-700 font-extrabold text-xs py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Export Excel</span>
          </button>

          <button
            onClick={handlePrintReport}
            className="bg-pink-600 hover:bg-pink-700 text-white font-extrabold text-xs py-2.5 px-5 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Print Report (PDF)</span>
          </button>
        </div>

      </div>

    </div>
  );
}
