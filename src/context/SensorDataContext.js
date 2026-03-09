import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";
import api from "../api/axiosInstance";  // existing axios instance with interceptors

const SensorDataContext = createContext(null);

const SOCKET_URL      = process.env.REACT_APP_API_BASE_URL?.replace("/api", "") || "http://localhost:5000";
const MAX_CHART_POINTS = 60;  // keep last 60 readings per controller on the chart

export const SensorDataProvider = ({ children }) => {
  const { user } = useAuth();
  const resolvedTenantId = user?.tenant_id;

  // "connecting" | "connected" | "disconnected" | "error"
  const [socketStatus, setSocketStatus] = useState("disconnected");

  // { [serialNumber]: { temperature, vibration, current, pressure, humidity, rpm, recordedAt, status } }
  const [liveData, setLiveData] = useState({});

  // { [serialNumber]: [{ time, temperature, vibration, current, ... }] }
  const [chartData, setChartData] = useState({});

  const socketRef = useRef(null);

  // ── Socket.IO event handler ─────────────────────────────────────────────────
  const handleSensorData = useCallback((data) => {
    const sn = data.serialNumber;
    if (!sn) return;

    const reading = {
      temperature:    data.temperature    ?? null,
      vibration:      data.vibration      ?? null,
      current:        data.current        ?? null,
      pressure:       data.pressure       ?? null,
      humidity:       data.humidity       ?? null,
      rpm:            data.rpm            ?? null,
      status:         data.status         ?? "online",
      controllerName: data.controllerName ?? sn,
      recordedAt:     data.recordedAt     ?? new Date().toISOString(),
    };

    // Update live data (for card badges and current values)
    setLiveData((prev) => ({ ...prev, [sn]: reading }));

    // Append to chart data (for line charts)
    const point = {
      time:        new Date(reading.recordedAt).toLocaleTimeString("en-GB", {
                     hour: "2-digit", minute: "2-digit", second: "2-digit",
                   }),
      temperature: reading.temperature,
      vibration:   reading.vibration,
      current:     reading.current,
      pressure:    reading.pressure,
      humidity:    reading.humidity,
      rpm:         reading.rpm,
    };

    setChartData((prev) => {
      const existing = prev[sn] || [];
      return {
        ...prev,
        [sn]: [...existing.slice(-(MAX_CHART_POINTS - 1)), point],
      };
    });
  }, []);

  // ── Load historical data from REST API on mount ─────────────────────────────
  const loadHistoricalData = useCallback(async (controllers) => {
    if (!controllers?.length || !resolvedTenantId) return;

    try {
      const tenantHeader = { headers: { "X-Tenant-Id": resolvedTenantId } };

      await Promise.allSettled(
        controllers.map(async (ctrl) => {
          const res = await api.get(
            `/sensor-data/${ctrl.id}/recent?limit=60`,
            tenantHeader
          );
          const readings = res.data || [];
          if (!readings.length) return;

          const points = readings.map((r) => ({
            time:        new Date(r.recorded_at).toLocaleTimeString("en-GB", {
                           hour: "2-digit", minute: "2-digit", second: "2-digit",
                         }),
            temperature: r.temperature,
            vibration:   r.vibration,
            current:     r.current,
            pressure:    r.pressure,
            humidity:    r.humidity,
            rpm:         r.rpm,
          }));

          setChartData((prev) => ({ ...prev, [ctrl.serial_number]: points }));

          // Also seed liveData with the latest reading
          const latest = readings[readings.length - 1];
          if (latest) {
            setLiveData((prev) => ({
              ...prev,
              [ctrl.serial_number]: {
                temperature: latest.temperature,
                vibration:   latest.vibration,
                current:     latest.current,
                pressure:    latest.pressure,
                humidity:    latest.humidity,
                rpm:         latest.rpm,
                status:      ctrl.status,
                recordedAt:  latest.recorded_at,
              },
            }));
          }
        })
      );
    } catch (err) {
      console.warn("[SensorData] Failed to load historical data:", err);
    }
  }, [resolvedTenantId]);

  // ── Socket.IO connection lifecycle ──────────────────────────────────────────
  useEffect(() => {
    if (!resolvedTenantId) return;   // wait until auth is ready

    setSocketStatus("connecting");

    const socket = io(`${SOCKET_URL}/sensors`, {
      // Pass tenantId so backend joins the correct room
      auth:             { tenantId: resolvedTenantId },
      transports:       ["websocket"],
      reconnectionDelay: 3000,
      reconnectionDelayMax: 10000,
    });

    socketRef.current = socket;

    socket.on("connect",            () => setSocketStatus("connected"));
    socket.on("disconnect",         () => setSocketStatus("disconnected"));
    socket.on("connect_error", (e)  => {
      console.error("[SocketIO] Connect error:", e.message);
      setSocketStatus("error");
    });

    // The main data event — emitted by Flask when MQTT message arrives
    socket.on("sensor_data", handleSensorData);

    return () => {
      socket.off("sensor_data", handleSensorData);
      socket.disconnect();
    };
  }, [resolvedTenantId, handleSensorData]);

  return (
    <SensorDataContext.Provider
      value={{
        socketStatus,
        liveData,
        chartData,
        loadHistoricalData,
        setChartData,
      }}
    >
      {children}
    </SensorDataContext.Provider>
  );
};

// ── Hook ──────────────────────────────────────────────────────────────────────
export const useSensorData = () => {
  const ctx = useContext(SensorDataContext);
  if (!ctx) throw new Error("useSensorData must be used inside <SensorDataProvider>");
  return ctx;
};