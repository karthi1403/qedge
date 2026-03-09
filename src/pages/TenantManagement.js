import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { tenantApi } from "../api/services";
import toast, { Toaster } from "react-hot-toast";

export default function TenantManagement() {
  const { selectTenant, logout } = useAuth();
  const navigate = useNavigate();

  const [tenants, setTenants] = useState([]);
  const [name, setName] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchTenants = useCallback(async () => {
    try {
      const response = await tenantApi.getAll();
      setTenants(response.data.data);
    } catch {
      toast.error("Failed to load tenants");
    }
  }, []);

  useEffect(() => {
    fetchTenants();
  }, [fetchTenants]);

  const handleSelectTenant = (tenantId) => {
    selectTenant(tenantId);
    navigate("/dashboard");
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const response = await tenantApi.create({ name });
      setTenants([...tenants, response.data.data]);
      setName("");
      setIsModalOpen(false);
      toast.success("Tenant created successfully");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create tenant");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this tenant and all its data?")) return;
    try {
      await tenantApi.delete(id);
      setTenants(tenants.filter((t) => t.id !== id));
      toast.success("Tenant deleted");
    } catch {
      toast.error("Delete failed");
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="p-8 bg-[#f8fafc] min-h-screen font-sans">
      <Toaster position="top-right" />

      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Tenant Management</h1>
        <div className="flex gap-3">
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-[#1048b3] text-white px-4 py-2 rounded-md hover:bg-blue-800 text-sm"
          >
            + Add Tenant
          </button>
          <button
            onClick={handleLogout}
            className="bg-gray-200 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-300 text-sm"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-[#f1f5f9] text-gray-600 text-sm">
            <tr>
              <th className="p-4">Tenant Name</th>
              <th className="p-4">Created At</th>
              <th className="p-4">Status</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {tenants.map((tenant) => (
              <tr key={tenant.id} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="p-4 font-semibold">{tenant.name}</td>
                <td className="p-4">{tenant.created_at}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded-full text-xs ${tenant.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                    {tenant.is_active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="p-4 flex gap-3">
                  <button
                    onClick={() => handleSelectTenant(tenant.id)}
                    className="text-blue-500 hover:text-blue-700 text-sm font-medium"
                  >
                    Select
                  </button>
                  <button
                    onClick={() => handleDelete(tenant.id)}
                    className="text-red-500 hover:text-red-700 text-sm font-medium"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {tenants.length === 0 && (
              <tr>
                <td colSpan={4} className="p-8 text-center text-gray-400">
                  No tenants yet. Create your first one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl w-96 shadow-xl">
            <h2 className="text-lg font-bold mb-4">Create Tenant</h2>
            <form onSubmit={handleCreate}>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-gray-200 p-2.5 rounded-md mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Tenant Name"
              />
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#2563eb] text-white px-4 py-2 rounded-md hover:bg-blue-700"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}