import React from 'react'
import {
  Camera,
  Play,
  Pause,
  Power,
  Layers,
  Cpu,
  Truck,
  ExternalLink,
  ShieldAlert,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Zap
} from 'lucide-react'
import { useStore } from '../store/useStore'

export function ControlsHUD() {
  const {
    systemStatus,
    toggleSystemStatus,
    conveyorRunning,
    toggleConveyor,
    agvs,
    cameraView,
    setCameraView,
    setInspectedObject,
    simulateCapacityConflict,
    simulateTrafficConflict,
    lockedNodes,
  } = useStore()

  const views = [
    { id: 'isometric', label: 'Isometric' },
    { id: 'arm', label: 'Robot Arm' },
    { id: 'agv', label: 'AGV Fleet' },
    { id: 'top', label: 'Top-Down' },
  ]

  const lockedCount = Object.keys(lockedNodes || {}).length

  return (
    <div className="glass-panel rounded-2xl p-4 flex flex-col gap-3.5 border border-slate-200/90 shadow-xl w-84 text-slate-800">
      {/* 4 AGVs Quick Status Table */}
      <div className="bg-slate-50/90 rounded-xl p-3 border border-slate-200">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <Truck className="w-4 h-4 text-slate-700" />
            <span className="text-xs font-bold text-slate-800">Đội 4 AGV Phân Loại</span>
          </div>
          <div className="flex items-center gap-1.5">
            {lockedCount > 0 && (
              <span className="text-[9px] font-mono font-bold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded border border-amber-300">
                {lockedCount} Mutex Lock
              </span>
            )}
            <span className="text-[10px] font-mono text-emerald-600 font-bold bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
              ONLINE
            </span>
          </div>
        </div>

        {/* List of 4 AGVs */}
        <div className="space-y-1.5">
          {Object.values(agvs).map((agv) => {
            const isWaiting = agv.status === 'WAITING'

            return (
              <div
                key={agv.id}
                onClick={() => setInspectedObject(agv.id)}
                className={`flex items-center justify-between p-1.5 rounded-lg border cursor-pointer transition-all hover:scale-[1.01] ${
                  isWaiting
                    ? 'bg-amber-50/90 border-amber-300 ring-1 ring-amber-300'
                    : 'bg-white hover:bg-slate-100 border-slate-200/80'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 shadow-sm ${
                      isWaiting ? 'animate-ping' : ''
                    }`}
                    style={{ backgroundColor: isWaiting ? '#f59e0b' : agv.color }}
                  />
                  <span className="text-[11px] font-bold text-slate-800">{agv.name}</span>
                  <span className="text-[10px] font-mono text-slate-500 font-medium">({agv.skuTarget})</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono font-bold text-slate-700">
                    {agv.currentLoad}/4
                  </span>
                  <span
                    className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold ${
                      isWaiting
                        ? 'bg-amber-500 text-white animate-pulse'
                        : agv.status === 'FULL'
                        ? 'bg-amber-100 text-amber-700 border border-amber-300 animate-pulse'
                        : agv.status === 'DISPATCHING'
                        ? 'bg-sky-100 text-sky-700 border border-sky-300'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                  >
                    {isWaiting ? 'WAITING' : agv.status === 'DOCK_READY' ? 'SẴN SÀNG' : agv.status}
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        <div className="text-[10px] text-slate-400 text-center mt-2 font-medium">
          💡 Click vào Robot hoặc AGV bất kỳ để xem chi tiết
        </div>
      </div>

      {/* CLO3: INTERACTIVE CONFLICT RESOLUTION TRIGGERS */}
      <div className="bg-gradient-to-r from-amber-50/90 to-rose-50/90 p-3 rounded-xl border border-amber-200 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
            CLO3: Thử Nghiệm Xử Lý Xung Đột
          </span>
          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-amber-200 text-amber-900 font-bold">
            MUTEX & REROUTE
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {/* Traffic Collision Trigger */}
          <button
            onClick={() => simulateTrafficConflict()}
            className="py-1.5 px-2 rounded-lg text-[10px] font-bold bg-amber-500 hover:bg-amber-600 text-white flex items-center justify-center gap-1 shadow-sm transition-all active:scale-98"
            title="Khóa ô giao cắt [10, 11] và đặt AGV Beta vào trạng thái WAITING"
          >
            <AlertTriangle className="w-3 h-3" />
            <span>Kẹt Tuyến (Traffic)</span>
          </button>

          {/* Capacity Conflict Trigger */}
          <button
            onClick={() => simulateCapacityConflict()}
            className="py-1.5 px-2 rounded-lg text-[10px] font-bold bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center gap-1 shadow-sm transition-all active:scale-98"
            title="Làm đầy Kệ R-RED-01 (50/50) và tự động chuyển hướng xe sang Kệ R-RED-02"
          >
            <Zap className="w-3 h-3 text-yellow-300 fill-current" />
            <span>Kệ Đầy (Overflow)</span>
          </button>
        </div>
      </div>

      {/* Manual Actions */}
      <div className="space-y-2">
        <span className="text-[11px] uppercase tracking-wider font-bold text-slate-500">
          Điều khiển Băng Chuyền & Thiết bị
        </span>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={toggleConveyor}
            className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold border transition-all shadow-sm ${
              conveyorRunning
                ? 'bg-amber-50 border-amber-300 text-amber-700 hover:bg-amber-100'
                : 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100'
            }`}
          >
            {conveyorRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {conveyorRunning ? 'Tạm dừng Băng tải' : 'Chạy Băng tải'}
          </button>

          <button
            onClick={() => setInspectedObject('robot_arm')}
            className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold bg-sky-50 border border-sky-300 text-sky-700 hover:bg-sky-100 transition-all shadow-sm"
          >
            <Cpu className="w-3.5 h-3.5" />
            Kiểm tra Robot Arm
          </button>
        </div>
      </div>

      {/* Camera Presets */}
      <div className="space-y-1.5">
        <span className="text-[11px] uppercase tracking-wider font-bold text-slate-500 flex items-center gap-1.5">
          <Camera className="w-3.5 h-3.5 text-sky-600" />
          Góc nhìn Camera 3D
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {views.map((v) => (
            <button
              key={v.id}
              onClick={() => setCameraView(v.id)}
              className={`py-1.5 px-2 rounded-lg text-xs font-semibold border text-center transition-all ${
                cameraView === v.id
                  ? 'bg-sky-500 border-sky-600 text-white shadow-sm'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {/* Emergency / System Toggle */}
      <button
        onClick={toggleSystemStatus}
        className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition-all shadow-sm ${
          systemStatus === 'ONLINE'
            ? 'bg-rose-50 border-rose-300 text-rose-700 hover:bg-rose-100'
            : 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100'
        }`}
      >
        <Power className="w-3.5 h-3.5" />
        {systemStatus === 'ONLINE' ? 'Chuyển sang STANDBY' : 'Kích hoạt ONLINE'}
      </button>
    </div>
  )
}
