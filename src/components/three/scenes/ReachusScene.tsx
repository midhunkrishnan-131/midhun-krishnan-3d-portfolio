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

const NODES = Array.from({ length: 6 }, (_, i) => {
  const a = (i / 6) * Math.PI * 2;
  return new Vector3(
    Math.cos(a) * 1.55,
    Math.sin(a) * 1.15,
    i % 2 === 0 ? 0.35 : -0.35,
  );
});

const UP = new Vector3(0, 1, 0);

/** An AI system: a central model core exchanging data with the services around it. */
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
  const packets = useRef<(Mesh | null)[]>([]);
  const sp = useMemo(() => createScenePointer(), []);
  const [paper, ember, line] = useDisposable(
    () => [
      materials.paper(),
      materials.ember(1.6),
      materials.line("#6a6560", 0.8),
    ],
    tier,
  );

  useFrame((state, delta) => {
    if (!root.current || !active.current) return;
    const t = animate ? state.clock.elapsedTime : 0;
    const open = MathUtils.smoothstep(
      animate ? progress.current : 0.6,
      0.05,
      0.45,
    );
    readScenePointer(track.current, sp);
    const k = damp(3, delta);
    root.current.rotation.y = MathUtils.lerp(
      root.current.rotation.y,
      Math.sin(t * 0.25) * 0.35 + (sp.inside ? sp.x * 0.25 : 0),
      k,
    );
    root.current.rotation.x = MathUtils.lerp(
      root.current.rotation.x,
      sp.inside ? -sp.y * 0.15 : 0.08,
      k,
    );
    root.current.scale.setScalar(MathUtils.lerp(0.75, 1, open));
    if (core.current) {
      core.current.rotation.set(t * 0.35, t * 0.5, 0);
      core.current.scale.setScalar(1 + Math.sin(t * 2.4) * 0.05);
    }
    if (shell.current) shell.current.rotation.set(-t * 0.2, t * 0.15, 0);
    packets.current.forEach((packet, i) => {
      if (!packet) return;
      // Alternate direction: requests travel in, responses travel out.
      const u = (t * 0.45 + i * 0.37) % 1;
      const along = i % 2 === 0 ? 1 - u : u;
      packet.position.copy(NODES[i % NODES.length]).multiplyScalar(along);
    });
  });

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0, 6]} fov={35} />
      <StudioLights />
      <group ref={root}>
        <mesh ref={core} material={ember}>
          <icosahedronGeometry args={[0.36, 0]} />
        </mesh>
        <group ref={shell}>
          <mesh>
            <icosahedronGeometry args={[0.62, 1]} />
            <meshBasicMaterial
              color="#8a847c"
              wireframe
              transparent
              opacity={0.35}
            />
          </mesh>
        </group>
        {NODES.map((node, i) => {
          const length = node.length();
          return (
            <group key={i}>
              <mesh position={node} material={paper} rotation={[0.3, 0.4, 0]}>
                <boxGeometry args={[0.3, 0.3, 0.3]} />
              </mesh>
              <mesh
                position={[node.x / 2, node.y / 2, node.z / 2]}
                material={line}
                onUpdate={(m) =>
                  m.quaternion.setFromUnitVectors(UP, node.clone().normalize())
                }
              >
                <cylinderGeometry args={[0.006, 0.006, length, 6]} />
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
          );
        })}
      </group>
    </>
  );
}
