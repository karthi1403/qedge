import api from "./axiosInstance";

// ── Auth ───────────────────────────────────────────────────────────────────────
export const authApi = {
  login:     (credentials) => api.post("/auth/login",      credentials),
  register:  (data)        => api.post("/auth/register",   data),
  sendOtp:   (data)        => api.post("/auth/send-otp",   data),   // ← new
  verifyOtp: (data)        => api.post("/auth/verify-otp", data),   // ← new
  logout:    ()            => api.post("/auth/logout"),
  refresh:   ()            => api.post("/auth/refresh"),
};

// ── Tenants ────────────────────────────────────────────────────────────────────
export const tenantApi = {
  getAll: (page = 1) => api.get(`/tenants?page=${page}`),
  create: (data) => api.post("/tenants", data),
  delete: (id) => api.delete(`/tenants/${id}`),
};

// ── Users ──────────────────────────────────────────────────────────────────────
export const userApi = {
  getAll: ({ tenantId, page = 1 } = {}) => {
    const params = new URLSearchParams({ page });
    if (tenantId) params.append("tenant_id", tenantId);
    return api.get(`/users?${params}`);
  },
  create: (data) => api.post("/users", data),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
};

// ── Locations ──────────────────────────────────────────────────────────────────
export const locationApi = {
  getAll: (tenantId) => {
    const params = tenantId ? `?tenant_id=${tenantId}` : "";
    return api.get(`/locations${params}`);
  },
  create: (data) => api.post("/locations", data),
  update: (id, data) => api.put(`/locations/${id}`, data),
  delete: (id) => api.delete(`/locations/${id}`),
};

// ── Assets ─────────────────────────────────────────────────────────────────────
export const assetApi = {
  getAll: ({ tenantId, page = 1 } = {}) => {
    const params = new URLSearchParams({ page });
    if (tenantId) params.append("tenant_id", tenantId);
    return api.get(`/assets?${params}`);
  },
  create: (data) => api.post("/assets", data),
  update: (id, data) => api.put(`/assets/${id}`, data),
  delete: (id) => api.delete(`/assets/${id}`),
};

// ── Organizations ──────────────────────────────────────────────────────────────
export const organizationApi = {
  getAll: (tenantId) => {
    const params = tenantId ? `?tenant_id=${tenantId}` : "";
    return api.get(`/organizations${params}`);
  },
  create: (data) => api.post("/organizations", data),
  update: (id, data) => api.put(`/organizations/${id}`, data),
  delete: (id) => api.delete(`/organizations/${id}`),
};


export const iotControllerApi = {

  getAll: (tenantId) =>
    api.get("/iot-controllers/", {
      headers: { "X-Tenant-Id": tenantId },
    }),

  // GET /iot-controllers/<id>
  getOne: (id, tenantId) =>
    api.get(`/iot-controllers/${id}`, {
      headers: { "X-Tenant-Id": tenantId },
    }),

  // POST /iot-controllers/
  create: (data, tenantId) =>
    api.post("/iot-controllers/", data, {
      headers: { "X-Tenant-Id": tenantId },
    }),

  // PUT /iot-controllers/<id>
  
  update: (id, data, tenantId) =>
    api.put(`/iot-controllers/${id}`, data, {
      headers: { "X-Tenant-Id": tenantId },
    }),

  // PATCH /iot-controllers/<id>/location
  assignLocation: (id, locationId, tenantId) =>
    api.patch(
      `/iot-controllers/${id}/location`,
      { location_id: locationId },
      { headers: { "X-Tenant-Id": tenantId } }
    ),
   
assignAsset: (controllerId, assetId, tenantId) =>
  api.patch(
    `/iot-controllers/${controllerId}/asset`,  
    { asset_id: assetId },                     
    { params: { tenant_id: tenantId } }        
  ),
 

  // DELETE /iot-controllers/<id>
  delete: (id, tenantId) =>
    api.delete(`/iot-controllers/${id}`, {
      headers: { "X-Tenant-Id": tenantId },
    }),
};

export const sensorDataApi = {

  // GET /sensor-data/latest
  
  getLatest: (tenantId) =>
    api.get("/sensor-data/latest", {
      headers: { "X-Tenant-Id": tenantId },
    }),

  // GET /sensor-data/<id>/recent?limit=60
  
  getRecent: (controllerId, limit = 60, tenantId) =>
    api.get(`/sensor-data/${controllerId}/recent`, {
      params:  { limit },
      headers: { "X-Tenant-Id": tenantId },
    }),

  // GET /sensor-data/<id>/history?hours=1
  
  getHistory: (controllerId, hours = 1, tenantId) =>
    api.get(`/sensor-data/${controllerId}/history`, {
      params:  { hours },
      headers: { "X-Tenant-Id": tenantId },
    }),
};
