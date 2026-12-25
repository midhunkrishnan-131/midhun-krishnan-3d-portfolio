"use client";

import { PerspectiveCamera } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Group, MathUtils, Mesh, Vector3 } from "three";
import { StudioLights } from "@/components/three/core/StudioLights";
import { useDisposable } from "@/components/three/core/useDisposable";
import { materials } from "@/components/three/materials/presets";
import { createScenePointer, readScenePointer } from "@/lib/three/pointer";
import { damp } from "@/lib/three/progress";
import type { SceneProps } from "@/types/three";

/** One station per step of the journey, clockwise from the top. */
const NODES = Array.from({ length: 6 }, (_, i) => {
  const a = Math.PI / 2 - (i / 6) * Math.PI * 2;
  return new Vector3(Math.cos(a) * 1.6, Math.sin(a) * 1.35, 0);
});
const UP = new Vector3(0, 1, 0);

/** A small model for each step: data, build, automate, deploy, monitor, team. */
function Station({ index }: { index: number }) {
  const paper = <meshStandardMaterial color="#d8d4cc" roughness={0.55} />;
  if (index === 0)
    return (
      <>
        {[-0.13, 0, 0.13].map((y) => (
          <mesh key={y} position={[0, y, 0]}>
            <cylinderGeometry args={[0.19, 0.19, 0.1, 24]} />
            {paper}
          </mesh>
        ))}
      </>
    );
  if (index === 1)
    return (
      <mesh rotation={[0.5, 0.7, 0]}>
        <boxGeometry args={[0.32, 0.32, 0.32]} />
        {paper}
      </mesh>
    );
  if (index === 2)
    return (
      <>
        <mesh>
          <torusGeometry args={[0.18, 0.06, 10, 28]} />
          {paper}
        </mesh>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh
            key={i}
            position={[
              Math.cos((i / 8) * Math.PI * 2) * 0.26,
              Math.sin((i / 8) * Math.PI * 2) * 0.26,
              0,
            ]}
            rotation={[0, 0, (i / 8) * Math.PI * 2]}
          >
            <boxGeometry args={[0.09, 0.07, 0.1]} />
            {paper}
          </mesh>
        ))}
      </>
    );
  if (index === 3)
    return (
      <>
        <mesh position={[0, 0.17, 0]}>
          <coneGeometry args={[0.13, 0.22, 20]} />
          {paper}
        </mesh>
        <mesh position={[0, -0.07, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 0.26, 20]} />
          {paper}
        </mesh>
        {[-0.15, 0.15].map((x) => (
          <mesh key={x} position={[x, -0.18, 0]}>
            <boxGeometry args={[0.07, 0.14, 0.04]} />
            {paper}
          </mesh>
        ))}
      </>
    );
  if (index === 4)
    return (
      <>
        <mesh>
          <boxGeometry args={[0.52, 0.36, 0.06]} />
          <meshStandardMaterial color="#2b2a28" roughness={0.5} />
        </mesh>
        {[0.08, 0.16, 0.11, 0.22].map((h, i) => (
          <mesh key={i} position={[-0.165 + i * 0.11, -0.13 + h / 2, 0.04]}>
            <boxGeometry args={[0.065, h, 0.02]} />
            <meshBasicMaterial color="#5fd27a" toneMapped={false} />
          </mesh>
        ))}
      </>
    );
  return (
    <>
      {[-0.22, 0, 0.22].map((x) => (
        <group
          key={x}
          position={[x, x === 0 ? 0.07 : -0.03, x === 0 ? 0.08 : 0]}
        >
          <mesh position={[0, 0.13, 0]}>
            <sphereGeometry args={[0.08, 16, 16]} />
            {paper}
          </mesh>
          <mesh position={[0, -0.08, 0]}>
            <capsuleGeometry args={[0.08, 0.1, 6, 14]} />
            {paper}
          </mesh>
        </group>
      ))}
    </>
  );
}

/**
 * The AI system assembles itself as the page scrolls: each station flies in,
 * wires itself to the core and starts exchanging data. When all six are live a
 * ring closes around the whole system. Scrolling back takes it apart again.
 */
export default function ReachusScene({
  track,
  progress,
  active,
  tier,
  animate,
}: SceneProps) {
  const root = useRef<Group>(null);
  const core = useRef<Mesh>(null);
  const shell = useRef<Group>(null);
  const halo = useRef<Mesh>(null);
  const stations = useRef<(Group | null)[]>([]);
  const links = useRef<(Mesh | null)[]>([]);
  const packets = useRef<(Mesh | null)[]>([]);
  const smooth = useRef(0);
  const sp = useMemo(() => createScenePointer(), []);
  const [ember, line] = useDisposable(
    () => [materials.ember(1.6), materials.line("#8a847c", 0.9)],
    tier,
  );

  useFrame((state, delta) => {
    if (!root.current || !active.current) return;
    const t = state.clock.elapsedTime;
    smooth.current = MathUtils.lerp(
      smooth.current,
      animate ? progress.current : 1,
      damp(6, delta),
    );
    const p = smooth.current;
    const x = p * 6 + 0.7;
    const done = MathUtils.smoothstep(p, 0.86, 1);

    readScenePointer(track.current, sp);
    const k = damp(3, delta);
    root.current.rotation.y = MathUtils.lerp(
      root.current.rotation.y,
      MathUtils.lerp(-0.55, 0, MathUtils.smoothstep(p, 0, 0.9)) +
        (sp.inside ? sp.x * 0.25 : 0),
      k,
    );
    root.current.rotation.x = MathUtils.lerp(
      root.current.rotation.x,
      sp.inside ? -sp.y * 0.15 : 0.06,
      k,
    );

    if (core.current) {
      core.current.rotation.set(t * 0.35, t * 0.5 + p * Math.PI * 4, 0);
      core.current.scale.setScalar(
        0.55 + p * 0.45 + Math.sin(t * 2.4) * (0.03 + done * 0.05),
      );
    }
    if (shell.current) {
      shell.current.rotation.set(-t * 0.2, t * 0.15 + p * Math.PI * 2, 0);
      shell.current.scale.setScalar(0.6 + p * 0.4);
    }
    if (halo.current) {
      halo.current.visible = done > 0.01;
      halo.current.scale.setScalar(0.6 + done * 0.4);
      halo.current.rotation.z = t * 0.2;
    }

    NODES.forEach((node, i) => {
      const arrive = MathUtils.smoothstep(x, i, i + 0.7);
      const wire = MathUtils.smoothstep(arrive, 0.55, 1);
      const station = stations.current[i];
      if (station) {
        station.visible = arrive > 0.01;
        // Spirals in from far outside the frame.
        const swing = (1 - arrive) * 2.2;
        const far = 1 + (1 - arrive) * 1.8;
        station.position.set(
          (node.x * Math.cos(swing) - node.y * Math.sin(swing)) * far,
          (node.x * Math.sin(swing) + node.y * Math.cos(swing)) * far,
          (1 - arrive) * 1.5,
        );
        station.rotation.set(
          (1 - arrive) * 4,
          (1 - arrive) * 5 + Math.sin(t * 0.8 + i) * 0.35,
          0,
        );
        station.scale.setScalar(0.3 + arrive * 0.7);
      }
      const link = links.current[i];
      if (link) {
        const length = node.length() * 0.8 * wire;
        link.visible = wire > 0.01;
        link.scale.y = Math.max(length, 0.001);
        link.position.copy(node).setLength(length / 2);
      }
      const packet = packets.current[i];
      if (packet) {
        packet.visible = wire > 0.95;
        const u = (t * 0.5 + i * 0.37) % 1;
        const along = i % 2 === 0 ? 1 - u : u;
        packet.position.copy(node).multiplyScalar(along * 0.8);
      }
    });
  });

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0, 6.3]} fov={35} />
      <StudioLights />
      <group ref={root}>
        <mesh ref={core} material={ember}>
          <icosahedronGeometry args={[0.38, 0]} />
        </mesh>
        <group ref={shell}>
          <mesh>
            <icosahedronGeometry args={[0.66, 1]} />
            <meshBasicMaterial
              color="#8a847c"
              wireframe
              transparent
              opacity={0.35}
            />
          </mesh>
        </group>
        <mesh ref={halo} material={ember}>
          <torusGeometry args={[1.95, 0.012, 8, 96]} />
        </mesh>
        {NODES.map((node, i) => (
          <group key={i}>
            <group
              ref={(g) => {
                stations.current[i] = g;
              }}
            >
              <Station index={i} />
            </group>
            <mesh
              ref={(m) => {
                links.current[i] = m;
              }}
              material={line}
              onUpdate={(m) =>
                m.quaternion.setFromUnitVectors(UP, node.clone().normalize())
              }
            >
              <cylinderGeometry args={[0.008, 0.008, 1, 6]} />
            </mesh>
            <mesh
              ref={(m) => {
                packets.current[i] = m;
              }}
              material={ember}
            >
              <sphereGeometry args={[0.055, 12, 12]} />
            </mesh>
          </group>
        ))}
      </group>
    </>
  );
}
