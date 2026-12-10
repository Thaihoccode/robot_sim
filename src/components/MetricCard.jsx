import React from 'react'

export function MetricCard({ title, value, unit, subtitle, icon: Icon, color = 'cyan', badge, onClick }) {
  const colorMap = {
    cyan: {
      border: 'border-sky-300/80',
      text: 'text-sky-600',
      bgGlow: 'bg-sky-500/10',
      badge: 'bg-sky-100 text-sky-700 border-sky-200'
    },
    emerald: {
      border: 'border-emerald-300/80',
      text: 'text-emerald-600',
      bgGlow: 'bg-emerald-500/10',
      badge: 'bg-emerald-100 text-emerald-700 border-emerald-200'
    },
    amber: {
      border: 'border-amber-300/80',
      text: 'text-amber-600',
      bgGlow: 'bg-amber-500/10',
      badge: 'bg-amber-100 text-amber-700 border-amber-200'
    },
    purple: {
      border: 'border-purple-300/80',
      text: 'text-purple-600',
      bgGlow: 'bg-purple-500/10',
      badge: 'bg-purple-100 text-purple-700 border-purple-200'
    },
    rose: {
      border: 'border-rose-300/80',
      text: 'text-rose-600',
      bgGlow: 'bg-rose-500/10',
      badge: 'bg-rose-100 text-rose-700 border-rose-200'
    }
  }

  const theme = colorMap[color] || colorMap.cyan

  return (
    <div
      onClick={onClick}
      className={`glass-panel rounded-xl p-3.5 relative overflow-hidden transition-all duration-300 hover:shadow-md hover:border-slate-300 border ${theme.border} ${
        onClick ? 'cursor-pointer hover:scale-[1.02]' : ''
      }`}
    >
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs uppercase tracking-wider font-bold text-slate-500 flex items-center gap-1.5">
          {Icon && <Icon className="w-3.5 h-3.5 text-slate-600" />}
          {title}
        </span>
        {badge && (
          <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full border font-bold ${theme.badge}`}>
            {badge}
          </span>
        )}
      </div>

      <div className="flex items-baseline gap-1.5">
        <span className={`text-2xl font-black font-mono tracking-tight ${theme.text}`}>
          {value}
        </span>
        {unit && <span className="text-xs font-mono text-slate-500 font-semibold">{unit}</span>}
      </div>

      {subtitle && (
        <div className="mt-1 text-[11px] text-slate-500 truncate flex items-center gap-1 font-medium">
          {subtitle}
        </div>
      )}
    </div>
  )
}
