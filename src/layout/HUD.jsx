import React, { useState, useEffect } from 'react'
import {
  Boxes,
  Truck,
  Activity,
  Clock,
  Compass,
  Thermometer,
  Cpu
} from 'lucide-react'
import { useStore } from '../store/useStore'
import { MetricCard } from '../components/MetricCard'
import { ControlsHUD } from '../components/ControlsHUD'
import { EventLog } from '../components/EventLog'

export function HUD() {
  const {
    robotArm,
    agvs,
    systemStatus,
    throughput,
    systemEfficiency,
    setInspectedObject,
  } = useStore()

  const [time, setTime] = useState('')

  useEffect(() => {
    const updateClock = () => {
      const now = new Date()
      setTime(
        now.toLocaleTimeString('vi-VN', {
          hour12: false,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      )
    }
    updateClock()
    const timer = setInterval(updateClock, 1000)
    return () => clearInterval(timer)
  }, [])

  const activeAGVCount = Object.keys(agvs).length

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 z-10 overflow-hidden select-none">
      {/* Top Header Bar & Global KPIs */}
      <div className="space-y-3 pointer-events-none">
        {/* Top Header Row */}
        <div className="glass-panel pointer-events-auto rounded-2xl px-5 py-3 flex items-center justify-between border border-slate-200/90 shadow-lg text-slate-800">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500 animate-pulse shadow-[0_0_8px_#0284c7]" />
              <span className="font-mono text-xs uppercase tracking-widest text-slate-800 font-bold">
                Phân Loại 4 Màu // 3D Digital Twin
              </span>
            </div>
            <div className="h-4 w-px bg-slate-300" />
            <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
              <Clock className="w-3.5 h-3.5 text-sky-600" />
              <span>{time || '21:40:00'} UTC+7</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* System Status Indicator */}
            <div
              className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold border transition-all ${
                systemStatus === 'ONLINE'
                  ? 'bg-emerald-100 border-emerald-300 text-emerald-800 shadow-sm'
                  : 'bg-amber-100 border-amber-300 text-amber-800'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  systemStatus === 'ONLINE' ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'
                }`}
              />
              System Status: {systemStatus}
            </div>

            <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs text-slate-600 font-mono font-semibold">
              <span className="w-2 h-2 rounded-full bg-sky-500" />
              WebSocket: 8ms
            </div>
          </div>
        </div>

        {/* Real-time KPI Cards Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pointer-events-none">
          <div className="pointer-events-auto">
            <MetricCard
              title="Items Processed"
              value={robotArm.ordersCompleted}
              unit="kiện"
              subtitle="Click để xem Robot Arm"
              icon={Boxes}
              color="cyan"
              badge="LIVE SYNC"
              onClick={() => setInspectedObject('robot_arm')}
            />
          </div>

          <div className="pointer-events-auto">
            <MetricCard
              title="Active AGVs"
              value={`${activeAGVCount}/4`}
              unit="xe"
              subtitle="Click để xem AGV Red"
              icon={Truck}
              color="purple"
              badge="4 LANES"
              onClick={() => setInspectedObject('AGV-RED')}
            />
          </div>

          <div className="pointer-events-auto">
            <MetricCard
              title="Nhiệt Độ Robot"
              value={`${robotArm.temperature}°C`}
              subtitle="Ổn định 45-60°C"
              icon={Thermometer}
              color="amber"
              badge="NOMINAL"
              onClick={() => setInspectedObject('robot_arm')}
            />
          </div>

          <div className="pointer-events-auto">
            <MetricCard
              title="Throughput Rate"
              value={throughput}
              unit="items/min"
              subtitle={`Hiệu suất: ${systemEfficiency}%`}
              icon={Activity}
              color="emerald"
              badge="TỐI ƯU"
            />
          </div>
        </div>
      </div>

      {/* Middle Hint */}
      <div className="flex justify-center pointer-events-none my-auto">
        <div className="bg-white/90 backdrop-blur-md border border-slate-200/90 shadow-md px-4 py-1.5 rounded-full text-xs text-slate-600 font-medium flex items-center gap-2">
          <Compass className="w-4 h-4 text-sky-600" />
          <span>Xoay: Chuột trái • <strong>Click trực tiếp vào Robot Arm hoặc AGV trong 3D Canvas</strong> để mở telemetry</span>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="flex flex-col md:flex-row items-end justify-between gap-4 pointer-events-none">
        <div className="w-full md:w-96 pointer-events-auto">
          <EventLog />
        </div>

        <div className="pointer-events-auto">
          <ControlsHUD />
        </div>
      </div>
    </div>
  )
}
