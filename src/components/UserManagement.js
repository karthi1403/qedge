import React, { useState, useEffect } from 'react';
import { useAuth } from "../context/AuthContext";
import { userApi } from "../api/services";

const iconGuard = (
  <svg width="13" height="13" viewBox="0 0 13 13" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path fillRule="evenodd" clipRule="evenodd" d="M6.33279 0.848506C6.43909 0.800498 6.5609 0.800498 6.6672 0.848506C8.68698 1.76067 9.59366 2.0521 11.8301 2.45328C12.0143 2.48631 12.1521 2.64084 12.1638 2.82756C12.5932 9.63258 7.07067 11.9894 6.65176 12.1581C6.55438 12.1973 6.44561 12.1973 6.34823 12.1581C5.92932 11.9894 0.406799 9.63258 0.836154 2.82756C0.847935 2.64084 0.985716 2.48631 1.16987 2.45328C3.40633 2.0521 4.31301 1.76067 6.33279 0.848506ZM1.63157 3.19497C1.44002 8.73758 5.59461 10.9283 6.5 11.3389C7.40538 10.9283 11.56 8.73758 11.3684 3.19497C9.34737 2.81978 8.36981 2.50203 6.5 1.66422C4.63018 2.50203 3.65262 2.81978 1.63157 3.19497Z" fill="#B45329"/>
  </svg>
);

const UserManagement = () => {
  
  //  DATA & UI STATE

  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals & Tracking
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [userToDelete, setUserToDelete] = useState(null);
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' });

  const initialFormState = { name: '', email: '', role: 'Viewer' };
  const [formData, setFormData] = useState(initialFormState);

  const { activeTenant, user } = useAuth();
  const resolvedTenant = activeTenant || user?.tenant_id;

  
  //  HELPER FUNCTIONS
  
  const showToast = (message, type = 'success') => {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast({ visible: false, message: '', type: 'success' }), 3000);
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const getLoggedUser = () => {
    const userString = localStorage.getItem("user");
    if (!userString) return null;
    return JSON.parse(userString);
  };

  
  // 3. API CALLS (Using services.js)
  
  
  // FETCH USERS (GET)
  useEffect(() => {
    fetchUsers(); 
  }, [resolvedTenant]);

  const fetchUsers = async () => {
    try {
      setIsLoading(true);

      if (!resolvedTenant) {
        setIsLoading(false);
        return;
      }

      const response = await userApi.getAll({ tenantId: resolvedTenant });
      setUsers(response.data?.data || response.data || []);

    } catch (error) {
      console.error("Fetch Users Error:", error);
      showToast("Failed to load users.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email) return;

    try {
      if (isEditing) {
        const payload = {
          full_name: formData.name,
          
          email: formData.email,
          role: formData.role.toLowerCase(),
          parent_id: user?.id,
          tenant_id: resolvedTenant
        };

        const response = await userApi.update(currentUserId, payload);
        const updatedUser = response.data?.data || response.data;
        setUsers(users.map(u => u.id === currentUserId ? updatedUser : u));
        showToast("User updated successfully!");

      } else {
        const payload = {
          full_name: formData.name,
          
          email: formData.email,
          role: formData.role.toLowerCase(),
          parent_id: user?.id
        };

        const response = await userApi.create(payload);
        const newUser = response.data?.data || response.data;
        setUsers([...users, newUser]);
        showToast("User created successfully!");
      }

      setIsModalOpen(false);

    } catch (error) {
      console.error("Save Error:", error.response?.data || error);
      showToast(error.response?.data?.message || error.response?.data?.error || "Failed to save user.", "error");
    }
  };

  // DELETE USER (DELETE)
  const handleDeleteUser = async () => {
    if (!userToDelete) return;

    try {
      // Using the service delete method
      await userApi.delete(userToDelete);
      
      setUsers(users.filter(user => user.id !== userToDelete));
      showToast("User deleted successfully!");
    } catch (error) {
      console.error("Delete Error:", error);
      showToast("Failed to delete user.", "error");
    } finally {
      setIsDeleteModalOpen(false);
      setUserToDelete(null);
    }
  };

  
  // MODAL HANDLERS & UI LOGIC
  
  const openCreateModal = () => {
    setIsEditing(false);
    setFormData(initialFormState);
    setIsModalOpen(true);
  };

  const openEditModal = (user) => {
    setIsEditing(true);
    setCurrentUserId(user.id);

    setFormData({
      name: user.org_name || user.name || '',
      email: user.email || '',
      // Capitalize first letter for the dropdown match
      role: user.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'Viewer'
    });

    setIsModalOpen(true);
  };

  const confirmDeleteUser = (id) => {
    setUserToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const filteredUsers = users.filter(user => 
    (user.org_name || user.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (user.email || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getRoleBadgeStyle = (role) => {
    const normalizedRole = (role || '').toLowerCase();
    switch (normalizedRole) {
      case 'admin': return 'bg-blue-100 text-blue-600 border border-blue-200';
      case 'operator': return 'bg-orange-100 text-orange-600 border border-orange-200';
      case 'viewer': return 'bg-slate-500 text-white border border-slate-600';
      default: return 'bg-gray-100 text-gray-600';
    }
  };

  
  // 5. RENDER
  
  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-500">Loading users...</div>;
  }

  return (
    <div className="bg-gray-50 min-h-screen p-8 font-sans relative">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">User Management</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your organizational structure and user access</p>
        </div>
        <button 
          onClick={openCreateModal}
          className="flex items-center gap-2 bg-blue-800 hover:bg-blue-900 text-white px-6 py-2.5 rounded-lg font-medium shadow-sm transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
          </svg>
          Add User
        </button>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-lg font-bold text-gray-800">Organization Users</h2>
            <p className="text-xs text-gray-500 mt-1">Click on actions to manage individual user permissions.</p>
          </div>
          <div className="relative w-full md:w-72">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M19.1573 17.5027L14.7469 13.0922C15.8087 11.6786 16.3819 9.95798 16.38 8.19C16.38 3.67406 12.7059 0 8.19 0C3.67406 0 0 3.67406 0 8.19C0 12.7059 3.67406 16.38 8.19 16.38C9.95798 16.3819 11.6786 15.8087 13.0922 14.7469L17.5027 19.1573C17.7259 19.3569 18.0171 19.4635 18.3164 19.4551C18.6158 19.4467 18.9006 19.324 19.1123 19.1123C19.324 18.9006 19.4467 18.6158 19.4551 18.3164C19.4635 18.0171 19.3569 17.7259 19.1573 17.5027ZM2.34 8.19C2.34 7.03298 2.6831 5.90194 3.3259 4.93991C3.96871 3.97789 4.88235 3.22808 5.9513 2.78531C7.02025 2.34253 8.19649 2.22668 9.33128 2.45241C10.4661 2.67813 11.5084 3.23529 12.3266 4.05343C13.1447 4.87156 13.7019 5.91393 13.9276 7.04872C14.1533 8.18351 14.0375 9.35975 13.5947 10.4287C13.1519 11.4976 12.4021 12.4113 11.4401 13.0541C10.4781 13.6969 9.34702 14.04 8.19 14.04C6.63906 14.0381 5.15217 13.4212 4.05548 12.3245C2.9588 11.2278 2.34186 9.74095 2.34 8.19Z" fill="#0F1729"/>
              </svg>
            </div>
            <input 
              type="text" 
              placeholder="Search users..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="block w-full pl-10 pr-3 py-2 border border-gray-200 rounded-lg bg-gray-50 focus:bg-white focus:ring-1 focus:ring-blue-500 focus:outline-none transition sm:text-sm" 
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-100 border-b border-gray-200">
                <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">User</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Role</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Created</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-600 uppercase tracking-wider text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredUsers.length > 0 ? filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10 rounded-full bg-blue-900 flex items-center justify-center text-white font-bold text-sm">
                        {(user.full_name || 'U').charAt(0).toUpperCase()}
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{user.full_name}</div>
                        <div className="text-xs text-gray-500">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-md ${getRoleBadgeStyle(user.role)}`}>
                      <div className="flex items-center gap-1.5 capitalize">
                        {iconGuard}
                        {user.role}
                      </div>
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-gray-500">{user.created_at || 'Recently'}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end gap-3">
                      <button onClick={() => openEditModal(user)} className="text-gray-400 hover:text-blue-600 transition-colors" title="Edit User">
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path fillRule="evenodd" clipRule="evenodd" d="M14.5597 2.77858C14.8334 2.77841 15.096 2.88707 15.2895 3.08062L16.4192 4.21031C16.6128 4.40386 16.7214 4.66643 16.7213 4.94015C16.7211 5.21387 16.6121 5.4763 16.4183 5.66962L3.63084 18.4257C3.53502 18.5213 3.42133 18.5971 3.29625 18.6487L1.425 19.4217C1.03983 19.5808 0.596754 19.4925 0.302076 19.1978C0.00739863 18.9031 -0.0809578 18.46 0.0781465 18.0749L0.851115 16.2036C0.902785 16.0785 0.97857 15.9648 1.07415 15.869L13.8302 3.08152C14.0236 2.88773 14.286 2.77875 14.5597 2.77858Z" fill="currentColor"/>
                        </svg>
                      </button>
                      <button onClick={() => confirmDeleteUser(user.id)} className="text-gray-400 hover:text-red-600 transition-colors" title="Delete User">
                        <svg width="18" height="21" viewBox="0 0 18 21" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M17.25 3H12.75V1.875C12.75 1.37772 12.5525 0.900805 12.2008 0.549175C11.8492 0.197544 11.3723 0 10.875 0H7.125C6.62772 0 6.15081 0.197544 5.79917 0.549175C5.44754 0.900805 5.25 1.37772 5.25 1.875V3H0.75C0.551088 3 0.360322 3.07902 0.21967 3.21967C0.0790178 3.36032 0 3.55109 0 3.75C0 3.94891 0.0790178 4.13968 0.21967 4.28033C0.360322 4.42098 0.551088 4.5 0.75 4.5H1.54688L2.4375 18.7931C2.50406 20.0517 3.46875 21 4.6875 21H13.3125C14.5373 21 15.4828 20.0728 15.5625 18.7969L16.4531 4.5H17.25C17.4489 4.5 17.6397 4.42098 17.7803 4.28033C17.921 4.13968 18 3.94891 18 3.75C18 3.55109 17.921 3.36032 17.7803 3.21967C17.6397 3.07902 17.4489 3 17.25 3ZM6.02672 18H6C5.80563 18.0001 5.61881 17.9248 5.4789 17.7899C5.33899 17.6549 5.25692 17.471 5.25 17.2767L4.875 6.77672C4.86791 6.57781 4.94014 6.38423 5.07578 6.23856C5.21142 6.0929 5.39937 6.00709 5.59828 6C5.79719 5.99291 5.99077 6.06514 6.13644 6.20078C6.2821 6.33642 6.36791 6.52437 6.375 6.72328L6.75 17.2233C6.75357 17.3218 6.73769 17.42 6.70326 17.5124C6.66884 17.6048 6.61654 17.6894 6.54937 17.7616C6.48219 17.8337 6.40146 17.8919 6.31178 17.9328C6.2221 17.9737 6.12523 17.9966 6.02672 18ZM9.75 17.25C9.75 17.4489 9.67098 17.6397 9.53033 17.7803C9.38968 17.921 9.19891 18 9 18C8.80109 18 8.61032 17.921 8.46967 17.7803C8.32902 17.6397 8.25 17.4489 8.25 17.25V6.75C8.25 6.55109 8.32902 6.36032 8.46967 6.21967C8.61032 6.07902 8.80109 6 9 6C9.19891 6 9.38968 6.07902 9.53033 6.21967C9.67098 6.36032 9.75 6.55109 9.75 6.75V17.25ZM11.25 3H6.75V1.875C6.74943 1.8256 6.75875 1.77658 6.77739 1.73083C6.79604 1.68507 6.82364 1.64351 6.85857 1.60858C6.89351 1.57364 6.93507 1.54604 6.98083 1.52739C7.02658 1.50875 7.0756 1.49943 7.125 1.5H10.875C10.9244 1.49943 10.9734 1.50875 11.0192 1.52739C11.0649 1.54604 11.1065 1.57364 11.1414 1.60858C11.1764 1.64351 11.204 1.68507 11.2226 1.73083C11.2413 1.77658 11.2506 1.8256 11.25 1.875V3ZM12.75 17.2767C12.7431 17.471 12.661 17.6549 12.5211 17.7899C12.3812 17.9248 12.1944 18.0001 12 18H11.9728C11.8743 17.9965 11.7775 17.9736 11.6879 17.9327C11.5983 17.8917 11.5176 17.8335 11.4505 17.7614C11.3833 17.6893 11.3311 17.6046 11.2967 17.5123C11.2623 17.42 11.2464 17.3217 11.25 17.2233L11.625 6.72328C11.6285 6.62479 11.6514 6.52795 11.6923 6.4383C11.7332 6.34865 11.7914 6.26794 11.8636 6.20078C11.9357 6.13361 12.0203 6.08132 12.1127 6.04687C12.205 6.01242 12.3032 5.99649 12.4017 6C12.5002 6.00351 12.597 6.02638 12.6867 6.06732C12.7763 6.10825 12.8571 6.16644 12.9242 6.23856C12.9914 6.31069 13.0437 6.39534 13.0781 6.48767C13.1126 6.58001 13.1285 6.67823 13.125 6.77672L12.75 17.2767Z" fill="currentColor"/>
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan="4" className="text-center py-8 text-gray-500">No users found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- ADD / EDIT MODAL --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden transform transition-all">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="text-lg font-bold text-gray-800">{isEditing ? 'Edit User' : 'Add New User'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
              </button>
            </div>
            <form onSubmit={handleSaveUser} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input type="text" name="name" value={formData.name} onChange={handleInputChange} required className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                <input type="email" name="email" value={formData.email} onChange={handleInputChange} required className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <div className="relative">
                  <select name="role" value={formData.role} onChange={handleInputChange} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none bg-white transition-all cursor-pointer">
                    <option value="Admin">Admin</option>
                    <option value="Operator">Operator</option>
                    <option value="Viewer">Viewer</option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                  </div>
                </div>
              </div>
              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-blue-800 text-white font-medium rounded-lg hover:bg-blue-900 shadow-md transition-colors">{isEditing ? 'Update User' : 'Create User'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- DELETE CONFIRMATION MODAL --- */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden transform transition-all p-6 text-center">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">Delete User?</h3>
            <p className="text-sm text-gray-500 mb-6">Are you sure you want to delete this user? This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setIsDeleteModalOpen(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors">Cancel</button>
              <button onClick={handleDeleteUser} className="flex-1 px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 shadow-md transition-colors">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* --- TOAST NOTIFICATION --- */}
      {toast.visible && (
        <div className={`fixed bottom-6 right-6 px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 transform transition-all duration-300 z-50 
          ${toast.type === 'success' ? 'bg-green-50 border-l-4 border-green-500 text-green-800' : 'bg-red-50 border-l-4 border-red-500 text-red-800'}`}
        >
          <span className="text-sm font-medium">{toast.message}</span>
        </div>
      )}
    </div>
  );
}

export default UserManagement;