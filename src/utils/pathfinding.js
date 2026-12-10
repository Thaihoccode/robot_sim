/**
 * A* (A-Star) Pathfinding Utility for AGV Warehouse Fleet Management (CLO2)
 * Advanced Object-Based 2D Grid with Encoded Metadata, Fixed Infrastructure & Dynamic Racks
 */

export const GRID_SIZE = 21 // 21x21 grid (x: 0..20, y: 0..20, center is 10,10)
export const CELL_SCALE = 1.0 // 1 grid cell = 1.0 meter in 3D scene space

// Cell Type Identifiers
export const CELL_TYPES = {
  FREE: 'FREE',
  ARM: 'ARM',
  CONVEYOR: 'CONVEYOR',
  DOCK: 'DOCK',
  CHARGING: 'CHARGING',
  RACK: 'RACK',
  OBSTACLE: 'OBSTACLE', // Dynamic environment event (e.g. dropped box)
}

/**
 * Coordinate Conversion: 2D Grid (gx, gy) -> 3D World (wx, wz)
 * Center of grid (10, 10) corresponds to 3D origin (0, 0)
 */
export function gridToWorld(gx, gy) {
  const wx = (gx - 10) * CELL_SCALE
  const wz = (gy - 10) * CELL_SCALE
  return { x: wx, z: wz }
}

/**
 * Coordinate Conversion: 3D World (wx, wz) -> 2D Grid (gx, gy)
 */
export function worldToGrid(wx, wz) {
  const gx = Math.round(wx / CELL_SCALE) + 10
  const gy = Math.round(wz / CELL_SCALE) + 10
  return {
    x: Math.max(0, Math.min(GRID_SIZE - 1, gx)),
    y: Math.max(0, Math.min(GRID_SIZE - 1, gy)),
  }
}

/**
 * Permanent Fixed Infrastructure Elements (Static Map Entities)
 */
export const FIXED_INFRASTRUCTURE = {
  // Robot Arm Station at center-left
  ARM: { x: 8, y: 10, id: 'ARM', label: 'ARM', name: 'Robotic Arm Station' },

  // Conveyor Belt line feeding into Arm from West
  CONVEYOR: [
    { x: 2, y: 10, label: 'CV' },
    { x: 3, y: 10, label: 'CV' },
    { x: 4, y: 10, label: 'CV' },
    { x: 5, y: 10, label: 'CV' },
    { x: 6, y: 10, label: 'CV' },
    { x: 7, y: 10, label: 'CV' },
  ],

  // 4 AGV Docking Bays (D1..D4) surrounding the Robot Arm
  DOCKS: {
    'D1': { x: 8, y: 12, id: 'D1', label: 'D1', assignedAGV: 'AGV-RED', color: '#ef4444', name: 'Dock 1 (Alpha - Red)' },
    'D2': { x: 10, y: 11, id: 'D2', label: 'D2', assignedAGV: 'AGV-BLUE', color: '#3b82f6', name: 'Dock 2 (Beta - Blue)' },
    'D3': { x: 10, y: 9, id: 'D3', label: 'D3', assignedAGV: 'AGV-GREEN', color: '#10b981', name: 'Dock 3 (Gamma - Green)' },
    'D4': { x: 8, y: 8, id: 'D4', label: 'D4', assignedAGV: 'AGV-YELLOW', color: '#f59e0b', name: 'Dock 4 (Delta - Yellow)' },
  },

  // 4 Charging Stations (CS) in the warehouse corners
  CHARGING_STATIONS: [
    { x: 1, y: 19, id: 'CS-NW', label: 'CS', name: 'Charging Station North-West' },
    { x: 19, y: 19, id: 'CS-NE', label: 'CS', name: 'Charging Station North-East' },
    { x: 1, y: 1, id: 'CS-SW', label: 'CS', name: 'Charging Station South-West' },
    { x: 19, y: 1, id: 'CS-SE', label: 'CS', name: 'Charging Station South-East' },
  ],
}

/**
 * Mapping from AGV ID to its Fixed Docking Bay
 */
export const AGV_DOCK_MAPPING = {
  'AGV-RED': FIXED_INFRASTRUCTURE.DOCKS['D1'],
  'AGV-BLUE': FIXED_INFRASTRUCTURE.DOCKS['D2'],
  'AGV-GREEN': FIXED_INFRASTRUCTURE.DOCKS['D3'],
  'AGV-YELLOW': FIXED_INFRASTRUCTURE.DOCKS['D4'],
}

/**
 * Default Dynamic Storage Racks (Schema with Encoded Metadata)
 */
export const DEFAULT_RACKS = [
  // Red Racks (Chemicals / North)
  { id: 'R-RED-01', x: 8, y: 17, type: 'Chemicals & Hazmat', sku: 'SKU-RED', assignedAGV: 'AGV-RED', capacity: { current: 18, max: 50 }, color: '#ef4444' },
  { id: 'R-RED-02', x: 10, y: 17, type: 'Chemicals & Hazmat', sku: 'SKU-RED', assignedAGV: 'AGV-RED', capacity: { current: 32, max: 50 }, color: '#ef4444' },
  { id: 'R-RED-03', x: 12, y: 17, type: 'Chemicals & Hazmat', sku: 'SKU-RED', assignedAGV: 'AGV-RED', capacity: { current: 40, max: 50 }, color: '#ef4444' },

  // Blue Racks (Precision Electronics / East-North)
  { id: 'R-BLU-01', x: 17, y: 15, type: 'Precision Electronics', sku: 'SKU-BLUE', assignedAGV: 'AGV-BLUE', capacity: { current: 25, max: 50 }, color: '#3b82f6' },
  { id: 'R-BLU-02', x: 17, y: 13, type: 'Precision Electronics', sku: 'SKU-BLUE', assignedAGV: 'AGV-BLUE', capacity: { current: 44, max: 50 }, color: '#3b82f6' },

  // Green Racks (Cold-Chain Medical / East-South)
  { id: 'R-GRN-01', x: 17, y: 7, type: 'Cold-Chain Medical', sku: 'SKU-GREEN', assignedAGV: 'AGV-GREEN', capacity: { current: 14, max: 40 }, color: '#10b981' },
  { id: 'R-GRN-02', x: 17, y: 5, type: 'Cold-Chain Medical', sku: 'SKU-GREEN', assignedAGV: 'AGV-GREEN', capacity: { current: 28, max: 40 }, color: '#10b981' },

  // Yellow Racks (Heavy Automotive / South)
  { id: 'R-YEL-01', x: 8, y: 3, type: 'Heavy Automotive', sku: 'SKU-YELLOW', assignedAGV: 'AGV-YELLOW', capacity: { current: 35, max: 60 }, color: '#f59e0b' },
  { id: 'R-YEL-02', x: 10, y: 3, type: 'Heavy Automotive', sku: 'SKU-YELLOW', assignedAGV: 'AGV-YELLOW', capacity: { current: 48, max: 60 }, color: '#f59e0b' },
  { id: 'R-YEL-03', x: 12, y: 3, type: 'Heavy Automotive', sku: 'SKU-YELLOW', assignedAGV: 'AGV-YELLOW', capacity: { current: 20, max: 60 }, color: '#f59e0b' },
]

/**
 * Construct the 2D Array where each element is an object: { x, y, type, meta }
 *
 * @param {Array<Object>} racks - Current dynamic racks array
 * @param {Array<Object>} dynamicObstacles - Current auto-spawned obstacles
 * @returns {Array<Array<Object>>} 21x21 Grid of Cell Objects
 */
export function buildObjectGrid(racks = DEFAULT_RACKS, dynamicObstacles = []) {
  // Initialize with FREE cells
  const grid = Array.from({ length: GRID_SIZE }, (_, y) =>
    Array.from({ length: GRID_SIZE }, (_, x) => ({
      x,
      y,
      type: CELL_TYPES.FREE,
      meta: null,
    }))
  )

  // 1. Robot Arm Station
  const arm = FIXED_INFRASTRUCTURE.ARM
  grid[arm.y][arm.x] = {
    x: arm.x,
    y: arm.y,
    type: CELL_TYPES.ARM,
    meta: { ...arm },
  }

  // 2. Conveyor Belt Cells
  FIXED_INFRASTRUCTURE.CONVEYOR.forEach((cv) => {
    grid[cv.y][cv.x] = {
      x: cv.x,
      y: cv.y,
      type: CELL_TYPES.CONVEYOR,
      meta: { ...cv },
    }
  })

  // 3. 4 AGV Docking Bays (D1..D4)
  Object.values(FIXED_INFRASTRUCTURE.DOCKS).forEach((dock) => {
    grid[dock.y][dock.x] = {
      x: dock.x,
      y: dock.y,
      type: CELL_TYPES.DOCK,
      meta: { ...dock },
    }
  })

  // 4. Charging Stations (CS) in corners
  FIXED_INFRASTRUCTURE.CHARGING_STATIONS.forEach((cs) => {
    grid[cs.y][cs.x] = {
      x: cs.x,
      y: cs.y,
      type: CELL_TYPES.CHARGING,
      meta: { ...cs },
    }
  })

  // 5. Dynamic Storage Racks with Encoded Metadata
  racks.forEach((rack) => {
    if (rack.x >= 0 && rack.x < GRID_SIZE && rack.y >= 0 && rack.y < GRID_SIZE) {
      grid[rack.y][rack.x] = {
        x: rack.x,
        y: rack.y,
        type: CELL_TYPES.RACK,
        meta: { ...rack },
      }
    }
  })

  // 6. Dynamic Simulated Obstacles (e.g. dropped boxes)
  dynamicObstacles.forEach((obs) => {
    if (obs.x >= 0 && obs.x < GRID_SIZE && obs.y >= 0 && obs.y < GRID_SIZE) {
      // Only place on free cells
      if (grid[obs.y][obs.x].type === CELL_TYPES.FREE) {
        grid[obs.y][obs.x] = {
          x: obs.x,
          y: obs.y,
          type: CELL_TYPES.OBSTACLE,
          meta: { ...obs },
        }
      }
    }
  })

  return grid
}

/**
 * Heuristic Function: Octile Distance (Allows 8-directional moves with diagonal cost sqrt(2))
 */
function octileHeuristic(a, b) {
  const dx = Math.abs(a.x - b.x)
  const dy = Math.abs(a.y - b.y)
  const D = 1.0
  const D2 = Math.SQRT2
  return D * (dx + dy) + (D2 - 2 * D) * Math.min(dx, dy)
}

/**
 * Determines if a cell object in the 2D grid is walkable
 *
 * @param {Array<Array<Object>>} grid - 2D grid array of cell objects
 * @param {number} x - x coordinate
 * @param {number} y - y coordinate
 * @param {{x: number, y: number}|null} goal - optional target node (can be treated as walkable if target)
 */
function isCellWalkable(grid, x, y, goal = null) {
  if (x < 0 || x >= GRID_SIZE || y < 0 || y >= GRID_SIZE) return false
  const cell = grid[y][x]

  // If this cell is the designated goal, allow path to connect to it!
  if (goal && goal.x === x && goal.y === y) return true

  // Standard passable types: FREE aisle, DOCK bay, or CHARGING bay
  return (
    cell.type === CELL_TYPES.FREE ||
    cell.type === CELL_TYPES.DOCK ||
    cell.type === CELL_TYPES.CHARGING
  )
}

/**
 * Finds the best walkable adjacent neighbor cell to deliver goods to a target Rack
 */
export function getAdjacentDeliveryNode(grid, targetX, targetY) {
  const candidates = [
    { x: targetX, y: targetY - 1 }, // Below
    { x: targetX, y: targetY + 1 }, // Above
    { x: targetX - 1, y: targetY }, // Left
    { x: targetX + 1, y: targetY }, // Right
  ]

  for (const c of candidates) {
    if (isCellWalkable(grid, c.x, c.y)) {
      return c
    }
  }

  // Fallback to target cell itself
  return { x: targetX, y: targetY }
}

/**
 * A* (A-Star) Pathfinding Algorithm over the Object-Based 2D Grid
 *
 * @param {Array<Array<Object>>} grid - 2D Grid array of { x, y, type, meta }
 * @param {{x: number, y: number}} start - Start coordinate { x, y } (AGV Docking Bay)
 * @param {{x: number, y: number}} goal - Goal coordinate { x, y } (Target Rack or Delivery Slot)
 * @param {boolean} allowDiagonal - 8-directional movement flag (default: true)
 * @returns {{
 *   found: boolean,
 *   path: Array<{x: number, y: number}>,
 *   worldPath: Array<{x: number, z: number}>,
 *   nodesExplored: number,
 *   cost: number,
 *   executionTimeMs: number
 * }}
 */
export function findAStarPathOnObjectGrid(grid, start, goal, allowDiagonal = true) {
  const startTime = performance.now()

  if (!start || !goal) {
    return { found: false, path: [], worldPath: [], nodesExplored: 0, cost: 0, executionTimeMs: 0 }
  }

  const cardinalOffsets = [
    { dx: 0, dy: 1, cost: 1.0 },
    { dx: 0, dy: -1, cost: 1.0 },
    { dx: 1, dy: 0, cost: 1.0 },
    { dx: -1, dy: 0, cost: 1.0 },
  ]

  const diagonalOffsets = [
    { dx: 1, dy: 1, cost: Math.SQRT2 },
    { dx: 1, dy: -1, cost: Math.SQRT2 },
    { dx: -1, dy: 1, cost: Math.SQRT2 },
    { dx: -1, dy: -1, cost: Math.SQRT2 },
  ]

  const neighborOffsets = allowDiagonal
    ? [...cardinalOffsets, ...diagonalOffsets]
    : cardinalOffsets

  const key = (x, y) => `${x},${y}`

  const openSet = new Map()
  const closedSet = new Set()
  const cameFrom = new Map()

  const gScore = new Map()
  const fScore = new Map()

  const startKey = key(start.x, start.y)
  const goalKey = key(goal.x, goal.y)

  gScore.set(startKey, 0)
  fScore.set(startKey, octileHeuristic(start, goal))

  openSet.set(startKey, { x: start.x, y: start.y })

  let nodesExplored = 0

  while (openSet.size > 0) {
    // Select node with lowest fScore
    let current = null
    let minF = Infinity
    for (const [k, node] of openSet.entries()) {
      const f = fScore.get(k) ?? Infinity
      if (f < minF) {
        minF = f
        current = node
      }
    }

    if (!current) break

    const currentKey = key(current.x, current.y)

    // Goal reached
    if (current.x === goal.x && current.y === goal.y) {
      const path = []
      let curr = current
      while (curr) {
        path.unshift({ x: curr.x, y: curr.y })
        curr = cameFrom.get(key(curr.x, curr.y))
      }

      const worldPath = path.map((pt) => gridToWorld(pt.x, pt.y))
      const executionTimeMs = +(performance.now() - startTime).toFixed(2)

      return {
        found: true,
        path,
        worldPath,
        nodesExplored,
        cost: +gScore.get(goalKey).toFixed(2),
        executionTimeMs,
      }
    }

    openSet.delete(currentKey)
    closedSet.add(currentKey)
    nodesExplored++

    for (const offset of neighborOffsets) {
      const nx = current.x + offset.dx
      const ny = current.y + offset.dy
      const neighborKey = key(nx, ny)

      if (closedSet.has(neighborKey)) continue

      if (!isCellWalkable(grid, nx, ny, goal)) continue

      // Corner cutting protection for diagonal transitions
      if (offset.dx !== 0 && offset.dy !== 0) {
        const side1Walkable = isCellWalkable(grid, current.x + offset.dx, current.y, goal)
        const side2Walkable = isCellWalkable(grid, current.x, current.y + offset.dy, goal)
        if (!side1Walkable || !side2Walkable) continue
      }

      const tentativeG = gScore.get(currentKey) + offset.cost

      if (!gScore.has(neighborKey) || tentativeG < gScore.get(neighborKey)) {
        cameFrom.set(neighborKey, current)
        gScore.set(neighborKey, tentativeG)
        const newF = tentativeG + octileHeuristic({ x: nx, y: ny }, goal)
        fScore.set(neighborKey, newF)

        if (!openSet.has(neighborKey)) {
          openSet.set(neighborKey, { x: nx, y: ny })
        }
      }
    }
  }

  // Not found
  const executionTimeMs = +(performance.now() - startTime).toFixed(2)
  return {
    found: false,
    path: [],
    worldPath: [],
    nodesExplored,
    cost: 0,
    executionTimeMs,
  }
}
