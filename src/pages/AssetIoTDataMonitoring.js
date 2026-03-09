import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import toast, { Toaster } from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { useSensorData } from "../context/SensorDataContext";
import { iotControllerApi, sensorDataApi } from "../api/services";

// ── All possible sensor channels (master list) ────────────────────────────────
const ALL_CHANNELS = [
  { key: "temperature", color: "#22c55e", label: "Temp",     unit: "°C"    },
  { key: "vibration",   color: "#3b82f6", label: "Vib",      unit: "mm/s"  },
  { key: "current",     color: "#f97316", label: "Current",  unit: "A"     },
  { key: "pressure",    color: "#8b5cf6", label: "Pressure", unit: "bar"   },
  { key: "humidity",    color: "#06b6d4", label: "Humidity", unit: "%"     },
  { key: "rpm",         color: "#ec4899", label: "RPM",      unit: "rpm"   },
];

// Given a controller's sensor_types array, return only the matching channel configs.
// e.g. ["Temperature", "Vibration"] → [{key:"temperature",...}, {key:"vibration",...}]
const getConfiguredChannels = (sensorTypes = []) => {
  if (!sensorTypes?.length) return ALL_CHANNELS; // fallback: show all if none configured
  const keys = sensorTypes.map((s) => s.toLowerCase());
  return ALL_CHANNELS.filter((ch) => keys.includes(ch.key));
};

const MAX_LIVE_POINTS = 60;

// ── Custom dark tooltip ───────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const rows = payload.filter((p) => p.value !== null && p.value !== undefined);
  return (
    <div className="bg-gray-900 text-white rounded-lg px-3 py-2.5 shadow-2xl min-w-[170px]">
      <p className="text-xs font-semibold mb-1.5 text-gray-300">{label}</p>
      {rows.map((p) => (
        <div key={p.dataKey} className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
            <span className="text-[11px] text-gray-300">{p.name}</span>
          </div>
          <span className="text-[11px] font-mono font-bold text-white">{p.value}</span>
        </div>
      ))}
    </div>
  );
};

const StatusBadge = ({ status }) => {
  const cfg = {
    online:  "bg-green-50 text-green-600 border border-green-200",
    warning: "bg-orange-50 text-orange-600 border border-orange-200",
    offline: "bg-gray-100 text-gray-400 border border-gray-200",
  }[status] || "bg-gray-100 text-gray-400 border border-gray-200";
  return (
    <span className={`px-2 py-0.5 text-[11px] font-semibold rounded-full capitalize ${cfg}`}>
      {status}
    </span>
  );
};

// ── Single chart card ─────────────────────────────────────────────────────────
const ControllerChart = ({ controller, onClose, resolvedTenant }) => {
  const { liveData, chartData } = useSensorData();

  const [mode,         setMode]         = useState("live");
  const [historyHours, setHistoryHours] = useState(1);
  const [historyData,  setHistoryData]  = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  const sn          = controller.serial_number;
  const liveReading = liveData[sn];
  const status      = liveReading?.status || controller.status || "offline";

  // ── Only show the sensors the user configured for this controller ──────────
  const configuredChannels = useMemo(
    () => getConfiguredChannels(controller.sensor_types),
    [controller.sensor_types]
  );

  const displayData = mode === "live" ? (chartData[sn] || []) : historyData;

  // ── Load history ───────────────────────────────────────────────────────────
  const loadHistory = useCallback(async () => {
    setIsLoadingHistory(true);
    try {
      const res = await sensorDataApi.getHistory(controller.id, historyHours, resolvedTenant);
      // Format time as real local time string for each history point
      const formatted = (res.data || []).map((pt) => ({
        ...pt,
        time: pt.recorded_at
          ? new Date(pt.recorded_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
          : pt.time,
      }));
      setHistoryData(formatted);
    } catch {
      toast.error(`Failed to load history for ${controller.name}`);
    } finally {
      setIsLoadingHistory(false);
    }
  }, [controller.id, historyHours, resolvedTenant]);

  useEffect(() => {
    if (mode === "history") loadHistory();
  }, [mode, historyHours, loadHistory]);

  const hasData = displayData.length > 0;

  // Latest values for the bottom strip — only configured sensors
  const latestValues = configuredChannels.filter(
    ({ key }) => liveReading?.[key] !== null && liveReading?.[key] !== undefined
  );

  // Real current time for "last updated" display
  const lastUpdatedTime = liveReading?.recordedAt
    ? new Date(liveReading.recordedAt).toLocaleTimeString([], {
        hour: "2-digit", minute: "2-digit", second: "2-digit",
      })
    : null;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 flex flex-col gap-4">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="text-sm font-bold text-gray-800">{controller.name}</span>
          <StatusBadge status={status} />
          {/* Configured sensor type pills */}
          {configuredChannels.map(({ key, color, label }) => (
            <span key={key}
              className="px-2 py-0.5 text-[10px] font-semibold rounded-full border"
              style={{ color, borderColor: color, backgroundColor: `${color}15` }}>
              {label}
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Live / History toggle */}
          <div className="flex items-center bg-gray-100 rounded-lg p-0.5">
            {[{ id: "live", label: "⚡ Live" }, { id: "history", label: "📊 History" }].map((m) => (
              <button key={m.id} onClick={() => setMode(m.id)}
                className={`px-3 py-1 text-xs rounded-md font-medium transition-all ${
                  mode === m.id ? "bg-white text-blue-800 shadow-sm" : "text-gray-500 hover:text-gray-700"
                }`}>
                {m.label}
              </button>
            ))}
          </div>

          {mode === "history" && (
            <select value={historyHours} onChange={(e) => setHistoryHours(Number(e.target.value))}
              className="text-xs border border-gray-200 rounded-lg px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500">
              <option value={1}>Last 1h</option>
              <option value={3}>Last 3h</option>
              <option value={6}>Last 6h</option>
              <option value={12}>Last 12h</option>
              <option value={24}>Last 24h</option>
            </select>
          )}

          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 ml-1" title="Hide chart">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Chart */}
      {isLoadingHistory ? (
        <div className="flex items-center justify-center h-52 text-gray-400">
          <div className="w-6 h-6 border-2 border-gray-200 border-t-blue-500 rounded-full animate-spin mr-2" />
          <span className="text-xs">Loading history…</span>
        </div>
      ) : !hasData ? (
        <div className="flex flex-col items-center justify-center h-52 text-gray-400">
          <div className="w-8 h-8 border-2 border-gray-100 border-t-green-400 rounded-full animate-spin mb-3" />
          <p className="text-xs font-medium">Waiting for data…</p>
          <p className="text-[10px] mt-1 text-gray-300 font-mono">{sn}</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={displayData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
            <XAxis
              dataKey="time"
              tick={{ fontSize: 10, fill: "#9ca3af" }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              minTickGap={40}
            />
            <YAxis
              tick={{ fontSize: 10, fill: "#9ca3af" }}
              tickLine={false}
              axisLine={false}
              domain={["auto", "auto"]}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: "#e5e7eb", strokeWidth: 1 }} />
            {configuredChannels.length > 1 && (
              <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
            )}
            {/* Only render lines for the sensors this controller has configured */}
            {configuredChannels.map(({ key, color, label, unit }) => (
              <Line
                key={key}
                type="monotone"
                dataKey={key}
                name={`${label} (${unit})`}
                stroke={color}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0, fill: color }}
                connectNulls
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      )}

      {/* Latest values strip — only configured sensors */}
      {liveReading && latestValues.length > 0 && (
        <div className="flex items-center gap-4 pt-2 border-t border-gray-50 flex-wrap">
          {latestValues.map(({ key, color, label, unit }) => (
            <div key={key} className="text-center min-w-[52px]">
              <p className="text-[10px] text-gray-400">{label}</p>
              <p className="text-sm font-bold font-mono" style={{ color }}>
                {parseFloat((liveReading[key] ?? 0).toFixed(2))}
                <span className="text-[10px] font-normal ml-0.5 text-gray-400">{unit}</span>
              </p>
            </div>
          ))}
          {/* Real current time */}
          {lastUpdatedTime && (
            <div className="ml-auto text-[10px] text-gray-400 font-mono flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              {lastUpdatedTime}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ── Connection badge ───────────────────────────────────────────────────────────
// ── MAIN PAGE ─────────────────────────────────────────────────────────────────
const AssetIoTDataMonitoring = () => {
  const { user, activeTenant } = useAuth();
  const resolvedTenant = activeTenant || user?.tenant_id;
  const { loadHistoricalData } = useSensorData();

  const [controllers, setControllers] = useState([]);
  const [isLoading,   setIsLoading]   = useState(true);
  const [visibleIds,  setVisibleIds]  = useState([]);

  useEffect(() => {
    if (!resolvedTenant) return;
    const load = async () => {
      try {
        setIsLoading(true);
        const res  = await iotControllerApi.getAll(resolvedTenant);
        const list = res.data || [];
        setControllers(list);
        setVisibleIds(list.map((c) => c.id));
        loadHistoricalData(list);
      } catch {
        toast.error("Failed to load controllers");
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [resolvedTenant]);

  const visibleControllers = controllers.filter((c) => visibleIds.includes(c.id));
  const hiddenControllers  = controllers.filter((c) => !visibleIds.includes(c.id));

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-500">
      Loading controllers…
    </div>
  );

  return (
    <div className="bg-gray-50 min-h-screen p-8 font-sans">
      <Toaster position="top-right" />

      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Asset-IoT Data Monitoring</h1>
          <p className="text-sm text-gray-500 mt-1">Real-time sensor data — only configured channels shown per controller</p>
        </div>
      </div>

      {/* Restore hidden charts */}
      {hiddenControllers.length > 0 && (
        <div className="mb-5 flex items-center gap-2 flex-wrap">
          <span className="text-xs text-gray-500 font-medium">Hidden:</span>
          {hiddenControllers.map((c) => (
            <button key={c.id} onClick={() => setVisibleIds((prev) => [...prev, c.id])}
              className="flex items-center gap-1 px-3 py-1 text-xs bg-white border border-gray-200 rounded-full text-gray-600 hover:border-blue-400 hover:text-blue-700 transition-colors shadow-sm">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              {c.name}
            </button>
          ))}
        </div>
      )}

      {/* Empty states */}
      {controllers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <svg className="w-12 h-12 mb-3 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.143 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
          </svg>
          <p className="text-base font-medium">No IoT controllers found</p>
          <p className="text-sm mt-1">Add controllers in IoT Controllers first</p>
        </div>
      ) : visibleControllers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <p className="text-base font-medium">All charts hidden</p>
          <p className="text-sm mt-1">Use the buttons above to restore charts</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {visibleControllers.map((ctrl) => (
            <ControllerChart
              key={ctrl.id}
              controller={ctrl}
              onClose={() => setVisibleIds((prev) => prev.filter((v) => v !== ctrl.id))}
              resolvedTenant={resolvedTenant}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default AssetIoTDataMonitoring;