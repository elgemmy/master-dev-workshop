import { memo, useEffect, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { CITIES } from "./cities";
import { createChoreographies, updateChoreographies } from "./choreography";

type WorldCanvasProps = {
  progressRef: MutableRefObject<number>;
  reducedMotion: boolean;
  onCitySelect: (index: number) => void;
};

type Marker = {
  group: THREE.Group;
  disc: THREE.Mesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>;
  ring: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  halo: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  hit: THREE.Mesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>;
  coordinate: THREE.Vector3;
  cityIndex: number;
};

const GLOBE_RADIUS = 1.5;
const FRONT = new THREE.Vector3(0, 0, 1);

function damping(rate: number, delta: number) {
  return 1 - Math.exp(-rate * delta);
}

function cityCoordinate(latitude: number, longitude: number) {
  const lat = THREE.MathUtils.degToRad(latitude);
  const lon = THREE.MathUtils.degToRad(longitude);
  return new THREE.Vector3(
    Math.cos(lat) * Math.cos(lon),
    Math.sin(lat),
    -Math.cos(lat) * Math.sin(lon),
  ).normalize();
}

function makeMarker(index: number): Marker {
  const group = new THREE.Group();
  group.renderOrder = 20;
  const discMaterial = new THREE.MeshBasicMaterial({
    color: CITIES[index].theme.accent,
    transparent: true,
    opacity: 0.8,
    depthTest: false,
    depthWrite: false,
  });
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: CITIES[index].theme.glow,
    transparent: true,
    opacity: 0,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const haloMaterial = ringMaterial.clone();
  const hitMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthTest: false,
    depthWrite: false,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.028, 20), discMaterial);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.046, 0.055, 32), ringMaterial);
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.071, 0.078, 32), haloMaterial);
  const hit = new THREE.Mesh(new THREE.CircleGeometry(0.12, 24), hitMaterial);
  hit.userData.cityIndex = index;
  group.add(disc, ring, halo, hit);
  return {
    group,
    disc,
    ring,
    halo,
    hit,
    coordinate: cityCoordinate(CITIES[index].latitude, CITIES[index].longitude),
    cityIndex: index,
  };
}

function createAtmosphere() {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      glowColor: { value: new THREE.Color(CITIES[0].theme.atmosphere) },
      coefficient: { value: 0.44 },
      power: { value: 3.4 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vPositionNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vPositionNormal = normalize((modelViewMatrix * vec4(position, 1.0)).xyz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 glowColor;
      uniform float coefficient;
      uniform float power;
      varying vec3 vNormal;
      varying vec3 vPositionNormal;
      void main() {
        float intensity = pow(max(0.0, coefficient + dot(vNormal, vPositionNormal)), power);
        gl_FragColor = vec4(glowColor, intensity * 0.72);
      }
    `,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(GLOBE_RADIUS * 1.085, 72, 48), material);
}

function disposeScene(scene: THREE.Scene) {
  scene.traverse((object) => {
    if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Line) {
      object.geometry?.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => material?.dispose());
    }
  });
}

function WorldCanvasComponent({ progressRef, reducedMotion, onCitySelect }: WorldCanvasProps) {
  const rearCanvasRef = useRef<HTMLCanvasElement>(null);
  const earthCanvasRef = useRef<HTMLCanvasElement>(null);
  const frontCanvasRef = useRef<HTMLCanvasElement>(null);
  const onCitySelectRef = useRef(onCitySelect);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    onCitySelectRef.current = onCitySelect;
  }, [onCitySelect]);

  useEffect(() => {
    const rearCanvas = rearCanvasRef.current;
    const earthCanvas = earthCanvasRef.current;
    const frontCanvas = frontCanvasRef.current;
    if (!rearCanvas || !earthCanvas || !frontCanvas) return;

    const probe = document.createElement("canvas");
    const supported = Boolean(probe.getContext("webgl2") || probe.getContext("webgl"));
    if (!supported) {
      setWebglUnavailable(true);
      return;
    }

    const rendererOptions: THREE.WebGLRendererParameters = {
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
      premultipliedAlpha: true,
    };
    const rearRenderer = new THREE.WebGLRenderer({ ...rendererOptions, canvas: rearCanvas });
    const earthRenderer = new THREE.WebGLRenderer({ ...rendererOptions, canvas: earthCanvas });
    const frontRenderer = new THREE.WebGLRenderer({ ...rendererOptions, canvas: frontCanvas });
    const renderers = [rearRenderer, earthRenderer, frontRenderer];
    renderers.forEach((renderer) => {
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
    });

    const rearScene = new THREE.Scene();
    const earthScene = new THREE.Scene();
    const frontScene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 100);
    camera.position.set(0, 0, 5.8);

    const textureLoader = new THREE.TextureLoader();
    const earthMap = textureLoader.load("/textures/earth_atmos_2048.jpg");
    earthMap.colorSpace = THREE.SRGBColorSpace;
    earthMap.anisotropy = 8;
    const earthNormal = textureLoader.load("/textures/earth_normal_2048.jpg");
    const earthSpecular = textureLoader.load("/textures/earth_specular_2048.jpg");
    const cloudMap = textureLoader.load("/textures/earth_clouds_1024.png");
    cloudMap.colorSpace = THREE.SRGBColorSpace;
    const lightsMap = textureLoader.load("/textures/earth_lights_2048.png");
    lightsMap.colorSpace = THREE.SRGBColorSpace;

    const earthRoot = new THREE.Group();
    earthScene.add(earthRoot);
    const earthMaterial = new THREE.MeshStandardMaterial({
      map: earthMap,
      normalMap: earthNormal,
      normalScale: new THREE.Vector2(0.34, 0.34),
      roughnessMap: earthSpecular,
      roughness: 0.88,
      metalness: 0.02,
      color: "#f4f6ff",
    });
    const earth = new THREE.Mesh(new THREE.SphereGeometry(GLOBE_RADIUS, 96, 64), earthMaterial);
    earth.rotation.y = 0;
    earthRoot.add(earth);

    const cityLightsMaterial = new THREE.MeshBasicMaterial({
      map: lightsMap,
      color: "#ffb76b",
      transparent: true,
      opacity: CITIES[0].theme.cityLightOpacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cityLights = new THREE.Mesh(
      new THREE.SphereGeometry(GLOBE_RADIUS * 1.002, 96, 64),
      cityLightsMaterial,
    );
    earthRoot.add(cityLights);

    const cloudMaterial = new THREE.MeshStandardMaterial({
      map: cloudMap,
      alphaMap: cloudMap,
      transparent: true,
      opacity: CITIES[0].theme.cloudOpacity,
      depthWrite: false,
      roughness: 0.78,
      metalness: 0,
      color: "#f2f5ff",
    });
    const clouds = new THREE.Mesh(
      new THREE.SphereGeometry(GLOBE_RADIUS * 1.012, 96, 64),
      cloudMaterial,
    );
    earthRoot.add(clouds);

    const atmosphere = createAtmosphere();
    earthRoot.add(atmosphere);
    const atmosphereMaterial = atmosphere.material as THREE.ShaderMaterial;

    const ambient = new THREE.HemisphereLight(
      CITIES[0].theme.ambient,
      "#04050a",
      1.02,
    );
    earthScene.add(ambient);
    const sunlight = new THREE.DirectionalLight(CITIES[0].theme.sunlight, 3.4);
    sunlight.position.set(-4.2, 1.1, 3.5);
    earthScene.add(sunlight);
    const rimLight = new THREE.DirectionalLight(CITIES[0].theme.atmosphere, 1.45);
    rimLight.position.set(3.4, 0.8, -2.8);
    earthScene.add(rimLight);

    const markers = CITIES.map((_, index) => makeMarker(index));
    markers.forEach(({ group }) => earthScene.add(group));
    const markerHitMeshes = markers.map(({ hit }) => hit);

    const rigs = createChoreographies(rearScene, frontScene);
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const desiredQuaternion = new THREE.Quaternion();
    const dragQuaternion = new THREE.Quaternion();
    const targetQuaternion = new THREE.Quaternion();
    const colorScratch = new THREE.Color();
    const atmosphereColor = new THREE.Color(CITIES[0].theme.atmosphere);
    const sunlightColor = new THREE.Color(CITIES[0].theme.sunlight);
    const ambientColor = new THREE.Color(CITIES[0].theme.ambient);
    const accentColor = new THREE.Color(CITIES[0].theme.glow);
    const sunlightPositions = [
      new THREE.Vector3(-4.2, 1.1, 3.5),
      new THREE.Vector3(-2.8, 3.1, 4),
      new THREE.Vector3(0, 4.4, 3.8),
      new THREE.Vector3(2.8, 2.2, 3.5),
      new THREE.Vector3(4, 0.3, 2.4),
    ];
    const lightPositionTarget = sunlightPositions[0].clone();
    const clock = new THREE.Clock();

    let width = 1;
    let height = 1;
    let worldOffsetY = 0;
    let activeIndex = -1;
    let dragging = false;
    let moved = 0;
    let pointerId = -1;
    let previousX = 0;
    let previousY = 0;
    let dragYaw = 0;
    let dragPitch = 0;
    let disposed = false;

    const updateSize = () => {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      const aspect = width / height;
      const verticalHalfAngle = THREE.MathUtils.degToRad(camera.fov * 0.5);
      const horizontalSafeDistance = 1.82 / (Math.tan(verticalHalfAngle) * aspect);
      camera.aspect = aspect;
      camera.position.z = Math.max(5.65, horizontalSafeDistance + 0.22);
      camera.updateProjectionMatrix();
      worldOffsetY = aspect < 0.62 ? 0.86 : aspect < 0.92 ? 0.34 : 0.06;
      earthRoot.position.y = worldOffsetY;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, width < 700 ? 1.5 : 1.8);
      renderers.forEach((renderer) => {
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(width, height, false);
      });
    };

    const setPointerFromEvent = (event: PointerEvent) => {
      const rect = earthCanvas.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const hitCity = (event: PointerEvent) => {
      setPointerFromEvent(event);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(markerHitMeshes, false)[0];
      return hit ? (hit.object.userData.cityIndex as number) : null;
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      dragging = true;
      moved = 0;
      pointerId = event.pointerId;
      previousX = event.clientX;
      previousY = event.clientY;
      earthCanvas.setPointerCapture(event.pointerId);
      earthCanvas.classList.add("is-dragging");
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!dragging || event.pointerId !== pointerId) return;
      const deltaX = event.clientX - previousX;
      const deltaY = event.clientY - previousY;
      moved += Math.abs(deltaX) + Math.abs(deltaY);
      if (event.pointerType !== "touch" || Math.abs(deltaX) > Math.abs(deltaY)) {
        dragYaw += deltaX * 0.0052;
        dragPitch = THREE.MathUtils.clamp(dragPitch + deltaY * 0.0038, -0.74, 0.74);
      }
      previousX = event.clientX;
      previousY = event.clientY;
    };

    const finishPointer = (event: PointerEvent) => {
      if (!dragging || event.pointerId !== pointerId) return;
      dragging = false;
      earthCanvas.classList.remove("is-dragging");
      if (earthCanvas.hasPointerCapture(event.pointerId)) {
        earthCanvas.releasePointerCapture(event.pointerId);
      }
      if (moved < 7) {
        const city = hitCity(event);
        if (city !== null) onCitySelectRef.current(city);
      }
    };

    earthCanvas.addEventListener("pointerdown", handlePointerDown);
    earthCanvas.addEventListener("pointermove", handlePointerMove);
    earthCanvas.addEventListener("pointerup", finishPointer);
    earthCanvas.addEventListener("pointercancel", finishPointer);
    window.addEventListener("resize", updateSize, { passive: true });
    updateSize();

    const animate = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const progress = THREE.MathUtils.clamp(progressRef.current, 0, 1);
      const cityPosition = Math.min(progress * CITIES.length, CITIES.length - 0.000001);
      const nextActiveIndex = Math.floor(cityPosition);
      const localProgress = cityPosition - nextActiveIndex;
      if (nextActiveIndex !== activeIndex) {
        activeIndex = nextActiveIndex;
        dragYaw = 0;
        dragPitch = 0;
      }

      const nextIndex = Math.min(activeIndex + 1, CITIES.length - 1);
      const themeBlend = THREE.MathUtils.smoothstep(localProgress, 0.72, 1);
      const currentTheme = CITIES[activeIndex].theme;
      const nextTheme = CITIES[nextIndex].theme;
      const colorBlend = (first: string, second: string) => colorScratch.set(first).lerp(new THREE.Color(second), themeBlend);
      const colorDamping = damping(4.8, delta);
      atmosphereColor.lerp(colorBlend(currentTheme.atmosphere, nextTheme.atmosphere), colorDamping);
      sunlightColor.lerp(colorBlend(currentTheme.sunlight, nextTheme.sunlight), colorDamping);
      ambientColor.lerp(colorBlend(currentTheme.ambient, nextTheme.ambient), colorDamping);
      accentColor.lerp(colorBlend(currentTheme.glow, nextTheme.glow), colorDamping);
      (atmosphereMaterial.uniforms.glowColor.value as THREE.Color).copy(atmosphereColor);
      sunlight.color.copy(sunlightColor);
      ambient.color.copy(ambientColor);
      rimLight.color.copy(atmosphereColor);
      cityLightsMaterial.color.lerp(accentColor, colorDamping);
      cityLightsMaterial.opacity = THREE.MathUtils.damp(
        cityLightsMaterial.opacity,
        THREE.MathUtils.lerp(currentTheme.cityLightOpacity, nextTheme.cityLightOpacity, themeBlend),
        4.5,
        delta,
      );
      cloudMaterial.opacity = THREE.MathUtils.damp(
        cloudMaterial.opacity,
        THREE.MathUtils.lerp(currentTheme.cloudOpacity, nextTheme.cloudOpacity, themeBlend),
        4.5,
        delta,
      );
      lightPositionTarget
        .copy(sunlightPositions[activeIndex])
        .lerp(sunlightPositions[nextIndex], themeBlend);
      sunlight.position.lerp(lightPositionTarget, damping(4.2, delta));

      desiredQuaternion.setFromUnitVectors(markers[activeIndex].coordinate, FRONT);
      dragQuaternion.setFromEuler(new THREE.Euler(dragPitch, dragYaw, 0, "YXZ"));
      targetQuaternion.copy(dragQuaternion).multiply(desiredQuaternion);
      earthRoot.quaternion.slerp(targetQuaternion, damping(reducedMotion ? 14 : 3.8, delta));
      if (!reducedMotion) clouds.rotation.y += delta * 0.014;

      markers.forEach((marker, index) => {
        const surface = marker.coordinate
          .clone()
          .applyQuaternion(earthRoot.quaternion)
          .multiplyScalar(GLOBE_RADIUS * 1.02);
        marker.group.position.set(surface.x, surface.y + worldOffsetY, surface.z);
        marker.group.quaternion.copy(camera.quaternion);
        const visibility = THREE.MathUtils.clamp(0.42 + (surface.z / GLOBE_RADIUS) * 0.58, 0.3, 1);
        const isActive = index === activeIndex;
        marker.disc.material.opacity = (isActive ? 1 : 0.62) * visibility;
        marker.disc.scale.setScalar(isActive ? 1.12 : 0.86);
        marker.ring.material.opacity = isActive ? 0.9 : 0.14 * visibility;
        marker.halo.material.opacity = isActive ? 0.28 + Math.sin(elapsed * 2.2) * 0.08 : 0;
        marker.halo.scale.setScalar(isActive ? 1 + Math.sin(elapsed * 1.5) * 0.08 : 0.9);
      });

      updateChoreographies(
        rigs,
        activeIndex,
        localProgress,
        elapsed,
        delta,
        reducedMotion,
        worldOffsetY,
      );

      rearRenderer.render(rearScene, camera);
      earthRenderer.render(earthScene, camera);
      frontRenderer.render(frontScene, camera);
    };

    earthRenderer.setAnimationLoop(animate);

    return () => {
      disposed = true;
      earthRenderer.setAnimationLoop(null);
      earthCanvas.removeEventListener("pointerdown", handlePointerDown);
      earthCanvas.removeEventListener("pointermove", handlePointerMove);
      earthCanvas.removeEventListener("pointerup", finishPointer);
      earthCanvas.removeEventListener("pointercancel", finishPointer);
      window.removeEventListener("resize", updateSize);
      [earthMap, earthNormal, earthSpecular, cloudMap, lightsMap].forEach((texture) => texture.dispose());
      disposeScene(rearScene);
      disposeScene(earthScene);
      disposeScene(frontScene);
      renderers.forEach((renderer) => renderer.dispose());
    };
  }, [progressRef, reducedMotion]);

  if (webglUnavailable) {
    return (
      <div className="world-canvas world-canvas--fallback" aria-hidden="true">
        <div className="fallback-orbit fallback-orbit--one" />
        <div className="fallback-orbit fallback-orbit--two" />
        <div className="fallback-earth" />
      </div>
    );
  }

  return (
    <div className="world-canvas" aria-hidden="true">
      <canvas ref={rearCanvasRef} className="world-layer world-layer--rear" />
      <canvas ref={earthCanvasRef} className="world-layer world-layer--earth" />
      <canvas ref={frontCanvasRef} className="world-layer world-layer--front" />
    </div>
  );
}

export const WorldCanvas = memo(WorldCanvasComponent);
