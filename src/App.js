import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import './App.css';
import './index.css';

// Components
import AuthContainer from './pages/AuthContainer';
import DashBoard from './components/DashBoard'; // Updated Import
import UserManagement from './components/UserManagement';
import LocationHierarchy from './components/LocationHierarchy';
import OrganizationHierarchy from './components/OrganizationHierarchy';
import Asset from './components/AssetManagement';
// Simple Placeholder for the Main Dashboard View
const DashboardHome = () => (
  <div className="p-8">
    <h1 className="text-2xl font-bold text-gray-800">Dashboard Overview</h1>
    <p className="text-gray-500 mt-2">Welcome to your industrial IoT overview.</p>
    {/* You can add the charts/widgets component I gave you earlier here */}
  </div>
);

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          
          {/* Route 1: Login Page */}
          <Route path="/" element={<AuthContainer />} />

          {/* Route 2: Dashboard Home (Target of Login Button) */}
          <Route 
            path="/dashboard" 
            element={
              <DashBoard>
                 <DashboardHome />
              </DashBoard>
            } 
          />

          {/* Route 3: User Management */}

          <Route 
            path="/users" 
            element={
              <DashBoard>
                 <UserManagement />
              </DashBoard>
            } 
          />
{/* Route 4: Location Hierarchy */}
          <Route
            path="/locations"
              element={ <DashBoard>
                <LocationHierarchy /> 
                </DashBoard> } />

            <Route
            path="/organization"
              element={ <DashBoard>
                <OrganizationHierarchy/>
                </DashBoard> } />   


            <Route
            path="/assets"
              element={ <DashBoard>
                <Asset/>
                </DashBoard> } />    
            
        </Routes>

      </div>
    </Router>
  );
}

export default App;