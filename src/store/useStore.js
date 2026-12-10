import { create } from 'zustand'
import * as THREE from 'three'
import {
  GRID_SIZE,
  CELL_TYPES,
  FIXED_INFRASTRUCTURE,
  AGV_DOCK_MAPPING,
  DEFAULT_RACKS,
  buildObjectGrid,
  getAdjacentDeliveryNode,
  findAStarPathOnObjectGrid,
  gridToWorld,
} from '../utils/pathfinding'

export const SKU_CONFIGS = {
  'SKU-RED': {
    name: 'Chemical & Hazmat Packs',
    color: '#ef4444',
    agvId: 'AGV-RED',
    targetRack: 'Rack R-01 (Chemicals & Hazmat)',
    targetQuota: 24,
    angle: Math.PI / 2, // 90 deg (North)
    position: [-2.0, 0, 2.0], // Sync with D1 (8, 12) -> wx = -2, wz = 2
  },
  'SKU-BLUE': {
    name: 'Precision Micro-Electronics',
    color: '#3b82f6',
    agvId: 'AGV-BLUE',
    targetRack: 'Rack R-02 (Electronics Clean-Bay)',
    targetQuota: 30,
    angle: 0.65, // ~37 deg (North-East)
    position: [0.0, 0, 1.0], // Sync with D2 (10, 11) -> wx = 0, wz = 1
  },
  'SKU-GREEN': {
    name: 'Bio-Medical Supplies',
    color: '#10b981',
    agvId: 'AGV-GREEN',
    targetRack: 'Rack R-03 (Cold-Chain Medical)',
    targetQuota: 20,
    angle: -0.45, // ~-26 deg (South-East)
    position: [0.0, 0, -1.0], // Sync with D3 (10, 9) -> wx = 0, wz = -1
  },
  'SKU-YELLOW': {
    name: 'Automotive Sub-Assemblies',
    color: '#f59e0b',
    agvId: 'AGV-YELLOW',
    targetRack: 'Rack R-04 (Heavy Staging Bay)',
    targetQuota: 25,
    angle: -Math.PI / 2, // -90 deg (South)
    position: [-2.0, 0, -2.0], // Sync with D4 (8, 8) -> wx = -2, wz = -2
  },
}

export const getAGVShortName = (agvId) => {
  switch (agvId) {
    case 'AGV-RED':
      return 'AGV Alpha'
    case 'AGV-BLUE':
      return 'AGV Beta'
    case 'AGV-GREEN':
      return 'AGV Gamma'
    case 'AGV-YELLOW':
      return 'AGV Delta'
    default:
      return agvId
  }
}

// Generate smooth 3D CatmullRom trajectory points
export function generateTrajectoryPoints(start, arcHeight, end, numPoints = 40) {
  const p0 = new THREE.Vector3(...start)
  const p2 = new THREE.Vector3(...end)
  const midX = (p0.x + p2.x) / 2
  const midZ = (p0.z + p2.z) / 2
  const p1 = new THREE.Vector3(midX, arcHeight, midZ)

  const curve = new THREE.CatmullRomCurve3([
    p0,
    new THREE.Vector3(p0.x, p0.y + 0.6, p0.z),
    p1,
    new THREE.Vector3(p2.x, p2.y + 0.5, p2.z),
    p2,
  ])

  return curve.getPoints(numPoints).map((p) => [p.x, p.y, p.z])
}

// Initialize object-based grid and baseline A* routes
const initialGrid = buildObjectGrid(DEFAULT_RACKS, [])
const initialPlannedPaths = {
  'AGV-RED': findAStarPathOnObjectGrid(
    initialGrid,
    AGV_DOCK_MAPPING['AGV-RED'],
    getAdjacentDeliveryNode(initialGrid, 8, 17)
  ),
  'AGV-BLUE': findAStarPathOnObjectGrid(
    initialGrid,
    AGV_DOCK_MAPPING['AGV-BLUE'],
    getAdjacentDeliveryNode(initialGrid, 17, 15)
  ),
  'AGV-GREEN': findAStarPathOnObjectGrid(
    initialGrid,
    AGV_DOCK_MAPPING['AGV-GREEN'],
    getAdjacentDeliveryNode(initialGrid, 17, 7)
  ),
  'AGV-YELLOW': findAStarPathOnObjectGrid(
    initialGrid,
    AGV_DOCK_MAPPING['AGV-YELLOW'],
    getAdjacentDeliveryNode(initialGrid, 8, 3)
  ),
}

export const useStore = create((set, get) => ({
  // Navigation
  activeTab: 'realtime', // 'realtime' | 'pathfinding' | 'training' | 'inventory' | 'analytics'
  setActiveTab: (tab) => set({ activeTab: tab }),

  // System status & KPIs
  systemStatus: 'ONLINE', // 'ONLINE' | 'STANDBY'
  toggleSystemStatus: () =>
    set((state) => {
      const next = state.systemStatus === 'ONLINE' ? 'STANDBY' : 'ONLINE'
      get().addLog(`Hệ thống chuyển sang: ${next}`, next === 'ONLINE' ? 'success' : 'warn')
      return { systemStatus: next }
    }),

  conveyorRunning: true,
  toggleConveyor: () =>
    set((state) => {
      const next = !state.conveyorRunning
      get().addLog(`Băng chuyền ${next ? 'HOẠT ĐỘNG' : 'TẠM DỪNG'}`, next ? 'info' : 'warn')
      return { conveyorRunning: next }
    }),

  throughput: 48,
  systemEfficiency: 99.6,

  // Camera views
  cameraView: 'isometric', // 'isometric' | 'arm' | 'agv' | 'top'
  setCameraView: (view) => set({ cameraView: view }),

  // In-Scene Raycast Inspection
  inspectedObject: null,
  setInspectedObject: (id) => set({ inspectedObject: id }),
  clearInspectedObject: () => set({ inspectedObject: null }),

  // 1. Robot ARM Telemetry Data
  robotArm: {
    name: 'KUKA-KR16 Industrial Sorter',
    uptimeSeconds: 8850,
    ordersCompleted: 172,
    temperature: 49.8,
    status: 'ACTIVE_SORTING',
    skusHandled: {
      'SKU-RED': 44,
      'SKU-BLUE': 52,
      'SKU-GREEN': 38,
      'SKU-YELLOW': 38,
    },
  },

  // 2. 4 AGVs Data
  agvs: {
    'AGV-RED': {
      id: 'AGV-RED',
      name: 'AGV Alpha #01',
      skuTarget: 'SKU-RED',
      color: '#ef4444',
      battery: 92.8,
      tripsCompleted: 17,
      targetRack: 'R-RED-01',
      targetQuota: 24,
      currentLoad: 0,
      maxCapacity: 4,
      totalDelivered: 68,
      status: 'DOCK_READY',
      bayName: 'Dock D1 (North - Alpha)',
      position: [-2.0, 0, 2.0],
      rotation: [0, 0, 0],
    },
    'AGV-BLUE': {
      id: 'AGV-BLUE',
      name: 'AGV Beta #02',
      skuTarget: 'SKU-BLUE',
      color: '#3b82f6',
      battery: 88.4,
      tripsCompleted: 21,
      targetRack: 'R-BLU-01',
      targetQuota: 30,
      currentLoad: 1,
      maxCapacity: 4,
      totalDelivered: 84,
      status: 'DOCK_READY',
      bayName: 'Dock D2 (East - Beta)',
      position: [0.0, 0, 1.0],
      rotation: [0, -Math.PI / 4, 0],
    },
    'AGV-GREEN': {
      id: 'AGV-GREEN',
      name: 'AGV Gamma #03',
      skuTarget: 'SKU-GREEN',
      color: '#10b981',
      battery: 90.5,
      tripsCompleted: 14,
      targetRack: 'R-GRN-01',
      targetQuota: 20,
      currentLoad: 0,
      maxCapacity: 4,
      totalDelivered: 56,
      status: 'DOCK_READY',
      bayName: 'Dock D3 (South-East - Gamma)',
      position: [0.0, 0, -1.0],
      rotation: [0, -Math.PI / 2, 0],
    },
    'AGV-YELLOW': {
      id: 'AGV-YELLOW',
      name: 'AGV Delta #04',
      skuTarget: 'SKU-YELLOW',
      color: '#f59e0b',
      battery: 85.2,
      tripsCompleted: 16,
      targetRack: 'R-YEL-01',
      targetQuota: 25,
      currentLoad: 2,
      maxCapacity: 4,
      totalDelivered: 64,
      status: 'DOCK_READY',
      bayName: 'Dock D4 (South - Delta)',
      position: [-2.0, 0, -2.0],
      rotation: [0, Math.PI, 0],
    },
  },

  // 3. Saved Trajectory Curves for Robot Arm Path Planning
  trajectories: {
    'AGV-RED': {
      start: [-1.25, 1.0, 0],
      arcHeight: 2.5,
      end: [-2.0, 0.9, 2.0],
      points: generateTrajectoryPoints([-1.25, 1.0, 0], 2.5, [-2.0, 0.9, 2.0]),
    },
    'AGV-BLUE': {
      start: [-1.25, 1.0, 0],
      arcHeight: 2.6,
      end: [0.0, 0.9, 1.0],
      points: generateTrajectoryPoints([-1.25, 1.0, 0], 2.6, [0.0, 0.9, 1.0]),
    },
    'AGV-GREEN': {
      start: [-1.25, 1.0, 0],
      arcHeight: 2.6,
      end: [0.0, 0.9, -1.0],
      points: generateTrajectoryPoints([-1.25, 1.0, 0], 2.6, [0.0, 0.9, -1.0]),
    },
    'AGV-YELLOW': {
      start: [-1.25, 1.0, 0],
      arcHeight: 2.5,
      end: [-2.0, 0.9, -2.0],
      points: generateTrajectoryPoints([-1.25, 1.0, 0], 2.5, [-2.0, 0.9, -2.0]),
    },
  },

  // 4. Arm Calibration / Training Mode State
  trainingTargetAGV: 'AGV-RED',
  trainingArcHeight: 2.5,
  trainingJoints: {
    basePan: 0,
    shoulderTilt: 0,
    elbowAngle: 0,
    wristAngle: 0,
  },
  isPreviewingTrajectory: false,

  setTrainingTargetAGV: (agvId) => {
    const traj = get().trajectories[agvId]
    set({
      trainingTargetAGV: agvId,
      trainingArcHeight: traj?.arcHeight || 2.5,
    })
  },

  setTrainingArcHeight: (height) => {
    const agvId = get().trainingTargetAGV
    const currentTraj = get().trajectories[agvId]
    const updatedPoints = generateTrajectoryPoints(currentTraj.start, height, currentTraj.end)
    set({
      trainingArcHeight: height,
      trajectories: {
        ...get().trajectories,
        [agvId]: {
          ...currentTraj,
          arcHeight: height,
          points: updatedPoints,
        },
      },
    })
  },

  setTrainingJoint: (joint, val) =>
    set((state) => ({
      trainingJoints: {
        ...state.trainingJoints,
        [joint]: val,
      },
    })),

  setPreviewingTrajectory: (val) => set({ isPreviewingTrajectory: val }),

  saveTrajectory: (agvId, arcHeight) => {
    const currentTraj = get().trajectories[agvId]
    const updatedPoints = generateTrajectoryPoints(currentTraj.start, arcHeight, currentTraj.end)
    set((state) => ({
      trajectories: {
        ...state.trajectories,
        [agvId]: {
          ...currentTraj,
          arcHeight,
          points: updatedPoints,
        },
      },
    }))
    get().addLog(`Đã lưu quỹ đạo chuyển động CatmullRom cho ${agvId} (Đỉnh độ cao: ${arcHeight}m)`, 'success')
  },

  // ========================================================
  // 5. ADVANCED 2D GRID, OBJECT SCHEMA, RACK CRUD & A* ROUTING
  // ========================================================
  racks: DEFAULT_RACKS,
  dynamicObstacles: [],
  warehouseGrid: initialGrid,
  plannedPaths: initialPlannedPaths,
  selectedPlanningAGV: 'AGV-RED',
  selectedTargetRackId: 'R-RED-01',
  allowDiagonalMovement: true,
  isSimulationClickToRoute: true, // Master Toggle: "Simulation Mode: Click-to-Route"
  inspectedRack: null, // Full metadata popover for clicked rack
  rackModal: null, // { mode: 'create' | 'edit', rack: null | Object }

  // CLO3: NODE LOCKING (MUTEX) & TRAFFIC CONTROL STATE
  lockedNodes: {}, // Map of "${x},${y}" => agvId (e.g. { '8,12': 'AGV-RED' })

  // Toggle Simulation Mode: Click-to-Route
  setIsSimulationClickToRoute: (val) => {
    set({ isSimulationClickToRoute: val })
    get().addLog(`Chế độ Click-to-Route Simulation: ${val ? 'BẬT' : 'TẮT'}`, val ? 'info' : 'warn')
  },

  setInspectedRack: (rack) => set({ inspectedRack: rack }),
  clearInspectedRack: () => set({ inspectedRack: null }),

  openRackModal: (mode = 'create', rack = null) => set({ rackModal: { mode, rack } }),
  closeRackModal: () => set({ rackModal: null }),

  setSelectedPlanningAGV: (agvId) => set({ selectedPlanningAGV: agvId }),
  setSelectedTargetRackId: (rackId) => set({ selectedTargetRackId: rackId }),
  setAllowDiagonalMovement: (val) => set({ allowDiagonalMovement: val }),

  // RACK CRUD: Add New Rack
  addRack: (newRack) => {
    const { racks, dynamicObstacles, warehouseGrid } = get()
    // Validate position within bounds and cell is free
    if (newRack.x < 0 || newRack.x >= GRID_SIZE || newRack.y < 0 || newRack.y >= GRID_SIZE) {
      get().addLog(`Tọa độ kệ (${newRack.x}, ${newRack.y}) nằm ngoài phạm vi kho!`, 'warn')
      return false
    }

    const currentCell = warehouseGrid[newRack.y][newRack.x]
    if (currentCell.type !== CELL_TYPES.FREE) {
      get().addLog(`Ô (${newRack.x}, ${newRack.y}) đã bị chiếm dụng bởi ${currentCell.type}!`, 'warn')
      return false
    }

    const updatedRacks = [...racks, newRack]
    const updatedGrid = buildObjectGrid(updatedRacks, dynamicObstacles)
    set({
      racks: updatedRacks,
      warehouseGrid: updatedGrid,
      rackModal: null,
    })
    get().addLog(`Đã thêm mới kệ lưu trữ [${newRack.id}] tại ô (${newRack.x}, ${newRack.y})`, 'success')
    return true
  },

  // RACK CRUD: Update Existing Rack
  updateRack: (id, updatedFields) => {
    const { racks, dynamicObstacles } = get()
    const updatedRacks = racks.map((r) => (r.id === id ? { ...r, ...updatedFields } : r))
    const updatedGrid = buildObjectGrid(updatedRacks, dynamicObstacles)
    set({
      racks: updatedRacks,
      warehouseGrid: updatedGrid,
      inspectedRack: updatedRacks.find((r) => r.id === id) || null,
      rackModal: null,
    })
    get().addLog(`Đã cập nhật thông tin kệ lưu trữ [${id}]`, 'info')
    return true
  },

  // RACK CRUD: Delete Rack
  deleteRack: (id) => {
    const { racks, dynamicObstacles } = get()
    const updatedRacks = racks.filter((r) => r.id !== id)
    const updatedGrid = buildObjectGrid(updatedRacks, dynamicObstacles)
    set({
      racks: updatedRacks,
      warehouseGrid: updatedGrid,
      inspectedRack: null,
    })
    get().addLog(`Đã xóa kệ [${id}] khỏi mặt bằng kho`, 'warn')
  },

  // AUTO-GENERATED OBSTACLES: Spawns 3 to 5 temporary obstacle cells (dropped boxes) on valid free paths
  simulateEnvironmentEvents: () => {
    const { racks, warehouseGrid } = get()
    const numObstacles = Math.floor(Math.random() * 3) + 3 // 3 to 5 obstacles

    // Find all currently free cells
    const freeCells = []
    for (let y = 1; y < GRID_SIZE - 1; y++) {
      for (let x = 1; x < GRID_SIZE - 1; x++) {
        if (warehouseGrid[y][x].type === CELL_TYPES.FREE) {
          freeCells.push({ x, y })
        }
      }
    }

    // Randomly pick unique free cells
    const selected = []
    const usedIndices = new Set()
    while (selected.length < numObstacles && usedIndices.size < freeCells.length) {
      const idx = Math.floor(Math.random() * freeCells.length)
      if (!usedIndices.has(idx)) {
        usedIndices.add(idx)
        const cell = freeCells[idx]
        selected.push({
          id: `OBS-${selected.length + 1}`,
          x: cell.x,
          y: cell.y,
          name: 'Kiện Hàng Rơi / Vật Cản Đột Xuất',
        })
      }
    }

    const updatedGrid = buildObjectGrid(racks, selected)
    set({
      dynamicObstacles: selected,
      warehouseGrid: updatedGrid,
    })
    get().addLog(
      `Mô phỏng sự cố: Đã xuất hiện ${selected.length} kiện hàng rơi ngẫu nhiên cản trở đường đi!`,
      'warn'
    )
  },

  // Clear Dynamic Obstacles
  clearDynamicObstacles: () => {
    const { racks } = get()
    const updatedGrid = buildObjectGrid(racks, [])
    set({
      dynamicObstacles: [],
      warehouseGrid: updatedGrid,
    })
    get().addLog('Đã dọn sạch toàn bộ kiện hàng rơi và chướng ngại vật ngẫu nhiên', 'info')
  },

  // 1-CLICK PATHFINDING SIMULATION:
  // When a user clicks ANY rack on the 2D grid:
  // 1. Reads rack metadata -> assignedAGV
  // 2. Gets fixed Docking Bay (Start Node) for that AGV
  // 3. Executes A* algorithm to reach the clicked rack avoiding infrastructure & obstacles
  // 4. Immediately saves and visualizes the trajectory
  routeToRack: (rack) => {
    const { warehouseGrid, allowDiagonalMovement } = get()
    const agvId = rack.assignedAGV || 'AGV-RED'
    const startNode = AGV_DOCK_MAPPING[agvId] || AGV_DOCK_MAPPING['AGV-RED']

    // Destination delivery node: adjacent walkable cell to the rack
    const deliveryNode = getAdjacentDeliveryNode(warehouseGrid, rack.x, rack.y)

    const result = findAStarPathOnObjectGrid(
      warehouseGrid,
      startNode,
      deliveryNode,
      allowDiagonalMovement
    )

    if (result.found) {
      set((state) => ({
        selectedPlanningAGV: agvId,
        selectedTargetRackId: rack.id,
        inspectedRack: rack,
        plannedPaths: {
          ...state.plannedPaths,
          [agvId]: result,
        },
      }))
      get().addLog(
        `1-Click A*: ${agvId} -> ${rack.id} (${rack.type}). Lộ trình: ${result.path.length} bước (${result.cost}m, ${result.executionTimeMs}ms)`,
        'success'
      )
    } else {
      set({
        selectedPlanningAGV: agvId,
        selectedTargetRackId: rack.id,
        inspectedRack: rack,
      })
      get().addLog(
        `A* Cảnh Báo: Không tìm thấy đường từ ${startNode.id} tới kệ [${rack.id}] do bị vật cản bao vây!`,
        'warn'
      )
    }

    return result
  },

  // Manual Trigger A* for current selected AGV & Target Rack
  calculateAStarRoute: () => {
    const {
      warehouseGrid,
      racks,
      selectedPlanningAGV,
      selectedTargetRackId,
      allowDiagonalMovement,
    } = get()

    const rack = racks.find((r) => r.id === selectedTargetRackId) || racks[0]
    if (!rack) return

    return get().routeToRack(rack)
  },

  // Reset entire grid and restore default racks
  resetWarehouseGrid: () => {
    const cleanGrid = buildObjectGrid(DEFAULT_RACKS, [])
    const cleanPaths = {
      'AGV-RED': findAStarPathOnObjectGrid(
        cleanGrid,
        AGV_DOCK_MAPPING['AGV-RED'],
        getAdjacentDeliveryNode(cleanGrid, 8, 17)
      ),
      'AGV-BLUE': findAStarPathOnObjectGrid(
        cleanGrid,
        AGV_DOCK_MAPPING['AGV-BLUE'],
        getAdjacentDeliveryNode(cleanGrid, 17, 15)
      ),
      'AGV-GREEN': findAStarPathOnObjectGrid(
        cleanGrid,
        AGV_DOCK_MAPPING['AGV-GREEN'],
        getAdjacentDeliveryNode(cleanGrid, 17, 7)
      ),
      'AGV-YELLOW': findAStarPathOnObjectGrid(
        cleanGrid,
        AGV_DOCK_MAPPING['AGV-YELLOW'],
        getAdjacentDeliveryNode(cleanGrid, 8, 3)
      ),
    }

    set({
      racks: DEFAULT_RACKS,
      dynamicObstacles: [],
      warehouseGrid: cleanGrid,
      plannedPaths: cleanPaths,
      inspectedRack: null,
    })
    get().addLog('Đã hoàn nguyên sơ đồ kho về cấu hình mặc định', 'info')
  },

  // 6. IN-APP INVENTORY IMPORT & SYNC (CLO2 EXCEL IMPORT)
  syncInventoryData: (parsedData) => {
    if (!Array.isArray(parsedData) || parsedData.length === 0) {
      get().addLog('Tệp Excel không chứa dữ liệu hợp lệ!', 'warn')
      return { success: false, message: 'Dữ liệu rỗng' }
    }

    const { racks, dynamicObstacles, agvs, robotArm } = get()
    let updatedCount = 0
    const updatedRacks = [...racks]
    const updatedAgvs = { ...agvs }
    const updatedSkusHandled = { ...robotArm.skusHandled }

    parsedData.forEach((row) => {
      // Recognize keys flexibly (either export column names or short keys)
      const rackId = row['Rack ID'] || row['id'] || row['RackID'] || row['rackId']
      if (!rackId) return

      const existingIndex = updatedRacks.findIndex((r) => r.id === rackId)

      const skuCode = row['SKU Code'] || row['sku'] || row['SKU']
      const category = row['Category'] || row['type'] || row['Type']
      const targetAGV = row['Target AGV'] || row['assignedAGV'] || row['AGV']
      const curCapRaw = row['Current Capacity'] ?? row['capacityCurrent'] ?? row['current']
      const maxCapRaw = row['Max Capacity'] ?? row['capacityMax'] ?? row['max']
      const processedRaw = row['Processed Count'] ?? row['processed'] ?? row['count']

      const currentCap = curCapRaw !== undefined ? parseInt(curCapRaw, 10) : undefined
      const maxCap = maxCapRaw !== undefined ? parseInt(maxCapRaw, 10) : undefined
      const processedCount = processedRaw !== undefined ? parseInt(processedRaw, 10) : undefined

      if (existingIndex >= 0) {
        const rack = updatedRacks[existingIndex]
        updatedRacks[existingIndex] = {
          ...rack,
          sku: skuCode || rack.sku,
          type: category || rack.type,
          assignedAGV: targetAGV || rack.assignedAGV,
          capacity: {
            current: !isNaN(currentCap) ? currentCap : rack.capacity.current,
            max: !isNaN(maxCap) ? maxCap : rack.capacity.max,
          },
        }
        updatedCount++
      }

      // Sync AGV target SKU
      if (targetAGV && skuCode && updatedAgvs[targetAGV]) {
        updatedAgvs[targetAGV] = {
          ...updatedAgvs[targetAGV],
          skuTarget: skuCode,
        }
      }

      // Sync Processed Count for robotArm
      if (skuCode && processedCount !== undefined && !isNaN(processedCount)) {
        updatedSkusHandled[skuCode] = processedCount
      }
    })

    // Rebuild 2D warehouseGrid with new racks
    const updatedGrid = buildObjectGrid(updatedRacks, dynamicObstacles)

    set({
      racks: updatedRacks,
      warehouseGrid: updatedGrid,
      agvs: updatedAgvs,
      robotArm: {
        ...robotArm,
        skusHandled: updatedSkusHandled,
      },
    })

    get().addLog(`Đã đồng bộ thành công ${updatedCount} mục dữ liệu kho từ file Excel!`, 'success')
    return { success: true, count: updatedCount }
  },

  // Logs stream
  logs: [
    { id: 1, time: '21:28:00', text: 'Khởi tạo ma trận kho 2D đối tượng có Metadata', type: 'info' },
    { id: 2, time: '21:28:15', text: 'Cố định cơ sở hạ tầng: Robot Arm, Băng chuyền CV, Trạm sạc CS, Trạm đỗ D1-D4', type: 'success' },
    { id: 3, time: '21:28:30', text: 'Kích hoạt chế độ 1-Click Pathfinding Simulation Mode', type: 'info' },
  ],

  addLog: (text, type = 'info') =>
    set((state) => {
      const now = new Date()
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`
      const newEntry = {
        id: Date.now() + Math.random(),
        time: timeStr,
        text,
        type,
      }
      return {
        logs: [newEntry, ...state.logs.slice(0, 39)],
      }
    }),

  // Hook called when Robot Arm places an item on a specific AGV
  onItemPlacedOnAGV: (agvId, sku) => {
    const state = get()
    const targetAGV = state.agvs[agvId]
    if (!targetAGV) return

    const newLoad = targetAGV.currentLoad + 1
    const isFull = newLoad >= targetAGV.maxCapacity

    const updatedAGV = {
      ...targetAGV,
      currentLoad: isFull ? targetAGV.maxCapacity : newLoad,
      status: isFull ? 'FULL' : 'DOCK_READY',
    }

    const updatedRobot = {
      ...state.robotArm,
      ordersCompleted: state.robotArm.ordersCompleted + 1,
      skusHandled: {
        ...state.robotArm.skusHandled,
        [sku]: (state.robotArm.skusHandled[sku] || 0) + 1,
      },
    }

    set({
      robotArm: updatedRobot,
      agvs: {
        ...state.agvs,
        [agvId]: updatedAGV,
      },
    })

    if (isFull) {
      // CLO3: Validate capacity before dispatching
      get().validateAndDispatchAGV(agvId)
    } else {
      get().addLog(`Phân loại thành công: 1 kiện ${sku} -> ${targetAGV.name} (${newLoad}/4)`, 'success')
    }
  },

  // ========================================================
  // CLO3: NODE LOCKING (MUTEX) & TRAFFIC CONTROL ON 2D GRID
  // ========================================================
  requestGridNodeLock: (agvId, currentCoord, nextCoord) => {
    const state = get()
    const { lockedNodes, agvs } = state
    const agv = agvs[agvId]
    const agvName = getAGVShortName(agvId)

    const nextKey = nextCoord ? `${nextCoord.x},${nextCoord.y}` : null
    const currentKey = currentCoord ? `${currentCoord.x},${currentCoord.y}` : null

    // Check if nextCoord is locked by another AGV
    if (nextKey && lockedNodes[nextKey] && lockedNodes[nextKey] !== agvId) {
      if (agv?.status !== 'WAITING') {
        get().setAGVStatus(agvId, 'WAITING')
        get().addLog(`[WARNING] Traffic conflict at [${nextCoord.x}, ${nextCoord.y}]. ${agvName} waiting.`, 'warn')
      }
      return false
    }

    // Check if currentCoord is occupied by another AGV
    if (currentKey && lockedNodes[currentKey] && lockedNodes[currentKey] !== agvId) {
      if (agv?.status !== 'WAITING') {
        get().setAGVStatus(agvId, 'WAITING')
        get().addLog(`[WARNING] Traffic conflict at [${currentCoord.x}, ${currentCoord.y}]. ${agvName} waiting.`, 'warn')
      }
      return false
    }

    const wasWaiting = agv?.status === 'WAITING'

    // Update node locks: clear previous locks held by this AGV, assign currentKey and nextKey
    const updatedLocks = { ...lockedNodes }
    for (const k in updatedLocks) {
      if (updatedLocks[k] === agvId) {
        delete updatedLocks[k]
      }
    }
    if (currentKey) updatedLocks[currentKey] = agvId
    if (nextKey) updatedLocks[nextKey] = agvId

    const updates = { lockedNodes: updatedLocks }

    if (wasWaiting) {
      get().addLog(`[INFO] ${agvName} resumed routing.`, 'info')
      const restoredStatus = agv.currentLoad > 0 ? 'DISPATCHING' : 'RETURNING'
      updates.agvs = {
        ...agvs,
        [agvId]: {
          ...agv,
          status: restoredStatus,
        },
      }
    }

    set(updates)
    return true
  },

  releaseGridNodeLocks: (agvId) => {
    const { lockedNodes } = get()
    const updatedLocks = { ...lockedNodes }
    let changed = false
    for (const k in updatedLocks) {
      if (updatedLocks[k] === agvId) {
        delete updatedLocks[k]
        changed = true
      }
    }
    if (changed) {
      set({ lockedNodes: updatedLocks })
    }
  },

  // ========================================================
  // CLO3: CAPACITY CONFLICT LOGIC (OVERFLOW PREVENTION)
  // ========================================================
  validateAndDispatchAGV: (agvId) => {
    const { agvs, racks, routeToRack, addLog, setAGVStatus } = get()
    const agv = agvs[agvId]
    if (!agv) return false
    const agvName = getAGVShortName(agvId)

    // Find assigned or current target rack
    let targetRack = racks.find((r) => r.id === agv.targetRackId)
    if (!targetRack) {
      targetRack =
        racks.find((r) => r.sku === agv.skuTarget && r.assignedAGV === agvId) ||
        racks.find((r) => r.sku === agv.skuTarget) ||
        racks[0]
    }

    // Check Capacity: current vs max
    if (targetRack.capacity.current >= targetRack.capacity.max) {
      // 1. MUST NOT dispatch the AGV
      // 2. Trigger "Capacity Conflict Error"
      // 3. Search the Rack array for the next available Rack that accepts the same SKU
      const fallbackRack = racks.find(
        (r) => r.sku === agv.skuTarget && r.id !== targetRack.id && r.capacity.current < r.capacity.max
      )

      if (fallbackRack) {
        addLog(`[ERROR] Rack ${targetRack.id} FULL. Rerouting ${agvName} to ${fallbackRack.id}.`, 'error')
        set((state) => ({
          agvs: {
            ...state.agvs,
            [agvId]: {
              ...state.agvs[agvId],
              targetRackId: fallbackRack.id,
              targetRack: `${fallbackRack.id} (${fallbackRack.type})`,
              status: 'DISPATCHING',
            },
          },
        }))
        // Recalculate A* route to fallback rack
        routeToRack(fallbackRack)
        return true
      } else {
        addLog(`[ERROR] Rack ${targetRack.id} FULL. Không còn kệ trống cho ${agv.skuTarget}! ${agvName} chờ tại trạm.`, 'error')
        setAGVStatus(agvId, 'WAITING')
        return false
      }
    }

    // Capacity is available: proceed to dispatch
    setAGVStatus(agvId, 'DISPATCHING')
    addLog(`${agv.name} đầy tải (4/4). Xuất bến theo lộ trình A* tới [${targetRack.id}]!`, 'action')
    return true
  },

  // Interactive CLO3 Simulation Triggers
  simulateCapacityConflict: () => {
    const { racks, dynamicObstacles } = get()
    // Fill R-RED-01 to full capacity
    const updatedRacks = racks.map((r) =>
      r.id === 'R-RED-01' ? { ...r, capacity: { current: r.capacity.max, max: r.capacity.max } } : r
    )
    const updatedGrid = buildObjectGrid(updatedRacks, dynamicObstacles)
    set((state) => ({
      racks: updatedRacks,
      warehouseGrid: updatedGrid,
      agvs: {
        ...state.agvs,
        'AGV-RED': {
          ...state.agvs['AGV-RED'],
          currentLoad: 4,
          status: 'FULL',
          targetRackId: 'R-RED-01',
        },
      },
    }))
    get().addLog('Mô phỏng CLO3: Đã ép đầy tải Kệ R-RED-01 (50/50 kiện). AGV Alpha chuẩn bị xuất bến...', 'warn')

    // Trigger validation and automatic reroute
    setTimeout(() => {
      get().validateAndDispatchAGV('AGV-RED')
    }, 600)
  },

  simulateTrafficConflict: () => {
    const { agvs, setAGVStatus, addLog } = get()
    // Intentional intersection collision scenario:
    // Lock cell [10, 11] by AGV Alpha
    set((state) => ({
      lockedNodes: {
        ...state.lockedNodes,
        '10,11': 'AGV-RED',
        '10,12': 'AGV-RED',
      },
      agvs: {
        ...state.agvs,
        'AGV-BLUE': {
          ...state.agvs['AGV-BLUE'],
          status: 'WAITING',
        },
      },
    }))

    addLog('[WARNING] Traffic conflict at [10, 11]. AGV Beta waiting.', 'warn')

    // Simulate AGV Alpha clearing intersection after 3 seconds
    setTimeout(() => {
      get().releaseGridNodeLocks('AGV-RED')
      addLog('[INFO] AGV Beta resumed routing.', 'info')
      set((state) => ({
        agvs: {
          ...state.agvs,
          'AGV-BLUE': {
            ...state.agvs['AGV-BLUE'],
            status: 'DISPATCHING',
          },
        },
      }))
    }, 3000)
  },

  completeAGVTrip: (agvId) => {
    const state = get()
    const targetAGV = state.agvs[agvId]
    if (!targetAGV) return

    // Update target rack inventory
    const targetRackId = targetAGV.targetRackId || targetAGV.targetRack?.split(' ')?.[0]
    let updatedRacks = state.racks
    if (targetRackId) {
      updatedRacks = state.racks.map((r) => {
        if (r.id === targetRackId) {
          const nextCur = Math.min(r.capacity.max, (r.capacity.current || 0) + targetAGV.maxCapacity)
          return { ...r, capacity: { ...r.capacity, current: nextCur } }
        }
        return r
      })
    }

    // Release node locks upon reaching dock
    get().releaseGridNodeLocks(agvId)

    const updatedAGV = {
      ...targetAGV,
      currentLoad: 0,
      tripsCompleted: targetAGV.tripsCompleted + 1,
      totalDelivered: targetAGV.totalDelivered + targetAGV.maxCapacity,
      status: 'DOCK_READY',
      battery: Math.max(10, +(targetAGV.battery - 0.4).toFixed(1)),
    }

    set({
      racks: updatedRacks,
      agvs: {
        ...state.agvs,
        [agvId]: updatedAGV,
      },
    })

    get().addLog(`${targetAGV.name} hoàn thành chuyến giao A* và giải phóng Node Locking`, 'info')
  },

  setAGVStatus: (agvId, status) =>
    set((state) => ({
      agvs: {
        ...state.agvs,
        [agvId]: {
          ...state.agvs[agvId],
          status,
        },
      },
    })),

  // Global background ticker
  tickSecond: () => {
    set((state) => {
      const tempDelta = (Math.random() - 0.48) * 0.4
      const nextTemp = Math.min(59.8, Math.max(45.2, +(state.robotArm.temperature + tempDelta).toFixed(1)))

      const updatedAGVs = { ...state.agvs }
      for (const key in updatedAGVs) {
        if (Math.random() < 0.15) {
          updatedAGVs[key] = {
            ...updatedAGVs[key],
            battery: Math.max(10, +(updatedAGVs[key].battery - 0.05).toFixed(1)),
          }
        }
      }

      return {
        robotArm: {
          ...state.robotArm,
          uptimeSeconds: state.robotArm.uptimeSeconds + 1,
          temperature: nextTemp,
        },
        agvs: updatedAGVs,
      }
    })
  },
}))
