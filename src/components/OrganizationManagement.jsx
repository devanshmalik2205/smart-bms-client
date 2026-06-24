import React, { useState, useEffect } from 'react';
import { ChevronRight, Loader2, Search, Plus, Edit2, Trash2, X } from 'lucide-react';

export default function OrganizationManagement({ onBack, isDark }) {
  const [orgs, setOrgs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal & Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingOrg, setEditingOrg] = useState(null);
  const [formData, setFormData] = useState({
    organisation_name: '',
    registration_number: '',
    email: '',
    phone: '',
    address: ''
  });

  const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

  const fetchOrgs = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${apiUrl}/api/organizations`);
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

  // Filter organizations based on search query
  const filteredOrgs = orgs.filter(org => 
    org.organisation_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (org.email && org.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (org.registration_number && org.registration_number.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // Open modal for Create (null) or Edit (org object)
  const openModal = (org = null) => {
    if (org) {
      setEditingOrg(org);
      setFormData({
        organisation_name: org.organisation_name || '',
        registration_number: org.registration_number || '',
        email: org.email || '',
        phone: org.phone || '',
        address: org.address || ''
      });
    } else {
      setEditingOrg(null);
      setFormData({
        organisation_name: '',
        registration_number: '',
        email: '',
        phone: '',
        address: ''
      });
    }
    setIsModalOpen(true);
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Handle Form Submit (Create / Update)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const url = editingOrg 
        ? `${apiUrl}/api/organizations/${editingOrg.organisation_id}`
        : `${apiUrl}/api/organizations`;
      
      const method = editingOrg ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        setIsModalOpen(false);
        fetchOrgs(); // Refresh the list
      } else {
        alert("Failed to save organization.");
      }
    } catch (error) {
      console.error("Error saving organization:", error);
    } finally {
      setIsSaving(false);
    }
  };

  // Handle Delete
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this organization? This action cannot be undone.")) return;

    try {
      const response = await fetch(`${apiUrl}/api/organizations/${id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchOrgs(); // Refresh the list
      } else {
        alert("Failed to delete organization. It might be linked to existing branches.");
      }
    } catch (error) {
      console.error("Error deleting organization:", error);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button 
            onClick={onBack}
            className={`text-sm flex items-center mb-2 transition-colors ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
          >
            <ChevronRight className="h-4 w-4 mr-1 rotate-180" />
            Back to Modules
          </button>
          <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Organization Management</h2>
          <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage your top-level company entities and registrations.</p>
        </div>
        <button 
          onClick={() => openModal()}
          className={`flex items-center px-4 py-2 rounded-lg text-sm font-bold shadow-sm transition-transform active:scale-95 ${isDark ? 'bg-blue-600 text-white hover:bg-blue-500' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Organization
        </button>
      </div>

      {/* Search Bar */}
      <div className={`flex items-center px-4 py-2.5 rounded-xl border ${isDark ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200'}`}>
        <Search className={`h-5 w-5 mr-3 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
        <input 
          type="text"
          placeholder="Search organizations by name, email, or registration no..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className={`w-full bg-transparent border-none focus:outline-none focus:ring-0 text-sm ${isDark ? 'text-white placeholder-slate-500' : 'text-slate-900 placeholder-slate-400'}`}
        />
      </div>

      {/* Data Table */}
      <div className={`rounded-xl shadow-sm border overflow-hidden ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className={`border-b ${isDark ? 'bg-slate-800/50 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
              <tr>
                <th className="px-6 py-4 font-semibold">ID</th>
                <th className="px-6 py-4 font-semibold">Organization Name</th>
                <th className="px-6 py-4 font-semibold">Registration No.</th>
                <th className="px-6 py-4 font-semibold">Contact Email</th>
                <th className="px-6 py-4 font-semibold">Phone</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-slate-800/50' : 'divide-slate-100'}`}>
              {isLoading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <Loader2 className={`animate-spin h-8 w-8 mx-auto ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                    <p className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Loading organizations...</p>
                  </td>
                </tr>
              ) : filteredOrgs.length === 0 ? (
                <tr>
                  <td colSpan="6" className={`px-6 py-12 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    <Building2 className="h-10 w-10 mx-auto mb-3 opacity-20" />
                    No organizations found matching your search.
                  </td>
                </tr>
              ) : (
                filteredOrgs.map((org) => (
                  <tr key={org.organisation_id} className={`transition-colors ${isDark ? 'hover:bg-slate-800/30 text-slate-300' : 'hover:bg-slate-50 text-slate-700'}`}>
                    <td className="px-6 py-4 font-medium">#{org.organisation_id}</td>
                    <td className={`px-6 py-4 font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{org.organisation_name}</td>
                    <td className="px-6 py-4">
                      {org.registration_number ? (
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                          {org.registration_number}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="px-6 py-4">{org.email || '-'}</td>
                    <td className="px-6 py-4">{org.phone || '-'}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end space-x-3">
                        <button 
                          onClick={() => openModal(org)}
                          className={`p-1.5 rounded-md transition-colors ${isDark ? 'hover:bg-slate-700 text-blue-400' : 'hover:bg-slate-200 text-blue-600'}`}
                          title="Edit Organization"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button 
                          onClick={() => handleDelete(org.organisation_id)}
                          className={`p-1.5 rounded-md transition-colors ${isDark ? 'hover:bg-slate-700 text-red-400' : 'hover:bg-red-50 text-red-600'}`}
                          title="Delete Organization"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- ADD / EDIT MODAL --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className={`w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col ${isDark ? 'bg-slate-900 border border-slate-800' : 'bg-white'}`}>
            
            {/* Modal Header */}
            <div className={`px-6 py-4 border-b flex justify-between items-center ${isDark ? 'border-slate-800 bg-slate-800/50' : 'border-slate-100 bg-slate-50'}`}>
              <h3 className={`font-bold text-lg ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {editingOrg ? 'Edit Organization' : 'Add New Organization'}
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className={`p-1 rounded-md transition-colors ${isDark ? 'hover:bg-slate-700 text-slate-400' : 'hover:bg-slate-200 text-slate-500'}`}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleSubmit} className="flex flex-col">
              <div className="p-6 space-y-4">
                
                <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Organization Name *</label>
                  <input 
                    required
                    type="text" 
                    name="organisation_name"
                    value={formData.organisation_name}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2.5 rounded-lg border focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900'}`}
                    placeholder="e.g., TechPark Holdings"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Registration No.</label>
                    <input 
                      type="text" 
                      name="registration_number"
                      value={formData.registration_number}
                      onChange={handleInputChange}
                      className={`w-full px-3 py-2.5 rounded-lg border focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900'}`}
                      placeholder="e.g., REG-001"
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Phone</label>
                    <input 
                      type="text" 
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className={`w-full px-3 py-2.5 rounded-lg border focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900'}`}
                      placeholder="+1 234 567 890"
                    />
                  </div>
                </div>

                <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Contact Email</label>
                  <input 
                    type="email" 
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2.5 rounded-lg border focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900'}`}
                    placeholder="contact@company.com"
                  />
                </div>

                <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Address</label>
                  <textarea 
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    rows="3"
                    className={`w-full px-3 py-2.5 rounded-lg border focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors resize-none ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900'}`}
                    placeholder="Full physical address..."
                  ></textarea>
                </div>

              </div>
              
              {/* Modal Footer */}
              <div className={`px-6 py-4 border-t flex justify-end gap-3 ${isDark ? 'border-slate-800 bg-slate-800/30' : 'border-slate-100 bg-slate-50'}`}>
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className={`px-4 py-2.5 rounded-lg text-sm font-bold transition-colors ${isDark ? 'bg-slate-700 text-slate-300 hover:bg-slate-600' : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'}`}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={isSaving}
                  className="flex items-center px-6 py-2.5 rounded-lg text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 transition-colors disabled:opacity-70"
                >
                  {isSaving ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : null}
                  {editingOrg ? 'Save Changes' : 'Create Organization'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}