import React, { useState, forwardRef, useImperativeHandle } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useStore, SKU_CONFIGS } from '../store/useStore'

const SKU_KEYS = ['SKU-RED', 'SKU-BLUE', 'SKU-GREEN', 'SKU-YELLOW']

export const Conveyor = forwardRef(function Conveyor({ hasPickedBox }, ref) {
  const { conveyorRunning, systemStatus } = useStore()

  // Generate initial sequence of boxes with 4 colors
  const [boxes, setBoxes] = useState([
    { id: 1, x: -1.25, sku: 'SKU-BLUE', color: SKU_CONFIGS['SKU-BLUE'].color },
    { id: 2, x: -2.75, sku: 'SKU-RED', color: SKU_CONFIGS['SKU-RED'].color },
    { id: 3, x: -4.25, sku: 'SKU-GREEN', color: SKU_CONFIGS['SKU-GREEN'].color },
    { id: 4, x: -5.75, sku: 'SKU-YELLOW', color: SKU_CONFIGS['SKU-YELLOW'].color },
  ])

  // Expose methods to RobotArm
  useImperativeHandle(ref, () => ({
    getLeadBox: () => {
      if (boxes.length > 0 && Math.abs(boxes[0].x - (-1.25)) < 0.15) {
        return boxes[0]
      }
      return null
    },
    popLeadBox: () => {
      setBoxes((prev) => {
        const remaining = prev.slice(1)
        const lastX = remaining.length > 0 ? remaining[remaining.length - 1].x : -6.5
        const newSpawnX = Math.min(-6.2, lastX - 1.5)
        const randomSku = SKU_KEYS[Math.floor(Math.random() * SKU_KEYS.length)]

        return [
          ...remaining,
          {
            id: Date.now() + Math.random(),
            x: newSpawnX,
            sku: randomSku,
            color: SKU_CONFIGS[randomSku].color,
          },
        ]
      })
    },
  }))

  const isMoving = conveyorRunning && systemStatus === 'ONLINE'

  useFrame((_, delta) => {
    if (!isMoving) return

    const speed = 1.35 * delta

    setBoxes((prevBoxes) => {
      let updated = false
      const newBoxes = prevBoxes.map((box, idx) => {
        const targetStop = idx === 0 ? -1.25 : prevBoxes[idx - 1].x - 1.5

        if (box.x < targetStop) {
          const nextX = Math.min(box.x + speed, targetStop)
          if (nextX !== box.x) {
            updated = true
            return { ...box, x: nextX }
          }
        }
        return box
      })

      return updated ? newBoxes : prevBoxes
    })
  })

  return (
    <group position={[-2.5, 0, 0]}>
      {/* Conveyor Main Table/Belt Frame - Light Clean Industrial Style */}
      {/* Belt Surface (Top) */}
      <mesh position={[-1.2, 0.76, 0]} receiveShadow>
        <boxGeometry args={[5.8, 0.08, 0.82]} />
        <meshStandardMaterial
          color="#334155"
          roughness={0.5}
          metalness={0.2}
        />
      </mesh>

      {/* Side Guard Rails (Safety Bright Yellow) */}
      <mesh position={[-1.2, 0.86, 0.44]} castShadow>
        <boxGeometry args={[5.8, 0.14, 0.04]} />
        <meshStandardMaterial color="#eab308" metalness={0.3} roughness={0.4} />
      </mesh>
      <mesh position={[-1.2, 0.86, -0.44]} castShadow>
        <boxGeometry args={[5.8, 0.14, 0.04]} />
        <meshStandardMaterial color="#eab308" metalness={0.3} roughness={0.4} />
      </mesh>

      {/* Conveyor Chassis Beam - Light silver aluminum */}
      <mesh position={[-1.2, 0.68, 0]} castShadow>
        <boxGeometry args={[5.8, 0.12, 0.9]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.3} />
      </mesh>

      {/* Cylindrical End Rollers */}
      <mesh position={[1.68, 0.74, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.88, 16]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[-4.08, 0.74, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.88, 16]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Support Legs (4 pairs) - Light Steel */}
      {[-3.8, -2.1, -0.4, 1.4].map((lx, idx) => (
        <group key={idx} position={[lx, 0, 0]}>
          <mesh position={[0, 0.35, 0.38]} castShadow>
            <cylinderGeometry args={[0.04, 0.04, 0.7, 12]} />
            <meshStandardMaterial color="#64748b" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.35, -0.38]} castShadow>
            <cylinderGeometry args={[0.04, 0.04, 0.7, 12]} />
            <meshStandardMaterial color="#64748b" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.76, 8]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.5} />
          </mesh>
          <mesh position={[0, 0.02, 0.38]}>
            <cylinderGeometry args={[0.07, 0.07, 0.04, 12]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
          <mesh position={[0, 0.02, -0.38]}>
            <cylinderGeometry args={[0.07, 0.07, 0.04, 12]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
        </group>
      ))}

      {/* Optical Sensor Scanning Gate at Pickup Zone */}
      <group position={[1.25, 0.95, 0]}>
        <mesh position={[0, 0, 0.46]} castShadow>
          <boxGeometry args={[0.08, 0.35, 0.05]} />
          <meshStandardMaterial color="#0284c7" />
        </mesh>
        <mesh position={[0, 0, -0.46]} castShadow>
          <boxGeometry args={[0.08, 0.35, 0.05]} />
          <meshStandardMaterial color="#0284c7" />
        </mesh>
        {/* Red RGB laser sensor line */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.006, 0.006, 0.9, 8]} />
          <meshBasicMaterial color="#ef4444" transparent opacity={0.7} />
        </mesh>
      </group>

      {/* 4 Colored Item Boxes on the belt */}
      {boxes.map((box, idx) => {
        // If it's lead box and currently being lifted by robot arm, hide
        if (idx === 0 && hasPickedBox) return null

        return (
          <group key={box.id} position={[box.x + 2.5, 0.96, 0]}>
            {/* Box Body */}
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.42, 0.32, 0.42]} />
              <meshStandardMaterial color={box.color} roughness={0.3} metalness={0.1} />
            </mesh>
            {/* White security seal tape */}
            <mesh position={[0, 0.161, 0]}>
              <boxGeometry args={[0.1, 0.005, 0.43]} />
              <meshStandardMaterial color="#ffffff" roughness={0.2} />
            </mesh>
            {/* Barcode / shipping label decal */}
            <mesh position={[0.211, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[0.2, 0.14]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </group>
        )
      })}
    </group>
  )
})
