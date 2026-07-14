import React, { useState, useEffect, useRef } from 'react';
import { 
  ChevronRight, Loader2, Search, Plus, Edit2, Trash2, X, 
  MapPin, Phone, Mail, Building, Network, ArrowLeft, BarChart2, ChevronLeft
} from 'lucide-react';

export default function OrganizationManagement({ user, onBack, isDark, onNavigateToBuilding }) {
  // --- STATE ---
  const [orgs, setOrgs] = useState([]);
  const [branches, setBranches] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Navigation State (Master-Detail Flow)
  const [activeOrg, setActiveOrg] = useState(null); 

  // Modal States
  const [orgModal, setOrgModal] = useState({ isOpen: false, data: null, isSaving: false });
  const [branchModal, setBranchModal] = useState({ isOpen: false, data: null, isSaving: false });

  // Form Data
  const [orgFormData, setOrgFormData] = useState({ organisation_name: '', registration_number: '', email: '', phone: '', address: '' });
  const [branchFormData, setBranchFormData] = useState({ branch_name: '', location: '', contact_number: '', organisation_id: '' });

  const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

  // Security Headers for Multi-tenancy
  const authHeaders = {
    'Content-Type': 'application/json',
    'x-user-role': user?.roleCode || '',
    'x-org-id': user?.orgId || ''
  };

  // Handle Browser Back Navigation Safely
  const onBackRef = useRef(onBack);
  useEffect(() => {
      onBackRef.current = onBack;
  }, [onBack]);

  useEffect(() => {
      window.history.pushState({ name: 'org_management_view' }, '');
      const handlePopState = () => {
          if (onBackRef.current) onBackRef.current();
      };
      window.addEventListener('popstate', handlePopState);
      return () => {
          window.removeEventListener('popstate', handlePopState);
      };
  }, []);

  const handleBackClick = () => {
      window.history.back();
  };

  // --- DATA FETCHING ---
  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [orgRes, branchRes] = await Promise.all([
        fetch(`${apiUrl}/api/organizations`, { headers: authHeaders }),
        fetch(`${apiUrl}/api/branches`, { headers: authHeaders })
      ]);

      if (orgRes.ok) {
        const orgData = await orgRes.json();
        setOrgs(Array.isArray(orgData) ? orgData : []);
      }
      if (branchRes.ok) {
        const branchData = await branchRes.json();
        setBranches(Array.isArray(branchData) ? branchData : []);
      }
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // --- ORGANIZATION HANDLERS ---
  const openOrgModal = (org = null) => {
    if (org) {
      setOrgModal({ isOpen: true, data: org, isSaving: false });
      setOrgFormData({
        organisation_name: org.organisation_name || '', registration_number: org.registration_number || '',
        email: org.email || '', phone: org.phone || '', address: org.address || ''
      });
    } else {
      setOrgModal({ isOpen: true, data: null, isSaving: false });
      setOrgFormData({ organisation_name: '', registration_number: '', email: '', phone: '', address: '' });
    }
  };

  const handleOrgSubmit = async (e) => {
    e.preventDefault();
    setOrgModal(prev => ({ ...prev, isSaving: true }));
    try {
      const url = orgModal.data ? `${apiUrl}/api/organizations/${orgModal.data.organisation_id}` : `${apiUrl}/api/organizations`;
      const method = orgModal.data ? 'PUT' : 'POST';

      const response = await fetch(url, { method, headers: authHeaders, body: JSON.stringify(orgFormData) });
      if (response.ok) {
        setOrgModal({ isOpen: false, data: null, isSaving: false });
        fetchData(); 
      } else {
        alert("Failed to save organization.");
      }
    } catch (error) {
      console.error("Error saving org:", error);
    } finally {
      setOrgModal(prev => ({ ...prev, isSaving: false }));
    }
  };

  const handleOrgDelete = async (id) => {
    const attachedBranches = branches.filter(b => b.organisation_id === id);
    if (attachedBranches.length > 0) {
      alert(`Cannot delete: This organization has ${attachedBranches.length} active branch(es). Please delete them first.`);
      return;
    }
    if (!window.confirm("Delete this organization? This cannot be undone.")) return;
    try {
      const response = await fetch(`${apiUrl}/api/organizations/${id}`, { method: 'DELETE', headers: authHeaders });
      if (response.ok) fetchData(); 
    } catch (error) { console.error("Error deleting org:", error); }
  };

  // --- BRANCH HANDLERS ---
  const openBranchModal = (branch = null) => {
    if (branch) {
      setBranchModal({ isOpen: true, data: branch, isSaving: false });
      setBranchFormData({
        branch_name: branch.branch_name, location: branch.location || '',
        contact_number: branch.contact_number || '', organisation_id: branch.organisation_id
      });
    } else {
      setBranchModal({ isOpen: true, data: null, isSaving: false });
      setBranchFormData({ 
        branch_name: '', location: '', contact_number: '', 
        organisation_id: activeOrg ? activeOrg.organisation_id : ''
      });
    }
  };

  const handleBranchSubmit = async (e) => {
    e.preventDefault();
    setBranchModal(prev => ({ ...prev, isSaving: true }));
    try {
      const url = branchModal.data ? `${apiUrl}/api/branches/${branchModal.data.branch_id}` : `${apiUrl}/api/branches`;
      const method = branchModal.data ? 'PUT' : 'POST';

      const response = await fetch(url, { method, headers: authHeaders, body: JSON.stringify(branchFormData) });
      if (response.ok) {
        setBranchModal({ isOpen: false, data: null, isSaving: false });
        fetchData(); 
      } else {
        const err = await response.json();
        alert(`Failed to save branch: ${err.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error("Error saving branch:", error);
    } finally {
      setBranchModal(prev => ({ ...prev, isSaving: false }));
    }
  };

  const handleBranchDelete = async (id) => {
    if (!window.confirm("Delete this branch? This cannot be undone.")) return;
    try {
      const response = await fetch(`${apiUrl}/api/branches/${id}`, { method: 'DELETE', headers: authHeaders });
      if (response.ok) fetchData(); 
    } catch (error) { console.error("Error deleting branch:", error); }
  };

  // --- FILTERS & COMPUTATIONS ---
  const filteredOrgs = orgs.filter(org => {
    const search = searchQuery.toLowerCase();
    return (
      (org.organisation_name || '').toLowerCase().includes(search) ||
      (org.registration_number || '').toLowerCase().includes(search)
    );
  });

  const activeOrgBranches = activeOrg 
    ? branches.filter(b => b.organisation_id === activeOrg.organisation_id && (b.branch_name || '').toLowerCase().includes(searchQuery.toLowerCase()))
    : [];

  // --- RENDER VIEWS ---

  // VIEW 1: MASTER LIST OF ORGANIZATIONS
  const renderOrgGrid = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Overview Stats Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className={`p-5 rounded-2xl border shadow-sm flex items-center space-x-4 transition-colors ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className={`p-3 rounded-xl ${isDark ? 'bg-blue-900/30 text-blue-400' : 'bg-blue-100 text-blue-600'}`}>
            <Building className="h-6 w-6" />
          </div>
          <div>
            <p className={`text-sm font-bold uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Total Orgs</p>
            <h3 className={`text-2xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{orgs.length}</h3>
          </div>
        </div>
        <div className={`p-5 rounded-2xl border shadow-sm flex items-center space-x-4 transition-colors ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className={`p-3 rounded-xl ${isDark ? 'bg-emerald-900/30 text-emerald-400' : 'bg-emerald-100 text-emerald-600'}`}>
            <Network className="h-6 w-6" />
          </div>
          <div>
            <p className={`text-sm font-bold uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Total Branches</p>
            <h3 className={`text-2xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{branches.length}</h3>
          </div>
        </div>
        <div className={`p-5 rounded-2xl border shadow-sm flex items-center space-x-4 transition-colors ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className={`p-3 rounded-xl ${isDark ? 'bg-purple-900/30 text-purple-400' : 'bg-purple-100 text-purple-600'}`}>
            <BarChart2 className="h-6 w-6" />
          </div>
          <div>
            <p className={`text-sm font-bold uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Avg. Network Size</p>
            <h3 className={`text-2xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {orgs.length > 0 ? (branches.length / orgs.length).toFixed(1) : 0} <span className="text-sm font-medium text-slate-500">per org</span>
            </h3>
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <button onClick={handleBackClick} className={`text-sm flex items-center mb-2 transition-colors group ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>
            <ChevronLeft className="h-4 w-4 mr-1 transition-transform group-hover:-translate-x-1" /> Back to Modules
          </button>
          <h2 className={`text-3xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Organization Hierarchy</h2>
          <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage organizational profiles and their attached branch networks.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input 
              type="text" placeholder="Search orgs..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              className={`pl-9 pr-4 py-2.5 rounded-xl border text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none w-full sm:w-64 transition-colors ${isDark ? 'bg-slate-900/50 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900'}`}
            />
          </div>
          {user?.roleCode === 'PA' && (
            <button onClick={() => openOrgModal()} className="flex items-center justify-center px-5 py-2.5 rounded-xl text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-900/20 transition-transform active:scale-95 whitespace-nowrap">
              <Plus className="h-4 w-4 mr-2" /> Add Org
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mt-6">
        {filteredOrgs.map((org) => {
          const orgBranchesCount = branches.filter(b => b.organisation_id === org.organisation_id).length;
          
          return (
            <div key={org.organisation_id} className={`group relative rounded-2xl border shadow-sm overflow-hidden flex flex-col md:flex-row transition-all duration-300 ${isDark ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700' : 'bg-white border-slate-200 hover:border-blue-200 hover:shadow-md'}`}>
              <div className="flex-1 p-6 flex flex-col">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <div className="flex items-center space-x-2 mb-1">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${isDark ? 'bg-blue-900/40 text-blue-400' : 'bg-blue-100 text-blue-700'}`}>ID: #{org.organisation_id}</span>
                      {org.registration_number && <span className={`text-xs font-medium uppercase ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>REG: {org.registration_number}</span>}
                    </div>
                    <h3 className={`text-xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{org.organisation_name}</h3>
                  </div>
                  
                  <div className="flex space-x-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openOrgModal(org)} className={`p-2 rounded-lg transition-colors ${isDark ? 'bg-slate-800 hover:bg-slate-700 text-blue-400' : 'bg-slate-100 hover:bg-blue-100 text-blue-600'}`} title="Edit Org"><Edit2 className="h-4 w-4" /></button>
                    {user?.roleCode === 'PA' && (
                      <button onClick={() => handleOrgDelete(org.organisation_id)} className={`p-2 rounded-lg transition-colors ${isDark ? 'bg-slate-800 hover:bg-red-900/40 text-red-400' : 'bg-slate-100 hover:bg-red-100 text-red-600'}`} title="Delete Org"><Trash2 className="h-4 w-4" /></button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2 mb-6">
                  <div className="flex items-center space-x-2">
                    <Mail className={`h-4 w-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                    <span className={`text-sm truncate ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{org.email || 'No email'}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Phone className={`h-4 w-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                    <span className={`text-sm truncate ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{org.phone || 'No phone'}</span>
                  </div>
                </div>

                {/* Interaction Badges */}
                <div className="mt-auto space-y-2">
                  <button 
                    onClick={() => { setActiveOrg(org); setSearchQuery(''); }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border border-dashed transition-all duration-200 group-hover:border-solid ${
                      isDark 
                        ? 'border-slate-700 hover:bg-blue-900/20 hover:border-blue-500/50' 
                        : 'border-slate-300 hover:bg-blue-50 hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${isDark ? 'bg-slate-800 group-hover:bg-blue-900/50 text-blue-400' : 'bg-slate-100 group-hover:bg-blue-200 text-blue-600'}`}>
                        <Network className="h-4 w-4" />
                      </div>
                      <div className="text-left">
                        <p className={`text-sm font-bold ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>{orgBranchesCount} Associated Branches</p>
                        <p className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Manage branch network</p>
                      </div>
                    </div>
                    <ChevronRight className={`h-5 w-5 transition-transform ${isDark ? 'text-slate-500 group-hover:text-blue-400' : 'text-slate-400 group-hover:text-blue-600'}`} />
                  </button>

                  {/* Building Drilldown Badge */}
                  <button 
                    onClick={() => onNavigateToBuilding && onNavigateToBuilding(org.organisation_id)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border border-dashed transition-all duration-200 group-hover:border-solid ${
                      isDark 
                        ? 'border-slate-700 hover:bg-emerald-900/20 hover:border-emerald-500/50' 
                        : 'border-slate-300 hover:bg-emerald-50 hover:border-emerald-300'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${isDark ? 'bg-slate-800 group-hover:bg-emerald-900/50 text-emerald-400' : 'bg-slate-100 group-hover:bg-emerald-200 text-emerald-600'}`}>
                        <Building className="h-4 w-4" />
                      </div>
                      <div className="text-left">
                        <p className={`text-sm font-bold ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>Building Management</p>
                        <p className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>View telemetry & structural data</p>
                      </div>
                    </div>
                    <ChevronRight className={`h-5 w-5 transition-transform ${isDark ? 'text-slate-500 group-hover:text-emerald-400' : 'text-slate-400 group-hover:text-emerald-600'}`} />
                  </button>
                </div>
              </div>

              {/* Minimal Map View */}
              <div className={`w-full md:w-48 h-32 md:h-auto relative shrink-0 border-t md:border-t-0 md:border-l ${isDark ? 'border-slate-800 bg-slate-800/50' : 'border-slate-200 bg-slate-100'}`}>
                {org.address ? (
                  <div className={`absolute inset-0 ${isDark ? 'opacity-70 saturate-50 contrast-125' : ''}`}>
                    <iframe title={`Map of ${org.organisation_name}`} width="100%" height="100%" style={{ border: 0 }} loading="lazy" src={`https://maps.google.com/maps?q=${encodeURIComponent(org.address)}&t=m&z=12&ie=UTF8&iwloc=&output=embed`}></iframe>
                  </div>
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
                    <MapPin className={`h-6 w-6 mb-2 ${isDark ? 'text-slate-600' : 'text-slate-400'}`} />
                    <p className={`text-xs font-medium ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>No HQ Address</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  // VIEW 2: DETAIL VIEW (BRANCHES FOR SELECTED ORG)
  const renderBranchDetails = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-300">
      
      {/* Contextual Header */}
      <div className={`p-6 rounded-2xl border shadow-sm relative overflow-hidden ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className={`absolute top-0 left-0 w-1 h-full ${isDark ? 'bg-blue-500' : 'bg-blue-500'}`}></div>
        
        <button onClick={() => { setActiveOrg(null); setSearchQuery(''); }} className={`text-sm flex items-center mb-4 transition-colors font-medium ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>
          <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to All Organizations
        </button>
        
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className={`text-3xl font-extrabold tracking-tight flex items-center ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {activeOrg.organisation_name} <span className={`ml-3 px-3 py-1 rounded-full text-xs font-bold tracking-widest uppercase align-middle ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>Network View</span>
            </h2>
            <div className="flex items-center space-x-4 mt-2">
              <span className={`text-sm flex items-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}><MapPin className="h-4 w-4 mr-1"/> {activeOrg.address || 'Location unavailable'}</span>
              <span className={`text-sm flex items-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}><Phone className="h-4 w-4 mr-1"/> {activeOrg.phone || 'Phone unavailable'}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input 
                type="text" placeholder="Search branches..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                className={`pl-9 pr-4 py-2.5 rounded-xl border text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none w-full sm:w-56 transition-colors ${isDark ? 'bg-slate-950 border-slate-700 text-white placeholder-slate-500' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
              />
            </div>
            <button onClick={() => openBranchModal()} className="flex items-center justify-center px-5 py-2.5 rounded-xl text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-900/20 transition-transform active:scale-95 whitespace-nowrap">
              <Plus className="h-4 w-4 mr-2" /> Add Branch
            </button>
          </div>
        </div>
      </div>

      {/* Branch Table */}
      <div className={`rounded-xl shadow-sm border overflow-hidden ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className={`border-b ${isDark ? 'bg-slate-800/50 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
              <tr>
                <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Branch ID</th>
                <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Branch Profile</th>
                <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Location Details</th>
                <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs text-right">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-slate-800/50' : 'divide-slate-100'}`}>
              {activeOrgBranches.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-16 text-center">
                    <Network className={`h-12 w-12 mx-auto mb-4 opacity-30 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                    <p className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>No branches found</p>
                    <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>This organization currently has no active branches matching your criteria.</p>
                  </td>
                </tr>
              ) : activeOrgBranches.map((branch) => (
                <tr key={branch.branch_id} className={`transition-colors ${isDark ? 'hover:bg-slate-800/30 text-slate-300' : 'hover:bg-slate-50 text-slate-700'}`}>
                  <td className="px-6 py-4 font-medium">#{branch.branch_id}</td>
                  <td className={`px-6 py-4 font-bold text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>{branch.branch_name}</td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col space-y-1.5">
                      <span className="flex items-center text-sm"><MapPin className={`h-3.5 w-3.5 mr-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}/> {branch.location || 'N/A'}</span>
                      <span className="flex items-center text-sm"><Phone className={`h-3.5 w-3.5 mr-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}/> {branch.contact_number || 'N/A'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <button onClick={() => openBranchModal(branch)} className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-700 text-blue-400' : 'hover:bg-blue-50 text-blue-600'}`} title="Edit Branch"><Edit2 className="h-4 w-4" /></button>
                      <button onClick={() => handleBranchDelete(branch.branch_id)} className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-700 text-red-400' : 'hover:bg-red-50 text-red-600'}`} title="Delete Branch"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  // --- MODALS ---
  const renderOrgModal = () => {
    if (!orgModal.isOpen) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
        <div className={`relative w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200 ${isDark ? 'bg-slate-900 border border-slate-700' : 'bg-white'}`}>
          <div className={`px-6 py-5 border-b flex justify-between items-center ${isDark ? 'border-slate-800 bg-slate-800/50' : 'border-slate-100 bg-slate-50'}`}>
            <div className="flex items-center space-x-3">
              <div className={`p-2 rounded-lg ${isDark ? 'bg-blue-900/50 text-blue-400' : 'bg-blue-100 text-blue-600'}`}><Building className="h-5 w-5" /></div>
              <h3 className={`font-bold text-xl ${isDark ? 'text-white' : 'text-slate-900'}`}>{orgModal.data ? 'Edit Organization' : 'Register New Organization'}</h3>
            </div>
            <button type="button" onClick={() => setOrgModal({isOpen: false, data: null, isSaving: false})} className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-slate-700 text-slate-400' : 'hover:bg-slate-200 text-slate-500'}`}><X className="h-5 w-5" /></button>
          </div>
          <form onSubmit={handleOrgSubmit} className="flex flex-col">
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div><label className={`block text-xs font-bold uppercase mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Organization Name *</label><input required type="text" value={orgFormData.organisation_name} onChange={(e)=>setOrgFormData({...orgFormData, organisation_name: e.target.value})} className={`w-full px-4 py-2.5 rounded-xl border focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`} /></div>
                <div><label className={`block text-xs font-bold uppercase mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Reg Number</label><input type="text" value={orgFormData.registration_number} onChange={(e)=>setOrgFormData({...orgFormData, registration_number: e.target.value})} className={`w-full px-4 py-2.5 rounded-xl border focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`} /></div>
                <div><label className={`block text-xs font-bold uppercase mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Email</label><input type="email" value={orgFormData.email} onChange={(e)=>setOrgFormData({...orgFormData, email: e.target.value})} className={`w-full px-4 py-2.5 rounded-xl border focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`} /></div>
                <div><label className={`block text-xs font-bold uppercase mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Phone</label><input type="tel" value={orgFormData.phone} onChange={(e)=>setOrgFormData({...orgFormData, phone: e.target.value})} className={`w-full px-4 py-2.5 rounded-xl border focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`} /></div>
              </div>
              <div className="space-y-4">
                <div><label className={`block text-xs font-bold uppercase mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>HQ Address</label><textarea rows={4} value={orgFormData.address} onChange={(e)=>setOrgFormData({...orgFormData, address: e.target.value})} className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-blue-500 focus:outline-none resize-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`} /></div>
              </div>
            </div>
            <div className={`px-6 py-4 border-t flex justify-end gap-3 ${isDark ? 'border-slate-800 bg-slate-800/30' : 'border-slate-100 bg-slate-50'}`}>
              <button type="button" onClick={() => setOrgModal({isOpen: false, data: null, isSaving: false})} className={`px-5 py-2.5 rounded-xl text-sm font-bold ${isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'}`}>Cancel</button>
              <button type="submit" disabled={orgModal.isSaving} className="flex items-center px-6 py-2.5 rounded-xl text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-70">
                {orgModal.isSaving ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : null}{orgModal.data ? 'Save Changes' : 'Create Organization'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  const renderBranchModal = () => {
    if (!branchModal.isOpen) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
        <div className={`relative w-full max-w-md rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200 ${isDark ? 'bg-slate-900 border border-slate-700' : 'bg-white'}`}>
          <div className={`px-6 py-5 border-b flex justify-between items-center ${isDark ? 'border-slate-800 bg-slate-800/50' : 'border-slate-100 bg-slate-50'}`}>
            <h3 className={`font-bold text-lg ${isDark ? 'text-white' : 'text-slate-900'}`}>{branchModal.data ? 'Edit Branch' : `Add Branch to ${activeOrg?.organisation_name}`}</h3>
            <button type="button" onClick={() => setBranchModal({isOpen: false, data: null, isSaving: false})} className={`p-1.5 rounded-md transition-colors ${isDark ? 'hover:bg-slate-700 text-slate-400' : 'hover:bg-slate-200 text-slate-500'}`}><X className="h-5 w-5" /></button>
          </div>
          <form onSubmit={handleBranchSubmit} className="flex flex-col">
            <div className="p-6 space-y-4">
              <div>
                <label className={`block text-xs font-bold uppercase mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Branch Name *</label>
                <input required type="text" value={branchFormData.branch_name} onChange={(e) => setBranchFormData({...branchFormData, branch_name: e.target.value})} className={`w-full px-4 py-2.5 rounded-xl border focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`} placeholder="e.g. NYC Hub" />
              </div>
              <div>
                <label className={`block text-xs font-bold uppercase mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Location Info</label>
                <input type="text" value={branchFormData.location} onChange={(e) => setBranchFormData({...branchFormData, location: e.target.value})} className={`w-full px-4 py-2.5 rounded-xl border focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`} placeholder="Building 4, Sector 2" />
              </div>
              <div>
                <label className={`block text-xs font-bold uppercase mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Branch Contact Number</label>
                <input type="tel" value={branchFormData.contact_number} onChange={(e) => setBranchFormData({...branchFormData, contact_number: e.target.value})} className={`w-full px-4 py-2.5 rounded-xl border focus:ring-2 focus:ring-blue-500 focus:outline-none ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`} placeholder="+1 (555) 000-0000" />
              </div>
            </div>
            <div className={`px-6 py-4 border-t flex justify-end gap-3 ${isDark ? 'border-slate-800 bg-slate-800/30' : 'border-slate-100 bg-slate-50'}`}>
              <button type="button" onClick={() => setBranchModal({isOpen: false, data: null, isSaving: false})} className={`px-4 py-2.5 rounded-xl text-sm font-bold ${isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'}`}>Cancel</button>
              <button type="submit" disabled={branchModal.isSaving} className="flex items-center px-6 py-2.5 rounded-xl text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-70">
                {branchModal.isSaving ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : null}{branchModal.data ? 'Save Changes' : 'Create Branch'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  // MAIN RENDER
  if (isLoading && orgs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-32">
        <Loader2 className="animate-spin h-10 w-10 text-blue-500 mb-4" />
        <p className={isDark ? 'text-slate-400' : 'text-slate-500'}>Loading organizational structure...</p>
      </div>
    );
  }

  return (
    <>
      {activeOrg ? renderBranchDetails() : renderOrgGrid()}
      {renderOrgModal()}
      {renderBranchModal()}
    </>
  );
}