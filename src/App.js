import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import "./App.css";
import { AuthProvider } from "./context/AuthContext";

// Pages & Components
import AuthContainer from "./pages/AuthContainer";
import DashBoard from "./components/DashBoard";
import DashboardHome from "./components/DashboardHome";
import UserManagement from "./components/UserManagement";
import LocationHierarchy from "./components/LocationHierarchy";
import OrganizationHierarchy from "./components/OrganizationHierarchy";
import Asset from "./components/AssetManagement";
import TenantManagement from "./pages/TenantManagement";
import ProtectedRoute from "./components/ProtectedRoute";
import IoTControllers from "./pages/IoTControllers";
import AssetIoTDataMonitoring from "./pages/AssetIoTDataMonitoring";
import { SensorDataProvider } from "./context/SensorDataContext";



function App() {
  return (
    <AuthProvider>
      <SensorDataProvider>
      <Router>
        <div className="App">
          <Routes>
            {/* Public — Login / Register */}
            <Route path="/" element={<AuthContainer />} />

            {/* Super Admin Only */}
            <Route
              path="/tenants"
              element={
                <ProtectedRoute allowedRoles={["super_admin"]}>
                  <TenantManagement />
                </ProtectedRoute>
              }
            />

            {/* Authenticated Users */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashBoard>
                    <DashboardHome />
                  </DashBoard>
                </ProtectedRoute>
              }
            />

            {/* Admin + above for user management */}
            <Route
              path="/users"
              element={
                <ProtectedRoute allowedRoles={["admin", "tenant_admin", "super_admin"]}>
                  <DashBoard>
                    <UserManagement />
                  </DashBoard>
                </ProtectedRoute>
              }
            />

            {/* Admin + above for master settings */}
            <Route
              path="/locations"
              element={
                <ProtectedRoute>
                  <DashBoard>
                    <LocationHierarchy />
                  </DashBoard>
                </ProtectedRoute>
              }
            />

            <Route
              path="/organization"
              element={
                <ProtectedRoute>
                  <DashBoard>
                    <OrganizationHierarchy />
                  </DashBoard>
                </ProtectedRoute>
              }
            />

            <Route
              path="/assets"
              element={
                <ProtectedRoute>
                  <DashBoard>
                    <Asset />
                  </DashBoard>
                </ProtectedRoute>
              }
            />
            <Route
                path="/controllers"
                element={
                  <ProtectedRoute>
                    <DashBoard><IoTControllers /></DashBoard>
                  </ProtectedRoute>
                  
                }
              />

              {/* Asset-IoT Data Monitoring */}
              <Route
                path="/data-monitoring"
                element={
                  
                  <ProtectedRoute>
                    <DashBoard><AssetIoTDataMonitoring /></DashBoard>
                  </ProtectedRoute>
                 
                }
              />

            {/* Catch-all */}
            <Route path="*" element={<AuthContainer />} />
          </Routes>
        </div>
      </Router>
      </SensorDataProvider>
    </AuthProvider>
  );
}

export default App;