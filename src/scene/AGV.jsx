import React, { useRef, useState, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, Line } from '@react-three/drei'
import * as THREE from 'three'
import {
  X,
  BatteryCharging,
  RotateCcw,
  Layers,
  MapPin,
  Truck
} from 'lucide-react'
import { useStore } from '../store/useStore'

const SHELF_SLOTS = [
  { position: [-0.02, 0.58, -0.26], label: 'SLOT 01' },
  { position: [-0.02, 0.58, 0.26], label: 'SLOT 02' },
  { position: [-0.02, 1.12, -0.26], label: 'SLOT 03' },
  { position: [-0.02, 1.12, 0.26], label: 'SLOT 04' },
]

export function AGVCluster() {
  const { agvs, setAGVStatus, completeAGVTrip, systemStatus, plannedPaths } = useStore()

  return (
    <group>
      {Object.values(agvs).map((agv) => (
        <SingleAGVController
          key={agv.id}
          agv={agv}
          plannedPath={plannedPaths[agv.id]}
          setAGVStatus={setAGVStatus}
          completeAGVTrip={completeAGVTrip}
          systemStatus={systemStatus}
        />
      ))}
    </group>
  )
}

function SingleAGVController({ agv, plannedPath, setAGVStatus, completeAGVTrip, systemStatus }) {
  const { requestGridNodeLock, releaseGridNodeLocks, validateAndDispatchAGV } = useStore()
  const agvGroupRef = useRef()

  // Dynamic A* Path Tracking State
  const pathStateRef = useRef({
    waypointIndex: 0,
    direction: 1, // 1: Outbound to rack, -1: Inbound back to dock
    isDriving: false,
    delay: 0,
    currentPos: new THREE.Vector3(...agv.position),
  })

  // Format 3D waypoint coordinates from Zustand A* path
  const worldWaypoints = useMemo(() => {
    if (plannedPath && plannedPath.worldPath && plannedPath.worldPath.length > 0) {
      return plannedPath.worldPath.map((pt) => new THREE.Vector3(pt.x, 0, pt.z))
    }
    // Fallback: start to rack
    const start = new THREE.Vector3(...agv.position)
    return [start, start.clone().add(new THREE.Vector3(0, 0, 8))]
  }, [plannedPath, agv.position])

  // Ground 3D trajectory line points for visual debugging/sync
  const groundLinePoints = useMemo(() => {
    return worldWaypoints.map((p) => [p.x, 0.015, p.z])
  }, [worldWaypoints])

  useFrame((_, delta) => {
    if (systemStatus !== 'ONLINE') return

    const s = pathStateRef.current

    // Trigger dispatch when AGV is full (4/4) with CLO3 Capacity Check
    if (agv.status === 'FULL' && !s.isDriving) {
      s.delay += delta
      if (s.delay >= 0.8) {
        s.delay = 0
        const canDispatch = validateAndDispatchAGV(agv.id)
        if (canDispatch) {
          s.isDriving = true
          s.direction = 1
          s.waypointIndex = 0
        }
      }
    }

    // Manual or simulation dispatch trigger
    if (agv.status === 'DISPATCHING' && !s.isDriving) {
      s.isDriving = true
      s.direction = 1
      s.waypointIndex = 0
    }

    // A* POINT-BY-POINT MOVEMENT WITH CLO3 TRAFFIC CONTROL & NODE LOCKING
    if (s.isDriving && worldWaypoints.length > 1) {
      // 1. Check Node Locking (Mutex) on 2D Grid
      const gridPath = plannedPath?.path || []
      const currentGridNode = gridPath[s.waypointIndex] || null
      const nextIdx = s.direction === 1 ? s.waypointIndex + 1 : s.waypointIndex - 1
      const nextGridNode = (nextIdx >= 0 && nextIdx < gridPath.length) ? gridPath[nextIdx] : null

      const lockGranted = requestGridNodeLock(agv.id, currentGridNode, nextGridNode)

      // If lock was denied due to another AGV:
      if (!lockGranted) {
        // AGV status changed to WAITING; halt movement in place!
        return
      }

      const targetWp = worldWaypoints[s.waypointIndex]

      if (targetWp) {
        const moveSpeed = 4.2 * delta
        const toTarget = new THREE.Vector3().subVectors(targetWp, s.currentPos)
        const dist = toTarget.length()

        // Rotate chassis smoothly to face heading direction
        if (dist > 0.05 && agvGroupRef.current) {
          const targetHeading = Math.atan2(toTarget.x, toTarget.z)
          // Smooth slerp/lerp heading angle
          agvGroupRef.current.rotation.y = THREE.MathUtils.lerp(
            agvGroupRef.current.rotation.y,
            targetHeading,
            delta * 8
          )
        }

        if (dist <= moveSpeed) {
          // Arrived at current waypoint
          s.currentPos.copy(targetWp)

          if (s.direction === 1) {
            // Outbound to Rack
            s.waypointIndex++
            if (s.waypointIndex >= worldWaypoints.length) {
              // Reached Destination Rack!
              s.direction = -1
              s.waypointIndex = worldWaypoints.length - 1
              setAGVStatus(agv.id, 'RETURNING')
            }
          } else {
            // Returning to Dock
            s.waypointIndex--
            if (s.waypointIndex < 0) {
              // Reached Docking Bay!
              s.direction = 1
              s.waypointIndex = 0
              s.isDriving = false
              s.currentPos.set(...agv.position)

              if (agvGroupRef.current) {
                agvGroupRef.current.position.set(...agv.position)
                agvGroupRef.current.rotation.set(...agv.rotation)
              }

              completeAGVTrip(agv.id)
            }
          }
        } else {
          // Move towards target waypoint
          toTarget.normalize().multiplyScalar(moveSpeed)
          s.currentPos.add(toTarget)
        }

        // Apply updated position to 3D group
        if (agvGroupRef.current) {
          agvGroupRef.current.position.copy(s.currentPos)
        }
      }
    }
  })

  return (
    <group>
      {/* 3D Visualized A* Ground Trajectory Line */}
      {groundLinePoints.length > 1 && (
        <Line
          points={groundLinePoints}
          color={agv.color}
          lineWidth={2.5}
          dashed
          dashSize={0.4}
          dashScale={1.5}
          gapSize={0.2}
          transparent
          opacity={0.65}
        />
      )}

      {/* 3D AGV Vehicle Entity */}
      <group ref={agvGroupRef} position={agv.position} rotation={agv.rotation}>
        <AGVModel
          agv={agv}
          isMoving={pathStateRef.current.isDriving}
        />
      </group>
    </group>
  )
}

export function AGVModel({ agv, isMoving, isStaticAnchor = false }) {
  const { inspectedObject, setInspectedObject, clearInspectedObject } = useStore()
  const isInspected = inspectedObject === agv.id
  const [hovered, setHovered] = useState(false)

  const lidarRef = useRef()
  const beaconRef = useRef()
  const wheelRefs = useRef([])

  useFrame((state, delta) => {
    if (lidarRef.current) {
      lidarRef.current.rotation.y += delta * 6
    }

    if (beaconRef.current) {
      const pulse = (Math.sin(state.clock.elapsedTime * 8) + 1) / 2
      beaconRef.current.material.opacity = 0.45 + pulse * 0.55
    }

    if (isMoving && !isStaticAnchor) {
      wheelRefs.current.forEach((wheel) => {
        if (wheel) wheel.rotation.x += delta * 8
      })
    }
  })

  const handleClick = (e) => {
    e.stopPropagation()
    setInspectedObject(isInspected ? null : agv.id)
  }

  const beaconColor =
    agv.status === 'WAITING'
      ? '#ef4444'
      : agv.status === 'FULL' || agv.status === 'DISPATCHING'
      ? '#f59e0b'
      : agv.status === 'RETURNING'
      ? '#3b82f6'
      : '#10b981'

  return (
    <group>
      {/* 3D FLOATING CONFLICT STATUS BADGE OVER WAITING AGV */}
      {agv.status === 'WAITING' && (
        <Html center position={[0, 2.3, 0]} distanceFactor={10} zIndexRange={[50, 0]}>
          <div className="px-2.5 py-1 rounded-full text-[10px] font-black font-mono bg-amber-500 text-white shadow-xl border border-amber-300 animate-pulse flex items-center gap-1.5 whitespace-nowrap select-none">
            <span className="w-2 h-2 rounded-full bg-white animate-ping" />
            <span>WAITING // XUNG ĐỘT TUYẾN</span>
          </div>
        </Html>
      )}

      {/* SOLID RAYCAST HITBOX (1.6m x 1.8m x 1.9m) */}
      <mesh
        position={[0, 0.85, 0]}
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          setHovered(false)
          document.body.style.cursor = 'auto'
        }}
      >
        <boxGeometry args={[1.6, 1.8, 1.9]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* 3D IN-SCENE POPUP OVER CLICKED AGV */}
      {isInspected && (
        <Html center position={[0, 2.5, 0]} distanceFactor={10} zIndexRange={[100, 0]}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-76 bg-white/95 backdrop-blur-2xl rounded-2xl p-4 shadow-2xl border border-slate-200/90 text-slate-800 select-none animate-fadeIn font-sans"
            style={{ transform: 'translateY(-10px)', pointerEvents: 'auto' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div
                  className="w-7 h-7 rounded-lg text-white flex items-center justify-center shadow-md text-xs font-bold"
                  style={{ backgroundColor: agv.color }}
                >
                  <Truck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-xs text-slate-900 leading-tight">
                    {agv.name}
                  </h4>
                  <span className="text-[10px] font-mono text-slate-500 font-semibold">
                    {agv.bayName}
                  </span>
                </div>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  clearInspectedObject()
                }}
                className="w-6 h-6 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick KPIs */}
            <div className="grid grid-cols-3 gap-1.5 mb-2.5">
              <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-200 text-center">
                <span className="text-[9px] text-slate-400 font-medium block">Mức Pin</span>
                <span className="text-xs font-black font-mono text-emerald-600">
                  {agv.battery}%
                </span>
              </div>
              <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-200 text-center">
                <span className="text-[9px] text-slate-400 font-medium block">Số Chuyến</span>
                <span className="text-xs font-black font-mono text-slate-800">
                  {agv.tripsCompleted}
                </span>
              </div>
              <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-200 text-center">
                <span className="text-[9px] text-slate-400 font-medium block">Tải Kệ</span>
                <span className="text-xs font-black font-mono text-amber-600">
                  {agv.currentLoad}/4
                </span>
              </div>
            </div>

            {/* SKU and Rack Routing */}
            <div className="space-y-1.5 text-[11px]">
              <div className="bg-slate-50 p-2 rounded-lg border border-slate-200">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Mã Hàng Mục Tiêu</div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: agv.color }} />
                  <span className="font-bold font-mono text-slate-900">Chỉ nhận: {agv.skuTarget}</span>
                </div>
              </div>

              <div className="bg-slate-50 p-2 rounded-lg border border-slate-200">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Kệ Hàng Đích</div>
                <div className="flex items-center gap-1 text-slate-700 font-semibold mt-0.5">
                  <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                  <span className="truncate">{agv.targetRack}</span>
                </div>
              </div>

              {/* Progress */}
              <div className="bg-slate-50 p-2 rounded-lg border border-slate-200">
                <div className="flex justify-between text-[10px] font-semibold text-slate-500 mb-1">
                  <span>Tiến Độ Mục Tiêu</span>
                  <span className="font-mono text-slate-800 font-bold">
                    {agv.totalDelivered} / {agv.targetQuota * 4} kiện
                  </span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (agv.totalDelivered / (agv.targetQuota * 4)) * 100)}%`,
                      backgroundColor: agv.color,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </Html>
      )}

      {/* Docking Bay Floor Decal */}
      <group position={[0, 0.005, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.5, 1.9]} />
          <meshBasicMaterial
            color={agv.color}
            transparent
            opacity={hovered || isInspected ? 0.38 : 0.15}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.96, 0]}>
          <planeGeometry args={[1.5, 0.06]} />
          <meshBasicMaterial color={agv.color} />
        </mesh>
      </group>

      {/* Hover Pin Indicator */}
      {hovered && !isInspected && (
        <mesh position={[0, 2.2, 0]}>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshBasicMaterial color={agv.color} />
        </mesh>
      )}

      {/* 1. AGV CHASSIS BASE */}
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.15, 0.24, 1.55]} />
        <meshStandardMaterial
          color={hovered || isInspected ? '#f8fafc' : '#e2e8f0'}
          metalness={0.5}
          roughness={0.3}
          emissive={hovered || isInspected ? agv.color : '#000000'}
          emissiveIntensity={hovered || isInspected ? 0.3 : 0}
        />
      </mesh>

      {/* Top Deck Plate */}
      <mesh position={[0, 0.35, 0]} receiveShadow>
        <boxGeometry args={[1.1, 0.04, 1.5]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Color Accent Stripes */}
      <mesh position={[0.58, 0.22, 0]}>
        <boxGeometry args={[0.02, 0.08, 1.45]} />
        <meshBasicMaterial color={agv.color} />
      </mesh>
      <mesh position={[-0.58, 0.22, 0]}>
        <boxGeometry args={[0.02, 0.08, 1.45]} />
        <meshBasicMaterial color={agv.color} />
      </mesh>

      {/* 4 Wheels */}
      {[
        [-0.6, 0.15, 0.52],
        [0.6, 0.15, 0.52],
        [-0.6, 0.15, -0.52],
        [0.6, 0.15, -0.52],
      ].map(([wx, wy, wz], i) => (
        <group key={i} position={[wx, wy, wz]}>
          <mesh
            ref={(el) => (wheelRefs.current[i] = el)}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
          >
            <cylinderGeometry args={[0.15, 0.15, 0.1, 16]} />
            <meshStandardMaterial color="#1e293b" roughness={0.7} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.08, 0.08, 0.105, 16]} />
            <meshStandardMaterial color={agv.color} metalness={0.5} />
          </mesh>
        </group>
      ))}

      {/* Front LIDAR */}
      <group position={[0, 0.38, 0.7]}>
        <mesh position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.08, 0.09, 0.08, 16]} />
          <meshStandardMaterial color="#64748b" metalness={0.7} />
        </mesh>
        <mesh ref={lidarRef} position={[0, 0.09, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.06, 16]} />
          <meshBasicMaterial color={agv.color} />
        </mesh>
      </group>

      {/* Beacon */}
      <group position={[0.45, 0.45, -0.62]}>
        <mesh position={[0, 0.1, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.2, 8]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        <mesh ref={beaconRef} position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.08, 12]} />
          <meshBasicMaterial color={beaconColor} transparent opacity={0.9} />
        </mesh>
      </group>

      {/* SKU Banner */}
      <mesh position={[0, 0.26, 0.78]}>
        <planeGeometry args={[0.42, 0.12]} />
        <meshBasicMaterial color={agv.color} />
      </mesh>

      {/* 2. SHELVING RACK */}
      <group position={[0, 0.36, 0]}>
        {[
          [-0.45, -0.55],
          [0.45, -0.55],
          [-0.45, 0.55],
          [0.45, 0.55],
        ].map(([rx, rz], idx) => (
          <mesh key={idx} position={[rx, 0.65, rz]} castShadow>
            <boxGeometry args={[0.04, 1.3, 0.04]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.3} />
          </mesh>
        ))}

        <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.96, 0.03, 1.18]} />
          <meshStandardMaterial color="#64748b" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.07, 0]}>
          <boxGeometry args={[0.02, 0.015, 1.16]} />
          <meshBasicMaterial color={agv.color} />
        </mesh>

        <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.96, 0.03, 1.18]} />
          <meshStandardMaterial color="#64748b" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.64, 0]}>
          <boxGeometry args={[0.02, 0.015, 1.16]} />
          <meshBasicMaterial color={agv.color} />
        </mesh>

        <mesh position={[0, 1.28, 0]} castShadow>
          <boxGeometry args={[0.96, 0.03, 1.18]} />
          <meshStandardMaterial color="#475569" metalness={0.6} />
        </mesh>
      </group>

      {/* 3. VISUALLY STACKED BOXES */}
      {!isStaticAnchor &&
        SHELF_SLOTS.map((slot, index) => {
          const isLoaded = index < (agv.currentLoad || 0)
          if (!isLoaded) return null

          return (
            <group key={index} position={slot.position}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[0.42, 0.32, 0.42]} />
                <meshStandardMaterial
                  color={agv.color}
                  roughness={0.3}
                  metalness={0.1}
                />
              </mesh>
              <mesh position={[0, 0.161, 0]}>
                <boxGeometry args={[0.1, 0.005, 0.43]} />
                <meshStandardMaterial color="#ffffff" roughness={0.2} />
              </mesh>
              <mesh position={[0, 0, 0.211]}>
                <planeGeometry args={[0.18, 0.12]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>
          )
        })}
    </group>
  )
}
