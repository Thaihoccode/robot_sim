import React, { useRef, useState, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import {
  X,
  Clock,
  Boxes,
  Thermometer,
  Layers,
  Cpu,
  CheckCircle2
} from 'lucide-react'
import { useStore, SKU_CONFIGS } from '../store/useStore'

function formatUptime(totalSeconds) {
  const hrs = Math.floor(totalSeconds / 3600)
  const mins = Math.floor((totalSeconds % 3600) / 60)
  const secs = totalSeconds % 60
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function easeInOutCubic(x) {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

/**
 * 2-Link Planar + Azimuth Closed-Form Inverse Kinematics Solver
 * Upper arm length L1 = 1.2m, Forearm length L2 = 1.05m, Shoulder height = 0.77m
 */
function solveArmKinematics(x, y, z) {
  const pan = Math.atan2(z, x)
  const r = Math.sqrt(x * x + z * z)
  const y0 = 0.77
  const dy = y - y0
  const d = Math.sqrt(r * r + dy * dy)

  const L1 = 1.2
  const L2 = 1.05
  const clampedD = Math.min(L1 + L2 - 0.04, Math.max(0.4, d))

  const cosAlpha = (L1 * L1 + clampedD * clampedD - L2 * L2) / (2 * L1 * clampedD)
  const alpha = Math.acos(Math.max(-1, Math.min(1, cosAlpha)))

  const cosBeta = (L1 * L1 + L2 * L2 - clampedD * clampedD) / (2 * L1 * L2)
  const beta = Math.acos(Math.max(-1, Math.min(1, cosBeta)))

  const gamma = Math.atan2(dy, r)

  // Tilt forward relative to upright
  const shoulder = -(Math.PI / 2 - (gamma + alpha))
  const elbow = Math.PI - beta
  const wrist = -(shoulder + elbow) * 0.55

  return { pan, shoulder, elbow, wrist }
}

export function RobotArm({ conveyorRef, onPickItem }) {
  const {
    systemStatus,
    agvs,
    onItemPlacedOnAGV,
    trajectories,
    robotArm,
    inspectedObject,
    setInspectedObject,
    clearInspectedObject,
  } = useStore()

  // References for robotic joints
  const baseRotateRef = useRef()
  const shoulderRef = useRef()
  const elbowRef = useRef()
  const wristRef = useRef()
  const gripperLeftRef = useRef()
  const gripperRightRef = useRef()

  const [hovered, setHovered] = useState(false)
  const isInspected = inspectedObject === 'robot_arm'

  // Sequential Keyframe State Machine
  const stateRef = useRef({
    step: 'ROTATE_TO_PICKUP',
    progress: 0,
    currentBox: null,
    targetAgvId: 'AGV-RED',
  })

  const [heldBox, setHeldBox] = useState(null)

  // Create active CatmullRom spline curve for current target
  const activeSpline = useMemo(() => {
    const targetId = stateRef.current.targetAgvId || 'AGV-RED'
    const traj = trajectories[targetId] || trajectories['AGV-RED']
    const p0 = new THREE.Vector3(...traj.start)
    const p2 = new THREE.Vector3(...traj.end)
    const midX = (p0.x + p2.x) / 2
    const midZ = (p0.z + p2.z) / 2
    const p1 = new THREE.Vector3(midX, traj.arcHeight, midZ)

    return new THREE.CatmullRomCurve3([
      p0,
      new THREE.Vector3(p0.x, p0.y + 0.6, p0.z),
      p1,
      new THREE.Vector3(p2.x, p2.y + 0.4, p2.z),
      p2,
    ])
  }, [stateRef.current.targetAgvId, trajectories])

  useFrame((_, delta) => {
    if (systemStatus !== 'ONLINE') return

    const s = stateRef.current
    const dt = delta * 1.4

    switch (s.step) {
      // 1. ROTATE BASE TO CONVEYOR PICKUP AZIMUTH (Math.PI)
      case 'ROTATE_TO_PICKUP': {
        s.progress += dt * 1.5
        const t = Math.min(1, s.progress)
        const eased = easeInOutCubic(t)

        // Rotate base smoothly to Conveyor (Math.PI)
        if (baseRotateRef.current) {
          baseRotateRef.current.rotation.y = THREE.MathUtils.lerp(
            baseRotateRef.current.rotation.y,
            Math.PI,
            eased
          )
        }
        // Hover pose above conveyor
        if (shoulderRef.current) {
          shoulderRef.current.rotation.z = THREE.MathUtils.lerp(
            shoulderRef.current.rotation.z,
            -0.25,
            eased
          )
        }
        if (elbowRef.current) {
          elbowRef.current.rotation.z = THREE.MathUtils.lerp(
            elbowRef.current.rotation.z,
            0.5,
            eased
          )
        }
        if (wristRef.current) {
          wristRef.current.rotation.z = THREE.MathUtils.lerp(
            wristRef.current.rotation.z,
            -0.1,
            eased
          )
        }

        // Open gripper
        if (gripperLeftRef.current) gripperLeftRef.current.position.z = 0.16
        if (gripperRightRef.current) gripperRightRef.current.position.z = -0.16

        if (t >= 1) {
          s.step = 'LOWER_AND_EXTEND_TO_BOX'
          s.progress = 0
        }
        break
      }

      // 2. EXTEND SHOULDER & ELBOW DOWN TO CONVEYOR BOX
      case 'LOWER_AND_EXTEND_TO_BOX': {
        s.progress += dt * 1.8
        const t = Math.min(1, s.progress)
        const eased = easeInOutCubic(t)

        // Lower end-effector exactly to box coordinates [-1.25, 0.98, 0]
        const ik = solveArmKinematics(-1.25, 0.98, 0)
        if (shoulderRef.current) {
          shoulderRef.current.rotation.z = THREE.MathUtils.lerp(
            shoulderRef.current.rotation.z,
            ik.shoulder,
            eased
          )
        }
        if (elbowRef.current) {
          elbowRef.current.rotation.z = THREE.MathUtils.lerp(
            elbowRef.current.rotation.z,
            ik.elbow,
            eased
          )
        }
        if (wristRef.current) {
          wristRef.current.rotation.z = THREE.MathUtils.lerp(
            wristRef.current.rotation.z,
            ik.wrist,
            eased
          )
        }

        if (t >= 1) {
          const leadBox = conveyorRef?.current?.getLeadBox()
          if (leadBox) {
            s.currentBox = leadBox
            const config = SKU_CONFIGS[leadBox.sku] || SKU_CONFIGS['SKU-BLUE']
            s.targetAgvId = config.agvId

            s.step = 'GRIP_BOX'
            s.progress = 0
          }
        }
        break
      }

      // 3. PNEUMATIC GRIPPER CLOSES FIRMLY
      case 'GRIP_BOX': {
        s.progress += dt * 3.0
        const t = Math.min(1, s.progress)

        if (gripperLeftRef.current) {
          gripperLeftRef.current.position.z = THREE.MathUtils.lerp(0.16, 0.08, t)
        }
        if (gripperRightRef.current) {
          gripperRightRef.current.position.z = THREE.MathUtils.lerp(-0.16, -0.08, t)
        }

        if (t >= 1) {
          setHeldBox(s.currentBox)

          if (conveyorRef?.current?.popLeadBox) {
            conveyorRef.current.popLeadBox()
          }
          if (onPickItem) onPickItem()

          s.step = 'LIFT_CLEARANCE'
          s.progress = 0
        }
        break
      }

      // 4. VERTICAL LIFT CLEARANCE OFF CONVEYOR BELT
      case 'LIFT_CLEARANCE': {
        s.progress += dt * 2.2
        const t = Math.min(1, s.progress)
        const eased = easeInOutCubic(t)

        const ik = solveArmKinematics(-1.25, 1.85, 0)
        if (shoulderRef.current) {
          shoulderRef.current.rotation.z = THREE.MathUtils.lerp(
            shoulderRef.current.rotation.z,
            ik.shoulder,
            eased
          )
        }
        if (elbowRef.current) {
          elbowRef.current.rotation.z = THREE.MathUtils.lerp(
            elbowRef.current.rotation.z,
            ik.elbow,
            eased
          )
        }

        if (t >= 1) {
          s.step = 'TRACE_SPLINE_TRAJECTORY'
          s.progress = 0
        }
        break
      }

      // 5. FOLLOW CATMULLROM TRAJECTORY CURVE TO TARGET AGV
      case 'TRACE_SPLINE_TRAJECTORY': {
        s.progress += dt * 0.95
        const t = Math.min(1, s.progress)
        const eased = easeInOutCubic(t)

        // Sample 3D coordinates along the CatmullRom curve
        const curvePos = activeSpline.getPoint(eased)
        const ik = solveArmKinematics(curvePos.x, curvePos.y, curvePos.z)

        // Interpolate all joints with high-fidelity tracking
        if (baseRotateRef.current) {
          baseRotateRef.current.rotation.y = THREE.MathUtils.lerp(
            baseRotateRef.current.rotation.y,
            ik.pan,
            0.25
          )
        }
        if (shoulderRef.current) {
          shoulderRef.current.rotation.z = THREE.MathUtils.lerp(
            shoulderRef.current.rotation.z,
            ik.shoulder,
            0.25
          )
        }
        if (elbowRef.current) {
          elbowRef.current.rotation.z = THREE.MathUtils.lerp(
            elbowRef.current.rotation.z,
            ik.elbow,
            0.25
          )
        }
        if (wristRef.current) {
          wristRef.current.rotation.z = THREE.MathUtils.lerp(
            wristRef.current.rotation.z,
            ik.wrist,
            0.25
          )
        }

        if (t >= 1) {
          s.step = 'RELEASE_BOX'
          s.progress = 0
        }
        break
      }

      // 6. OPEN GRIPPER & COMMIT BOX TO AGV
      case 'RELEASE_BOX': {
        s.progress += dt * 3.0
        const t = Math.min(1, s.progress)

        if (gripperLeftRef.current) {
          gripperLeftRef.current.position.z = THREE.MathUtils.lerp(0.08, 0.16, t)
        }
        if (gripperRightRef.current) {
          gripperRightRef.current.position.z = THREE.MathUtils.lerp(-0.08, -0.16, t)
        }

        if (t >= 1) {
          if (s.currentBox) {
            onItemPlacedOnAGV(s.targetAgvId, s.currentBox.sku)
          }

          setHeldBox(null)
          s.currentBox = null

          s.step = 'RETRACT_CLEARANCE'
          s.progress = 0
        }
        break
      }

      // 7. LIFT VERTICAL CLEARANCE ABOVE AGV
      case 'RETRACT_CLEARANCE': {
        s.progress += dt * 2.0
        const t = Math.min(1, s.progress)
        const eased = easeInOutCubic(t)

        if (shoulderRef.current) {
          shoulderRef.current.rotation.z = THREE.MathUtils.lerp(
            shoulderRef.current.rotation.z,
            0.25,
            eased
          )
        }
        if (elbowRef.current) {
          elbowRef.current.rotation.z = THREE.MathUtils.lerp(
            elbowRef.current.rotation.z,
            -0.2,
            eased
          )
        }

        if (t >= 1) {
          s.step = 'ROTATE_TO_PICKUP'
          s.progress = 0
        }
        break
      }
    }
  })

  // Raycast click handler
  const handleClick = (e) => {
    e.stopPropagation()
    setInspectedObject(isInspected ? null : 'robot_arm')
  }

  return (
    <group position={[0, 0, 0]}>
      {/* SOLID RAYCAST HITBOX (1.4m diameter x 2.8m height) */}
      <mesh
        position={[0, 1.4, 0]}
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
        <cylinderGeometry args={[1.0, 1.0, 2.8, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* 3D IN-SCENE POPUP OVER ROBOT ARM */}
      {isInspected && (
        <Html center position={[0, 2.9, 0]} distanceFactor={10} zIndexRange={[100, 0]}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-80 bg-white/95 backdrop-blur-2xl rounded-2xl p-4 shadow-2xl border border-slate-200/90 text-slate-800 select-none animate-fadeIn font-sans"
            style={{ transform: 'translateY(-10px)', pointerEvents: 'auto' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shadow-md">
                  <Cpu className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-xs text-slate-900 leading-tight">
                    {robotArm.name}
                  </h4>
                  <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded-full border border-emerald-300">
                    ONLINE • KINEMATIC SPLINE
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

            {/* 3 Telemetry Cards */}
            <div className="grid grid-cols-3 gap-2 mb-3">
              <div className="bg-slate-50 p-2 rounded-xl border border-slate-200 text-center">
                <span className="text-[10px] text-slate-500 font-medium block">Uptime</span>
                <span className="text-xs font-black font-mono text-slate-900">
                  {formatUptime(robotArm.uptimeSeconds)}
                </span>
              </div>
              <div className="bg-slate-50 p-2 rounded-xl border border-slate-200 text-center">
                <span className="text-[10px] text-slate-500 font-medium block">Đơn Hoàn Thành</span>
                <span className="text-xs font-black font-mono text-sky-600">
                  {robotArm.ordersCompleted}
                </span>
              </div>
              <div className="bg-slate-50 p-2 rounded-xl border border-slate-200 text-center">
                <span className="text-[10px] text-slate-500 font-medium block">Nhiệt Độ</span>
                <span className="text-xs font-black font-mono text-amber-600">
                  {robotArm.temperature}°C
                </span>
              </div>
            </div>

            {/* SKU Breakdown */}
            <div className="space-y-1.5">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider flex items-center gap-1">
                <Layers className="w-3 h-3 text-slate-400" />
                Mã Hàng Đang Xử Lý Trong Ngày
              </span>

              <div className="grid grid-cols-2 gap-1.5">
                {Object.entries(SKU_CONFIGS).map(([skuKey, config]) => {
                  const count = robotArm.skusHandled[skuKey] || 0
                  return (
                    <div
                      key={skuKey}
                      className="bg-slate-50 p-1.5 rounded-lg border border-slate-200 flex items-center justify-between text-[10px]"
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: config.color }}
                        />
                        <span className="font-mono font-bold text-slate-800">{skuKey}</span>
                      </div>
                      <span className="font-mono font-bold text-slate-700">{count}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </Html>
      )}

      {/* Pedestal Base */}
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.5, 0.58, 0.4, 24]} />
        <meshStandardMaterial
          color={hovered || isInspected ? '#0284c7' : '#1e293b'}
          metalness={0.7}
          roughness={0.3}
          emissive={hovered || isInspected ? '#0284c7' : '#000000'}
          emissiveIntensity={hovered || isInspected ? 0.35 : 0}
        />
      </mesh>

      {/* Safety Yellow Ring */}
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.45, 0.45, 0.05, 24]} />
        <meshStandardMaterial color="#eab308" roughness={0.3} />
      </mesh>

      {/* Hover Pin Indicator */}
      {hovered && !isInspected && (
        <mesh position={[0, 2.7, 0]}>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshBasicMaterial color="#0284c7" />
        </mesh>
      )}

      {/* JOINT 1: Rotating Turntable */}
      <group ref={baseRotateRef} position={[0, 0.45, 0]}>
        <mesh position={[0, 0.15, 0]} castShadow>
          <cylinderGeometry args={[0.38, 0.42, 0.3, 24]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
        </mesh>

        {/* Optical Sensor */}
        <mesh position={[0.26, 0.2, 0]}>
          <boxGeometry args={[0.08, 0.08, 0.16]} />
          <meshBasicMaterial color="#0284c7" />
        </mesh>

        {/* JOINT 2: Shoulder */}
        <group ref={shoulderRef} position={[0, 0.32, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} position={[0, 0, 0]} castShadow>
            <cylinderGeometry args={[0.18, 0.18, 0.42, 16]} />
            <meshStandardMaterial color="#eab308" metalness={0.4} roughness={0.3} />
          </mesh>

          <mesh position={[0, 0.65, 0]} castShadow>
            <boxGeometry args={[0.22, 1.1, 0.26]} />
            <meshStandardMaterial
              color="#475569"
              metalness={0.7}
              roughness={0.3}
              emissive={hovered || isInspected ? '#0284c7' : '#000000'}
              emissiveIntensity={hovered || isInspected ? 0.2 : 0}
            />
          </mesh>

          {/* JOINT 3: Elbow */}
          <group ref={elbowRef} position={[0, 1.2, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} position={[0, 0, 0]} castShadow>
              <cylinderGeometry args={[0.15, 0.15, 0.36, 16]} />
              <meshStandardMaterial color="#eab308" metalness={0.4} roughness={0.3} />
            </mesh>

            <mesh position={[0, 0.55, 0]} castShadow>
              <boxGeometry args={[0.18, 0.95, 0.2]} />
              <meshStandardMaterial color="#64748b" metalness={0.6} roughness={0.3} />
            </mesh>

            {/* JOINT 4: Wrist & Gripper */}
            <group ref={wristRef} position={[0, 1.05, 0]}>
              <mesh position={[0, 0.08, 0]} castShadow>
                <cylinderGeometry args={[0.1, 0.12, 0.16, 16]} />
                <meshStandardMaterial color="#1e293b" metalness={0.8} />
              </mesh>

              <mesh position={[0, 0.2, 0]} castShadow>
                <boxGeometry args={[0.22, 0.08, 0.34]} />
                <meshStandardMaterial color="#eab308" metalness={0.4} roughness={0.3} />
              </mesh>

              {/* Gripper Fingers */}
              <group ref={gripperLeftRef} position={[0, 0.35, 0.12]}>
                <mesh castShadow>
                  <boxGeometry args={[0.12, 0.24, 0.04]} />
                  <meshStandardMaterial color="#0284c7" metalness={0.7} roughness={0.2} />
                </mesh>
                <mesh position={[0, -0.04, -0.02]}>
                  <boxGeometry args={[0.1, 0.16, 0.015]} />
                  <meshStandardMaterial color="#0f172a" roughness={0.9} />
                </mesh>
              </group>

              <group ref={gripperRightRef} position={[0, 0.35, -0.12]}>
                <mesh castShadow>
                  <boxGeometry args={[0.12, 0.24, 0.04]} />
                  <meshStandardMaterial color="#0284c7" metalness={0.7} roughness={0.2} />
                </mesh>
                <mesh position={[0, -0.04, 0.02]}>
                  <boxGeometry args={[0.1, 0.16, 0.015]} />
                  <meshStandardMaterial color="#0f172a" roughness={0.9} />
                </mesh>
              </group>

              {/* Attached Box in Transit */}
              {heldBox && (
                <group position={[0, 0.36, 0]}>
                  <mesh castShadow receiveShadow>
                    <boxGeometry args={[0.38, 0.3, 0.38]} />
                    <meshStandardMaterial
                      color={heldBox.color}
                      roughness={0.3}
                      metalness={0.1}
                    />
                  </mesh>
                  <mesh position={[0, 0.151, 0]}>
                    <boxGeometry args={[0.08, 0.005, 0.39]} />
                    <meshStandardMaterial color="#ffffff" roughness={0.2} />
                  </mesh>
                </group>
              )}
            </group>
          </group>
        </group>
      </group>
    </group>
  )
}
