import React from 'react'
import { AGV2DMap } from '../components/AGV2DMap'
import { PathPlanningPanel } from '../components/PathPlanningPanel'

export function PathPlanningView() {
  return (
    <div className="w-full h-full flex overflow-hidden bg-slate-50">
      {/* Left: 2D Grid Map Representation */}
      <AGV2DMap />

      {/* Right: Path Planning & Algorithm Control Panel */}
      <PathPlanningPanel />
    </div>
  )
}

