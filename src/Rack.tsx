import { RoundedBox } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import { CanvasTexture, CubicBezierCurve3, MathUtils, SRGBColorSpace, Vector3, type Group, type MeshStandardMaterial } from "three";
import { FONT } from "./glyphs";
import { machines, type Machine } from "./machines";
import { calm, useRack } from "./store";

const U = 0.5;
const W = 4.6;
const D = 4.4;
const FRONT = D / 2;
const BASE = 0.55;
const UPS = 2 * U;
const INK = "#0a1a12";
const STEEL = "#33493d";

const stack = machines.reduce((sum, m) => sum + m.units, 0) * U;
const NETWORK = 2 * U;
export const HEIGHT = BASE + UPS + stack + NETWORK + 0.25;

/** Vertical centre of each machine, in the same order as the list. */
const centres = machines.map((m, i) => {
  const above = machines.slice(0, i).reduce((sum, other) => sum + other.units, 0) * U;
  return BASE + UPS + stack - above - (m.units * U) / 2;
});
export const machineY = (id: string) => centres[machines.findIndex((m) => m.id === id)];

const pointer = {
  onPointerOver: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); document.body.style.cursor = "pointer"; },
  onPointerOut: () => { document.body.style.cursor = ""; },
};

/** The painted front of a machine: name, year and a drive bay pattern. */
function useFace(name: string, year: string, colour: string, units: number) {
  return useMemo(() => {
    const canvas = document.createElement("canvas");
    const h = units * 128;
    canvas.width = 1200;
    canvas.height = h;
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#04100a";
    c.fillRect(0, 0, 1200, h);
    c.fillStyle = colour;
    c.textBaseline = "middle";
    c.font = `${units === 2 ? 118 : 84}px ${FONT}`;
    c.fillText(name, 56, h / 2 + 5);
    c.font = `50px ${FONT}`;
    c.textAlign = "right";
    c.fillText(year, 1010, h / 2 + 4);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 8;
    return map;
  }, [name, year, colour, units]);
}

function Led({ x, y, up, seed }: { x: number; y: number; up: boolean; seed: number }) {
  const material = useRef<MeshStandardMaterial>(null!);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const blink = calm || seed === 0 || Math.sin(t * (5 + seed * 3) + seed * 9) + Math.sin(t * 13 + seed) > -0.4;
    material.current.emissiveIntensity = up ? (blink ? 3.2 : 0.3) : 0;
  });
  return (
    <mesh position={[x, y, FRONT + 0.05]}>
      <boxGeometry args={[0.09, 0.09, 0.05]} />
      <meshStandardMaterial ref={material} color="#0b3a22" emissive={seed ? "#2dff8c" : "#3fb8ff"} />
    </mesh>
  );
}

function Fan({ x, size, up }: { x: number; size: number; up: boolean }) {
  const blades = useRef<Group>(null!);
  const speed = useRef(up ? 14 : 0);
  useFrame((_, dt) => {
    if (calm) return;
    speed.current = MathUtils.damp(speed.current, up ? 14 : 0, 1.6, dt);
    blades.current.rotation.z += speed.current * Math.min(dt, 0.05);
  });
  return (
    <group position={[x, 0, 0]}>
      <mesh castShadow><boxGeometry args={[0.66, size, 0.2]} /><meshStandardMaterial color={INK} roughness={0.6} /></mesh>
      <group ref={blades} position-z={0.12}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} rotation-z={(i * Math.PI) / 3}>
            <boxGeometry args={[size * 0.82, size * 0.17, 0.04]} />
            <meshStandardMaterial color="#00ff66" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** What you see when a machine is pulled out: fans, processors, memory, disks. */
function Insides({ machine, up }: { machine: Machine; up: boolean }) {
  const h = machine.units * U - 0.08;
  const floor = -h / 2 + 0.06;
  const tall = h * 0.62;
  return (
    <>
      <mesh position={[0, floor + 0.02, -0.55]} receiveShadow>
        <boxGeometry args={[W - 0.6, 0.04, 2.9]} />
        <meshStandardMaterial color="#0d4a2b" roughness={0.7} />
      </mesh>
      <group position={[0, 0, 1.15]}>
        {[-1.5, -0.75, 0, 0.75, 1.5].map((x) => <Fan key={x} x={x} size={h * 0.82} up={up} />)}
      </group>
      {[-0.95, 0.95].map((x) => (
        <group key={x} position={[x, floor + 0.04, -0.1]}>
          {Array.from({ length: 7 }, (_, i) => (
            <mesh key={i} position={[(i - 3) * 0.1, tall / 2, 0]} castShadow>
              <boxGeometry args={[0.045, tall, 0.8]} />
              <meshStandardMaterial color="#9fb8aa" metalness={0.7} roughness={0.3} />
            </mesh>
          ))}
          {[-0.6, -0.5, 0.5, 0.6].map((dx) => (
            <mesh key={dx} position={[dx, tall * 0.42, 0]} castShadow>
              <boxGeometry args={[0.05, tall * 0.8, 0.95]} />
              <meshStandardMaterial color={machine.colour} />
            </mesh>
          ))}
        </group>
      ))}
      {[-1.35, -0.45, 0.45, 1.35].map((x) => (
        <mesh key={x} position={[x, floor + tall * 0.35, -1.45]} castShadow>
          <boxGeometry args={[0.72, tall * 0.7, 0.8]} />
          <meshStandardMaterial color={x > 1 ? "#00ff66" : INK} roughness={0.5} />
        </mesh>
      ))}
    </>
  );
}

function Server({ machine, index }: { machine: Machine; index: number }) {
  const open = useRack((s) => s.selected === machine.id);
  const up = useRack((s) => machines.length - index <= s.up);
  const select = useRack((s) => s.select);
  const [hover, setHover] = useState(false);
  const body = useRef<Group>(null!);
  const face = useFace(machine.name, machine.year, machine.colour, machine.units);
  const h = machine.units * U - 0.05;

  useFrame((_, dt) => {
    const z = open ? 3.1 : hover ? 0.3 : 0;
    body.current.position.z = calm ? z : MathUtils.damp(body.current.position.z, z, 7, dt);
  });

  return (
    <group ref={body} position-y={centres[index]}
      onClick={(e) => { e.stopPropagation(); if (e.delta < 6) select(machine.id); }}
      onPointerOver={(e) => { pointer.onPointerOver(e); setHover(true); }}
      onPointerOut={() => { pointer.onPointerOut(); setHover(false); }}>
      <mesh position-y={-h / 2 + 0.03} castShadow receiveShadow>
        <boxGeometry args={[W - 0.2, 0.05, D - 0.1]} />
        <meshStandardMaterial color={STEEL} metalness={0.4} roughness={0.45} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (W / 2 - 0.12), 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.05, h, D - 0.1]} />
          <meshStandardMaterial color={STEEL} metalness={0.4} roughness={0.45} />
        </mesh>
      ))}
      <mesh position={[0, 0, -D / 2 + 0.08]}>
        <boxGeometry args={[W - 0.2, h, 0.05]} />
        <meshStandardMaterial color={STEEL} metalness={0.4} roughness={0.45} />
      </mesh>
      <Insides machine={machine} up={up} />
      <RoundedBox args={[W + 0.2, h, 0.12]} radius={0.04} position-z={FRONT - 0.04} castShadow>
        <meshStandardMaterial color="#1b3527" metalness={0.5} roughness={0.35} emissive={machine.colour} emissiveIntensity={open || hover ? 0.35 : 0} />
      </RoundedBox>
      <mesh position={[0, 0, FRONT + 0.023]}>
        <planeGeometry args={[W, h - 0.06]} />
        <meshStandardMaterial color="#000" emissive="#fff" emissiveMap={face} emissiveIntensity={up ? 1 : 0.12} roughness={0.35} />
      </mesh>
      {[0, 1, 2].map((i) => <Led key={i} x={1.75 + i * 0.2} y={0} up={up} seed={i} />)}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (W / 2 + 0.02), 0, FRONT + 0.12]} castShadow>
          <boxGeometry args={[0.07, h * 0.7, 0.18]} />
          <meshStandardMaterial color={INK} />
        </mesh>
      ))}
    </group>
  );
}

const PORTS = 16;
const portX = (i: number) => (i - (PORTS - 1) / 2) * 0.265;
const CABLES = [
  [0, 1, "#00ff66"], [1, 0, "#2dffc4"], [3, 4, "#b8ff3d"], [4, 2, "#e6fff0"], [6, 7, "#2fd672"],
  [8, 6, "#00ff66"], [9, 11, "#2dffc4"], [11, 9, "#b8ff3d"], [13, 13, "#e6fff0"], [14, 15, "#00ff66"],
] as const;

/** Patch panel over a switch, joined by cables. */
function Network() {
  const up = useRack((s) => s.up > 0);
  const top = BASE + UPS + stack + NETWORK - U / 2;
  const curves = useMemo(() => CABLES.map(([a, b], i) => {
    const out = 0.55 + (i % 3) * 0.16;
    return new CubicBezierCurve3(
      new Vector3(portX(a), top, FRONT), new Vector3(portX(a), top - 0.05, FRONT + out),
      new Vector3(portX(b), top - U - 0.35, FRONT + out), new Vector3(portX(b), top - U, FRONT),
    );
  }), [top]);
  return (
    <>
      {[top, top - U].map((y, row) => (
        <group key={y} position-y={y}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[W + 0.2, U - 0.05, D * 0.98]} />
            <meshStandardMaterial color={row ? "#123323" : INK} roughness={0.5} />
          </mesh>
          {Array.from({ length: PORTS }, (_, i) => (
            <mesh key={i} position={[portX(i), 0, D * 0.49]}>
              <boxGeometry args={[0.18, 0.18, 0.03]} />
              <meshStandardMaterial color="#020805" />
            </mesh>
          ))}
          {row === 1 && [1, 4, 7, 11, 15].map((p, i) => <Led key={p} x={portX(p)} y={0.17} up={up} seed={i + 1} />)}
        </group>
      ))}
      {curves.map((curve, i) => (
        <mesh key={i} castShadow>
          <tubeGeometry args={[curve, 28, 0.045, 8]} />
          <meshStandardMaterial color={CABLES[i][2]} roughness={0.45} />
        </mesh>
      ))}
    </>
  );
}

/** Battery at the bottom. Its red switch pulls the plug. */
function Battery() {
  const mains = useRack((s) => s.mains);
  const pullPlug = useRack((s) => s.pullPlug);
  const face = useFace("Do not press", "", "#ff3b52", 2);
  return (
    <group position-y={BASE + UPS / 2}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[W + 0.2, UPS - 0.05, D]} />
        <meshStandardMaterial color="#14281d" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position-z={FRONT + 0.005}>
        <planeGeometry args={[W, UPS - 0.12]} />
        <meshStandardMaterial color="#000" emissive="#fff" emissiveMap={face} roughness={0.35} />
      </mesh>
      <group position={[1.6, 0, FRONT]} {...pointer}
        onClick={(e) => { e.stopPropagation(); if (e.delta < 6) pullPlug(); }}>
        <mesh rotation-x={Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.38, 0.38, 0.12, 40]} />
          <meshStandardMaterial color={INK} />
        </mesh>
        <mesh rotation-x={Math.PI / 2} position-z={mains ? 0.16 : 0.07} castShadow>
          <cylinderGeometry args={[0.28, 0.3, 0.2, 40]} />
          <meshStandardMaterial color="#f0142f" emissive="#ff1230" emissiveIntensity={mains ? 0 : 2.2} roughness={0.35} />
        </mesh>
      </group>
    </group>
  );
}

export function Rack() {
  const post = HEIGHT - 0.25;
  return (
    <group>
      {[-1, 1].flatMap((x) => [-1, 1].map((z) => (
        <group key={`${x}${z}`} position={[x * (W / 2 + 0.22), 0, z * (FRONT - 0.18)]}>
          <mesh position-y={post / 2 + 0.25} castShadow receiveShadow>
            <boxGeometry args={[0.2, post, 0.24]} />
            <meshStandardMaterial color={INK} roughness={0.45} />
          </mesh>
          <mesh position-y={0.17} rotation-z={Math.PI / 2} castShadow>
            <cylinderGeometry args={[0.17, 0.17, 0.14, 24]} />
            <meshStandardMaterial color="#1c3a2a" />
          </mesh>
        </group>
      )))}
      {[0.42, HEIGHT + 0.06].map((y) => (
        <RoundedBox key={y} args={[W + 0.66, 0.18, D + 0.1]} radius={0.05} position-y={y} castShadow receiveShadow>
          <meshStandardMaterial color={INK} roughness={0.45} />
        </RoundedBox>
      ))}
      <Network />
      {machines.map((m, i) => <Server key={m.id} machine={m} index={i} />)}
      <Battery />
    </group>
  );
}
