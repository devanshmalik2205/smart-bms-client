import React, { useState, useEffect } from 'react';
import { ChevronRight, Loader2, Search, Plus, Edit2, Trash2, X } from 'lucide-react';

export default function OrganizationManagement({ user, onBack, isDark }) {
  const [orgs, setOrgs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingOrg, setEditingOrg] = useState(null);
  const [formData, setFormData] = useState({
    organisation_name: '', registration_number: '', email: '', phone: '', address: ''
  });

  const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

  // Security Headers for Multi-tenancy
  const authHeaders = {
    'Content-Type': 'application/json',
    'x-user-role': user.roleCode,
    'x-org-id': user.orgId
  };

  const fetchOrgs = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${apiUrl}/api/organizations`, { headers: authHeaders });
      if (response.ok) {
        const data = await response.json();
        setOrgs(data);
      }
    } catch (error) {
      console.error("Failed to fetch organizations:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrgs();
  }, []);

  const filteredOrgs = orgs.filter(org => 
    org.organisation_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (org.email && org.email.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const openModal = (org = null) => {
    if (org) {
      setEditingOrg(org);
      setFormData(org);
    } else {
      setEditingOrg(null);
      setFormData({ organisation_name: '', registration_number: '', email: '', phone: '', address: '' });
    }
    setIsModalOpen(true);
  };

  const handleInputChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const url = editingOrg ? `${apiUrl}/api/organizations/${editingOrg.organisation_id}` : `${apiUrl}/api/organizations`;
      const method = editingOrg ? 'PUT' : 'POST';

      const response = await fetch(url, { method, headers: authHeaders, body: JSON.stringify(formData) });
      if (response.ok) {
        setIsModalOpen(false);
        fetchOrgs(); 
      } else {
        alert("Failed to save organization.");
      }
    } catch (error) {
      console.error("Error saving:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this organization? This cannot be undone.")) return;
    try {
      const response = await fetch(`${apiUrl}/api/organizations/${id}`, { method: 'DELETE', headers: authHeaders });
      if (response.ok) fetchOrgs(); 
      else alert("Failed to delete organization.");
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
          <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Organization Management</h2>
        </div>
        
        {/* Only Platform Admins can Add Orgs */}
        {user.roleCode === 'PA' && (
          <button onClick={() => openModal()} className="flex items-center px-4 py-2 rounded-lg text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 transition-transform active:scale-95">
            <Plus className="h-4 w-4 mr-2" /> Add Organization
          </button>
        )}
      </div>

      {/* Data Table */}
      <div className={`rounded-xl shadow-sm border overflow-hidden ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className={`border-b ${isDark ? 'bg-slate-800/50 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
              <tr>
                <th className="px-6 py-4 font-semibold">ID</th>
                <th className="px-6 py-4 font-semibold">Organization Name</th>
                <th className="px-6 py-4 font-semibold">Contact Email</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-slate-800/50' : 'divide-slate-100'}`}>
              {isLoading ? (
                <tr><td colSpan="4" className="px-6 py-12 text-center"><Loader2 className="animate-spin h-8 w-8 mx-auto text-slate-400" /></td></tr>
              ) : filteredOrgs.map((org) => (
                <tr key={org.organisation_id} className={isDark ? 'hover:bg-slate-800/30 text-slate-300' : 'hover:bg-slate-50 text-slate-700'}>
                  <td className="px-6 py-4 font-medium">#{org.organisation_id}</td>
                  <td className={`px-6 py-4 font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{org.organisation_name}</td>
                  <td className="px-6 py-4">{org.email || '-'}</td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end space-x-3">
                      <button onClick={() => openModal(org)} className="p-1.5 rounded-md hover:bg-slate-200 text-blue-600 dark:hover:bg-slate-700 dark:text-blue-400" title="Edit">
                        <Edit2 className="h-4 w-4" />
                      </button>
                      {/* Only Platform Admins can Delete Orgs */}
                      {user.roleCode === 'PA' && (
                        <button onClick={() => handleDelete(org.organisation_id)} className="p-1.5 rounded-md hover:bg-red-50 text-red-600 dark:hover:bg-slate-700 dark:text-red-400" title="Delete">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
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
              <h3 className={`font-bold text-lg ${isDark ? 'text-white' : 'text-slate-900'}`}>{editingOrg ? 'Edit Organization' : 'Add New Organization'}</h3>
              <button onClick={() => setIsModalOpen(false)} className={`p-1 rounded-md transition-colors ${isDark ? 'hover:bg-slate-700 text-slate-400' : 'hover:bg-slate-200 text-slate-500'}`}><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="flex flex-col">
              <div className="p-6 space-y-4">
                <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Organization Name *</label>
                  <input required type="text" name="organisation_name" value={formData.organisation_name} onChange={handleInputChange} className={`w-full px-3 py-2.5 rounded-lg border focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} />
                </div>
                <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Contact Email</label>
                  <input type="email" name="email" value={formData.email} onChange={handleInputChange} className={`w-full px-3 py-2.5 rounded-lg border focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`} />
                </div>
              </div>
              <div className={`px-6 py-4 border-t flex justify-end gap-3 ${isDark ? 'border-slate-800 bg-slate-800/30' : 'border-slate-100 bg-slate-50'}`}>
                <button type="button" onClick={() => setIsModalOpen(false)} className={`px-4 py-2.5 rounded-lg text-sm font-bold transition-colors ${isDark ? 'bg-slate-700 text-slate-300' : 'bg-white border border-slate-300 text-slate-700'}`}>Cancel</button>
                <button type="submit" disabled={isSaving} className="flex items-center px-6 py-2.5 rounded-lg text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-70">
                  {isSaving ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : null}{editingOrg ? 'Save Changes' : 'Create Organization'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}