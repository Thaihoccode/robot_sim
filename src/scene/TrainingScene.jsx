import React, { useRef, useState, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera, Line, Html } from '@react-three/drei'
import * as THREE from 'three'
import {
  Sliders,
  Play,
  Save,
  RotateCcw,
  CheckCircle2,
  Compass,
  ArrowRight,
  Target,
  Layers,
  Sparkles
} from 'lucide-react'
import { useStore, SKU_CONFIGS, generateTrajectoryPoints } from '../store/useStore'
import { AGVModel } from './AGV'

export function TrainingScene() {
  const {
    trainingTargetAGV,
    setTrainingTargetAGV,
    trainingArcHeight,
    setTrainingArcHeight,
    trajectories,
    saveTrajectory,
    agvs,
    trainingJoints,
    setTrainingJoint,
    isPreviewingTrajectory,
    setPreviewingTrajectory,
  } = useStore()

  const [toastMsg, setToastMsg] = useState('')

  // Current active trajectory
  const currentTraj = trajectories[trainingTargetAGV] || trajectories['AGV-RED']
  const targetConfig = Object.values(SKU_CONFIGS).find((c) => c.agvId === trainingTargetAGV) || SKU_CONFIGS['SKU-RED']

  // Curve points
  const curvePoints = useMemo(() => {
    return generateTrajectoryPoints(currentTraj.start, trainingArcHeight, currentTraj.end, 50)
  }, [currentTraj.start, trainingArcHeight, currentTraj.end])

  // Handle Save
  const handleSave = () => {
    saveTrajectory(trainingTargetAGV, trainingArcHeight)
    setToastMsg(`Đã lưu quỹ đạo mới cho ${trainingTargetAGV}!`)
    setTimeout(() => setToastMsg(''), 3000)
  }

  // Handle Preview
  const handlePreview = () => {
    setPreviewingTrajectory(true)
  }

  return (
    <div className="w-full h-full relative bg-slate-100 select-none">
      {/* 3D Training Canvas */}
      <Canvas
        shadows
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          powerPreference: 'high-performance',
        }}
        dpr={[1, 2]}
      >
        <PerspectiveCamera makeDefault position={[5.5, 6.0, 6.5]} fov={45} />
        <OrbitControls
          enableDamping
          dampingFactor={0.06}
          maxPolarAngle={Math.PI / 2 - 0.05}
          minDistance={2}
          maxDistance={25}
        />

        <ambientLight intensity={0.9} color="#f8fafc" />
        <directionalLight
          position={[10, 16, 10]}
          intensity={1.8}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
        />

        {/* Training Grid Floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.3} metalness={0.1} />
        </mesh>
        <gridHelper args={[32, 32, '#0284c7', '#cbd5e1']} position={[0, 0.002, 0]} />

        {/* 1. START POINT ANCHOR (Conveyor Pickup spot) */}
        <group position={[-1.25, 0.01, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.3, 0.45, 32]} />
            <meshBasicMaterial color="#10b981" side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.95, 0]}>
            <sphereGeometry args={[0.08, 16, 16]} />
            <meshBasicMaterial color="#10b981" />
          </mesh>
          <Html position={[0, 1.3, 0]} center distanceFactor={12}>
            <div className="bg-emerald-600 text-white font-bold text-[10px] px-2 py-0.5 rounded-full whitespace-nowrap shadow-md pointer-events-none">
              START: Conveyor Pick
            </div>
          </Html>
        </group>

        {/* 2. 4 STATIC AGV ANCHORS (Conveyor is hidden) */}
        {Object.values(agvs).map((agv) => {
          const isSelected = agv.id === trainingTargetAGV

          return (
            <group key={agv.id} position={agv.position} rotation={agv.rotation}>
              <AGVModel agv={agv} isMoving={false} isStaticAnchor={true} />

              {/* Highlight target ring on selected AGV */}
              {isSelected && (
                <group position={[0, 0.02, 0]}>
                  <mesh rotation={[-Math.PI / 2, 0, 0]}>
                    <ringGeometry args={[1.1, 1.3, 32]} />
                    <meshBasicMaterial color={agv.color} side={THREE.DoubleSide} />
                  </mesh>
                  <Html position={[0, 1.8, 0]} center distanceFactor={12}>
                    <div
                      className="text-white font-bold text-[10px] px-2 py-0.5 rounded-full whitespace-nowrap shadow-lg animate-pulse"
                      style={{ backgroundColor: agv.color }}
                    >
                      TARGET ANCHOR: {agv.name}
                    </div>
                  </Html>
                </group>
              )}
            </group>
          )
        })}

        {/* 3. VISIBLE 3D TRAJECTORY CURVE (CatmullRom Curve) */}
        <Line
          points={curvePoints}
          color={targetConfig.color}
          lineWidth={4.5}
          dashed={false}
        />

        {/* Apex Waypoint Marker (Mid-air clearance point) */}
        {curvePoints.length > 0 && (
          <group position={curvePoints[Math.floor(curvePoints.length / 2)]}>
            <mesh>
              <sphereGeometry args={[0.12, 24, 24]} />
              <meshStandardMaterial
                color="#0284c7"
                emissive="#0284c7"
                emissiveIntensity={0.6}
              />
            </mesh>
            <Html position={[0, 0.35, 0]} center distanceFactor={12}>
              <div className="bg-sky-600 text-white font-mono text-[9px] px-1.5 py-0.5 rounded shadow whitespace-nowrap">
                Peak Clearance: {trainingArcHeight}m
              </div>
            </Html>
          </group>
        )}

        {/* 4. CALIBRATION ROBOT ARM */}
        <CalibrationRobotArm
          curvePoints={curvePoints}
          targetAngle={targetConfig.angle}
          isPreviewing={isPreviewingTrajectory}
          onPreviewEnd={() => setPreviewingTrajectory(false)}
          trainingJoints={trainingJoints}
        />
      </Canvas>

      {/* Floating HUD Controls for Arm Training / Path Planning */}
      <div className="absolute top-4 right-4 z-20 w-88 max-w-[90vw] pointer-events-auto">
        <div className="bg-white/95 backdrop-blur-2xl rounded-2xl p-5 shadow-2xl border border-slate-200/90 text-slate-800 space-y-4 font-sans">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-sky-500 text-white flex items-center justify-center shadow-md shadow-sky-500/25">
                <Sliders className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 leading-tight">
                  Hiệu Chuẩn Quỹ Đạo Robot Arm
                </h3>
                <span className="text-[10px] text-slate-500 font-medium">
                  3D CatmullRom Curve Path Planning
                </span>
              </div>
            </div>
          </div>

          {/* Toast feedback */}
          {toastMsg && (
            <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs px-3 py-2 rounded-xl flex items-center gap-2 animate-fadeIn font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{toastMsg}</span>
            </div>
          )}

          {/* 1. AGV Target Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-sky-600" />
              Chọn Điểm Đích (Target AGV Anchor):
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {Object.values(agvs).map((agv) => {
                const isSelected = agv.id === trainingTargetAGV
                return (
                  <button
                    key={agv.id}
                    onClick={() => setTrainingTargetAGV(agv.id)}
                    className={`p-2 rounded-xl text-left border flex items-center gap-2 transition-all ${
                      isSelected
                        ? 'bg-slate-50 border-slate-400 shadow-sm ring-2'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                    style={isSelected ? { ringColor: agv.color } : {}}
                  >
                    <span
                      className="w-3 h-3 rounded-full shrink-0 shadow-sm"
                      style={{ backgroundColor: agv.color }}
                    />
                    <div className="truncate">
                      <div className="text-xs font-bold text-slate-800">{agv.name}</div>
                      <div className="text-[10px] font-mono text-slate-500">{agv.skuTarget}</div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* 2. Arc Clearance Peak Slider */}
          <div className="space-y-1.5 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700">Độ Cao Vòm Di Chuyển (Arc Peak):</span>
              <span className="font-mono font-bold text-sky-600 text-sm">
                {trainingArcHeight.toFixed(1)} m
              </span>
            </div>
            <input
              type="range"
              min="1.8"
              max="3.6"
              step="0.1"
              value={trainingArcHeight}
              onChange={(e) => setTrainingArcHeight(parseFloat(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-600"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>1.8m (Thấp)</span>
              <span>2.5m (Tiêu chuẩn)</span>
              <span>3.6m (Cao)</span>
            </div>
          </div>

          {/* 3. Manual Joint Angle Adjusters */}
          <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
              Điều Chỉnh Góc Khớp (Manual Joint Offsets):
            </span>

            {/* Base Pan */}
            <div>
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-600 font-medium">Mâm Xoay (Base Pan):</span>
                <span className="font-mono font-bold text-slate-800">{trainingJoints.basePan}°</span>
              </div>
              <input
                type="range"
                min="-180"
                max="180"
                value={trainingJoints.basePan}
                onChange={(e) => setTrainingJoint('basePan', parseInt(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-600"
              />
            </div>

            {/* Shoulder Tilt */}
            <div>
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-600 font-medium">Khớp Vai (Shoulder Tilt):</span>
                <span className="font-mono font-bold text-slate-800">{trainingJoints.shoulderTilt}°</span>
              </div>
              <input
                type="range"
                min="-45"
                max="45"
                value={trainingJoints.shoulderTilt}
                onChange={(e) => setTrainingJoint('shoulderTilt', parseInt(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-600"
              />
            </div>

            {/* Elbow Angle */}
            <div>
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-600 font-medium">Khớp Khuỷu (Elbow Angle):</span>
                <span className="font-mono font-bold text-slate-800">{trainingJoints.elbowAngle}°</span>
              </div>
              <input
                type="range"
                min="-60"
                max="60"
                value={trainingJoints.elbowAngle}
                onChange={(e) => setTrainingJoint('elbowAngle', parseInt(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-600"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={handlePreview}
              disabled={isPreviewingTrajectory}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold bg-sky-50 border border-sky-300 text-sky-700 hover:bg-sky-100 disabled:opacity-50 transition-all shadow-sm"
            >
              <Play className="w-4 h-4 fill-current" />
              {isPreviewingTrajectory ? 'Đang chạy...' : 'Preview Path'}
            </button>

            <button
              onClick={handleSave}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition-all shadow-md"
            >
              <Save className="w-4 h-4" />
              Save & Apply
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function CalibrationRobotArm({ curvePoints, targetAngle, isPreviewing, onPreviewEnd, trainingJoints }) {
  const baseRotateRef = useRef()
  const shoulderRef = useRef()
  const elbowRef = useRef()
  const wristRef = useRef()

  const animProgress = useRef(0)

  useFrame((_, delta) => {
    if (isPreviewing) {
      animProgress.current += delta * 0.8
      const t = Math.min(1, animProgress.current)
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

      // Turntable rotates along curve
      if (baseRotateRef.current) {
        baseRotateRef.current.rotation.y = THREE.MathUtils.lerp(Math.PI, targetAngle, eased)
      }

      // Shoulder and elbow follow arc
      const arcProgress = Math.sin(t * Math.PI)
      if (shoulderRef.current) {
        shoulderRef.current.rotation.z = THREE.MathUtils.lerp(-0.5, 0.45, eased) + arcProgress * 0.25
      }
      if (elbowRef.current) {
        elbowRef.current.rotation.z = THREE.MathUtils.lerp(1.1, -0.65, eased) - arcProgress * 0.3
      }

      if (t >= 1) {
        animProgress.current = 0
        onPreviewEnd()
      }
    } else {
      // Respond to manual joint sliders
      const radBase = (trainingJoints.basePan * Math.PI) / 180
      const radShoulder = (trainingJoints.shoulderTilt * Math.PI) / 180
      const radElbow = (trainingJoints.elbowAngle * Math.PI) / 180

      if (baseRotateRef.current) {
        baseRotateRef.current.rotation.y = radBase
      }
      if (shoulderRef.current) {
        shoulderRef.current.rotation.z = radShoulder
      }
      if (elbowRef.current) {
        elbowRef.current.rotation.z = radElbow
      }
    }
  })

  return (
    <group position={[0, 0, 0]}>
      {/* Base Pedestal */}
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.5, 0.58, 0.4, 24]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.45, 0.45, 0.05, 24]} />
        <meshStandardMaterial color="#0284c7" roughness={0.3} />
      </mesh>

      {/* Joint 1: Base Turntable */}
      <group ref={baseRotateRef} position={[0, 0.45, 0]}>
        <mesh position={[0, 0.15, 0]} castShadow>
          <cylinderGeometry args={[0.38, 0.42, 0.3, 24]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
        </mesh>

        {/* Joint 2: Shoulder */}
        <group ref={shoulderRef} position={[0, 0.32, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} position={[0, 0, 0]} castShadow>
            <cylinderGeometry args={[0.18, 0.18, 0.42, 16]} />
            <meshStandardMaterial color="#eab308" metalness={0.4} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.65, 0]} castShadow>
            <boxGeometry args={[0.22, 1.1, 0.26]} />
            <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
          </mesh>

          {/* Joint 3: Elbow */}
          <group ref={elbowRef} position={[0, 1.2, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} position={[0, 0, 0]} castShadow>
              <cylinderGeometry args={[0.15, 0.15, 0.36, 16]} />
              <meshStandardMaterial color="#eab308" metalness={0.4} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.55, 0]} castShadow>
              <boxGeometry args={[0.18, 0.95, 0.2]} />
              <meshStandardMaterial color="#64748b" metalness={0.6} roughness={0.3} />
            </mesh>

            {/* Joint 4: Wrist */}
            <group ref={wristRef} position={[0, 1.05, 0]}>
              <mesh position={[0, 0.08, 0]} castShadow>
                <cylinderGeometry args={[0.1, 0.12, 0.16, 16]} />
                <meshStandardMaterial color="#1e293b" metalness={0.8} />
              </mesh>
              <mesh position={[0, 0.2, 0]} castShadow>
                <boxGeometry args={[0.22, 0.08, 0.34]} />
                <meshStandardMaterial color="#0284c7" metalness={0.4} roughness={0.3} />
              </mesh>

              {/* End Effector Tip */}
              <mesh position={[0, 0.35, 0]}>
                <sphereGeometry args={[0.07, 16, 16]} />
                <meshBasicMaterial color="#0284c7" />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  )
}

