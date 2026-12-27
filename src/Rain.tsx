import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { AdditiveBlending, BackSide, MathUtils, ShaderMaterial, Vector2, Vector3 } from "three";
import { glyphAtlas, sampleGlyph } from "./glyphs";
import { calm, useRack } from "./store";

const HEIGHT = 46;

const uniforms = {
  uTime: { value: 40 },
  uPower: { value: 1 },
  uPointer: { value: new Vector2(-9, -9) },
  uClick: { value: new Vector3(0, 0, -99) },
  uResolution: { value: new Vector2(1, 1) },
};
let clock = 0;

/** A shockwave through the rain from the last pointer position. */
export function splash() {
  if (!calm) uniforms.uClick.value.set(uniforms.uPointer.value.x, uniforms.uPointer.value.y, clock);
}

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  ${sampleGlyph}
  uniform float uTime, uClock, uPower, uDensity, uBrightness;
  uniform vec2 uGrid, uPointer, uResolution;
  uniform vec3 uClick;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  // One falling stream: x is the tail, y is the bright leading glyph.
  vec2 stream(float column, float row, float seed) {
    float h = hash(vec2(column, seed));
    float gap = uGrid.y * (0.9 + 0.9 * hash(vec2(column, seed + 1.0)));
    float head = uTime * (5.0 + 13.0 * h) + h * 400.0;
    float behind = mod(floor(head) - row, gap);
    float on = step(hash(vec2(column, seed + 2.0)), uDensity);
    return on * vec2(exp(-behind * 0.13), step(behind, 0.5));
  }

  void main() {
    vec2 grid = vUv * uGrid;
    vec2 cell = floor(grid);
    float row = uGrid.y - cell.y;

    vec2 aspect = vec2(uResolution.x / uResolution.y, 1.0);
    vec2 screen = (gl_FragCoord.xy / uResolution * 2.0 - 1.0) * aspect;
    float near = exp(-pow(distance(screen, uPointer * aspect) / 0.34, 2.0));
    float age = uClock - uClick.z;
    float wave = age < 3.0 ? exp(-pow((distance(screen, uClick.xy * aspect) - age * 1.5) / 0.13, 2.0)) * exp(-age) : 0.0;

    vec2 s = max(stream(cell.x, row, 1.0), stream(cell.x, row, 7.0));
    // Glyphs change now and then, and quickly around the pointer.
    float rate = 0.4 + 2.5 * hash(cell) + 12.0 * step(0.25, near + wave);
    float id = floor(hash(cell + floor(uTime * rate)) * 64.0);
    float ink = glyph(id, fract(grid));

    float light = s.x * 0.75 + near * 0.6 + wave * 1.3;
    vec3 green = mix(vec3(0.0, 0.42, 0.13), vec3(0.12, 1.0, 0.38), clamp(light, 0.0, 1.0));
    vec3 colour = mix(green, vec3(0.8, 1.0, 0.86), s.y);
    vec3 red = vec3(1.0, 0.05, 0.12) * 0.55;
    colour = mix(red, colour, uPower) * light * ink * uBrightness;

    // Fade out at the top, and into the floor at the bottom.
    colour *= smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.75, vUv.y);
    gl_FragColor = vec4(colour, 1.0);
  }
`;

/** A curtain of falling glyphs around the rack. Only the far side is drawn. */
function Curtain({ radius, columns, density, brightness }: { radius: number; columns: number; density: number; brightness: number }) {
  const material = useMemo(() => {
    const cell = (2 * Math.PI * radius) / columns;
    return new ShaderMaterial({
      vertexShader, fragmentShader, side: BackSide, transparent: true, depthWrite: false, blending: AdditiveBlending,
      uniforms: {
        ...uniforms,
        uClock: clockUniform,
        uAtlas: { value: glyphAtlas() },
        uGrid: { value: new Vector2(columns, Math.round(HEIGHT / (cell * 1.12))) },
        uDensity: { value: density },
        uBrightness: { value: brightness },
      },
    });
  }, [radius, columns, density, brightness]);
  return (
    <mesh position-y={HEIGHT / 2 - 5} material={material} frustumCulled={false}>
      <cylinderGeometry args={[radius, radius, HEIGHT, 96, 1, true]} />
    </mesh>
  );
}
const clockUniform = { value: 0 };

export function Rain() {
  useFrame(({ gl, pointer }, dt) => {
    gl.getDrawingBufferSize(uniforms.uResolution.value);
    const { mains } = useRack.getState();
    if (calm) return void (uniforms.uPower.value = Number(mains));
    const step = Math.min(dt, 0.1);
    clock = clockUniform.value += step;
    uniforms.uPower.value = MathUtils.damp(uniforms.uPower.value, mains ? 1 : 0, mains ? 3 : 9, dt);
    // The rain hangs in the air while the power is out.
    uniforms.uTime.value += step * (0.02 + 0.98 * uniforms.uPower.value);
    const p = uniforms.uPointer.value;
    if (pointer.x || pointer.y) p.set(MathUtils.damp(p.x, pointer.x, 10, dt), MathUtils.damp(p.y, pointer.y, 10, dt));
  });
  return (
    <>
      <Curtain radius={27} columns={230} density={0.8} brightness={0.5} />
      <Curtain radius={16} columns={96} density={0.32} brightness={0.75} />
    </>
  );
}
