import React from 'react'
import {
  Activity,
  Navigation,
  Sliders,
  Boxes,
  BarChart3,
  Cpu,
  Wifi,
  ShieldCheck,
  Server,
  Settings
} from 'lucide-react'
import { useStore } from '../store/useStore'

export function Sidebar() {
  const { activeTab, setActiveTab } = useStore()

  const tabs = [
    {
      id: 'realtime',
      name: 'Realtime Tracking',
      icon: Activity,
      description: '3D Sorter & 4 AGV Bays',
      badge: 'LIVE 3D',
      badgeColor: 'bg-emerald-100 text-emerald-700 border-emerald-300',
    },
    {
      id: 'pathfinding',
      name: 'AGV 2D Path Planning',
      icon: Navigation,
      description: 'Thuật toán A* & Quản lý mảng 2D',
      badge: 'CLO2: A*',
      badgeColor: 'bg-blue-100 text-blue-700 border-blue-300',
    },
    {
      id: 'training',
      name: 'Arm Training / Calibration',
      icon: Sliders,
      description: '3D Path Planning & Kinematics',
      badge: 'TRAIN',
      badgeColor: 'bg-sky-100 text-sky-700 border-sky-300',
    },
    {
      id: 'inventory',
      name: 'Inventory',
      icon: Boxes,
      description: 'Phân bổ 4 Kệ SKU & Kho',
      badge: '1,280 Kiện',
      badgeColor: 'bg-slate-100 text-slate-600 border-slate-200',
    },
    {
      id: 'analytics',
      name: 'Analytics',
      icon: BarChart3,
      description: 'Hiệu suất OEE & Chu kỳ',
      badge: '99.6%',
      badgeColor: 'bg-purple-100 text-purple-700 border-purple-300',
    },
  ]

  return (
    <aside className="w-64 h-full bg-white/95 backdrop-blur-xl border-r border-slate-200/90 flex flex-col z-20 shrink-0 select-none text-slate-800 shadow-sm">
      {/* Brand Header */}
      <div className="p-4 border-b border-slate-200/90 flex items-center justify-between bg-slate-50/60">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-500 to-blue-600 flex items-center justify-center shadow-md shadow-sky-500/20 text-white">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-sm tracking-wide text-slate-900">NEXUS-3D</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-sky-100 text-sky-700 font-bold border border-sky-300">
                v2.7
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-semibold">Warehouse Twin OS</p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex-1 py-4 px-3 space-y-1.5">
        <div className="px-3 pb-2 text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">
          Khu Vực Vận Hành
        </div>

        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full group text-left px-3 py-2.5 rounded-xl transition-all duration-200 flex items-center justify-between border ${
                isActive
                  ? 'bg-sky-50 border-sky-300 text-sky-900 shadow-sm font-bold'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50 hover:border-slate-200'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                    isActive
                      ? 'bg-sky-500 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-500 group-hover:text-slate-700'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    {tab.name}
                  </div>
                  <div className="text-[10px] text-slate-500 font-normal truncate max-w-[110px]">
                    {tab.description}
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-end gap-1">
                <span
                  className={`text-[9px] font-mono px-1.5 py-0.5 rounded-full border font-bold ${tab.badgeColor}`}
                >
                  {tab.badge}
                </span>
                {isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shadow-[0_0_6px_#0284c7]" />
                )}
              </div>
            </button>
          )
        })}

        <div className="pt-4 px-3 pb-2 text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">
          Hạ Tầng Cảm Biến & Mạng
        </div>

        <div className="space-y-1.5 px-1">
          <div className="flex items-center justify-between py-2 px-2.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-600 font-medium">
            <span className="flex items-center gap-2">
              <Server className="w-3.5 h-3.5 text-sky-600" />
              Edge Sorter Unit #04
            </span>
            <span className="text-[10px] font-mono text-emerald-700 font-bold bg-emerald-100 px-1.5 py-0.5 rounded-full border border-emerald-200">
              ONLINE
            </span>
          </div>

          <div className="flex items-center justify-between py-2 px-2.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-600 font-medium">
            <span className="flex items-center gap-2">
              <Wifi className="w-3.5 h-3.5 text-sky-600" />
              Mạng 4 AGV Mesh
            </span>
            <span className="text-[10px] font-mono text-slate-600 font-bold">0.6 ms</span>
          </div>

          <div className="flex items-center justify-between py-2 px-2.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-600 font-medium">
            <span className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Cảm biến An toàn LiDAR
            </span>
            <span className="text-[10px] font-mono text-emerald-700 font-bold bg-emerald-100 px-1.5 py-0.5 rounded-full border border-emerald-200">
              ARMED
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Profile / Quick Status */}
      <div className="p-3 border-t border-slate-200/90 bg-slate-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
            <div>
              <div className="text-xs font-bold text-slate-800">Trạm Phân Loại Trung Tâm</div>
              <div className="text-[10px] font-mono text-slate-500">Ca 02 // Tự động hóa 100%</div>
            </div>
          </div>
          <div className="p-1 rounded text-slate-400 hover:text-slate-700 cursor-pointer">
            <Settings className="w-4 h-4" />
          </div>
        </div>
      </div>
    </aside>
  )
}
