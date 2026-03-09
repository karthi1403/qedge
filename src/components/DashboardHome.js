import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSensorData } from "../context/SensorDataContext";
import { assetApi, iotControllerApi } from "../api/services";

// ── Sub-stat row inside a card ────────────────────────────────────────────────
const SubStat = ({ label, value, dotColor }) => (
  <div className="flex items-center justify-between">
    <div className="flex items-center gap-1.5">
      <span className={`w-2 h-2 rounded-full ${dotColor}`} />
      <span className="text-xs text-gray-500">{label}</span>
    </div>
    <span className="text-xs font-bold text-gray-700">{value}</span>
  </div>
);

// ── Stat card ─────────────────────────────────────────────────────────────────
const StatCard = ({ title, total, isLoading, icon, accentColor, subStats, linkTo }) => (
  <Link to={linkTo} className="group block">
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5
                    hover:shadow-md hover:border-gray-300 transition-all duration-200">
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">{title}</p>
          {isLoading ? (
            <div className="h-9 w-16 bg-gray-100 rounded-lg animate-pulse" />
          ) : (
            <p className={`text-4xl font-black tracking-tight ${accentColor}`}>{total}</p>
          )}
        </div>
        <div className={`p-2.5 rounded-lg bg-gray-50 group-hover:bg-gray-100 transition-colors ${accentColor}`}>
          {icon}
        </div>
      </div>

      <div className="space-y-1.5 pt-3 border-t border-gray-100">
        {isLoading
          ? [1, 2, 3].map((n) => <div key={n} className="h-4 bg-gray-50 rounded animate-pulse" />)
          : subStats.map((s) => (
              <SubStat key={s.label} label={s.label} value={s.value} dotColor={s.dotColor} />
            ))}
      </div>

      {/* <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-gray-400
                      group-hover:text-blue-700 transition-colors">
        View all
        <svg className="w-3 h-3 group-hover:translate-x-0.5 transition-transform"
          fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
        </svg>
      </div> */}
    </div>
  </Link>
);

// ── Main ──────────────────────────────────────────────────────────────────────
const DashboardHome = () => {
  const { user, activeTenant } = useAuth();
  const resolvedTenant = activeTenant || user?.tenant_id;
  const { liveData } = useSensorData();

  const [assets,      setAssets]      = useState([]);
  const [controllers, setControllers] = useState([]);
  const [isLoading,   setIsLoading]   = useState(true);

  useEffect(() => {
    if (!resolvedTenant) return;

    const load = async () => {
      setIsLoading(true);
      try {
        const [assetRes, ctrlRes] = await Promise.all([
          assetApi.getAll({ tenantId: resolvedTenant }),
          iotControllerApi.getAll(resolvedTenant),
        ]);

        const assetData = assetRes.data?.data || assetRes.data || [];
        const ctrlData  = ctrlRes.data?.data  || ctrlRes.data  || [];

        setAssets(Array.isArray(assetData) ? assetData : []);
        setControllers(Array.isArray(ctrlData) ? ctrlData : []);
      } catch (err) {
        console.error("[Dashboard] Failed to load summary data", err);
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, [resolvedTenant]);

  // ── Asset stats ─────────────────────────────────────────────────────────────
  const assetStats = useMemo(() => {
    const list = Array.isArray(assets) ? assets : [];
    const active      = list.filter((a) => a.status === "active").length;
    const inactive    = list.filter((a) => a.status !== "active").length;
    const maintenance = list.filter((a) => {
      if (!a.next_maintenance_date) return false;
      return new Date(a.next_maintenance_date) <= new Date();
    }).length;
    return { total: list.length, active, inactive, maintenance };
  }, [assets]);

  // ── Controller stats — merges DB status with real-time Socket.IO liveData ───
  const ctrlStats = useMemo(() => {
    const list = Array.isArray(controllers) ? controllers : [];
    const getStatus = (c) => liveData[c.serial_number]?.status || c.status || "offline";
    const online  = list.filter((c) => getStatus(c) === "online").length;
    const warning = list.filter((c) => getStatus(c) === "warning").length;
    const offline = list.filter((c) => getStatus(c) === "offline").length;
    return { total: list.length, online, warning, offline };
  }, [controllers, liveData]);

  const hour        = new Date().getHours();
  const greeting    = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const displayName = user?.full_name || user?.org_name || "there";

  return (
    <div className="p-8 min-h-screen bg-gray-50 font-sans">

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="mb-8">
        <p className="text-sm text-gray-400 mb-0.5">{greeting},</p>
        <h1 className="text-2xl font-black text-gray-800 tracking-tight">{displayName}</h1>
        <p className="text-sm text-gray-500 mt-1">
          Here's a live overview of your industrial IoT platform.
        </p>
      </div>

      {/* ── 2-card stat row ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">

        {/* Assets */}
        <StatCard
          title="Total Assets"
          total={assetStats.total}
          isLoading={isLoading}
          
          accentColor="text-blue-900"
          icon={
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18"/>
            </svg>
          }
          subStats={[
            { label: "Active",          value: assetStats.active,      dotColor: "bg-green-400" },
            { label: "Inactive",        value: assetStats.inactive,    dotColor: "bg-gray-300"  },
            { label: "Due maintenance", value: assetStats.maintenance, dotColor: "bg-amber-400" },
          ]}
        />

        {/* IoT Controllers */}
        <StatCard
          title="IoT Controllers"
          total={ctrlStats.total}
          isLoading={isLoading}
          
          accentColor="text-indigo-800"
          icon={
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.143 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0"/>
            </svg>
          }
          subStats={[
            { label: "Online",  value: ctrlStats.online,  dotColor: "bg-green-400"  },
            { label: "Warning", value: ctrlStats.warning, dotColor: "bg-orange-400" },
            { label: "Offline", value: ctrlStats.offline, dotColor: "bg-gray-300"   },
          ]}
        />
      </div>

      {/* ── Controller status table ──────────────────────────────────────────── */}
      {!isLoading && controllers.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest">
              Controller Status
            </h2>
            
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  {["Controller", "Type", "Asset", "Last Seen", "Status"].map((h) => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {controllers.slice(0, 6).map((ctrl) => {
                  const status = liveData[ctrl.serial_number]?.status || ctrl.status || "offline";
                  const statusCfg = {
                    online:  { dot: "bg-green-400",  badge: "text-green-700 bg-green-50 border-green-200"   },
                    warning: { dot: "bg-orange-400", badge: "text-orange-700 bg-orange-50 border-orange-200" },
                    offline: { dot: "bg-gray-300",   badge: "text-gray-500 bg-gray-50 border-gray-200"      },
                  }[status] || { dot: "bg-gray-300", badge: "text-gray-500 bg-gray-50 border-gray-200" };

                  const typeLabel = {
                    gateway:       "Gateway",
                    sensor_hub:    "Sensor Hub",
                    plc_interface: "PLC",
                  }[ctrl.controller_type] || ctrl.controller_type;

                  return (
                    <tr key={ctrl.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-gray-800 text-sm">{ctrl.name}</p>
                        <p className="text-[11px] text-gray-400 font-mono">{ctrl.serial_number}</p>
                      </td>
                      <td className="px-5 py-3 text-xs text-gray-500">{typeLabel}</td>
                      <td className="px-5 py-3 text-xs text-gray-500">
                        {ctrl.asset_name
                          ? <span className="px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-100 rounded-md">{ctrl.asset_name}</span>
                          : <span className="text-gray-300">—</span>}
                      </td>
                      <td className="px-5 py-3 text-xs text-gray-400 font-mono">
                        {ctrl.last_seen_at
                          ? new Date(ctrl.last_seen_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
                          : "—"}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-full ${statusCfg.dot}`} />
                          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border capitalize ${statusCfg.badge}`}>
                            {status}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Empty state ──────────────────────────────────────────────────────── */}
      {!isLoading && controllers.length === 0 && assets.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-gray-400">
          <svg className="w-12 h-12 mb-3 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/>
          </svg>
          <p className="font-semibold text-base">Nothing here yet</p>
          <p className="text-sm mt-1">Start by adding assets and registering IoT controllers.</p>
          <div className="flex gap-3 mt-5">
            <Link to="/assets"
              className="px-4 py-2 bg-blue-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 transition-colors">
              Add Asset
            </Link>
            <Link to="/controllers"
              className="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-semibold rounded-lg hover:bg-gray-50 transition-colors">
              Add Controller
            </Link>
          </div>
        </div>
      )}

    </div>
  );
};

export default DashboardHome;