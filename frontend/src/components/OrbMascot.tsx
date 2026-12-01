import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Float, MeshDistortMaterial } from '@react-three/drei'
import { useRef, useState } from 'react'
import * as THREE from 'three'

function Orb() {
  const group = useRef<THREE.Group>(null)
  const crown = useRef<THREE.Group>(null)
  const pupilLeft = useRef<THREE.Mesh>(null)
  const pupilRight = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (group.current) {
      group.current.rotation.y = Math.sin(t * 0.3) * 0.07
      group.current.rotation.z = Math.sin(t * 0.45) * 0.035
      group.current.position.y = Math.sin(t * 0.7) * 0.07
    }
    if (crown.current) {
      crown.current.rotation.z = -0.1 + Math.sin(t * 1.1) * 0.025
      crown.current.position.y = 1.79 + Math.sin(t * 1.4) * 0.025
    }
    const px = THREE.MathUtils.clamp(state.pointer.x, -1, 1) * 0.13
    const py = THREE.MathUtils.clamp(state.pointer.y, -1, 1) * 0.09
    if (pupilLeft.current) {
      pupilLeft.current.position.x = THREE.MathUtils.lerp(pupilLeft.current.position.x, px, 0.1)
      pupilLeft.current.position.y = THREE.MathUtils.lerp(pupilLeft.current.position.y, py, 0.1)
    }
    if (pupilRight.current) {
      pupilRight.current.position.x = THREE.MathUtils.lerp(pupilRight.current.position.x, px, 0.1)
      pupilRight.current.position.y = THREE.MathUtils.lerp(pupilRight.current.position.y, py, 0.1)
    }
  })

  const spikes = Array.from({ length: 5 }, (_, index) => {
    const angle = (index / 5) * Math.PI * 2
    return {
      x: Math.cos(angle) * 0.52,
      z: Math.sin(angle) * 0.52,
      tilt: Math.cos(angle) * 0.22,
    }
  })

  return (
    <group ref={group}>
      <mesh>
        <sphereGeometry args={[1.72, 64, 64]} />
        <MeshDistortMaterial
          color="#D7FF3F"
          distort={0.24}
          speed={2.1}
          roughness={0.28}
          metalness={0.14}
        />
      </mesh>

      <group position={[-0.64, 0.24, 1.48]}>
        <mesh>
          <sphereGeometry args={[0.43, 32, 32]} />
          <meshStandardMaterial color="#F4EFE4" roughness={0.35} />
        </mesh>
        <mesh ref={pupilLeft} position={[0, 0, 0.34]}>
          <sphereGeometry args={[0.18, 24, 24]} />
          <meshStandardMaterial color="#0B0B0F" roughness={0.2} />
          <mesh position={[0.05, 0.06, 0.13]}>
            <sphereGeometry args={[0.045, 12, 12]} />
            <meshBasicMaterial color="#F4EFE4" />
          </mesh>
        </mesh>
      </group>

      <group position={[0.64, 0.24, 1.48]}>
        <mesh>
          <sphereGeometry args={[0.43, 32, 32]} />
          <meshStandardMaterial color="#F4EFE4" roughness={0.35} />
        </mesh>
        <mesh ref={pupilRight} position={[0, 0, 0.34]}>
          <sphereGeometry args={[0.18, 24, 24]} />
          <meshStandardMaterial color="#0B0B0F" roughness={0.2} />
          <mesh position={[0.05, 0.06, 0.13]}>
            <sphereGeometry args={[0.045, 12, 12]} />
            <meshBasicMaterial color="#F4EFE4" />
          </mesh>
        </mesh>
      </group>

      <mesh position={[0, -0.5, 1.55]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.52, 0.07, 16, 48, Math.PI]} />
        <meshStandardMaterial color="#0B0B0F" roughness={0.4} />
      </mesh>

      <mesh position={[-1.12, -0.18, 1.2]} rotation={[0, 0, 0.5]}>
        <sphereGeometry args={[0.16, 16, 16]} />
        <meshStandardMaterial color="#FF5C4D" roughness={0.5} />
      </mesh>
      <mesh position={[1.12, -0.18, 1.2]} rotation={[0, 0, -0.5]}>
        <sphereGeometry args={[0.16, 16, 16]} />
        <meshStandardMaterial color="#FF5C4D" roughness={0.5} />
      </mesh>

      <group ref={crown} position={[0.05, 1.79, 0]} rotation={[0, 0, -0.1]}>
        <mesh>
          <cylinderGeometry args={[0.56, 0.5, 0.18, 32, 1, true]} />
          <meshStandardMaterial color="#FF5C4D" roughness={0.35} metalness={0.25} side={THREE.DoubleSide} />
        </mesh>
        {spikes.map((spike, index) => (
          <mesh key={index} position={[spike.x * 0.93, 0.25, spike.z * 0.93]}>
            <coneGeometry args={[0.1, 0.36, 4]} />
            <meshStandardMaterial color="#FF5C4D" roughness={0.3} metalness={0.2} />
          </mesh>
        ))}
      </group>

      <mesh position={[0, 0, -1.35]} rotation={[Math.PI / 2.15, 0.2, 0.35]}>
        <torusGeometry args={[2.42, 0.024, 8, 128]} />
        <meshBasicMaterial color="#4CE0E8" transparent opacity={0.65} />
      </mesh>
      <mesh position={[0, 0, -1.55]} rotation={[Math.PI / 1.8, -0.3, -0.55]}>
        <torusGeometry args={[2.82, 0.014, 8, 128]} />
        <meshBasicMaterial color="#FF4FA3" transparent opacity={0.5} />
      </mesh>

      <Float speed={2.1} rotationIntensity={1.4} floatIntensity={1.7}>
        <mesh position={[2.35, 0.95, 0.1]}>
          <icosahedronGeometry args={[0.22, 0]} />
          <meshStandardMaterial color="#FF5C4D" emissive="#FF5C4D" emissiveIntensity={0.35} />
        </mesh>
      </Float>
      <Float speed={1.7} rotationIntensity={1.1} floatIntensity={1.4}>
        <mesh position={[-2.4, -0.7, 0.2]}>
          <octahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial color="#4CE0E8" emissive="#4CE0E8" emissiveIntensity={0.3} />
        </mesh>
      </Float>
      <Float speed={2.4} rotationIntensity={1.8} floatIntensity={1.2}>
        <mesh position={[1.9, -1.5, -0.2]}>
          <tetrahedronGeometry args={[0.17, 0]} />
          <meshStandardMaterial color="#FF4FA3" emissive="#FF4FA3" emissiveIntensity={0.3} />
        </mesh>
      </Float>

      <ContactShadows position={[0, -2.05, 0]} opacity={0.45} scale={9} blur={2.8} far={4} color="#000000" />
    </group>
  )
}

export default function OrbMascot() {
  const [hasWebGL] = useState(() => {
    try {
      const canvas = document.createElement('canvas')
      return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
    } catch {
      return false
    }
  })

  if (!hasWebGL) {
    return (
      <div className="orb-fallback" aria-label="Orb-9000, the googly-eyed arena host">
        <div className="orb-fallback__crown" />
        <div className="orb-fallback__eye orb-fallback__eye--left"><i /></div>
        <div className="orb-fallback__eye orb-fallback__eye--right"><i /></div>
        <div className="orb-fallback__mouth" />
      </div>
    )
  }

  return (
    <div className="orb-stage" aria-label="Orb-9000, the googly-eyed arena host">
      <Canvas
        camera={{ position: [0, 0.15, 6], fov: 42 }}
        dpr={[1, 1.8]}
        gl={{ alpha: true, antialias: true }}
      >
        <ambientLight intensity={0.55} />
        <directionalLight position={[4, 6, 5]} intensity={2.2} color="#FFF7E8" />
        <pointLight position={[-4, -2, 3]} intensity={4.2} color="#FF5C4D" />
        <pointLight position={[4, 2, 2]} intensity={3.4} color="#4CE0E8" />
        <Orb />
      </Canvas>
    </div>
  )
}
