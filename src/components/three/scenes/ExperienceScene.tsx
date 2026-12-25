"use client";

import { PerspectiveCamera } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  Group,
  InstancedMesh,
  MathUtils,
  MeshStandardMaterial,
  Object3D,
} from "three";
import { createScenePointer, readScenePointer } from "@/lib/three/pointer";
import { palette } from "@/lib/three/presets";
import { damp } from "@/lib/three/progress";
import type { SceneProps } from "@/types/three";

const SKIN = "#a98f7c";
const SHIRT = "#7d766d";
const PANTS = "#3d3a36";
const HAIR = "#2a2623";
const SHOE = "#1d1b19";

const FLOOR = -1.25;
const RACKS = [-1.71, -0.57, 0.57, 1.71];
const RACK_Z = -0.65;
const UNITS = 11;
const LEDS = 4;
const LED_COUNT = RACKS.length * UNITS * LEDS;
/** The unit the engineer repairs: second rack, at chest height. */
const FAULT = { rack: 1, unit: 6 };

const GREEN = new Color("#5fd27a");
const AMBER = new Color(palette.ember);
const RED = new Color("#ff4a2a");
const OFF = new Color("#232b25");

const unitY = (unit: number) => FLOOR + 0.22 + unit * 0.19;

/** One full round: repair at the left rack, walk, check the right rack, walk back. */
const CYCLE = 12;
const STATION_A = -0.25;
const STATION_B = 0.95;
const WORK_YAW = Math.PI + 0.6;

function CameraAim() {
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    camera.lookAt(0, -0.02, -0.2);
  }, [camera]);
  useFrame(() => {
    camera.lookAt(0, -0.02, -0.2);
  });
  return null;
}

function Box({
  size,
  position,
  color,
  rotation,
}: {
  size: [number, number, number];
  position: [number, number, number];
  color: string;
  rotation?: [number, number, number];
}) {
  return (
    <mesh position={position} rotation={rotation}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.6} metalness={0.08} />
    </mesh>
  );
}

/**
 * ICICI Prudential IT support: a server room with four racks and a standing
 * engineer. They patch a faulty server until its lights turn green, walk to the
 * next rack, check it on a tablet, and walk back.
 */
export default function ExperienceScene({
  track,
  progress,
  active,
  animate,
}: SceneProps) {
  const root = useRef<Group>(null);
  const person = useRef<Group>(null);
  const body = useRef<Group>(null);
  const head = useRef<Group>(null);
  const hips = useRef<(Group | null)[]>([]);
  const knees = useRef<(Group | null)[]>([]);
  const shoulders = useRef<(Group | null)[]>([]);
  const elbows = useRef<(Group | null)[]>([]);
  const tablet = useRef<Group>(null);
  const cable = useRef<Group>(null);
  const leds = useRef<InstancedMesh>(null);
  const faultPanel = useRef<MeshStandardMaterial>(null);
  const packets = useRef<(Group | null)[]>([]);
  const sp = useMemo(() => createScenePointer(), []);
  const color = useMemo(() => new Color(), []);

  useLayoutEffect(() => {
    const mesh = leds.current;
    if (!mesh) return;
    const dummy = new Object3D();
    let i = 0;
    for (const x of RACKS) {
      for (let u = 0; u < UNITS; u++) {
        for (let l = 0; l < LEDS; l++) {
          dummy.position.set(x - 0.34 + l * 0.085, unitY(u), RACK_Z + 0.285);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
          mesh.setColorAt(i, OFF);
          i++;
        }
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((state, delta) => {
    if (!root.current || !person.current) return;
    const open = MathUtils.smoothstep(
      animate ? progress.current : 0.65,
      0.04,
      0.48,
    );
    const t = state.clock.elapsedTime;
    const c = animate ? (t % CYCLE) / CYCLE : 0.2;

    if (active.current) readScenePointer(track.current, sp);
    root.current.position.y = MathUtils.lerp(-0.14, 0, open);
    root.current.scale.setScalar(MathUtils.lerp(0.95, 1, open));
    root.current.rotation.y = MathUtils.lerp(
      root.current.rotation.y,
      sp.inside ? sp.x * 0.09 : Math.sin(t * 0.09) * 0.03,
      damp(3, delta),
    );

    // 0–0.36 repair, 0.36–0.5 walk right, 0.5–0.86 check, 0.86–1 walk left.
    const go = MathUtils.smoothstep(c, 0.37, 0.49);
    const back = MathUtils.smoothstep(c, 0.87, 0.99);
    const walk = Math.max(
      MathUtils.smoothstep(c, 0.34, 0.39) *
        (1 - MathUtils.smoothstep(c, 0.47, 0.52)),
      MathUtils.smoothstep(c, 0.84, 0.89) *
        (1 - MathUtils.smoothstep(c, 0.97, 1)),
    );
    const repair = c < 0.5 ? 1 - MathUtils.smoothstep(c, 0.31, 0.37) : 0;
    const check =
      MathUtils.smoothstep(c, 0.5, 0.55) *
      (1 - MathUtils.smoothstep(c, 0.81, 0.86));

    person.current.position.x = MathUtils.lerp(
      STATION_A,
      STATION_B,
      go * (1 - back),
    );
    let yaw = WORK_YAW;
    yaw = MathUtils.lerp(yaw, Math.PI / 2, MathUtils.smoothstep(c, 0.33, 0.39));
    yaw = MathUtils.lerp(yaw, WORK_YAW, MathUtils.smoothstep(c, 0.47, 0.53));
    yaw = MathUtils.lerp(
      yaw,
      Math.PI * 1.5,
      MathUtils.smoothstep(c, 0.83, 0.89),
    );
    yaw = MathUtils.lerp(yaw, WORK_YAW, MathUtils.smoothstep(c, 0.95, 1));
    person.current.rotation.y = yaw;

    const stride = Math.sin(t * 8) * walk;
    if (body.current) {
      body.current.position.y = Math.abs(Math.cos(t * 8)) * 0.035 * walk;
      body.current.rotation.x = repair * 0.08;
    }
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? 1 : -1;
      const hip = hips.current[i];
      const knee = knees.current[i];
      const shoulder = shoulders.current[i];
      const elbow = elbows.current[i];
      if (hip) hip.rotation.x = stride * side * 0.5;
      if (knee) knee.rotation.x = Math.max(0, -stride * side) * 0.8;
      // Both hands work on the server; on the tablet, one holds and one taps.
      const fiddle = Math.sin(t * 9 + i * 2.1);
      const tap = i === 1 ? Math.max(0, Math.sin(t * 7)) * 0.14 : 0;
      if (shoulder)
        shoulder.rotation.x =
          -stride * side * 0.4 -
          repair * (1.15 + fiddle * 0.08) -
          check * (0.35 + tap);
      if (elbow)
        elbow.rotation.x =
          -0.12 -
          walk * 0.25 -
          repair * (0.4 - fiddle * 0.18) -
          check * (1.2 - tap);
    }
    if (head.current) {
      head.current.rotation.x = check * 0.32 - repair * 0.06;
      head.current.rotation.y = repair * Math.sin(t * 0.9) * 0.12;
    }
    if (tablet.current) tablet.current.visible = check > 0.4;
    if (cable.current) cable.current.visible = repair > 0.6 && c < 0.3;

    const fixed = c > 0.27 && c < 0.96;
    const mesh = leds.current;
    if (mesh) {
      let i = 0;
      for (let r = 0; r < RACKS.length; r++) {
        for (let u = 0; u < UNITS; u++) {
          const faulty = r === FAULT.rack && u === FAULT.unit;
          // The right-hand rack is swept top to bottom while it is checked.
          const scanned =
            r === 2 &&
            check > 0.5 &&
            u >= UNITS - 1 - Math.floor(((c - 0.55) / 0.26) * UNITS);
          for (let l = 0; l < LEDS; l++) {
            const seed = r * 17 + u * 5 + l * 3;
            const lit = Math.sin(t * (1.5 + (seed % 7) * 0.6) + seed) > -0.25;
            if (faulty) {
              color.copy(fixed ? GREEN : Math.sin(t * 10) > 0 ? RED : OFF);
            } else if (scanned) {
              color.copy(GREEN);
            } else {
              color.copy(lit ? (seed % 9 === 0 ? AMBER : GREEN) : OFF);
            }
            mesh.setColorAt(i++, color);
          }
        }
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    if (faultPanel.current) {
      faultPanel.current.emissive.copy(fixed ? GREEN : RED);
      faultPanel.current.emissiveIntensity = fixed
        ? 0.3
        : 0.35 + Math.abs(Math.sin(t * 5)) * 0.4;
    }
    packets.current.forEach((packet, i) => {
      if (packet) packet.position.x = ((t * 0.7 + i * 1.15) % 4.6) - 2.3;
    });
  });

  const faultX = RACKS[FAULT.rack];

  return (
    <>
      <PerspectiveCamera makeDefault position={[-1.3, 0.5, 6.4]} fov={33} />
      <CameraAim />

      <ambientLight intensity={0.6} />
      <directionalLight
        position={[-3, 3.5, 4]}
        intensity={1.9}
        color="#e9e7e2"
      />
      <pointLight
        position={[2.4, 1.4, 1]}
        intensity={3}
        color={palette.ember}
        distance={8}
        decay={2}
      />
      <pointLight
        position={[-2.4, 0.4, 1.6]}
        intensity={2.4}
        color="#9aa8b8"
        distance={8}
        decay={2}
      />

      <group ref={root}>
        {/* Raised floor tiles */}
        <Box
          size={[5, 0.06, 2.4]}
          position={[0, FLOOR - 0.03, 0]}
          color="#141413"
        />
        <gridHelper
          args={[4.8, 10, "#4a4741", "#34322e"]}
          position={[0, FLOOR + 0.005, 0]}
          scale={[1, 1, 0.5]}
        />

        {/* Racks */}
        {RACKS.map((x) => (
          <group key={x}>
            <Box
              size={[1.04, 2.34, 0.5]}
              position={[x, FLOOR + 1.17, RACK_Z]}
              color="#171716"
            />
            {[-0.49, 0.49].map((dx) => (
              <Box
                key={dx}
                size={[0.05, 2.34, 0.05]}
                position={[x + dx, FLOOR + 1.17, RACK_Z + 0.27]}
                color="#3b3936"
              />
            ))}
            {Array.from({ length: UNITS }, (_, u) => (
              <group key={u} position={[x, unitY(u), RACK_Z + 0.26]}>
                <Box
                  size={[0.9, 0.155, 0.03]}
                  position={[0, 0, 0]}
                  color="#2b2a28"
                />
                {[0.12, 0.18, 0.24, 0.3, 0.36].map((vx) => (
                  <Box
                    key={vx}
                    size={[0.022, 0.09, 0.012]}
                    position={[vx, 0, 0.018]}
                    color="#121211"
                  />
                ))}
              </group>
            ))}
          </group>
        ))}
        <instancedMesh
          ref={leds}
          args={[undefined, undefined, LED_COUNT]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.036, 0.036, 0.016]} />
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
        <mesh position={[faultX, unitY(FAULT.unit), RACK_Z + 0.278]}>
          <boxGeometry args={[0.92, 0.17, 0.008]} />
          <meshStandardMaterial
            ref={faultPanel}
            color="#1c1b19"
            emissive="#ff4a2a"
            emissiveIntensity={0.5}
          />
        </mesh>
        {/* Patch lead plugged in during the repair */}
        <group ref={cable}>
          <Box
            size={[0.025, 0.55, 0.025]}
            position={[faultX + 0.02, unitY(FAULT.unit) - 0.27, RACK_Z + 0.3]}
            color={palette.ember}
          />
        </group>

        {/* Overhead cable tray with traffic running along it */}
        <Box
          size={[4.8, 0.05, 0.32]}
          position={[0, FLOOR + 2.46, RACK_Z]}
          color="#34322e"
        />
        {[0, 1, 2, 3].map((i) => (
          <group
            key={i}
            ref={(g) => {
              packets.current[i] = g;
            }}
            position={[0, FLOOR + 2.51, RACK_Z + 0.08]}
          >
            <mesh>
              <boxGeometry args={[0.22, 0.03, 0.03]} />
              <meshBasicMaterial color={palette.ember} toneMapped={false} />
            </mesh>
          </group>
        ))}

        {/* Engineer: faces local +z, feet on the floor */}
        <group ref={person} position={[STATION_A, FLOOR, 0.15]}>
          <group ref={body}>
            {[0.11, -0.11].map((x, i) => (
              <group
                key={x}
                ref={(g) => {
                  hips.current[i] = g;
                }}
                position={[x, 0.82, 0]}
              >
                <Box
                  size={[0.16, 0.42, 0.17]}
                  position={[0, -0.2, 0]}
                  color={PANTS}
                />
                <group
                  ref={(g) => {
                    knees.current[i] = g;
                  }}
                  position={[0, -0.41, 0]}
                >
                  <Box
                    size={[0.14, 0.4, 0.15]}
                    position={[0, -0.18, 0]}
                    color={PANTS}
                  />
                  <Box
                    size={[0.15, 0.08, 0.25]}
                    position={[0, -0.37, 0.05]}
                    color={SHOE}
                  />
                </group>
              </group>
            ))}

            <Box
              size={[0.42, 0.62, 0.24]}
              position={[0, 1.12, 0]}
              color={SHIRT}
            />
            <Box
              size={[0.425, 0.06, 0.245]}
              position={[0, 0.84, 0]}
              color={SHOE}
            />
            {/* Lanyard and ID card */}
            <Box
              size={[0.03, 0.26, 0.01]}
              position={[0, 1.28, 0.125]}
              color={palette.ember}
            />
            <Box
              size={[0.11, 0.14, 0.012]}
              position={[0, 1.1, 0.128]}
              color="#e9e7e2"
            />

            <group ref={head} position={[0, 1.45, 0]}>
              <Box
                size={[0.11, 0.1, 0.11]}
                position={[0, 0.01, 0]}
                color={SKIN}
              />
              <mesh position={[0, 0.18, 0]}>
                <sphereGeometry args={[0.155, 20, 20]} />
                <meshStandardMaterial color={SKIN} roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.25, -0.025]} scale={[1.04, 0.62, 1.06]}>
                <sphereGeometry args={[0.158, 20, 20]} />
                <meshStandardMaterial color={HAIR} roughness={0.75} />
              </mesh>
            </group>

            {[0.27, -0.27].map((x, i) => (
              <group
                key={x}
                ref={(g) => {
                  shoulders.current[i] = g;
                }}
                position={[x, 1.36, 0]}
              >
                <Box
                  size={[0.11, 0.34, 0.12]}
                  position={[0, -0.15, 0]}
                  color={SHIRT}
                />
                <group
                  ref={(g) => {
                    elbows.current[i] = g;
                  }}
                  position={[0, -0.31, 0]}
                >
                  <Box
                    size={[0.095, 0.29, 0.1]}
                    position={[0, -0.13, 0]}
                    color={SHIRT}
                  />
                  <Box
                    size={[0.085, 0.11, 0.07]}
                    position={[0, -0.32, 0]}
                    color={SKIN}
                  />
                  {i === 0 ? (
                    <group ref={tablet} position={[-0.11, -0.34, 0.05]}>
                      <mesh rotation={[0.1, 0, 0]}>
                        <boxGeometry args={[0.3, 0.025, 0.22]} />
                        <meshStandardMaterial
                          color="#22211f"
                          emissive={palette.ember}
                          emissiveIntensity={0.55}
                        />
                      </mesh>
                    </group>
                  ) : null}
                </group>
              </group>
            ))}
          </group>
        </group>
      </group>
    </>
  );
}
