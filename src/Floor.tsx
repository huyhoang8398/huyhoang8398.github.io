import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Color, MathUtils, Matrix4, MeshStandardMaterial, Plane, Vector3, Vector4, type InstancedMesh } from "three";
import { glyphAtlas, sampleGlyph } from "./glyphs";
import { machines } from "./machines";
import { calm, useRack } from "./store";

const TILE = 1.15;
const SIDE = 58;
const RINGS = 8;

// Shared with the shader. Each ring is x, z, start time, strength.
const uniforms = {
  uTime: { value: 0 },
  uPower: { value: 1 },
  uRoom: { value: new Color() },
  uPointer: { value: new Vector3() }, // x, z, strength
  uRings: { value: Array.from({ length: RINGS }, () => new Vector4(0, 0, -99, 0)) },
  uRingColours: { value: Array.from({ length: RINGS }, () => new Color()) },
};

let next = 0;
/** Sends a ring out across the tiles. */
export function ring(x: number, z: number, colour: string, strength = 1) {
  if (calm) return;
  uniforms.uRings.value[next].set(x, z, uniforms.uTime.value, strength);
  uniforms.uRingColours.value[next].set(colour);
  next = (next + 1) % RINGS;
}

/** A ring from wherever the pointer last touched the floor. */
export const ringAtPointer = () => {
  const { x, y } = uniforms.uPointer.value;
  ring(x, y, "#7dffb0");
};

const vertex = /* glsl */ `
  uniform float uTime, uPower;
  uniform vec3 uPointer;
  uniform vec4 uRings[${RINGS}];
  uniform vec3 uRingColours[${RINGS}];
  varying vec3 vGlow;
  varying float vTone;
  varying float vDistance;
  varying vec3 vFace;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  // Lights running along a few rows of tiles, like traffic.
  float packet(float along, float row) {
    float h = hash(vec2(row, 3.0));
    if (h < 0.72) return 0.0;
    float direction = hash(vec2(row, 8.0)) > 0.5 ? 1.0 : -1.0;
    float d = mod(along * direction - uTime * (5.0 + 9.0 * hash(vec2(row, 5.0))) + h * 90.0, 34.0);
    return smoothstep(30.0, 34.0, d);
  }
`;

const lift = /* glsl */ `
  vec2 centre = instanceMatrix[3].xz;
  vec2 cell = floor(centre / ${TILE.toFixed(2)} + 0.5);
  vDistance = length(centre);
  vTone = hash(cell);
  vFace = vec3(uv, step(0.5, normal.y));
  vGlow = vec3(0.0);
  float rise = 0.10 * sin(centre.x * 0.45 + uTime * 0.7) * cos(centre.y * 0.4 - uTime * 0.5) + 0.12 * vTone;

  float near = exp(-pow(distance(centre, uPointer.xy) / 2.3, 2.0)) * uPointer.z;
  rise += near * 0.95;
  vGlow += vec3(0.1, 1.0, 0.4) * near * 0.8;

  for (int i = 0; i < ${RINGS}; i++) {
    float age = uTime - uRings[i].z;
    if (age > 4.0) continue;
    float wave = exp(-pow((distance(centre, uRings[i].xy) - age * 9.0) / 1.3, 2.0)) * exp(-age * 0.9) * uRings[i].w;
    rise += wave * 0.9;
    vGlow += uRingColours[i] * wave;
  }

  float traffic = max(packet(centre.x, cell.y), packet(centre.y, cell.x + 40.0)) * uPower;
  rise += traffic * 0.12;
  vGlow += mix(vec3(0.0, 1.0, 0.35), vec3(0.6, 1.0, 0.75), vTone) * traffic * 0.8;

  // Keep the floor level under the rack.
  vec2 edge = smoothstep(vec2(2.9, 2.6), vec2(4.6, 4.3), abs(centre));
  rise *= max(edge.x, edge.y);
  transformed.y += rise;
`;

function useTiles() {
  return useMemo(() => {
    const material = new MeshStandardMaterial({ color: "#0b2417", roughness: 0.4, metalness: 0.35 });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms, { uAtlas: { value: glyphAtlas() } });
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\n${vertex}`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>\n${lift}`);
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>
          ${sampleGlyph}
          uniform vec3 uRoom;
          uniform float uTime, uPower;
          varying vec3 vFace;
          varying vec3 vGlow;
          varying float vTone;
          varying float vDistance;`)
        .replace("#include <color_fragment>", `#include <color_fragment>
          diffuseColor.rgb *= 0.86 + 0.2 * vTone;`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          // Every tile carries a glyph, which takes most of the light.
          float turn = floor(uTime * (0.3 + vTone) + vTone * 50.0);
          float mark = glyph(floor(fract(vTone * 91.7 + turn * 0.377) * 64.0), vFace.xy) * vFace.z;
          totalEmissiveRadiance += vGlow * (0.13 + 1.1 * mark) + vec3(0.0, 0.3, 0.1) * mark * (0.25 + 0.75 * uPower);`)
        // Fade into the room so the floor has no visible end.
        .replace("#include <opaque_fragment>", `#include <opaque_fragment>
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uRoom, smoothstep(12.0, 27.0, vDistance));`);
    };
    return material;
  }, []);
}

const ground = new Plane(new Vector3(0, 1, 0), 0);
const hit = new Vector3();

export function Floor() {
  const mesh = useRef<InstancedMesh>(null!);
  const material = useTiles();

  useLayoutEffect(() => {
    const m = new Matrix4();
    for (let i = 0; i < SIDE * SIDE; i++) {
      m.setPosition(((i % SIDE) - SIDE / 2) * TILE, -0.85, (Math.floor(i / SIDE) - SIDE / 2) * TILE);
      mesh.current.setMatrixAt(i, m);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  }, []);

  useEffect(() => useRack.subscribe((now, before) => {
    if (before.mains && !now.mains) ring(0, 0, "#ff1230", 2.2);
    else if (now.up > before.up) ring(0, 0, machines[machines.length - now.up].colour, 0.9);
    else if (now.selected && now.selected !== before.selected) {
      ring(0, 2, machines.find((m) => m.id === now.selected)!.colour, 0.8);
    }
  }), []);

  useFrame(({ scene, raycaster, pointer, camera }, dt) => {
    const { up, mains } = useRack.getState();
    if (scene.background instanceof Color) uniforms.uRoom.value.copy(scene.background);
    if (calm) return;
    uniforms.uTime.value += Math.min(dt, 0.1);
    uniforms.uPower.value = MathUtils.damp(uniforms.uPower.value, mains ? 1 : up / machines.length, 6, dt);
    raycaster.setFromCamera(pointer, camera);
    const p = uniforms.uPointer.value;
    const touched = (pointer.x !== 0 || pointer.y !== 0) && raycaster.ray.intersectPlane(ground, hit);
    if (touched) {
      p.x = MathUtils.damp(p.x, hit.x, 12, dt);
      p.y = MathUtils.damp(p.y, hit.z, 12, dt);
    }
    p.z = MathUtils.damp(p.z, touched ? 1 : 0, 5, dt);
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, material, SIDE * SIDE]} receiveShadow frustumCulled={false}>
      <boxGeometry args={[TILE - 0.07, 1.7, TILE - 0.07]} />
    </instancedMesh>
  );
}
