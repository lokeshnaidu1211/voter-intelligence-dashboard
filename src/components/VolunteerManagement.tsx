import React, { useState } from 'react';
import { ShieldCheck, Phone, CheckCircle2, Award, Calendar, Plus, PlusCircle, Trash, BarChart3 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';

interface Volunteer {
  id: string;
  name: string;
  phone: string;
  assignedBooths: number[];
  assignedVillages: string[];
  contactProgress: number;
  lastActive: string;
}

interface VolunteerManagementProps {
  volunteers: Volunteer[];
  onAddVolunteer: (vol: Omit<Volunteer, 'id'>) => void;
  onDeleteVolunteer: (id: string) => void;
  onAssignBooth: (volId: string, boothNo: number) => void;
  userRole: 'Admin' | 'Manager' | 'Volunteer' | 'Read-Only';
}

export default function VolunteerManagement({
  volunteers: initialVolunteers,
  onAddVolunteer,
  onDeleteVolunteer,
  onAssignBooth,
  userRole
}: VolunteerManagementProps) {
  const [volunteers, setVolunteers] = useState<Volunteer[]>(initialVolunteers);
  const [nameInput, setNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [villageInput, setVillageInput] = useState('');
  const [boothInput, setBoothInput] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Aggregated calculations for charts
  const chartData = volunteers.map(v => ({
    name: v.name.split(' ')[0],
    "Contact Progress (%)": v.contactProgress,
    "Assigned Booths": v.assignedBooths.length,
    "Assigned Villages": v.assignedVillages.length
  }));

  const handleAddNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || !phoneInput.trim()) return;

    const newVol: Volunteer = {
      id: `VOL-${Math.floor(100 + Math.random() * 900)}`,
      name: nameInput,
      phone: phoneInput,
      assignedBooths: boothInput ? boothInput.split(',').map(n => Number(n.trim())).filter(n => !isNaN(n)) : [],
      assignedVillages: villageInput ? villageInput.split(',').map(v => v.trim()).filter(Boolean) : [],
      contactProgress: 0,
      lastActive: new Date().toISOString()
    };

    setVolunteers([...volunteers, newVol]);
    setNameInput('');
    setPhoneInput('');
    setVillageInput('');
    setBoothInput('');
    setShowAddForm(false);
  };

  const handleDelete = (id: string) => {
    setVolunteers(volunteers.filter(v => v.id !== id));
  };

  const handleAddBoothToVol = (volId: string, boothNo: number) => {
    if (isNaN(boothNo)) return;
    setVolunteers(volunteers.map(v => {
      if (v.id === volId && !v.assignedBooths.includes(boothNo)) {
        return {
          ...v,
          assignedBooths: [...v.assignedBooths, boothNo].sort((a, b) => a - b)
        };
      }
      return v;
    }));
  };

  const isEditable = userRole === 'Admin' || userRole === 'Manager';

  return (
    <div id="volunteer-management-root" className="flex flex-col gap-6 animate-in fade-in duration-200">
      
      {/* Upper metrics and visual chart block */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Volunteer performance Recharts panel (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm h-[340px] flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-4 h-4 text-pink-600" />
            <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100 font-sans">Volunteer Field Coverage Performance</h4>
          </div>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 15, left: -25, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '11px' }} />
                <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
                <Bar dataKey="Contact Progress (%)" fill="#EC4899" radius={[4, 4, 0, 0]} name="Contact Progress (%)" />
                <Bar dataKey="Assigned Booths" fill="#6366F1" radius={[4, 4, 0, 0]} name="Assigned Booths" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quick summary and controls block (5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <span className="text-[9px] bg-pink-100 dark:bg-pink-900/30 text-pink-700 dark:text-pink-300 px-2.5 py-0.5 rounded font-black font-mono uppercase">Field Ops</span>
            <h3 className="text-md font-black text-slate-800 dark:text-slate-100 mt-1">Ground Campaign Force</h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Ground volunteers coordinate door-to-door canvassing (Rachabanda), collect issue indicators, and report contact status changes.
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-900/60 rounded-xl p-4 border border-slate-100 dark:border-slate-800 my-4 text-xs">
            <div className="flex justify-between items-center py-1.5 border-b border-slate-200/50">
              <span className="text-slate-500 font-semibold">Total Registered Volunteers</span>
              <span className="font-extrabold text-slate-950 dark:text-slate-50">{volunteers.length}</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-200/50">
              <span className="text-slate-500 font-semibold">Average Progress Rate</span>
              <span className="font-extrabold text-pink-600">
                {Math.round(volunteers.reduce((sum, v) => sum + v.contactProgress, 0) / (volunteers.length || 1))}%
              </span>
            </div>
            <div className="flex justify-between items-center py-1.5">
              <span className="text-slate-500 font-semibold">Access Privilege</span>
              <span className="bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded text-[10px] font-black font-mono">
                {userRole}
              </span>
            </div>
          </div>

          {isEditable ? (
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="w-full bg-slate-950 hover:bg-slate-900 text-white font-extrabold text-xs py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Register New Volunteer</span>
            </button>
          ) : (
            <p className="text-[10px] text-slate-400 dark:text-slate-500 italic text-center">
              * Volunteer records can only be created by Admins or Managers.
            </p>
          )}
        </div>

      </div>

      {/* Register Volunteer Drawer/Form (if active) */}
      {showAddForm && (
        <form onSubmit={handleAddNew} className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4 items-end animate-in slide-in-from-top duration-200">
          <div>
            <label className="text-[10px] font-extrabold uppercase font-mono text-slate-400 dark:text-slate-500 block mb-1">Volunteer Name</label>
            <input
              type="text"
              required
              value={nameInput}
              onChange={e => setNameInput(e.target.value)}
              placeholder="e.g. Ramesh Kumar"
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-slate-300 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-[10px] font-extrabold uppercase font-mono text-slate-400 dark:text-slate-500 block mb-1">Mobile Number</label>
            <input
              type="text"
              required
              value={phoneInput}
              onChange={e => setPhoneInput(e.target.value)}
              placeholder="e.g. +91 98480 22338"
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-slate-300 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-[10px] font-extrabold uppercase font-mono text-slate-400 dark:text-slate-500 block mb-1">Assigned Villages (comma sep)</label>
            <input
              type="text"
              value={villageInput}
              onChange={e => setVillageInput(e.target.value)}
              placeholder="e.g. Kowdipally, Hathnoora"
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-slate-300 focus:outline-none"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 bg-pink-600 hover:bg-pink-700 text-white font-extrabold text-xs py-2.5 rounded-xl transition cursor-pointer"
            >
              Add Ground Force
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-extrabold text-xs py-2.5 px-4 rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Main Volunteers Roster Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {volunteers.map((vol) => (
          <div key={vol.id} className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition duration-200 flex flex-col justify-between relative group">
            
            {/* Delete button (only Admin can delete) */}
            {userRole === 'Admin' && (
              <button
                onClick={() => handleDelete(vol.id)}
                className="absolute top-4 right-4 text-slate-300 hover:text-red-600 p-1.5 rounded-lg transition opacity-0 group-hover:opacity-100 cursor-pointer"
                title="Remove volunteer"
              >
                <Trash className="w-4 h-4" />
              </button>
            )}

            <div>
              {/* Header */}
              <div className="flex items-center gap-3 border-b border-slate-50 dark:border-slate-900 pb-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-pink-50 dark:bg-pink-900/20 text-pink-600 dark:text-pink-400 font-bold flex items-center justify-center select-none shadow-inner">
                  {vol.name.charAt(0)}
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <span>{vol.name}</span>
                    <span className="bg-slate-100 dark:bg-slate-800 text-slate-500 text-[9px] px-1.5 py-0.5 rounded font-black font-mono">
                      {vol.id}
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-400 font-medium flex items-center gap-1 mt-0.5">
                    <Phone className="w-3 h-3 text-slate-300" />
                    <span>{userRole === 'Read-Only' ? '••••••••••' : vol.phone}</span>
                  </p>
                </div>
              </div>

              {/* Geographic Assigned Levels */}
              <div className="grid grid-cols-2 gap-4 mb-4 text-xs">
                <div>
                  <p className="text-[9px] text-slate-400 dark:text-slate-500 font-black uppercase font-mono tracking-wider">Assigned Villages</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {vol.assignedVillages.length === 0 ? (
                      <span className="text-slate-400 dark:text-slate-500 italic">None assigned</span>
                    ) : (
                      vol.assignedVillages.map((v, i) => (
                        <span key={i} className="bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded text-[10px] font-bold border border-slate-100 dark:border-slate-800/60">
                          {v}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-[9px] text-slate-400 dark:text-slate-500 font-black uppercase font-mono tracking-wider">Assigned Booths</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {vol.assignedBooths.length === 0 ? (
                      <span className="text-slate-400 dark:text-slate-500 italic">None assigned</span>
                    ) : (
                      vol.assignedBooths.map((b, i) => (
                        <span key={i} className="bg-pink-50 dark:bg-pink-900/10 text-pink-700 dark:text-pink-400 px-2 py-0.5 rounded text-[10px] font-bold border border-pink-100 dark:border-pink-900/20">
                          Booth #{b}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Booth Assignment Action bar */}
            {isEditable && (
              <div className="border-t border-slate-50 dark:border-slate-900 pt-3.5 mb-3 flex gap-2 items-center">
                <input
                  type="number"
                  placeholder="Booth #"
                  id={`booth-add-${vol.id}`}
                  className="w-20 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2 py-1 text-xs text-slate-700 focus:outline-none"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const input = e.currentTarget;
                      const val = Number(input.value);
                      if (!isNaN(val)) {
                        handleAddBoothToVol(vol.id, val);
                        input.value = '';
                      }
                    }
                  }}
                />
                <button
                  onClick={() => {
                    const el = document.getElementById(`booth-add-${vol.id}`) as HTMLInputElement;
                    if (el) {
                      const val = Number(el.value);
                      handleAddBoothToVol(vol.id, val);
                      el.value = '';
                    }
                  }}
                  className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-[10px] px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                >
                  Assign Booth
                </button>
              </div>
            )}

            {/* Progress Bar footer */}
            <div className="border-t border-slate-50 dark:border-slate-900 pt-3 flex items-center justify-between">
              <div className="flex-1 mr-4">
                <div className="flex justify-between text-[10px] font-bold text-slate-500 mb-1">
                  <span>Contact Progress</span>
                  <span>{vol.contactProgress}%</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-pink-500 h-full transition-all duration-300" style={{ width: `${vol.contactProgress}%` }} />
                </div>
              </div>

              <div className="text-[9px] text-slate-400 dark:text-slate-500 font-mono text-right shrink-0">
                <p className="font-bold flex items-center gap-1 justify-end text-slate-600">
                  <Calendar className="w-3 h-3 text-slate-400" />
                  <span>ACTIVE</span>
                </p>
                <p className="mt-0.5">{new Date(vol.lastActive).toLocaleDateString()}</p>
              </div>
            </div>

          </div>
        ))}
      </div>

    </div>
  );
}
