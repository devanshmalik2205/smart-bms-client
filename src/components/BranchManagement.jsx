import React, { useState, useEffect } from 'react';
import { ChevronRight, Loader2, Search, Plus, Edit2, Trash2, X, MapPin, Phone } from 'lucide-react';

export default function BranchManagement({ user, onBack, isDark }) {
  const [branches, setBranches] = useState([]);
  const [organizations, setOrganizations] = useState([]); // Needed for Platform Admins
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingBranch, setEditingBranch] = useState(null);
  const [formData, setFormData] = useState({
    branch_name: '', location: '', contact_number: '', organisation_id: ''
  });

  const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

  // Security Headers for Multi-tenancy
  const authHeaders = {
    'Content-Type': 'application/json',
    'x-user-role': user.roleCode,
    'x-org-id': user.orgId
  };

  const fetchData = async () => {
    setIsLoading(true);
    try {
      // 1. Fetch Branches
      const branchRes = await fetch(`${apiUrl}/api/branches`, { headers: authHeaders });
      if (branchRes.ok) {
        const data = await branchRes.json();
        setBranches(data);
      }

      // 2. Fetch Organizations (Only if user is a Platform Admin so they can assign branches)
      if (user.roleCode === 'PA') {
        const orgRes = await fetch(`${apiUrl}/api/organizations`, { headers: authHeaders });
        if (orgRes.ok) {
          const orgData = await orgRes.json();
          setOrganizations(orgData);
        }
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

  const filteredBranches = branches.filter(branch => 
    branch.branch_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (branch.location && branch.location.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (branch.organisation_name && branch.organisation_name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const openModal = (branch = null) => {
    if (branch) {
      setEditingBranch(branch);
      setFormData({
        branch_name: branch.branch_name,
        location: branch.location || '',
        contact_number: branch.contact_number || '',
        organisation_id: branch.organisation_id || ''
      });
    } else {
      setEditingBranch(null);
      setFormData({ 
        branch_name: '', 
        location: '', 
        contact_number: '', 
        // Default to the first org in the list if PA, otherwise empty (backend handles non-PAs)
        organisation_id: user.roleCode === 'PA' && organizations.length > 0 ? organizations[0].organisation_id : ''
      });
    }
    setIsModalOpen(true);
  };

  const handleInputChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const url = editingBranch ? `${apiUrl}/api/branches/${editingBranch.branch_id}` : `${apiUrl}/api/branches`;
      const method = editingBranch ? 'PUT' : 'POST';

      const response = await fetch(url, { method, headers: authHeaders, body: JSON.stringify(formData) });
      if (response.ok) {
        setIsModalOpen(false);
        fetchData(); 
      } else {
        const err = await response.json();
        alert(`Failed to save branch: ${err.error}`);
      }
    } catch (error) {
      console.error("Error saving:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this branch? This cannot be undone.")) return;
    try {
      const response = await fetch(`${apiUrl}/api/branches/${id}`, { method: 'DELETE', headers: authHeaders });
      if (response.ok) {
        fetchData(); 
      } else {
        alert("Failed to delete branch. It might have buildings attached.");
      }
    } catch (error) {
      console.error("Error deleting:", error);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button onClick={onBack} className={`text-sm flex items-center mb-2 transition-colors ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>
            <ChevronRight className="h-4 w-4 mr-1 rotate-180" /> Back to Modules
          </button>
          <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Branch Management</h2>
        </div>
        
        <div className="flex items-center space-x-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search branches..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`pl-9 pr-4 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64 transition-colors ${
                isDark ? 'bg-slate-900 border border-slate-700 text-white placeholder-slate-500' : 'bg-white border border-slate-300 text-slate-900'
              }`}
            />
          </div>
          <button onClick={() => openModal()} className="flex items-center px-4 py-2 rounded-lg text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 transition-transform active:scale-95">
            <Plus className="h-4 w-4 mr-2" /> Add Branch
          </button>
        </div>
      </div>

      {/* Data Table */}
      <div className={`rounded-xl shadow-sm border overflow-hidden ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className={`border-b ${isDark ? 'bg-slate-800/50 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
              <tr>
                <th className="px-6 py-4 font-semibold">ID</th>
                <th className="px-6 py-4 font-semibold">Branch Name</th>
                {user.roleCode === 'PA' && <th className="px-6 py-4 font-semibold">Organization</th>}
                <th className="px-6 py-4 font-semibold">Location Details</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-slate-800/50' : 'divide-slate-100'}`}>
              {isLoading ? (
                <tr><td colSpan={user.roleCode === 'PA' ? 5 : 4} className="px-6 py-12 text-center"><Loader2 className="animate-spin h-8 w-8 mx-auto text-slate-400" /></td></tr>
              ) : filteredBranches.length === 0 ? (
                <tr>
                  <td colSpan={user.roleCode === 'PA' ? 5 : 4} className="px-6 py-12 text-center text-slate-500">
                    No branches found. Click "Add Branch" to create one.
                  </td>
                </tr>
              ) : filteredBranches.map((branch) => (
                <tr key={branch.branch_id} className={isDark ? 'hover:bg-slate-800/30 text-slate-300' : 'hover:bg-slate-50 text-slate-700'}>
                  <td className="px-6 py-4 font-medium">#{branch.branch_id}</td>
                  <td className={`px-6 py-4 font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{branch.branch_name}</td>
                  
                  {/* Platform Admin View - Show Organization Name */}
                  {user.roleCode === 'PA' && (
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${isDark ? 'bg-purple-900/30 text-purple-400' : 'bg-purple-100 text-purple-700'}`}>
                        {branch.organisation_name}
                      </span>
                    </td>
                  )}
                  
                  <td className="px-6 py-4">
                    <div className="flex flex-col space-y-1">
                      <span className="flex items-center text-xs"><MapPin className="h-3.5 w-3.5 mr-1 text-slate-400"/> {branch.location || 'N/A'}</span>
                      <span className="flex items-center text-xs"><Phone className="h-3.5 w-3.5 mr-1 text-slate-400"/> {branch.contact_number || 'N/A'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end space-x-3">
                      <button onClick={() => openModal(branch)} className="p-1.5 rounded-md hover:bg-slate-200 text-blue-600 dark:hover:bg-slate-700 dark:text-blue-400" title="Edit">
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleDelete(branch.branch_id)} className="p-1.5 rounded-md hover:bg-red-50 text-red-600 dark:hover:bg-slate-700 dark:text-red-400" title="Delete">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- ADD / EDIT MODAL --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className={`w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col ${isDark ? 'bg-slate-900 border border-slate-800' : 'bg-white'}`}>
            <div className={`px-6 py-4 border-b flex justify-between items-center ${isDark ? 'border-slate-800 bg-slate-800/50' : 'border-slate-100 bg-slate-50'}`}>
              <h3 className={`font-bold text-lg ${isDark ? 'text-white' : 'text-slate-900'}`}>{editingBranch ? 'Edit Branch' : 'Add New Branch'}</h3>
              <button onClick={() => setIsModalOpen(false)} className={`p-1 rounded-md transition-colors ${isDark ? 'hover:bg-slate-700 text-slate-400' : 'hover:bg-slate-200 text-slate-500'}`}><X className="h-5 w-5" /></button>
            </div>
            
            <form onSubmit={handleSubmit} className="flex flex-col">
              <div className="p-6 space-y-4">
                
                {/* Platform Admins must assign branches to an organization */}
                {user.roleCode === 'PA' && (
                  <div>
                    <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Target Organization *</label>
                    <select 
                      required 
                      name="organisation_id" 
                      value={formData.organisation_id} 
                      onChange={handleInputChange} 
                      className={`w-full px-3 py-2.5 rounded-lg border focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                    >
                      <option value="" disabled>Select an Organization...</option>
                      {organizations.map(org => (
                        <option key={org.organisation_id} value={org.organisation_id}>{org.organisation_name}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Branch Name *</label>
                  <input required type="text" name="branch_name" value={formData.branch_name} onChange={handleInputChange} className={`w-full px-3 py-2.5 rounded-lg border focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="e.g. Gurugram HQ" />
                </div>
                
                <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Location</label>
                  <input type="text" name="location" value={formData.location} onChange={handleInputChange} className={`w-full px-3 py-2.5 rounded-lg border focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="Sector 45, Phase 2" />
                </div>

                <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Contact Number</label>
                  <input type="tel" name="contact_number" value={formData.contact_number} onChange={handleInputChange} className={`w-full px-3 py-2.5 rounded-lg border focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} placeholder="+91-9876543210" />
                </div>

              </div>
              <div className={`px-6 py-4 border-t flex justify-end gap-3 ${isDark ? 'border-slate-800 bg-slate-800/30' : 'border-slate-100 bg-slate-50'}`}>
                <button type="button" onClick={() => setIsModalOpen(false)} className={`px-4 py-2.5 rounded-lg text-sm font-bold transition-colors ${isDark ? 'bg-slate-700 text-slate-300' : 'bg-white border border-slate-300 text-slate-700'}`}>Cancel</button>
                <button type="submit" disabled={isSaving} className="flex items-center px-6 py-2.5 rounded-lg text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-70">
                  {isSaving ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : null}{editingBranch ? 'Save Changes' : 'Create Branch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}