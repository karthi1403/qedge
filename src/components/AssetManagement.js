import React, { useState, useEffect } from 'react';
import { assetApi, locationApi } from '../api/services';
import { useAuth } from "../context/AuthContext";

export default function AssetManagement() {
  const { activeTenant, user } = useAuth();
  const resolvedTenant = activeTenant || user?.tenant_id;
  const [assets, setAssets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [locations, setLocations] = useState([]);

  const [activeTab, setActiveTab] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');


  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null); 
  
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [assetToDelete, setAssetToDelete] = useState(null);

  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' });

  // Note: location_id is set to 1 by default so the backend POST succeeds 
  // even though the field is hidden in the UI to match your design.
  const initialFormState = {
    name: '',
    asset_type: '',
    location_id: '', 
    status: 'Active',
    next_maintenance_date: ''
  };
  const [formData, setFormData] = useState(initialFormState);


  // HELPER FUNCTIONS

  const showToast = (message, type = 'success') => {
    setToast({ visible: true, message, type });
    setTimeout(() => {
      setToast({ visible: false, message: '', type: 'success' });
    }, 3000);
  };

 const handleInputChange = (e) => {
  const value =
    e.target.name === "location_id"
      ? parseInt(e.target.value)
      : e.target.value;

  setFormData({ ...formData, [e.target.name]: value });
};



  // API CALLS
 
 
 const fetchAssets = async () => {
  try {
    setIsLoading(true);

    if (!resolvedTenant) {
      showToast("No tenant found. Please log in again.", "error");
      return;
    }

    const response = await assetApi.getAll({ tenantId: resolvedTenant });
    setAssets(response.data?.data || response.data || []);

  } catch (err) {
    setError("Failed to load assets.");
    showToast("Failed to load data from server.", "error");
  } finally {
    setIsLoading(false);
  }
};
const fetchLocations = async () => {
  try {
    if (!resolvedTenant) return;

    const response = await locationApi.getAll(resolvedTenant);
    
    const flatLocations = flattenLocations(response.data?.data || response.data || []);
    setLocations(flatLocations);

    if (!editingId && flatLocations.length > 0) {
      setFormData(prev => ({
        ...prev,
        location_id: flatLocations[0].id
      }));
    }

  } catch (err) {
    console.error("Failed to fetch locations", err);
  }
};

useEffect(() => {
  fetchAssets();
  fetchLocations();
}, [resolvedTenant]);


const flattenLocations = (nodes) => {
  let flat = [];
  nodes.forEach(node => {
    flat.push({ id: node.id, name: node.name });
    if (node.children && node.children.length > 0) {
      flat = flat.concat(flattenLocations(node.children));
    }
  });
  return flat;
};





  const handleSubmit = async (e) => {
  e.preventDefault();

  if (!resolvedTenant) {
    showToast("No tenant found.", "error");
    return;
  }

  const payload = {
    ...formData,
    status:
      formData.status.toLowerCase() === "faulty"
        ? "fault"
        : formData.status.toLowerCase()
  };

  try {
    if (editingId) {
      const response = await assetApi.update(editingId, payload);
      const updated = response.data?.data || response.data;
      setAssets(assets.map((asset) => asset.id === editingId ? updated : asset));
      showToast("Asset updated successfully!");
    } else {
      const response = await assetApi.create(payload);
      const created = response.data?.data || response.data;
      setAssets([...assets, created]);
      showToast("New asset added successfully!");
    }

    setIsFormModalOpen(false);
    setFormData(initialFormState);
    setEditingId(null);
  } catch (err) {
    console.error(err);
    showToast(err.response?.data?.message || "Failed to save asset.", "error");
  }
};


  const initiateDelete = (asset) => {
    setAssetToDelete(asset);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!assetToDelete) return;
    try {
      await assetApi.delete(assetToDelete.id);
      setAssets(assets.filter(asset => asset.id !== assetToDelete.id));
      showToast(`${assetToDelete.name} deleted successfully.`, "success");
    } catch (err) {
      console.error("Error deleting asset:", err);
      showToast("Failed to delete asset.", "error");
    } finally {
      setIsDeleteModalOpen(false);
      setAssetToDelete(null);
    }
  };

 
  // BUTTON CLICKS & FILTERING

  const handleAddClick = () => {
    setEditingId(null); 
    setFormData(initialFormState); 
    setIsFormModalOpen(true);
  };

  const handleEditClick = (asset) => {
    
    setEditingId(asset.id);

    console.log(asset.next_maintenance_date);
    
     
    setFormData({
      name: asset.name,
      asset_type: asset.asset_type,
      location_id: asset.location?.id , 
      // Ensure the status matches the dropdown options nicely
      status: asset.status === 'fault' ? 'Faulty' : asset.status ? asset.status.charAt(0).toUpperCase() + asset.status.slice(1) : 'Active',
      next_maintenance_date: asset.next_maintenance_date || '' 
    });
    setIsFormModalOpen(true);
  };

  const filteredAssets = assets.filter((asset) => {
    const assetName = asset.name || ''; 
    const matchesSearch = assetName.toLowerCase().includes(searchQuery.toLowerCase());
    
    let statusToMatch = activeTab.toLowerCase();
    if (statusToMatch === 'faulty') statusToMatch = 'fault';

    const assetStatus = (asset.status || '').toLowerCase();
    const matchesTab = activeTab === 'All' || assetStatus === statusToMatch;
    
    return matchesSearch && matchesTab;
  });

  const getStatusBadge = (status) => {
  switch ((status || '').toLowerCase()) {
    case 'active':
      return <span className="px-3 py-1 text-xs border border-green-400 text-green-600 bg-green-50 rounded-full">Active</span>;
    case 'fault':
      return <span className="px-3 py-1 text-xs border border-red-400 text-red-600 bg-red-50 rounded-full">Faulty</span>;
    case 'maintenance':
      return <span className="px-3 py-1 text-xs border border-orange-400 text-orange-600 bg-orange-50 rounded-full">Maintenance</span>;
    default:
      return <span className="px-3 py-1 text-xs border border-gray-400 text-gray-600 bg-gray-50 rounded-full">{status}</span>;
  }
};


  if (isLoading) return <div className="p-8 text-center text-gray-500 flex justify-center items-center min-h-screen">Loading assets...</div>;

  return (
    <div className="p-8 bg-[#f8fafc] min-h-screen font-sans relative">
      
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Asset Management</h1>
          <p className="text-sm text-gray-500 mt-1">Manage and monitor all industrial assets</p>
        </div>
        <button onClick={handleAddClick} className="bg-[#1048b3] text-white px-4 py-2 rounded-md hover:bg-blue-800 transition flex items-center gap-2 text-sm font-medium">
          <span>+</span> Add Asset
        </button>
      </div>

      {/* Tabs and Search Bar */}
      <div className="flex justify-between items-center mb-8">
        <div className="flex space-x-1 bg-white border border-gray-100 p-1 rounded-lg shadow-sm">
          {['All', 'Active', 'Maintenance', 'Faulty'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === tab ? 'bg-[#1048b3] text-white' : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="relative">
          <svg className="w-4 h-4 absolute left-3 top-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          <input
            type="text"
            placeholder="Search cameras by names"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 pr-4 py-2 border border-gray-200 rounded-md w-72 text-sm focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="bg-[#f1f5f9] text-gray-600 text-sm">
            <tr>
              <th className="p-4 font-semibold">Asset</th>
              <th className="p-4 font-semibold">Type</th>
              <th className="p-4 font-semibold">Location</th>
              <th className="p-4 font-semibold">Status</th>
              <th className="p-4 font-semibold">Next Maintenance</th>
              <th className="p-4 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="text-sm text-gray-700">
            {filteredAssets.map((asset) => (
              <tr key={asset.id} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="p-4">
                  <div className="font-semibold text-gray-800">{asset.name}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{asset.id}</div>
                </td>
                <td className="p-4">{asset.asset_type}</td>
                <td className="p-4 flex items-center gap-2 mt-2">
                  <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" /></svg>
                  {asset.location?.name || 'Unassigned'}
                </td>
                <td className="p-4">{getStatusBadge(asset.status)}</td>
                <td className="p-4">{asset.next_maintenance_date}</td>
                
                {/* --- EXACT ICONS --- */}
                <td className="p-4">
                  <div className="flex items-center gap-4">
                    
                    <button className="text-gray-500 hover:text-gray-900 transition-colors" title="Add Details">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="12" y1="5" x2="12" y2="19"></line>
                        <line x1="5" y1="12" x2="19" y2="12"></line>
                      </svg>
                    </button>

                    <button onClick={() => handleEditClick(asset)} className="text-gray-500 hover:text-blue-600 transition-colors" title="Edit Asset">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="4" y1="21" x2="4" y2="14"></line>
                        <line x1="4" y1="10" x2="4" y2="3"></line>
                        <line x1="12" y1="21" x2="12" y2="12"></line>
                        <line x1="12" y1="8" x2="12" y2="3"></line>
                        <line x1="20" y1="21" x2="20" y2="16"></line>
                        <line x1="20" y1="12" x2="20" y2="3"></line>
                        <line x1="1" y1="14" x2="7" y2="14"></line>
                        <line x1="9" y1="8" x2="15" y2="8"></line>
                        <line x1="17" y1="16" x2="23" y2="16"></line>
                      </svg>
                    </button>

                    <button onClick={() => initiateDelete(asset)} className="text-[#ff6b6b] hover:text-red-700 transition-colors" title="Delete Asset">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        <line x1="10" y1="11" x2="10" y2="17"></line>
                        <line x1="14" y1="11" x2="14" y2="17"></line>
                      </svg>
                    </button>

                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* =========================================
          1. ADD / EDIT ASSET MODAL (STYLED EXACTLY LIKE IMAGE)
          ========================================= */}
      {isFormModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-40">
          <div className="bg-white p-7 rounded-xl w-[420px] shadow-2xl">
            <h2 className="text-[22px] font-bold mb-6 text-[#1e293b]">
              {editingId ? 'Edit Asset' : 'Add New Asset'}
            </h2>
            
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <div>
                <label className="block text-[13px] font-semibold text-[#334155] mb-1.5">Asset Name</label>
                <input required type="text" name="name" value={formData.name} onChange={handleInputChange} className="w-full border border-gray-300 p-2.5 rounded-md focus:ring-1 focus:ring-blue-600 outline-none text-sm" />
              </div>
              
              <div>
                <label className="block text-[13px] font-semibold text-[#334155] mb-1.5">Type (e.g., CNC Machine)</label>
                <input required type="text" name="asset_type" value={formData.asset_type} onChange={handleInputChange} className="w-full border border-gray-300 p-2.5 rounded-md focus:ring-1 focus:ring-blue-600 outline-none text-sm" />
              </div>

              <div>
  <label className="block text-[13px] font-semibold text-[#334155] mb-1.5">
    Location
  </label>
  {locations.length > 0 ? (
    <select
      name="location_id"
      value={formData.location_id}
      onChange={handleInputChange}
      className="w-full border border-gray-300 p-2.5 rounded-md bg-white focus:ring-1 focus:ring-blue-600 outline-none text-sm"
    >
      <option value="">Select a location</option>
      {locations.map(loc => (
        <option key={loc.id} value={loc.id}>
          {loc.name}
        </option>
      ))}
    </select>
  ) : (
    <p className="text-xs text-orange-500 border border-orange-200 bg-orange-50 rounded-md p-2.5">
      No locations found. Please add locations first in Master Settings → Locations.
    </p>
  )}
</div>

              <div>
                <label className="block text-[13px] font-semibold text-[#334155] mb-1.5">Status</label>
                <select name="status" value={formData.status} onChange={handleInputChange} className="w-full border border-gray-300 p-2.5 rounded-md bg-white focus:ring-1 focus:ring-blue-600 outline-none text-sm appearance-none">
                  <option value="Active">Active</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Faulty">Faulty</option>
                </select>
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#334155] mb-1.5">Next Maintenance Date</label>
                <input type="date" name="next_maintenance_date" value={formData.next_maintenance_date} onChange={handleInputChange} className="w-full border border-gray-300 p-2.5 rounded-md focus:ring-1 focus:ring-blue-600 outline-none text-sm text-gray-600" />
              </div>

              <div className="flex justify-end items-center gap-4 mt-4">
                <button type="button" onClick={() => setIsFormModalOpen(false)} className="text-gray-500 hover:text-gray-800 font-medium text-sm transition-colors">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2.5 bg-[#2563eb] text-white font-medium text-sm rounded-md hover:bg-blue-700 transition-colors">
                  {editingId ? 'Update Asset' : 'Save Asset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================
          2. DELETE CONFIRMATION DIALOG
          ========================================= */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl w-80 shadow-2xl text-center">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Delete Asset</h3>
            <p className="text-sm text-gray-500 mb-6">
              Are you sure you want to delete <span className="font-semibold text-gray-800">"{assetToDelete?.name}"</span>?
            </p>
            <div className="flex gap-3 w-full">
              <button onClick={() => setIsDeleteModalOpen(false)} className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium text-sm">
                Cancel
              </button>
              <button onClick={confirmDelete} className="flex-1 px-4 py-2 bg-[#ff6b6b] text-white rounded-lg hover:bg-red-600 transition-colors font-medium text-sm">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================
          3. TOAST NOTIFICATION
          ========================================= */}
      {toast.visible && (
        <div className={`fixed bottom-6 right-6 px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 transform transition-all duration-300 z-50 
          ${toast.type === 'success' ? 'bg-green-50 border-l-4 border-green-500 text-green-800' : 'bg-red-50 border-l-4 border-red-500 text-red-800'}`}
        >
          {toast.type === 'success' ? (
            <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
          ) : (
            <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          )}
          <span className="text-sm font-medium">{toast.message}</span>
        </div>
      )}

    </div>
  );
}