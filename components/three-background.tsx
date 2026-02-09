"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, useMemo, Suspense } from "react";
import * as THREE from "three";

function FloatingParticles() {
  const meshRef = useRef<THREE.Points>(null);
  const particleCount = 300;

  const positions = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 60;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 60;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 40 - 10;
    }
    return pos;
  }, []);

  const colors = useMemo(() => {
    const col = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const colorChoice = Math.random();
      if (colorChoice < 0.5) {
        // Cyan
        col[i * 3] = 0;
        col[i * 3 + 1] = 0.83;
        col[i * 3 + 2] = 1;
      } else if (colorChoice < 0.8) {
        // Purple
        col[i * 3] = 0.66;
        col[i * 3 + 1] = 0.33;
        col[i * 3 + 2] = 0.97;
      } else {
        // Green
        col[i * 3] = 0.13;
        col[i * 3 + 1] = 0.77;
        col[i * 3 + 2] = 0.37;
      }
    }
    return col;
  }, []);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.015;
      meshRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.008) * 0.05;
    }
  });

  return (
    <points ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={particleCount}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          count={particleCount}
          array={colors}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.08}
        vertexColors
        transparent
        opacity={0.6}
        sizeAttenuation
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function WireframeSphere({ position, scale = 1, color }: { position: [number, number, number]; scale?: number; color: string }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const initialY = position[1];

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.position.y = initialY + Math.sin(state.clock.elapsedTime * 0.3 + position[0]) * 0.3;
      meshRef.current.rotation.x = state.clock.elapsedTime * 0.05;
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.08;
    }
  });

  return (
    <mesh ref={meshRef} position={position} scale={scale}>
      <icosahedronGeometry args={[1, 2]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={0.15}
        wireframe
      />
    </mesh>
  );
}

function FloatingTriangle({ position, color, scale = 1 }: { position: [number, number, number]; color: string; scale?: number }) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.z = state.clock.elapsedTime * 0.2;
      meshRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 0.5) * 0.5;
    }
  });

  return (
    <mesh ref={meshRef} position={position} scale={scale}>
      <coneGeometry args={[0.5, 1, 3]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={0.25}
        wireframe
      />
    </mesh>
  );
}

function GlowingOrb({ position, color }: { position: [number, number, number]; color: string }) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.scale.setScalar(0.1 + Math.sin(state.clock.elapsedTime * 2 + position[0]) * 0.02);
    }
  });

  return (
    <mesh ref={meshRef} position={position}>
      <sphereGeometry args={[1, 16, 16]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={0.4}
      />
    </mesh>
  );
}

function AnimatedGrid() {
  const gridRef = useRef<THREE.GridHelper>(null);

  useFrame((state) => {
    if (gridRef.current) {
      gridRef.current.position.z = (state.clock.elapsedTime * 0.3) % 2;
    }
  });

  return (
    <gridHelper
      ref={gridRef}
      args={[120, 60, "#0d3b4a", "#0a2535"]}
      position={[0, -12, 0]}
      rotation={[0, 0, 0]}
    />
  );
}

function Scene() {
  return (
    <>
      <color attach="background" args={["#0a0e17"]} />
      <fog attach="fog" args={["#0a0e17", 15, 60]} />
      
      <ambientLight intensity={0.3} />
      <pointLight position={[10, 10, 10]} intensity={0.5} color="#00d4ff" />
      <pointLight position={[-10, -5, -10]} intensity={0.3} color="#a855f7" />

      <FloatingParticles />
      
      {/* Wireframe spheres */}
      <WireframeSphere position={[-12, 5, -20]} color="#00d4ff" scale={3} />
      <WireframeSphere position={[15, -2, -25]} color="#a855f7" scale={4} />
      <WireframeSphere position={[8, 8, -15]} color="#22c55e" scale={2} />
      
      {/* Floating triangles */}
      <FloatingTriangle position={[-8, 3, -8]} color="#00d4ff" scale={1.5} />
      <FloatingTriangle position={[10, -4, -12]} color="#a855f7" scale={1} />
      <FloatingTriangle position={[-5, -6, -15]} color="#ec4899" scale={0.8} />
      
      {/* Small glowing orbs */}
      <GlowingOrb position={[-15, 0, -10]} color="#00d4ff" />
      <GlowingOrb position={[12, 6, -18]} color="#a855f7" />
      <GlowingOrb position={[-6, -4, -12]} color="#22c55e" />
      
      <AnimatedGrid />
    </>
  );
}

export function ThreeBackground() {
  return (
    <div className="fixed inset-0 -z-10">
      <Canvas
        camera={{ position: [0, 0, 20], fov: 50 }}
        gl={{ antialias: true, alpha: true }}
      >
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>
      {/* Gradient overlays for depth and readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/20 to-background/80 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-neon-cyan/5 via-transparent to-neon-purple/5 pointer-events-none" />
      {/* Light glow spots */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-neon-cyan/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-neon-purple/10 rounded-full blur-3xl pointer-events-none" />
    </div>
  );
}
