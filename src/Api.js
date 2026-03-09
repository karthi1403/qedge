import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000",
  withCredentials: true
});

api.interceptors.request.use((config) => {
  const user = JSON.parse(localStorage.getItem("user"));
  const activeTenant = localStorage.getItem("activeTenant");

  if (user) {
    config.headers["X-User-Id"] = user.id;
  }

  if (activeTenant) {
    config.headers["X-Tenant-Id"] = activeTenant;
  }

  return config;
});

export default api;