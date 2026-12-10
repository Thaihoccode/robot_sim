import React, { useRef, useEffect } from 'react'
import {
  Terminal,
  CheckCircle2,
  AlertTriangle,
  ArrowRightCircle,
  AlertOctagon,
  Info,
  ShieldAlert,
  Sparkles
} from 'lucide-react'
import { useStore } from '../store/useStore'

export function EventLog() {
  const logs = useStore((state) => state.logs)
  const containerRef = useRef(null)

  // Auto-scroll to top when new logs arrive
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = 0
    }
  }, [logs])

  const getIcon = (type, text) => {
    if (type === 'error' || text.startsWith('[ERROR]')) {
      return <AlertOctagon className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
    }
    if (type === 'warn' || text.startsWith('[WARNING]')) {
      return <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
    }
    if (type === 'success' || text.startsWith('[SUCCESS]')) {
      return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
    }
    if (type === 'action') {
      return <ArrowRightCircle className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" />
    }
    return <Info className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
  }

  // Parse [PREFIX] tags for high-contrast visual badges
  const renderLogContent = (log) => {
    const text = log.text || ''
    const match = text.match(/^\[(ERROR|WARNING|INFO|SUCCESS)\]\s*(.*)$/)

    if (match) {
      const tag = match[1]
      const rest = match[2]

      let badgeStyle = 'bg-slate-200 text-slate-700'
      if (tag === 'ERROR') badgeStyle = 'bg-rose-600 text-white shadow-sm'
      if (tag === 'WARNING') badgeStyle = 'bg-amber-500 text-white shadow-sm'
      if (tag === 'INFO') badgeStyle = 'bg-sky-600 text-white shadow-sm'
      if (tag === 'SUCCESS') badgeStyle = 'bg-emerald-600 text-white shadow-sm'

      return (
        <span className="flex items-center gap-1.5 flex-wrap">
          <span className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-black uppercase tracking-wider ${badgeStyle}`}>
            [{tag}]
          </span>
          <span
            className={`leading-tight font-semibold ${
              tag === 'ERROR'
                ? 'text-rose-900 font-bold'
                : tag === 'WARNING'
                ? 'text-amber-900 font-bold'
                : tag === 'SUCCESS'
                ? 'text-emerald-900'
                : 'text-slate-800'
            }`}
          >
            {rest}
          </span>
        </span>
      )
    }

    return (
      <span
        className={`leading-tight font-medium ${
          log.type === 'error'
            ? 'text-rose-800 font-bold'
            : log.type === 'warn'
            ? 'text-amber-800 font-semibold'
            : log.type === 'success'
            ? 'text-emerald-800'
            : log.type === 'action'
            ? 'text-sky-800 font-bold'
            : 'text-slate-700'
        }`}
      >
        {text}
      </span>
    )
  }

  return (
    <div className="glass-panel rounded-2xl p-3 flex flex-col h-44 w-full border border-slate-200/90 shadow-lg text-slate-800">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-sky-600" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Nhật Ký Sự Kiện & Xử Lý Xung Đột
          </span>
          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600 font-bold border border-slate-200">
            CLO3
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[10px] font-mono text-emerald-700 font-bold bg-emerald-100 px-1.5 py-0.5 rounded-full border border-emerald-200">
            TRỰC TIẾP
          </span>
        </div>
      </div>

      {/* Log Feed */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto space-y-1.5 pr-1 font-mono text-[11px]"
      >
        {logs.map((log) => {
          const isError = log.type === 'error' || log.text?.startsWith('[ERROR]')
          const isWarn = log.type === 'warn' || log.text?.startsWith('[WARNING]')

          return (
            <div
              key={log.id}
              className={`flex items-start gap-2 py-1 px-2 rounded-lg border transition-colors ${
                isError
                  ? 'bg-rose-50/90 border-rose-200 text-rose-900 shadow-sm'
                  : isWarn
                  ? 'bg-amber-50/90 border-amber-200 text-amber-900'
                  : 'bg-slate-50 hover:bg-slate-100/90 border-slate-200/60'
              }`}
            >
              {getIcon(log.type, log.text || '')}
              <span className="text-slate-400 shrink-0 font-medium text-[10px]">
                {log.time}
              </span>
              <div className="flex-1">
                {renderLogContent(log)}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
