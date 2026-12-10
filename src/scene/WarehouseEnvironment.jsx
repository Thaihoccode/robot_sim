import React, { useMemo } from 'react'
import * as THREE from 'three'
import { useStore } from '../store/useStore'

export function WarehouseEnvironment() {
  const clearInspectedObject = useStore((state) => state.clearInspectedObject)
  // Generate procedural warehouse storage racks in the background
  const racks = useMemo(() => {
    const list = []
    // North Racks (Chemicals - Red)
    for (let x = -6; x <= 6; x += 3.2) {
      list.push({ id: `rack-n-${x}`, position: [x, 0, 7.5], rotation: [0, 0, 0], colorTag: '#ef4444' })
    }
    // East Racks (Electronics & Medical - Blue & Green)
    for (let z = -5; z <= 5; z += 3.2) {
      list.push({ id: `rack-e-${z}`, position: [8.5, 0, z], rotation: [0, -Math.PI / 2, 0], colorTag: '#3b82f6' })
    }
    // South Racks (Automotive - Yellow)
    for (let x = -6; x <= 6; x += 3.2) {
      list.push({ id: `rack-s-${x}`, position: [x, 0, -7.5], rotation: [0, Math.PI, 0], colorTag: '#f59e0b' })
    }
    return list
  }, [])

  return (
    <group>
      {/* Daylight / Studio Lights for Clean Light Mode */}
      <ambientLight intensity={0.85} color="#f8fafc" />

      {/* Main directional sun light */}
      <directionalLight
        position={[14, 20, 12]}
        intensity={1.9}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={0.5}
        shadow-camera-far={50}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0004}
        color="#ffffff"
      />

      {/* Soft Fill Light from opposite angle */}
      <directionalLight position={[-12, 14, -10]} intensity={0.7} color="#e0f2fe" />

      {/* High-CRI Spotlight over Robot Sorting Station */}
      <spotLight
        position={[0, 9, 0]}
        target-position={[0, 0, 0]}
        intensity={2.8}
        angle={0.75}
        penumbra={0.6}
        color="#ffffff"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      {/* Clean Light Epoxy Concrete Floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.01, 0]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation()
          clearInspectedObject()
        }}
      >
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial
          color="#f1f5f9"
          roughness={0.25}
          metalness={0.15}
        />
      </mesh>

      {/* Subtle floor grid lines */}
      <gridHelper
        args={[48, 48, '#94a3b8', '#cbd5e1']}
        position={[0, 0.002, 0]}
      />

      {/* Robot Safety Zone Markings (Hazard Yellow-Black Boundary) */}
      <group position={[0, 0.005, 0]}>
        {/* Safety Zone Base Tile */}
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[5.6, 5.6]} />
          <meshStandardMaterial
            color="#e2e8f0"
            roughness={0.6}
            metalness={0.1}
          />
        </mesh>

        {/* Hazard Yellow Borders */}
        <mesh position={[0, 0.01, 2.8]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[5.8, 0.18]} />
          <meshBasicMaterial color="#eab308" />
        </mesh>
        <mesh position={[0, 0.01, -2.8]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[5.8, 0.18]} />
          <meshBasicMaterial color="#eab308" />
        </mesh>
        <mesh position={[-2.8, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.18, 5.8]} />
          <meshBasicMaterial color="#eab308" />
        </mesh>
        <mesh position={[2.8, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.18, 5.8]} />
          <meshBasicMaterial color="#eab308" />
        </mesh>

        {/* 4 Corner Stanchion Safety Posts */}
        {[
          [-2.8, 2.8],
          [2.8, 2.8],
          [-2.8, -2.8],
          [2.8, -2.8],
        ].map(([px, pz], idx) => (
          <group key={idx} position={[px, 0, pz]}>
            <mesh position={[0, 0.05, 0]} castShadow>
              <cylinderGeometry args={[0.12, 0.15, 0.1, 16]} />
              <meshStandardMaterial color="#475569" metalness={0.7} />
            </mesh>
            <mesh position={[0, 0.5, 0]} castShadow>
              <cylinderGeometry args={[0.04, 0.04, 0.9, 12]} />
              <meshStandardMaterial color="#eab308" metalness={0.3} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.96, 0]}>
              <sphereGeometry args={[0.05, 12, 12]} />
              <meshBasicMaterial color="#0284c7" />
            </mesh>
          </group>
        ))}
      </group>

      {/* 4 Radial Colored AGV Floor Tracks to Racks */}
      {/* 1. Red Line (North to R-01) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 5.2]}>
        <planeGeometry args={[0.16, 6.5]} />
        <meshBasicMaterial color="#ef4444" />
      </mesh>

      {/* 2. Blue Line (North-East to R-02) */}
      <mesh rotation={[-Math.PI / 2, 0, -0.56]} position={[5.2, 0.004, 3.2]}>
        <planeGeometry args={[0.16, 7.5]} />
        <meshBasicMaterial color="#3b82f6" />
      </mesh>

      {/* 3. Green Line (South-East to R-03) */}
      <mesh rotation={[-Math.PI / 2, 0, 0.45]} position={[5.2, 0.004, -2.4]}>
        <planeGeometry args={[0.16, 7.5]} />
        <meshBasicMaterial color="#10b981" />
      </mesh>

      {/* 4. Yellow Line (South to R-04) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, -5.2]}>
        <planeGeometry args={[0.16, 6.5]} />
        <meshBasicMaterial color="#f59e0b" />
      </mesh>

      {/* Storage Racks */}
      {racks.map((rack) => (
        <StorageRack
          key={rack.id}
          position={rack.position}
          rotation={rack.rotation}
          colorTag={rack.colorTag}
        />
      ))}

      {/* Structural Columns */}
      {[
        [-9, 0, -6],
        [-9, 0, 6],
        [10, 0, -6],
        [10, 0, 6],
      ].map(([px, py, pz], i) => (
        <WarehousePillar key={i} position={[px, py, pz]} />
      ))}
    </group>
  )
}

function WarehousePillar({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.8, 0.8, 0.8]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.7} />
      </mesh>
      <mesh position={[0, 5, 0]} castShadow>
        <boxGeometry args={[0.45, 9.2, 0.45]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[0.47, 0.5, 0.47]} />
        <meshStandardMaterial color="#eab308" roughness={0.3} />
      </mesh>
    </group>
  )
}

function StorageRack({ position, rotation, colorTag = '#3b82f6' }) {
  return (
    <group position={position} rotation={rotation}>
      {/* 4 Upright Steel Posts */}
      {[
        [-1.3, -0.4],
        [1.3, -0.4],
        [-1.3, 0.4],
        [1.3, 0.4],
      ].map(([px, pz], i) => (
        <mesh key={i} position={[px, 2.5, pz]} castShadow>
          <boxGeometry args={[0.08, 5, 0.08]} />
          <meshStandardMaterial color="#64748b" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}

      {/* 3 Horizontal Shelves */}
      {[0.5, 2.0, 3.5].map((y, levelIdx) => (
        <group key={levelIdx} position={[0, y, 0]}>
          <mesh position={[0, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.7, 0.08, 0.9]} />
            <meshStandardMaterial color="#0284c7" metalness={0.4} roughness={0.5} />
          </mesh>

          {/* Pallet 1 */}
          <mesh position={[-0.65, 0.1, 0]} castShadow>
            <boxGeometry args={[1.0, 0.12, 0.75]} />
            <meshStandardMaterial color="#b45309" roughness={0.9} />
          </mesh>
          <mesh position={[-0.65, 0.45, 0]} castShadow>
            <boxGeometry args={[0.85, 0.6, 0.65]} />
            <meshStandardMaterial
              color={colorTag}
              roughness={0.4}
            />
          </mesh>

          {/* Pallet 2 */}
          <mesh position={[0.65, 0.1, 0]} castShadow>
            <boxGeometry args={[1.0, 0.12, 0.75]} />
            <meshStandardMaterial color="#b45309" roughness={0.9} />
          </mesh>
          <mesh position={[0.65, 0.45, 0]} castShadow>
            <boxGeometry args={[0.85, 0.6, 0.65]} />
            <meshStandardMaterial
              color={colorTag}
              roughness={0.4}
            />
          </mesh>
        </group>
      ))}
    </group>
  )
}
