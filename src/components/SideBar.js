import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { icon, icon1 } from '../assets/Icon/Svg';

const SideBar = () => {
  const location = useLocation();
  
  // 1. STATE MANAGEMENT
  const [isMasterSettingsOpen, setIsMasterSettingsOpen] = useState(false);
  const [isModbusConfigOpen, setIsModbusConfigOpen] = useState(false);
  const [isDataMonitoringOpen, setIsDataMonitoringOpen] = useState(false);

  // 2. HELPER FUNCTIONS
  // Exact match for standard links
  const isActive = (path) => location.pathname === path;
  
  
  // Partial match helper: useful for keeping parent dropdowns highlighted 
  // when a child route is currently active.
  const isChildActive = (basePath) => location.pathname.startsWith(basePath);

  // 3. CSS CONSTANTS
  // Centralizing these keeps your styling consistent and makes future theme changes a breeze.
  const baseItemClass = "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors group font-medium cursor-pointer select-none";
  const activeItemClass = "bg-blue-900 text-white shadow-sm";
  const inactiveItemClass = "text-gray-700 hover:bg-blue-50 hover:text-blue-700";
  const childInactiveClass = "text-gray-600 hover:text-blue-700 hover:bg-blue-50";

  // 4. LIFECYCLE EFFECTS
  // Auto-expand dropdowns on initial load or URL change if we navigate directly to a child page.
  useEffect(() => {
    // Master Settings children
    if (['/users', '/organization', '/locations'].includes(location.pathname)) {
        setIsMasterSettingsOpen(true);
    }
    // Modbus Config children
    if (location.pathname.startsWith('/modbus-config')) {
        setIsModbusConfigOpen(true);
    }
    if (['/data-monitoring', '/modbus-data-monitoring'].includes(location.pathname)) {
      setIsDataMonitoringOpen(true);
    }
  }, [location.pathname]);

  return (
    <aside className="w-64 bg-white h-screen border-r border-gray-200 flex flex-col sticky top-0 overflow-y-auto font-sans text-sm">
      
      {/* --- LOGO / HEADER --- */}
      <div className="h-16 flex items-center px-6 border-b border-gray-100 mb-4">
          <span className="text-lg font-bold text-gray-800">QEDGE</span>
      </div>

      {/* --- NAVIGATION MENU --- */}
      <div className="flex flex-col gap-1 px-3 pb-6">
        
        {/* Dashboard */}
        <Link 
            to="/dashboard" 
            className={`${baseItemClass} ${isActive('/dashboard') ? activeItemClass : inactiveItemClass}`}
        >
            {icon}
            <span>Dashboard</span>
        </Link>

        {/* --- MASTER SETTINGS DROPDOWN --- */}
        <div>
            <div 
                onClick={() => setIsMasterSettingsOpen(!isMasterSettingsOpen)}
                className={`flex items-center justify-between px-3 py-2.5 rounded-lg transition-colors cursor-pointer select-none ${
                    ['/users', '/organization', '/locations'].includes(location.pathname) ? activeItemClass : "text-gray-700 hover:bg-gray-50"
                }`}
            >
                <div className="flex items-center gap-3">
                   {icon1}
                   <span className="font-semibold">Master Settings</span>
                </div>
                
                <svg xmlns="http://www.w3.org/2000/svg" className={`w-4 h-4 transition-transform duration-200 ${isMasterSettingsOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
            </div>

            {/* Submenu */}
            {isMasterSettingsOpen && (
                <div className="relative pl-9 mt-1 space-y-1">
                    {/* Vertical connecting line */}
                    <div className="absolute left-6 top-0 bottom-2 w-px bg-gray-200"></div>

                    <Link to="/organization" className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${isActive('/organization') ? activeItemClass : childInactiveClass}`}>
                        {icon}
                        <span className="font-medium">Organization</span>
                    </Link>

                    <Link to="/locations" className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${isActive('/locations') ? activeItemClass : childInactiveClass}`}>
                        {icon}
                        <span className="font-medium">Locations</span>
                    </Link>

                    <Link to="/users" className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${isActive('/users') ? activeItemClass : childInactiveClass}`}>
                        {icon}
                        <span className="font-medium">Users</span>
                    </Link>
                </div>
            )}
        </div>

       
        <Link to="/assets" className={`${baseItemClass} ${isActive('/assets') ? activeItemClass : inactiveItemClass}`}>
            {icon}
            <span className="font-medium">Asset Management</span>
        </Link>

        {/* IoT Controllers */}
        <Link to="/controllers" className={`${baseItemClass} ${isActive('/controllers') ? activeItemClass : inactiveItemClass}`}>
          {icon} <span className="font-medium">IoT Controllers</span>
        </Link>

        {/* Asset-IoT Mapping */}
        <Link to="/assest-iot-mapping" className={`${baseItemClass} ${isActive('/assest-iot-mapping') ? activeItemClass : inactiveItemClass}`}>
          {icon} <span className="font-medium">Asset-IoT Mapping</span>
        </Link>

        {/* --- MODBUS CONFIG DROPDOWN (NEW) --- */}
        <div>
            {/* Parent Button */}
            <div 
                onClick={() => setIsModbusConfigOpen(!isModbusConfigOpen)}
                className={`flex items-center justify-between ${baseItemClass} ${
                    isChildActive('/modbus-config') ? activeItemClass : inactiveItemClass
                }`}
            >
                <div className="flex items-center gap-3">
                   {icon}
                   <span className="font-medium">Modbus Config</span>
                </div>
                {/* Arrow Icon */}
                <svg xmlns="http://www.w3.org/2000/svg" className={`w-4 h-4 transition-transform duration-200 ${isModbusConfigOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
            </div>

            {/* Submenu */}
            {isModbusConfigOpen && (
                <div className="relative pl-9 mt-1 space-y-1">
                    {/* Vertical connecting line */}
                    <div className="absolute left-6 top-0 bottom-2 w-px bg-gray-200"></div>

                    <Link 
                        to="/modbus-config/plc-connection" 
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                            isActive('/modbus-config/plc-connection') ? activeItemClass : childInactiveClass
                        }`}
                    >
                        {icon}
                        <span className="font-medium">PLC Connection</span>
                    </Link>

                    <Link 
                        to="/modbus-config/register-maps" 
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                            isActive('/modbus-config/register-maps') ? activeItemClass : childInactiveClass
                        }`}
                    >
                        {icon}
                        <span className="font-medium">Register Maps</span>
                    </Link>
                </div>
            )}
        </div>

        {/* Standard Links Continued */}
         <div>
          <div
            onClick={() => setIsDataMonitoringOpen(!isDataMonitoringOpen)}
            className={`flex items-center justify-between ${baseItemClass} ${
              isChildActive('/data-monitoring') || isChildActive('/modbus-data-monitoring')
                ? activeItemClass
                : inactiveItemClass
            }`}
          >
            <div className="flex items-center gap-3">
              {icon}
              <span className="font-medium">Data Monitoring</span>
            </div>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className={`w-4 h-4 transition-transform duration-200 ${isDataMonitoringOpen ? 'rotate-180' : ''}`}
              fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </div>

          {isDataMonitoringOpen && (
            <div className="relative pl-9 mt-1 space-y-1">
              <div className="absolute left-6 top-0 bottom-2 w-px bg-gray-200" />
              <Link
                to="/data-monitoring"
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${isActive('/data-monitoring') ? activeItemClass : childInactiveClass}`}
              >
                {icon} <span className="font-medium">Asset-IoT Data Monitoring</span>
              </Link>
              <Link
                to="/modbus-data-monitoring"
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${isActive('/modbus-data-monitoring') ? activeItemClass : childInactiveClass}`}
              >
                {icon} <span className="font-medium">Modbus Data Monitoring</span>
              </Link>
            </div>
          )}
        </div>

        <Link to="/alert-setting" className={`${baseItemClass} ${isActive('/alert-setting') ? activeItemClass : inactiveItemClass}`}>
            {icon}
            <span className="font-medium">Alert Settings</span>
        </Link>

        <Link to="/maintenance" className={`${baseItemClass} ${isActive('/maintenance') ? activeItemClass : inactiveItemClass}`}>
            {icon}
            <span className="font-medium">Maintenance</span>
        </Link>

        <Link to="/service-tickets" className={`${baseItemClass} ${isActive('/service-tickets') ? activeItemClass : inactiveItemClass}`}>
            {icon}
            <span className="font-medium">Service Tickets</span>
        </Link>

        <Link to="/work-orders" className={`${baseItemClass} ${isActive('/work-orders') ? activeItemClass : inactiveItemClass}`}>
            {icon}
            <span className="font-medium">Work Orders</span>
        </Link>

        <Link to="/reports" className={`${baseItemClass} ${isActive('/reports') ? activeItemClass : inactiveItemClass}`}>
            {icon}
            <span className="font-medium">Reports</span>
        </Link>
        
      </div>
    </aside>
  );
};

export default SideBar;