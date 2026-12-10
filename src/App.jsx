import React, { useEffect } from 'react'
import { Sidebar } from './layout/Sidebar'
import { HUD } from './layout/HUD'
import { Scene } from './scene/Scene'
import { TrainingScene } from './scene/TrainingScene'
import { PathPlanningView } from './views/PathPlanningView'
import { InventoryView } from './views/InventoryView'
import { useStore, SKU_CONFIGS } from './store/useStore'
import {
  Boxes,
  TrendingUp,
  Zap,
  CheckCircle2,
  Layers,
  MapPin
} from 'lucide-react'

export function App() {
  const { activeTab, tickSecond } = useStore()

  // Real-time telemetry ticker (1 second tick)
  useEffect(() => {
    const timer = setInterval(() => {
      tickSecond()
    }, 1000)
    return () => clearInterval(timer)
  }, [tickSecond])

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 text-slate-800 font-sans">
      {/* 1. Sidebar (Light Theme) */}
      <Sidebar />

      {/* 2. Main Content Area */}
      <main className="flex-1 relative h-full w-full overflow-hidden">
        {/* Realtime Tracking Tab (3D Canvas + Glass HUD) */}
        <div
          className={`absolute inset-0 transition-opacity duration-300 ${
            activeTab === 'realtime' ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none -z-10'
          }`}
        >
          <Scene />
          <HUD />
        </div>

        {/* Arm Training / Calibration Tab */}
        {activeTab === 'training' && (
          <div className="absolute inset-0 z-10">
            <TrainingScene />
          </div>
        )}

        {/* AGV 2D Path Planning Tab (CLO2 - A* Algorithm) */}
        {activeTab === 'pathfinding' && (
          <div className="absolute inset-0 z-10">
            <PathPlanningView />
          </div>
        )}

        {/* Inventory Tab View */}
        {activeTab === 'inventory' && <InventoryView />}

        {/* Analytics Tab View */}
        {activeTab === 'analytics' && <AnalyticsView />}
      </main>
    </div>
  )
}

function AnalyticsView() {
  const { robotArm, systemEfficiency, throughput } = useStore()

  return (
    <div className="p-8 h-full overflow-y-auto bg-slate-50 industrial-grid-light space-y-6 text-slate-800">
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-sky-600" />
            Phân Tích Hiệu Suất OEE & Chu Kỳ Robot Arm
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Dữ liệu phân loại 4 màu SKU và tốc độ đáp ứng của 4 xe AGV theo thời gian thực.
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-300 text-xs font-mono font-bold text-sky-800 shadow-sm">
          <Zap className="w-3.5 h-3.5" />
          Hiệu suất Chuẩn: 98.0% (Thực tế: {systemEfficiency}%)
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-panel p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs uppercase font-bold text-slate-500 mb-1">Thời Gian Chu Kỳ Gắp - Đặt</div>
          <div className="text-3xl font-black font-mono text-sky-600">4.2s</div>
          <div className="text-[11px] text-emerald-600 mt-2 flex items-center gap-1 font-semibold">
            <TrendingUp className="w-3.5 h-3.5" /> Nhanh hơn 15% so với benchmark
          </div>
        </div>
        <div className="glass-panel p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs uppercase font-bold text-slate-500 mb-1">Nhiệt Độ Robot Trung Bình</div>
          <div className="text-3xl font-black font-mono text-amber-600">{robotArm.temperature}°C</div>
          <div className="text-[11px] text-slate-500 mt-2 font-medium">
            Dao động tiêu chuẩn (45°C - 60°C)
          </div>
        </div>
        <div className="glass-panel p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs uppercase font-bold text-slate-500 mb-1">Tổng Số Đơn Hoàn Thành</div>
          <div className="text-3xl font-black font-mono text-emerald-600">{robotArm.ordersCompleted}</div>
          <div className="text-[11px] text-emerald-600 mt-2 flex items-center gap-1 font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" /> Tỷ lệ phân loại chính xác: 100%
          </div>
        </div>
        <div className="glass-panel p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs uppercase font-bold text-slate-500 mb-1">Thông Lượng Xử Lý</div>
          <div className="text-3xl font-black font-mono text-purple-600">{throughput} /min</div>
          <div className="text-[11px] text-slate-500 mt-2 font-medium">Băng chuyền liên tục</div>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-6 border border-slate-200 shadow-md space-y-4">
        <div className="flex items-center justify-between">
          <div className="font-bold text-sm text-slate-800">Biểu Đồ Sản Lượng Phân Loại Theo Giờ (Hôm Nay)</div>
          <span className="text-xs font-mono text-slate-500">Trung bình: 44.2 kiện/phút</span>
        </div>

        <div className="flex items-end gap-4 h-48 pt-6 px-2 border-b border-slate-200">
          {[
            { hour: '14:00', val: 38 },
            { hour: '15:00', val: 42 },
            { hour: '16:00', val: 45 },
            { hour: '17:00', val: 41 },
            { hour: '18:00', val: 48 },
            { hour: '19:00', val: 50 },
            { hour: '20:00', val: 46 },
            { hour: '21:00 (Hiện tại)', val: 54 },
          ].map((bar, i) => {
            const heightPct = (bar.val / 60) * 100
            const isCurrent = i === 7

            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-[10px] font-mono font-bold text-slate-700">{bar.val}</span>
                <div
                  className={`w-full rounded-t-lg transition-all duration-500 ${
                    isCurrent
                      ? 'bg-gradient-to-t from-sky-600 to-sky-400 shadow-md'
                      : 'bg-slate-300 hover:bg-slate-400'
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
                <span className="text-[10px] font-mono text-slate-500 font-medium">{bar.hour}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
