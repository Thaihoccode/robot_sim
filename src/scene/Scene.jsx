import React, { useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { useStore } from '../store/useStore'
import { WarehouseEnvironment } from './WarehouseEnvironment'
import { Conveyor } from './Conveyor'
import { RobotArm } from './RobotArm'
import { AGVCluster } from './AGV'

// Camera view presets
const CAMERA_PRESETS = {
  isometric: {
    position: new THREE.Vector3(7.5, 7.2, 8.2),
    target: new THREE.Vector3(0.4, 0.9, 0),
  },
  arm: {
    position: new THREE.Vector3(0.2, 3.2, 3.8),
    target: new THREE.Vector3(0, 1.2, 0),
  },
  agv: {
    position: new THREE.Vector3(4.5, 3.0, 2.2),
    target: new THREE.Vector3(1.2, 0.8, 0.5),
  },
  top: {
    position: new THREE.Vector3(0.2, 14.0, 0.1),
    target: new THREE.Vector3(0.2, 0, 0),
  },
}

function CameraController() {
  const cameraView = useStore((state) => state.cameraView)
  const controlsRef = useRef()
  const { camera } = useThree()

  useFrame((_, delta) => {
    const preset = CAMERA_PRESETS[cameraView] || CAMERA_PRESETS.isometric

    // Smooth lerp camera position
    camera.position.lerp(preset.position, delta * 3.0)

    // Smooth lerp orbit controls target
    if (controlsRef.current) {
      controlsRef.current.target.lerp(preset.target, delta * 3.0)
      controlsRef.current.update()
    }
  })

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.06}
      maxPolarAngle={Math.PI / 2 - 0.05} // Prevent going under the floor
      minDistance={2.5}
      maxDistance={28}
    />
  )
}

export function Scene() {
  const conveyorRef = useRef()
  const [leadBoxPicked, setLeadBoxPicked] = useState(false)

  const handlePickItem = () => {
    setLeadBoxPicked(true)
    setTimeout(() => {
      setLeadBoxPicked(false)
    }, 1200)
  }

  return (
    <div className="w-full h-full relative bg-slate-100">
      <Canvas
        shadows
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
          powerPreference: 'high-performance',
        }}
        dpr={[1, 2]}
      >
        <PerspectiveCamera makeDefault position={[7.5, 7.2, 8.2]} fov={45} />
        <CameraController />

        {/* Clean Light Warehouse Fog */}
        <fog attach="fog" args={['#f8fafc', 16, 42]} />

        {/* 1. Environment & Architecture */}
        <WarehouseEnvironment />

        {/* 2. Component A: Conveyor Belt with 4 SKU Colors */}
        <Conveyor ref={conveyorRef} hasPickedBox={leadBoxPicked} />

        {/* 3. Component B: Intelligent Sorting Robot Arm */}
        <RobotArm conveyorRef={conveyorRef} onPickItem={handlePickItem} />

        {/* 4. Component C: 4 AGVs Dedicated to 4 Color SKUs */}
        <AGVCluster />
      </Canvas>
    </div>
  )
}
