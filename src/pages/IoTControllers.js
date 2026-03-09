import React, { useState, useEffect, useMemo } from "react";
import toast, { Toaster } from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { useSensorData } from "../context/SensorDataContext";
import { iotControllerApi, locationApi, assetApi } from "../api/services";

// ── Constants ─────────────────────────────────────────────────────────────────
const CONTROLLER_TYPES = [
  { value: "gateway",       label: "Gateway"       },
  { value: "sensor_hub",    label: "Sensor Hub"    },
  { value: "plc_interface", label: "PLC Interface" },
];
const SENSOR_OPTIONS = ["Vibration", "Temperature", "Current", "Pressure", "Humidity", "RPM"];

const STATUS_STYLE = {
  online:  { badge: "text-green-600 bg-green-50 border border-green-200",   dot: "bg-green-400"  },
  warning: { badge: "text-orange-600 bg-orange-50 border border-orange-200", dot: "bg-orange-400" },
  offline: { badge: "text-gray-500 bg-gray-50 border border-gray-200",      dot: "bg-gray-400"   },
};

// ── Icons ─────────────────────────────────────────────────────────────────────
const PlusIcon   = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>;
const CloseIcon  = () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>;
const SearchIcon = () => <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>;

const WifiIcon = ({ status }) => {
  const c = { online: "#22c55e", warning: "#f97316", offline: "#9ca3af" }[status] || "#9ca3af";
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <path d="M1.41 8.59L3 10.18A13.96 13.96 0 0 1 12 7c3.25 0 6.23 1.1 8.6 2.94L22.19 8.35C19.34 6.12 15.82 4.75 12 4.75S4.66 6.12 1.81 8.35L1.41 8.59z" fill={c}/>
      <path d="M5.59 12.41A8.97 8.97 0 0 1 12 10a8.97 8.97 0 0 1 6.41 2.41l1.59-1.59A11.02 11.02 0 0 0 12 8a11.02 11.02 0 0 0-7.94 3.41l1.53 1z" fill={c}/>
      <circle cx="12" cy="18" r="2" fill={c}/>
    </svg>
  );
};

const WarningIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="#f97316">
    <path d="M12 2L1 21h22L12 2zm0 3.5L21 19H3L12 5.5zM11 10v4h2v-4h-2zm0 6v2h2v-2h-2z"/>
  </svg>
);

// ── Connection badge ───────────────────────────────────────────────────────────
// ── Sensor reading row ────────────────────────────────────────────────────────
const SensorRow = ({ label, value, unit, isLive }) => (
  <div className="flex items-center justify-between py-1.5 border-b border-gray-50 last:border-0">
    <span className="text-xs text-gray-500 w-28">{label}</span>
    <div className="flex items-center gap-1.5">
      <span className={`w-2 h-2 rounded-full ${isLive && value !== null ? "bg-green-400" : "bg-orange-400"}`} />
      <span className="text-xs font-semibold text-gray-700 font-mono w-16 text-right">
        {value !== null && value !== undefined ? `${value} ${unit}` : "—"}
      </span>
    </div>
  </div>
);

// ── Controller Card ───────────────────────────────────────────────────────────
const ControllerCard = ({ controller, liveReading, onEdit, onDelete, onMap }) => {
  const status = liveReading?.status || controller.status || "offline";
  const cfg    = STATUS_STYLE[status] || STATUS_STYLE.offline;
  const isLive = !!liveReading;

  const sensorUnitMap = {
    Vibration: "mm/s", Temperature: "°C", Current: "A",
    Pressure: "bar", Humidity: "%", RPM: "rpm",
  };

  // Last seen — IST time format
  const lastSeen = controller.last_seen_at
    ? new Date(controller.last_seen_at).toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      })
    : null;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 flex flex-col gap-3 hover:shadow-md transition-shadow duration-200">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2.5">
          {status === "warning" ? <WarningIcon /> : <WifiIcon status={status} />}
          <div>
            <p className="font-semibold text-gray-800 text-sm">{controller.name}</p>
            <p className="text-[11px] text-gray-400 font-mono">{controller.serial_number}</p>
          </div>
        </div>
        <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full capitalize ${cfg.badge}`}>
          {status}
        </span>
      </div>

      {/* Metadata */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs">
        <div>
          <span className="font-semibold text-gray-700">Type: </span>
          <span className="text-gray-500">
            {CONTROLLER_TYPES.find((t) => t.value === controller.controller_type)?.label || controller.controller_type}
          </span>
        </div>
        <div>
          <span className="font-semibold text-gray-700">IP: </span>
          <span className="text-gray-500">{controller.ip_address || "—"}</span>
        </div>
        <div>
          <span className="font-semibold text-gray-700">Firmware: </span>
          <span className="text-gray-500">{controller.firmware_version || "—"}</span>
        </div>
        <div>
          <span className="font-semibold text-gray-700">Channels: </span>
          <span className="text-gray-500">{controller.sensor_types?.length || 0}</span>
        </div>
      </div>

      {/* Asset badge only */}
      <div className="flex flex-wrap gap-2">
        {controller.asset_name && (
          <div className="flex items-center gap-1.5 text-[11px] text-purple-700 bg-purple-50 border border-purple-100 rounded-md px-2 py-1">
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/><path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd"/>
            </svg>
            {controller.asset_name}
          </div>
        )}
      </div>

      {/* Live sensor readings */}
      <div className="mt-1 flex-1">
        {controller.sensor_types?.length > 0 ? (
          controller.sensor_types.slice(0, 4).map((sensor) => {
            const key   = sensor.toLowerCase();
            const value = liveReading?.[key] ?? null;
            return (
              <SensorRow
                key={sensor}
                label={sensor}
                value={value !== null ? parseFloat(value.toFixed(2)) : null}
                unit={sensorUnitMap[sensor] || ""}
                isLive={isLive}
              />
            );
          })
        ) : (
          <p className="text-xs text-gray-400 text-center py-3">No sensors configured</p>
        )}
      </div>

      {/* Last seen — IST time */}
      {lastSeen && (
        <p className="text-[10px] text-gray-400">Last seen: {lastSeen}</p>
      )}

      {/* Actions */}
      <div className="flex items-center justify-end gap-5 pt-2 border-t border-gray-50 text-xs">
        <button onClick={() => onEdit(controller)} className="flex items-center gap-1.5 text-gray-500 hover:text-blue-600 transition-colors">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487z"/></svg>
          Edit
        </button>
        <button onClick={() => onMap(controller)} className="flex items-center gap-1.5 text-gray-500 hover:text-purple-600 transition-colors">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 20.25l-6.75-3.375V4.5l6.75 3.375M9 20.25l6-3M9 20.25V7.875m6 9.375l6.75-3.375V4.5l-6.75 3.375M15 17.25V7.5m0 0L9 4.5m6 3L9 4.5"/></svg>
          Assign Asset
        </button>
        <button onClick={() => onDelete(controller)} className="flex items-center gap-1.5 text-red-400 hover:text-red-600 transition-colors">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916"/></svg>
          Delete
        </button>
      </div>
    </div>
  );
};

// ── Add / Edit Modal ──────────────────────────────────────────────────────────
const ControllerModal = ({ initial, assets = [], onSave, onClose, isSaving }) => {
  const blank = {
    name: "", controller_type: "gateway", serial_number: "",
    ip_address: "", firmware_version: "", sensor_types: [],
    asset_id: "",
  };

  const [form, setForm] = useState(initial ? {
    name:             initial.name             || "",
    controller_type:  initial.controller_type  || "gateway",
    serial_number:    initial.serial_number    || "",
    ip_address:       initial.ip_address       || "",
    firmware_version: initial.firmware_version || "",
    sensor_types:     initial.sensor_types     || [],
    asset_id:         initial.asset_id         || "",
  } : blank);

  const toggleSensor = (s) =>
    setForm((f) => ({
      ...f,
      sensor_types: f.sensor_types.includes(s)
        ? f.sensor_types.filter((x) => x !== s)
        : [...f.sensor_types, s],
    }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50">
          <h3 className="text-base font-bold text-gray-800">{initial ? "Edit Controller" : "Add New Controller"}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><CloseIcon /></button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); onSave(form); }} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-gray-700 mb-1">Controller Name *</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Gateway Alpha"
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Type *</label>
              <select value={form.controller_type} onChange={(e) => setForm({ ...form, controller_type: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                {CONTROLLER_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Serial Number *</label>
              <input required value={form.serial_number} onChange={(e) => setForm({ ...form, serial_number: e.target.value })}
                placeholder="GW-2024-001" disabled={!!initial}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-400" />
              {initial && <p className="text-[10px] text-gray-400 mt-1">Serial number cannot be changed</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">IP Address</label>
              <input value={form.ip_address} onChange={(e) => setForm({ ...form, ip_address: e.target.value })}
                placeholder="192.168.1.100"
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Firmware Version</label>
              <input value={form.firmware_version} onChange={(e) => setForm({ ...form, firmware_version: e.target.value })}
                placeholder="2.5.1"
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-semibold text-gray-700 mb-1">Linked Asset</label>
              <select
                value={form.asset_id}
                onChange={(e) => setForm({ ...form, asset_id: e.target.value || null })}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">— None —</option>
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
              {assets.length === 0 && (
                <p className="text-[10px] text-gray-400 mt-1">No assets found. Add assets in Asset Management first.</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-2">Sensor Channels</label>
            <div className="flex flex-wrap gap-2">
              {SENSOR_OPTIONS.map((s) => {
                const on = form.sensor_types.includes(s);
                return (
                  <button key={s} type="button" onClick={() => toggleSensor(s)}
                    className={`px-3 py-1 text-xs rounded-full border font-medium transition-all ${
                      on ? "bg-blue-800 text-white border-blue-800" : "bg-white text-gray-600 border-gray-200 hover:border-blue-400"
                    }`}>
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 px-4 py-2 text-sm border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium">
              Cancel
            </button>
            <button type="submit" disabled={isSaving}
              className="flex-1 px-4 py-2 text-sm bg-blue-800 text-white rounded-lg hover:bg-blue-900 font-medium disabled:opacity-60 disabled:cursor-not-allowed">
              {isSaving ? "Saving…" : (initial ? "Save Changes" : "Add Controller")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ── Asset Map Modal (Asset only) ──────────────────────────────────────────────
const AssetMapModal = ({ controller, assets = [], onAssignAsset, onClose, isSaving }) => {
  const [selAsset, setSelAsset] = useState(controller.asset_id || null);

  // Normalize assets to array
  const safeAssets = Array.isArray(assets) ? assets : (assets?.data || []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50">
          <div>
            <h3 className="text-base font-bold text-gray-800">Assign Asset</h3>
            <p className="text-xs text-gray-500 mt-0.5">{controller.name}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><CloseIcon /></button>
        </div>

        {/* Asset list */}
        <div className="p-4 max-h-60 overflow-y-auto">
          {safeAssets.length === 0 ? (
            <p className="text-center text-sm text-gray-400 py-6">
              No assets found. Add assets in Asset Management first.
            </p>
          ) : (
            <div className="space-y-1">
              {safeAssets.map((asset) => (
                <button key={asset.id} onClick={() => setSelAsset(asset.id)}
                  className={`w-full text-left py-2.5 px-3 rounded-lg text-sm transition-colors flex items-center gap-2 ${
                    selAsset === asset.id
                      ? "bg-purple-50 text-purple-800 font-medium border border-purple-200"
                      : "hover:bg-gray-50 text-gray-700"
                  }`}>
                  <svg className="w-4 h-4 text-gray-400 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/><path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd"/>
                  </svg>
                  <span className="flex-1">{asset.name}</span>
                  {asset.asset_type && (
                    <span className="text-[10px] text-gray-400">{asset.asset_type}</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-3 p-4 border-t border-gray-100">
          <button onClick={onClose}
            className="flex-1 px-4 py-2 text-sm border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium">
            Cancel
          </button>
          <button disabled={!selAsset || isSaving} onClick={() => onAssignAsset(selAsset)}
            className="flex-1 px-4 py-2 text-sm bg-purple-700 text-white rounded-lg hover:bg-purple-800 font-medium disabled:opacity-40">
            {isSaving ? "Saving…" : "Assign Asset"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Delete Modal ──────────────────────────────────────────────────────────────
const DeleteModal = ({ controller, onConfirm, onClose, isSaving }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-xs p-6 text-center">
      <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <svg className="w-6 h-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
        </svg>
      </div>
      <h3 className="text-base font-bold text-gray-800 mb-1">Delete Controller?</h3>
      <p className="text-sm text-gray-500 mb-5">
        Remove <span className="font-semibold">"{controller?.name}"</span>?
        All sensor readings will be permanently deleted.
      </p>
      <div className="flex gap-3">
        <button onClick={onClose}
          className="flex-1 px-4 py-2 text-sm border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium">
          Cancel
        </button>
        <button onClick={onConfirm} disabled={isSaving}
          className="flex-1 px-4 py-2 text-sm bg-red-500 text-white rounded-lg hover:bg-red-600 font-medium disabled:opacity-60">
          {isSaving ? "Deleting…" : "Delete"}
        </button>
      </div>
    </div>
  </div>
);

// ── MAIN PAGE ─────────────────────────────────────────────────────────────────
const IoTControllers = () => {
  const { user, activeTenant } = useAuth();
  const resolvedTenant = activeTenant || user?.tenant_id;
  const { liveData, loadHistoricalData } = useSensorData();

  const [controllers, setControllers] = useState([]);
  const [assets,      setAssets]      = useState([]);
  const [isLoading,   setIsLoading]   = useState(true);
  const [activeTab,   setActiveTab]   = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [showAddModal,  setShowAddModal]  = useState(false);
  const [editTarget,    setEditTarget]    = useState(null);
  const [mapTarget,     setMapTarget]     = useState(null);
  const [deleteTarget,  setDeleteTarget]  = useState(null);
  const [isSaving,      setIsSaving]      = useState(false);

  // ── Fetch all data ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!resolvedTenant) return;

    const load = async () => {
      setIsLoading(true);
      try {
        const [ctrlRes, assetRes] = await Promise.all([
          iotControllerApi.getAll(resolvedTenant),
          assetApi.getAll(resolvedTenant),
        ]);

        const list = ctrlRes.data || [];
        setControllers(list);
        loadHistoricalData(list);

        // Normalize assets to array
        const assetData = assetRes.data || [];
        setAssets(Array.isArray(assetData) ? assetData : (assetData.data || []));
      } catch {
        toast.error("Failed to load data");
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, [resolvedTenant]);

  // ── Status helpers ──────────────────────────────────────────────────────────
  const getStatus = (ctrl) => liveData[ctrl.serial_number]?.status || ctrl.status || "offline";

  const counts = useMemo(() => ({
    all:     controllers.length,
    online:  controllers.filter((c) => getStatus(c) === "online").length,
    warning: controllers.filter((c) => getStatus(c) === "warning").length,
    offline: controllers.filter((c) => getStatus(c) === "offline").length,
  }), [controllers, liveData]);

  const filtered = useMemo(() =>
    controllers.filter((c) => {
      const matchTab    = activeTab === "all" || getStatus(c) === activeTab;
      const matchSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase())
                       || c.serial_number.toLowerCase().includes(searchQuery.toLowerCase());
      return matchTab && matchSearch;
    }),
    [controllers, liveData, activeTab, searchQuery]
  );

  // ── CRUD ────────────────────────────────────────────────────────────────────
  const handleSave = async (formData) => {
    setIsSaving(true);
    try {
      if (editTarget) {
        const res = await iotControllerApi.update(editTarget.id, formData, resolvedTenant);
        setControllers((prev) => prev.map((c) => c.id === editTarget.id ? res.data : c));
        toast.success("Controller updated");
      } else {
        const res = await iotControllerApi.create(formData, resolvedTenant);
        setControllers((prev) => [...prev, res.data]);
        toast.success("Controller added");
      }
      setShowAddModal(false);
      setEditTarget(null);
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to save controller");
    } finally {
      setIsSaving(false);
    }
  };

  // ✅ FIXED: Correct API call for your Flask endpoint
  const handleAssignAsset = async (assetId) => {
    if (!resolvedTenant) {
      toast.error("No tenant selected");
      return;
    }

    setIsSaving(true);
    try {
      const res = await iotControllerApi.assignAsset(
        mapTarget.id, 
        assetId, 
        resolvedTenant  // tenant_id as query param
      );
      
      setControllers((prev) => prev.map((c) => 
        c.id === mapTarget.id ? res.data : c
      ));
      toast.success(`Linked to ${res.data.asset_name || 'asset'}`);
      setMapTarget(null);
    } catch (err) {
      console.error('Assign Asset Error:', err);
      toast.error(err.response?.data?.error || "Failed to assign asset");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    setIsSaving(true);
    try {
      await iotControllerApi.delete(deleteTarget.id, resolvedTenant);
      setControllers((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      toast.success("Controller deleted");
      setDeleteTarget(null);
    } catch {
      toast.error("Failed to delete controller");
    } finally {
      setIsSaving(false);
    }
  };

  const TABS = [
    { id: "all",     label: `All (${counts.all})`         },
    { id: "online",  label: `Online (${counts.online})`   },
    { id: "warning", label: `Warning (${counts.warning})` },
    { id: "offline", label: `Offline (${counts.offline})` },
  ];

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
          <h1 className="text-2xl font-bold text-gray-800">IoT Controller Management</h1>
          <p className="text-sm text-gray-500 mt-1">Onboard and manage IoT controllers with sensor channels</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => { setEditTarget(null); setShowAddModal(true); }}
            className="flex items-center gap-2 bg-blue-800 hover:bg-blue-900 text-white px-5 py-2.5 rounded-lg text-sm font-medium shadow-sm transition-colors"
          >
            <PlusIcon /> Add Controller
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 mb-6 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-1">
          {TABS.map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab.id ? "bg-blue-800 text-white" : "text-gray-600 hover:bg-gray-100"
              }`}>
              {tab.label}
            </button>
          ))}
        </div>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2"><SearchIcon /></span>
          <input type="text" placeholder="Search by name or serial number" value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 w-72" />
        </div>
      </div>

      {/* Card Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-base font-medium">No controllers found</p>
          <p className="text-sm mt-1">Try a different filter or add a new controller above</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((ctrl) => (
            <ControllerCard
              key={ctrl.id}
              controller={ctrl}
              liveReading={liveData[ctrl.serial_number] || null}
              onEdit={(c) => { setEditTarget(c); setShowAddModal(true); }}
              onDelete={setDeleteTarget}
              onMap={setMapTarget}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      {showAddModal && (
        <ControllerModal
          initial={editTarget}
          assets={assets}
          onSave={handleSave}
          onClose={() => { setShowAddModal(false); setEditTarget(null); }}
          isSaving={isSaving}
        />
      )}
      {mapTarget && (
        <AssetMapModal
          controller={mapTarget}
          assets={assets}
          onAssignAsset={handleAssignAsset}
          onClose={() => setMapTarget(null)}
          isSaving={isSaving}
        />
      )}
      {deleteTarget && (
        <DeleteModal
          controller={deleteTarget}
          onConfirm={handleDelete}
          onClose={() => setDeleteTarget(null)}
          isSaving={isSaving}
        />
      )}
    </div>
  );
};

export default IoTControllers;