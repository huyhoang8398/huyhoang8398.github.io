import { CameraControls, Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { Suspense, use, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Color, MathUtils, type DirectionalLight, type HemisphereLight, type PerspectiveCamera, type PointLight } from "three";
import { Floor, ringAtPointer } from "./Floor";
import { Rack, HEIGHT, machineY } from "./Rack";
import { calm, useRack } from "./store";

const ROOM = new Color("#ff6a3d");
const DARK = new Color("#160a1c");
// Machine names are painted on with this font, so it has to be ready first.
const font = document.fonts.load('800 80px "Archivo Variable"').catch(() => []);

/** Room light. Falls to almost nothing when the plug is pulled. */
function Lights() {
  const key = useRef<DirectionalLight>(null!);
  const fill = useRef<HemisphereLight>(null!);
  const alarm = useRef<PointLight>(null!);
  const level = useRef(1);
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => { scene.background = ROOM.clone(); }, [scene]);
  useFrame(({ clock }, dt) => {
    const { mains } = useRack.getState();
    level.current = calm ? Number(mains) : MathUtils.damp(level.current, mains ? 1 : 0, mains ? 5 : 14, dt);
    const l = level.current;
    key.current.intensity = 0.05 + 2.6 * l;
    fill.current.intensity = 0.12 + 1.0 * l;
    scene.environmentIntensity = 0.04 + 0.5 * l;
    (scene.background as Color).lerpColors(DARK, ROOM, l);
    alarm.current.intensity = (1 - l) * (calm ? 14 : 10 + 9 * Math.sin(clock.elapsedTime * 5));
  });
  return (
    <>
      <directionalLight ref={key} position={[-5, 9, 8]} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-radius={5}>
        <orthographicCamera attach="shadow-camera" args={[-8, 8, 8, -8, 0.5, 32]} />
      </directionalLight>
      <hemisphereLight ref={fill} args={["#ffffff", "#ff8a5c"]} />
      <pointLight ref={alarm} position={[0, 0.8, 4.6]} color="#ff2338" distance={14} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={3} position={[-5, 4, 5]} scale={[4, 8, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.5} position={[6, 2, 3]} scale={[3, 8, 1]} color="#ffd9c7" target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2} position={[0, 8, 0]} scale={[8, 8, 1]} target={[0, 0, 0]} />
      </Environment>
    </>
  );
}

/** Frames the whole rack beside the text, or moves in on the open machine. */
function Camera() {
  const controls = useRef<CameraControls>(null!);
  const selected = useRack((s) => s.selected);
  const { size, camera } = useThree();
  const narrow = size.width < 832;
  const first = useRef(true);

  useLayoutEffect(() => {
    const cam = camera as PerspectiveCamera;
    // Shift the picture so the rack sits clear of the text.
    const [x, y] = narrow ? [0, size.height * (selected ? 0.235 : 0.2)] : [-size.width * 0.2, -size.height * 0.035];
    cam.setViewOffset(size.width, size.height, x, y, size.width, size.height);
    return () => cam.clearViewOffset();
  }, [camera, size, narrow, selected]);

  useEffect(() => {
    const aspect = size.width / size.height;
    const fit = narrow ? Math.max(35, 18 / aspect) : Math.max(19.5, 32 / aspect);
    const smooth = !calm && !first.current;
    if (first.current && !calm) controls.current.setLookAt(-13, 9, 20, 0, HEIGHT / 2, 0, false);
    if (selected) {
      const y = machineY(selected);
      const d = fit * (narrow ? 1.42 : 1.12);
      controls.current.setLookAt(-0.42 * d, y + 0.44 * d, 0.79 * d, 0.55, (y + HEIGHT / 2) / 2, 1.2, smooth);
    } else {
      controls.current.setLookAt(-0.5 * fit, HEIGHT / 2 + 0.2 * fit, 0.86 * fit, 0, HEIGHT / 2 - 0.1, 0, !calm);
    }
    first.current = false;
  }, [selected, size, narrow]);

  return (
    <CameraControls ref={controls} makeDefault smoothTime={0.45} minDistance={7} maxDistance={60}
      minPolarAngle={0.5} maxPolarAngle={1.52} minAzimuthAngle={-1.4} maxAzimuthAngle={1.4}
      mouseButtons={{ left: 1, middle: 0, right: 0, wheel: 16 }} touches={{ one: 64, two: 1024, three: 0 }} />
  );
}

function Contents() {
  use(font);
  return <Rack />;
}

export default function Scene() {
  const [dpr, setDpr] = useState(Math.min(2, devicePixelRatio));
  return (
    <Canvas shadows="percentage" dpr={dpr} camera={{ fov: 28, near: 1, far: 90, position: [-13, 9, 20] }}
      onPointerMissed={() => { ringAtPointer(); useRack.setState({ selected: null }); }}>
      <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(0.75, d - 0.5))} />
      <Lights />
      <Suspense><Contents /></Suspense>
      <Camera />
      <Floor />
      <EffectComposer multisampling={4}>
        <Bloom mipmapBlur intensity={0.7} luminanceThreshold={1.05} luminanceSmoothing={0.1} />
      </EffectComposer>
    </Canvas>
  );
}
