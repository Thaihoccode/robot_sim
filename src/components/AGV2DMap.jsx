import React, { useState } from 'react'
import {
  GRID_SIZE,
  CELL_TYPES,
  gridToWorld,
  FIXED_INFRASTRUCTURE,
  AGV_DOCK_MAPPING,
} from '../utils/pathfinding'
import { useStore, SKU_CONFIGS } from '../store/useStore'
import {
  Bot,
  Truck,
  Zap,
  Layers,
  AlertTriangle,
  Flag,
  Sparkles,
  MousePointerClick,
  CheckCircle2,
  Trash2,
  Edit3,
  X,
  Play,
  Navigation,
  Info,
  Maximize2
} from 'lucide-react'

export function AGV2DMap() {
  const {
    warehouseGrid,
    racks,
    dynamicObstacles,
    selectedPlanningAGV,
    selectedTargetRackId,
    plannedPaths,
    isSimulationClickToRoute,
    setIsSimulationClickToRoute,
    inspectedRack,
    setInspectedRack,
    clearInspectedRack,
    routeToRack,
    openRackModal,
    deleteRack,
    lockedNodes,
  } = useStore()

  const [hoveredCell, setHoveredCell] = useState(null)

  // Current active path
  const activePathResult = plannedPaths[selectedPlanningAGV]
  const pathWaypoints = activePathResult?.path || []
  const startNode = AGV_DOCK_MAPPING[selectedPlanningAGV] || AGV_DOCK_MAPPING['AGV-RED']

  // Lookup map for path step indices
  const pathMap = new Map()
  pathWaypoints.forEach((pt, index) => {
    pathMap.set(`${pt.x},${pt.y}`, index)
  })

  // Delivery target node (last point in path)
  const deliveryNode = pathWaypoints.length > 0 ? pathWaypoints[pathWaypoints.length - 1] : null

  // Handle cell click
  const handleCellClick = (cell) => {
    if (!cell) return

    // If cell is a RACK
    if (cell.type === CELL_TYPES.RACK && cell.meta) {
      setInspectedRack(cell.meta)

      // If Simulation Click-to-Route is ON, immediately route the assigned AGV!
      if (isSimulationClickToRoute) {
        routeToRack(cell.meta)
      }
      return
    }

    // If clicked on an AGV Dock
    if (cell.type === CELL_TYPES.DOCK && cell.meta) {
      const agvId = cell.meta.assignedAGV
      if (agvId) {
        useStore.getState().setSelectedPlanningAGV(agvId)
      }
      return
    }
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50/90 p-5 overflow-hidden relative">
      {/* 1. Header & Master Simulation Mode Switch */}
      <div className="flex flex-wrap items-center justify-between pb-3 mb-2 border-b border-slate-200 gap-3 shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <span>Sơ Đồ Mặt Bằng Kho 2D</span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-300 font-bold">
                {GRID_SIZE}x{GRID_SIZE} Cells • 1 Ô = 1.0m
              </span>
            </h2>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-300">
              CLO2: 2D ARRAY & OBJECT SCHEMA
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Cơ sở hạ tầng cố định (Arm, CV, Trạm sạc CS, Dock D1-D4) kết hợp Kệ động & Sự cố ngẫu nhiên.
          </p>
        </div>

        {/* Master Toggle: Click-to-Route Simulation Mode */}
        <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-sm">
          <button
            onClick={() => setIsSimulationClickToRoute(!isSimulationClickToRoute)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm ${
              isSimulationClickToRoute
                ? 'bg-emerald-600 text-white shadow-emerald-500/20 ring-2 ring-emerald-300'
                : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
            }`}
          >
            <MousePointerClick className="w-3.5 h-3.5" />
            <span>Mô Phỏng: Click-to-Route</span>
            <span
              className={`text-[9px] px-1.5 py-0.5 rounded font-mono uppercase ${
                isSimulationClickToRoute ? 'bg-emerald-800 text-emerald-100' : 'bg-slate-300 text-slate-800'
              }`}
            >
              {isSimulationClickToRoute ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </div>

      {/* 2. Map Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 px-3 py-2 bg-white/80 backdrop-blur-md rounded-xl border border-slate-200/90 text-[11px] font-medium text-slate-600 shrink-0">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5" title="Robot Arm Station cố định tại (8, 10)">
            <span className="w-3.5 h-3.5 rounded bg-indigo-600 text-white flex items-center justify-center text-[8px] font-black">
              ARM
            </span>
            <span className="font-semibold text-slate-700">Robot Arm (8, 10)</span>
          </div>
          <div className="flex items-center gap-1.5" title="Băng chuyền Conveyor cố định tại (2..7, 10)">
            <span className="w-3.5 h-3.5 rounded bg-amber-500 text-amber-950 flex items-center justify-center text-[8px] font-black">
              CV
            </span>
            <span className="font-semibold text-slate-700">Băng Chuyền (CV)</span>
          </div>
          <div className="flex items-center gap-1.5" title="4 Vị trí đỗ AGV Alpha, Beta, Gamma, Delta quanh Arm">
            <span className="w-3.5 h-3.5 rounded bg-sky-500 text-white flex items-center justify-center text-[8px] font-black">
              D1-4
            </span>
            <span className="font-semibold text-slate-700">Trạm Đỗ AGV (D1..D4)</span>
          </div>
          <div className="flex items-center gap-1.5" title="4 Trạm sạc tự động cố định ở 4 góc kho">
            <span className="w-3.5 h-3.5 rounded bg-emerald-500 text-white flex items-center justify-center text-[8px] font-black">
              CS
            </span>
            <span className="font-semibold text-slate-700">Trạm Sạc Góc (CS)</span>
          </div>
          <div className="flex items-center gap-1.5" title="Kệ kho động có viền theo màu xe phụ trách">
            <span className="w-3.5 h-3.5 rounded bg-slate-800 border border-red-500 text-[8px] font-mono text-white flex items-center justify-center font-bold">
              R
            </span>
            <span className="font-semibold text-slate-700">Kệ Hàng (Viền SKU)</span>
          </div>
          <div className="flex items-center gap-1.5" title="Vật cản ngẫu nhiên mô phỏng sự cố hàng rơi">
            <span className="w-3.5 h-3.5 rounded bg-rose-500 text-white flex items-center justify-center text-[8px] animate-pulse">
              !
            </span>
            <span className="font-semibold text-rose-700 font-bold">Hàng Rơi (Sự Cố)</span>
          </div>
          <div className="flex items-center gap-1.5" title="Ô đang bị AGV khóa độc quyền (Mutex Lock) để chống va chạm">
            <span className="w-3.5 h-3.5 rounded bg-amber-100 border border-amber-400 text-amber-800 text-[8px] flex items-center justify-center font-bold">
              🔒
            </span>
            <span className="font-semibold text-amber-800 font-bold">Khóa Node (CLO3)</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-sky-700 font-bold">
          <span className="w-3.5 h-3.5 rounded bg-sky-500 text-white flex items-center justify-center text-[9px] font-mono font-black">
            #
          </span>
          <span>Đường Đi A* ({pathWaypoints.length} Bước)</span>
        </div>
      </div>

      {/* 3. Grid Visualizer & Interactive Cells */}
      <div className="flex-1 flex items-center justify-center p-1 overflow-auto relative">
        <div
          className="grid gap-[2px] p-2.5 bg-slate-200/90 rounded-2xl shadow-inner border border-slate-300 relative select-none"
          style={{
            gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
            width: 'min(70vh, 600px)',
            height: 'min(70vh, 600px)',
          }}
        >
          {warehouseGrid.map((row, y) =>
            row.map((cell, x) => {
              const isStart = startNode && startNode.x === x && startNode.y === y
              const isDeliveryGoal = deliveryNode && deliveryNode.x === x && deliveryNode.y === y
              const isPath = pathMap.has(`${x},${y}`)
              const pathIndex = pathMap.get(`${x},${y}`)
              const isInspectedRackCell =
                cell.type === CELL_TYPES.RACK && inspectedRack && inspectedRack.id === cell.meta?.id

              let cellStyle = 'bg-white hover:bg-slate-100 border border-slate-100/80 text-slate-700'
              let cellContent = null

              // 1. Robot Arm Station
              if (cell.type === CELL_TYPES.ARM) {
                cellStyle = 'bg-indigo-600 text-white font-black shadow-sm ring-1 ring-indigo-400'
                cellContent = (
                  <span className="text-[8px] font-mono font-bold leading-none">ARM</span>
                )
              }
              // 2. Conveyor Belt Line
              else if (cell.type === CELL_TYPES.CONVEYOR) {
                cellStyle = 'bg-amber-400 text-amber-950 font-black border border-amber-500/50'
                cellContent = (
                  <span className="text-[7px] font-mono font-black leading-none opacity-90">CV</span>
                )
              }
              // 3. 4 AGV Docking Bays
              else if (cell.type === CELL_TYPES.DOCK) {
                const dock = cell.meta
                cellStyle = 'bg-white font-bold ring-2 shadow-sm'
                cellContent = (
                  <div className="flex flex-col items-center justify-center leading-none">
                    <span className="text-[8px] font-mono font-black" style={{ color: dock.color }}>
                      {dock.id}
                    </span>
                  </div>
                )
              }
              // 4. Charging Stations (Corners)
              else if (cell.type === CELL_TYPES.CHARGING) {
                cellStyle = 'bg-emerald-500 text-white font-bold shadow-sm'
                cellContent = (
                  <div className="flex flex-col items-center justify-center leading-none">
                    <Zap className="w-2 h-2 text-yellow-200 fill-current" />
                    <span className="text-[6px] font-mono font-bold">CS</span>
                  </div>
                )
              }
              // 5. Dynamic Storage Racks with Encoded IDs
              else if (cell.type === CELL_TYPES.RACK) {
                const rack = cell.meta
                const borderColor = rack?.color || '#3b82f6'
                const isSelected = isInspectedRackCell
                const shortId = rack?.id?.replace('R-', '') || 'R'

                cellStyle = `bg-slate-800 text-white font-bold cursor-pointer transition-all hover:scale-105 hover:z-20 shadow-sm ${
                  isSelected ? 'ring-4 ring-offset-1 ring-sky-400 z-30 shadow-lg' : ''
                }`

                cellContent = (
                  <div
                    className="w-full h-full rounded-[2px] flex flex-col items-center justify-between p-[1px]"
                    style={{ border: `2px solid ${borderColor}` }}
                  >
                    <span
                      className="text-[6px] font-mono font-black leading-none truncate"
                      style={{ color: borderColor }}
                    >
                      {shortId}
                    </span>
                    {/* Mini Capacity Dot / Bar */}
                    <div className="w-3/4 h-[2px] bg-slate-600 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, ((rack.capacity?.current || 0) / (rack.capacity?.max || 1)) * 100)}%`,
                          backgroundColor: borderColor,
                        }}
                      />
                    </div>
                  </div>
                )
              }
              // 6. Auto-generated Dynamic Obstacles (e.g. fallen boxes)
              else if (cell.type === CELL_TYPES.OBSTACLE) {
                cellStyle = 'bg-rose-500 text-white font-black animate-pulse shadow-md z-10'
                cellContent = <AlertTriangle className="w-2.5 h-2.5 text-white" />
              }

              // CLO3: Locked Nodes (Mutex) on 2D Grid
              const lockingAgv = lockedNodes?.[`${x},${y}`]
              if (lockingAgv && cell.type === CELL_TYPES.FREE) {
                cellStyle = 'bg-amber-100 border-2 border-amber-500 text-amber-900 font-bold z-10 shadow-sm animate-pulse'
                cellContent = (
                  <span className="text-[7px] font-mono font-black text-amber-800">🔒</span>
                )
              }

              // Path Overlay: Active A* Waypoints
              if (isPath && cell.type !== CELL_TYPES.ARM && cell.type !== CELL_TYPES.CONVEYOR && cell.type !== CELL_TYPES.RACK) {
                cellStyle = 'bg-sky-500 text-white font-black shadow-md z-10 ring-1 ring-sky-300'
                cellContent = (
                  <span className="text-[8px] font-mono leading-none font-bold">
                    {pathIndex}
                  </span>
                )
              }

              // Start Node (AGV Docking bay indicator)
              if (isStart) {
                cellStyle = 'bg-emerald-600 text-white font-black ring-2 ring-emerald-300 z-20 shadow-md'
                cellContent = <Truck className="w-3 h-3 text-white" />
              }

              // Delivery Goal Node (adjacent to target rack)
              if (isDeliveryGoal) {
                cellStyle = 'bg-blue-600 text-white font-black ring-2 ring-sky-300 z-20 shadow-md animate-bounce'
                cellContent = <Flag className="w-3 h-3 text-white" />
              }

              return (
                <div
                  key={`${x}-${y}`}
                  onClick={() => handleCellClick(cell)}
                  onMouseEnter={() => {
                    const worldPos = gridToWorld(x, y)
                    setHoveredCell({
                      x,
                      y,
                      wx: worldPos.x,
                      wz: worldPos.z,
                      cell,
                    })
                  }}
                  onMouseLeave={() => setHoveredCell(null)}
                  className={`aspect-square rounded-[3px] flex items-center justify-center cursor-pointer transition-all duration-100 select-none ${cellStyle}`}
                  title={
                    cell.type === CELL_TYPES.RACK
                      ? `[${cell.meta?.id}] ${cell.meta?.type} • Phụ trách: ${cell.meta?.assignedAGV} • Sức chứa: ${cell.meta?.capacity?.current}/${cell.meta?.capacity?.max} • Click để điều xe!`
                      : cell.type === CELL_TYPES.ARM
                      ? 'Robotic Arm Station (Cố định)'
                      : cell.type === CELL_TYPES.CONVEYOR
                      ? 'Băng chuyền hàng CV (Cố định)'
                      : cell.type === CELL_TYPES.DOCK
                      ? `Trạm đỗ ${cell.meta?.name}`
                      : cell.type === CELL_TYPES.CHARGING
                      ? `Trạm sạc tự động ${cell.meta?.name}`
                      : cell.type === CELL_TYPES.OBSTACLE
                      ? 'Kiện hàng rơi / Chướng ngại vật ngẫu nhiên'
                      : `Tọa độ tự do (${x}, ${y})`
                  }
                >
                  {cellContent}
                </div>
              )
            })
          )}
        </div>

        {/* 4. Floating Rack Metadata Popover / Card on 2D Grid */}
        {inspectedRack && (
          <div className="absolute bottom-4 right-4 max-w-xs bg-white/95 backdrop-blur-2xl p-4 rounded-2xl border border-slate-300/90 shadow-2xl z-40 text-slate-800 space-y-2.5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between border-b border-slate-200 pb-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: inspectedRack.color || '#3b82f6' }}
                  />
                  <h3 className="text-xs font-black font-mono text-slate-900 tracking-wide">
                    {inspectedRack.id}
                  </h3>
                  <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 border border-slate-200">
                    ({inspectedRack.x}, {inspectedRack.y})
                  </span>
                </div>
                <div className="text-[11px] font-bold text-slate-700 mt-0.5">
                  {inspectedRack.type}
                </div>
              </div>
              <button
                onClick={() => clearInspectedRack()}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-1.5 text-[11px]">
              <div className="flex justify-between items-center text-slate-600">
                <span className="font-medium">Mã SKU Lưu Trữ:</span>
                <span className="font-mono font-bold text-slate-900 px-1.5 py-0.5 rounded bg-slate-100">
                  {inspectedRack.sku}
                </span>
              </div>
              <div className="flex justify-between items-center text-slate-600">
                <span className="font-medium">Xe AGV Phụ Trách:</span>
                <span
                  className="font-bold px-1.5 py-0.5 rounded text-white text-[10px]"
                  style={{ backgroundColor: inspectedRack.color || '#3b82f6' }}
                >
                  {inspectedRack.assignedAGV}
                </span>
              </div>
              <div>
                <div className="flex justify-between items-center text-slate-600 mb-1">
                  <span className="font-medium">Dung Tích Hiện Tại:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {inspectedRack.capacity?.current || 0} / {inspectedRack.capacity?.max || 50} kiện
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(
                        100,
                        ((inspectedRack.capacity?.current || 0) / (inspectedRack.capacity?.max || 1)) * 100
                      )}%`,
                      backgroundColor: inspectedRack.color || '#3b82f6',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Quick Actions in Popover */}
            <div className="pt-2 border-t border-slate-200 flex items-center gap-2">
              <button
                onClick={() => routeToRack(inspectedRack)}
                className="flex-1 py-1.5 px-2.5 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 flex items-center justify-center gap-1.5 transition-all shadow-sm"
              >
                <Navigation className="w-3 h-3 text-sky-400" />
                <span>Điều Xe A*</span>
              </button>
              <button
                onClick={() => openRackModal('edit', inspectedRack)}
                className="p-1.5 rounded-xl text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors"
                title="Chỉnh sửa thông số kệ"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => deleteRack(inspectedRack.id)}
                className="p-1.5 rounded-xl text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors"
                title="Xóa kệ này"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 5. Coordinate & Telemetry Footer */}
      <div className="pt-2 mt-1 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 font-mono shrink-0">
        <div className="flex items-center gap-4">
          {hoveredCell ? (
            <span>
              Tọa độ: <strong className="text-slate-800">({hoveredCell.x}, {hoveredCell.y})</strong> | 3D Space:{' '}
              <strong className="text-sky-600 font-bold">
                X: {hoveredCell.wx.toFixed(1)}m, Z: {hoveredCell.wz.toFixed(1)}m
              </strong>{' '}
              | Thực thể: <strong className="text-slate-900 font-bold uppercase">{hoveredCell.cell?.type}</strong>
            </span>
          ) : (
            <span>Rê chuột lên bất kỳ ô nào để xem tọa độ ma trận và thực thể chi tiết</span>
          )}
        </div>
        <div className="flex items-center gap-2 font-sans font-medium text-slate-600 text-[11px]">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
          <span>
            {racks.length} Kệ Động • {dynamicObstacles.length} Vật Cản Sự Cố • Octile Distance A*
          </span>
        </div>
      </div>
    </div>
  )
}
