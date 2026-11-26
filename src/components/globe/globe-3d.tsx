"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { motion, AnimatePresence } from "framer-motion";
import { Building2, X } from "lucide-react";
import { GLOBE_COUNTRIES, type GlobeCountry } from "@/data/countries";

interface HoverInfo {
  x: number;
  y: number;
  country: GlobeCountry;
}

/** lat/lng to 3D position on unit sphere (matching reference implementation). */
function latLngToVector3(lat: number, lng: number, radius = 1.005): THREE.Vector3 {
  const phi = (Math.PI / 180) * (90 - lat);
  const theta = (Math.PI / 180) * (lng + 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

/** Tilt that brings a marker's latitude toward the vertical center of view. */
function tiltForLatitude(lat: number): number {
  return THREE.MathUtils.clamp(THREE.MathUtils.degToRad(lat) * 0.4, -0.8, 0.8);
}

const ATMO_VERTEX = `
  varying vec3 vNormal;
  varying vec3 vPosition;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vPosition = (modelViewMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const ATMO_FRAGMENT = `
  varying vec3 vNormal;
  varying vec3 vPosition;
  void main() {
    vec3 viewDir = normalize(-vPosition);
    float rim = 1.0 - max(0.0, dot(viewDir, vNormal));
    float glow = pow(rim, 3.0) * 1.2;
    gl_FragColor = vec4(0.05, 0.58, 0.53, glow * 0.35);
  }
`;

export function Globe3D({ countries }: { countries?: GlobeCountry[] }) {
  const COUNTRIES = countries ?? GLOBE_COUNTRIES;
  const containerRef = useRef<HTMLDivElement>(null);
  const inViewRef = useRef(false);
  const [hover, setHover] = useState<HoverInfo | null>(null);
  const [selected, setSelected] = useState<GlobeCountry | null>(null);
  const [webglOk, setWebglOk] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [sizeReady, setSizeReady] = useState(false);
  // Container width tracked via ResizeObserver (refs cannot be read in render).
  const [containerWidth, setContainerWidth] = useState(460);

  // Wait until the container has a non-zero layout size before initializing three.js
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (container.clientWidth > 0) {
      const raf = requestAnimationFrame(() => setSizeReady(true));
      return () => cancelAnimationFrame(raf);
    }
    const ro = new ResizeObserver(() => {
      if (container.clientWidth > 0) {
        ro.disconnect();
        setSizeReady(true);
      }
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, []);

  // Keep the tooltip clamp width in sync with the real container size.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const update = () => setContainerWidth(container.clientWidth || 460);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(container);
    return () => ro.disconnect();
  }, []);

  // Refs shared with the three.js loop
  const hoverRef = useRef<((c: GlobeCountry | null, x?: number, y?: number) => void) | null>(null);
  const selectRef = useRef<((c: GlobeCountry | null) => void) | null>(null);

  useEffect(() => {
    hoverRef.current = (c, x, y) => {
      setHover(c && x !== undefined && y !== undefined ? { x, y, country: c } : null);
    };
    selectRef.current = (c) => setSelected(c);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !sizeReady) return;

    // ---- WebGL availability check ----
    const testCanvas = document.createElement("canvas");
    const gl = testCanvas.getContext("webgl2") || testCanvas.getContext("webgl");
    if (!gl) {
      // Defer so we never call setState synchronously inside the effect body
      requestAnimationFrame(() => setWebglOk(false));
      return;
    }

    let width = container.clientWidth;
    let height = container.clientHeight;
    if (width < 1 || height < 1) return;

    const isMobile = width < 640;
    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0.2, 2.6);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.setClearColor(0, 0);
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    // "pan-y" keeps vertical page scrolling available on touch devices while
    // horizontal swipes rotate the globe (no scroll trap).
    renderer.domElement.style.touchAction = "pan-y";

    // Lights
    scene.add(new THREE.AmbientLight(0xffffff, 1.2));
    const key = new THREE.DirectionalLight(0xfff8ee, 1.8);
    key.position.set(5, 3, 5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x8ecae6, 0.4);
    fill.position.set(-4, -1, -3);
    scene.add(fill);

    // Earth
    const earthGroup = new THREE.Group();
    // Face the default/highlighted country on first paint (admin-configurable).
    const highlightedCountry = COUNTRIES.find((c) => c.highlighted);
    if (highlightedCountry) {
      const p = latLngToVector3(highlightedCountry.lat, highlightedCountry.lng, 1);
      earthGroup.rotation.y = -Math.atan2(p.x, p.z);
      earthGroup.rotation.x = tiltForLatitude(highlightedCountry.lat);
    } else {
      earthGroup.rotation.x = 0.25;
      earthGroup.rotation.y = -0.5;
    }
    scene.add(earthGroup);

    const earthGeo = new THREE.SphereGeometry(1, 64, 48);
    const earthMat = new THREE.MeshPhongMaterial({ color: 0x2277bb, emissive: 0x112244, shininess: 25 });
    const earth = new THREE.Mesh(earthGeo, earthMat);
    earthGroup.add(earth);

    // Atmosphere
    const atmoGeo = new THREE.SphereGeometry(1.04, 48, 36);
    const atmoMat = new THREE.ShaderMaterial({
      vertexShader: ATMO_VERTEX,
      fragmentShader: ATMO_FRAGMENT,
      transparent: true,
      side: THREE.BackSide,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(atmoGeo, atmoMat));

    // Markers group
    const markersGroup = new THREE.Group();
    earthGroup.add(markersGroup);

    const markerMeshes: THREE.Object3D[] = [];
    const countryByMesh = new Map<number, GlobeCountry>();
    const glowTextures: THREE.Texture[] = [];

    COUNTRIES.forEach((country) => {
      const highlighted = country.highlighted === true;
      const pos = latLngToVector3(country.lat, country.lng);
      const group = new THREE.Group();

      const pinHeight = highlighted ? 0.06 : 0.04;
      const headRadius = highlighted ? 0.018 : 0.012;
      // Hospitals render teal, partners amber, the default country bright teal.
      const color = highlighted ? 0x07c2b8 : country.type === "Partner" ? 0xf59e0b : 0x0d9488;
      const glowCore = highlighted ? "rgba(7,194,184,0.9)" : country.type === "Partner" ? "rgba(245,158,11,0.75)" : "rgba(13,148,136,0.7)";
      const glowMid = highlighted ? "rgba(7,194,184,0.4)" : country.type === "Partner" ? "rgba(245,158,11,0.25)" : "rgba(13,148,136,0.2)";
      const glowEnd = country.type === "Partner" ? "rgba(245,158,11,0)" : "rgba(13,148,136,0)";

      const pin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.003, 0.005, pinHeight, 8),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 })
      );
      pin.position.y = pinHeight / 2;
      group.add(pin);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(headRadius, 12, 12),
        new THREE.MeshBasicMaterial({ color })
      );
      head.position.y = pinHeight + 0.3 * headRadius;
      group.add(head);
      head.userData.isMarker = true;

      // Glow sprite
      const canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext("2d")!;
      const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, glowCore);
      grad.addColorStop(0.4, glowMid);
      grad.addColorStop(1, glowEnd);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
      const glowTex = new THREE.CanvasTexture(canvas);
      glowTextures.push(glowTex);
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.8, depthWrite: false })
      );
      sprite.scale.setScalar(highlighted ? 0.14 : 0.09);
      sprite.position.y = pinHeight + 0.3 * headRadius;
      group.add(sprite);

      // Larger invisible hit area for easier clicking/tapping
      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(0.035, 8, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.y = pinHeight + 0.3 * headRadius;
      hit.userData.isMarker = true;
      group.add(hit);

      group.position.copy(pos);
      markersGroup.add(group);
      markerMeshes.push(hit);
      countryByMesh.set(hit.id, country);
    });

    // Interaction state
    const velocity = { x: 0, y: 0 };
    const pointer = { x: 0, y: 0 };
    let targetZ = 2.6;
    let isDragging = false;
    let dragDistance = 0; // accumulated pointer travel — suppresses click after drag
    let idle = true;
    let activeTimeout: ReturnType<typeof setTimeout> | null = null;
    let zoomedCountry: GlobeCountry | null = null;

    const resetIdleTimer = () => {
      idle = false;
      if (activeTimeout) clearTimeout(activeTimeout);
      activeTimeout = setTimeout(() => {
        idle = true;
      }, 3000);
    };

    // Texture load with fallbacks — deferred until the globe scrolls into view
    const loader = new THREE.TextureLoader();
    let textureLoaded = false;
    const applyTexture = (tex: THREE.Texture) => {
      if (textureLoaded) return;
      textureLoaded = true;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      earth.material = new THREE.MeshPhongMaterial({ map: tex, shininess: 18 });
      earthMat.dispose();
      setLoaded(true);
    };
    const startTextureLoad = () => {
      if (textureStarted) return;
      textureStarted = true;
      loader.load("/images/globe/earth-day-hd.jpg", applyTexture, undefined, () => {
        loader.load("/images/globe/earth-day.jpg", applyTexture, undefined, () => {
          setLoaded(true);
        });
      });
    };
    let textureStarted = false;

    // Raycasting — only front-facing markers are pickable, so users cannot
    // hover/click a marker through the globe on the hidden hemisphere.
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const camWorldPos = new THREE.Vector3();
    const markerWorldPos = new THREE.Vector3();
    const tmpNormal = new THREE.Vector3();
    const tmpToCam = new THREE.Vector3();

    const pick = (clientX: number, clientY: number): GlobeCountry | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      camera.getWorldPosition(camWorldPos);
      const frontFacing = markerMeshes.filter((m) => {
        m.getWorldPosition(markerWorldPos);
        tmpNormal.copy(markerWorldPos).normalize(); // radial out from the globe center
        tmpToCam.copy(camWorldPos).sub(markerWorldPos).normalize();
        return tmpNormal.dot(tmpToCam) > -0.15; // small limb tolerance (as in the reference)
      });
      const hits = raycaster.intersectObjects(frontFacing, false);
      for (const hit of hits) {
        const c = countryByMesh.get(hit.object.id);
        if (c) return c;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragDistance = 0;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      renderer.domElement.style.cursor = "grabbing";
      renderer.domElement.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isDragging) {
        const dx = e.clientX - pointer.x;
        const dy = e.clientY - pointer.y;
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        dragDistance += Math.abs(dx) + Math.abs(dy);
        velocity.x = dx * 0.005;
        velocity.y = dy * 0.005;
        earthGroup.rotation.y += velocity.x;
        earthGroup.rotation.x = Math.max(-0.8, Math.min(0.8, earthGroup.rotation.x + velocity.y));
        resetIdleTimer();
      } else if (inViewRef.current) {
        const country = pick(e.clientX, e.clientY);
        const rect = renderer.domElement.getBoundingClientRect();
        if (country) {
          hoverRef.current?.(country, e.clientX - rect.left, e.clientY - rect.top);
          renderer.domElement.style.cursor = "pointer";
        } else {
          hoverRef.current?.(null);
          renderer.domElement.style.cursor = "grab";
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (isDragging) {
        isDragging = false;
        renderer.domElement.style.cursor = "grab";
        if (renderer.domElement.hasPointerCapture(e.pointerId)) {
          renderer.domElement.releasePointerCapture(e.pointerId);
        }
      }
    };

    const onClick = (e: MouseEvent) => {
      // A release after a real drag must not select a marker.
      if (dragDistance > 8) return;
      const country = pick(e.clientX, e.clientY);
      if (country) {
        zoomedCountry = country;
        targetZ = 1.9;
        selectRef.current?.(country);
        resetIdleTimer(); // re-arm auto-rotation after the popup closes
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetZ = Math.max(1.6, Math.min(4.2, targetZ + e.deltaY * 0.002));
      resetIdleTimer();
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerUp);
    renderer.domElement.addEventListener("click", onClick);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });

    const onResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w < 1 || h < 1) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    // Zoom out helper exposed via custom event (used by popup close button)
    const onZoomOut = () => {
      zoomedCountry = null;
      targetZ = 2.6;
      selectRef.current?.(null);
      resetIdleTimer(); // auto-rotation resumes after closing the popup
    };
    container.addEventListener("globe-zoom-out", onZoomOut);

    // IntersectionObserver: render only when visible, load the texture on
    // first entry (saves ~1.4 MB below the fold).
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          inViewRef.current = en.isIntersecting;
          if (en.isIntersecting) startTextureLoad();
        });
      },
      { threshold: 0.1 }
    );
    io.observe(container);

    let lastTime = performance.now();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!inViewRef.current) return;

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Auto-rotation when idle, not dragging, not zoomed into a country and
      // the user has not requested reduced motion.
      if (idle && !isDragging && !zoomedCountry && !reducedMotion) {
        earthGroup.rotation.y += 0.001;
      }

      // Inertia
      if (!isDragging && (Math.abs(velocity.x) > 1e-4 || Math.abs(velocity.y) > 1e-4)) {
        earthGroup.rotation.y += velocity.x;
        earthGroup.rotation.x = Math.max(-0.8, Math.min(0.8, earthGroup.rotation.x + velocity.y));
        velocity.x *= 0.92;
        velocity.y *= 0.92;
      }

      // Camera zoom lerp
      camera.position.z += (targetZ - camera.position.z) * 0.06;
      camera.position.y += (0.2 - camera.position.y) * 0.04;

      // Zoom toward selected country: rotate the earth so the marker faces
      // the camera (front azimuth 0) and tilt to center its latitude.
      if (zoomedCountry) {
        const target = latLngToVector3(zoomedCountry.lat, zoomedCountry.lng, 1);
        // A point with azimuth a = atan2(x, z) faces the camera when the
        // group's y-rotation equals -a.
        const targetY = -Math.atan2(target.x, target.z);
        let diff = targetY - earthGroup.rotation.y;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff)); // shortest path
        if (Math.abs(diff) > 0.002) {
          earthGroup.rotation.y += diff * Math.min(0.08, dt * 4);
        }
        const targetX = tiltForLatitude(zoomedCountry.lat);
        earthGroup.rotation.x += (targetX - earthGroup.rotation.x) * 0.06;
      }

      renderer.render(scene, camera);
    };
    let rafId = requestAnimationFrame(animate);
    resetIdleTimer();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      if (activeTimeout) clearTimeout(activeTimeout);
      container.removeEventListener("globe-zoom-out", onZoomOut);
      io.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      renderer.domElement.removeEventListener("click", onClick);
      renderer.domElement.removeEventListener("wheel", onWheel);
      earthGeo.dispose();
      earthMat.dispose();
      // applyTexture may have replaced the material - dispose whichever is
      // live, together with its map.
      const liveEarthMat = earth.material as THREE.MeshPhongMaterial;
      liveEarthMat.map?.dispose();
      liveEarthMat.dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      glowTextures.forEach((t) => t.dispose());
      markersGroup.traverse((obj) => {
        const o = obj as THREE.Mesh | THREE.Sprite;
        if (o.material) {
          const mat = o.material as THREE.Material | THREE.Material[];
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat.dispose();
        }
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [sizeReady, COUNTRIES]);

  const zoomOut = () => {
    containerRef.current?.dispatchEvent(new CustomEvent("globe-zoom-out"));
  };

  return (
    <div
      ref={containerRef}
      className="relative h-[300px] w-full max-w-[460px] sm:h-[360px] md:h-[420px] lg:h-[460px]"
      style={{ cursor: "grab" }}
      role="region"
      aria-label="Interactive 3D globe showing Danphe Health presence across countries. Drag to rotate."
    >
      {!webglOk && <Globe2DFallback countries={COUNTRIES} />}

      {/* Loading indicator */}
      {!loaded && webglOk && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-20 flex items-center gap-1.5">
          <div className="h-3 w-3 animate-spin rounded-full border border-danphe-accent/30 border-t-danphe-accent" />
          <span className="text-[10px] text-danphe-text/30">Loading Earth...</span>
        </div>
      )}

      {/* Hover tooltip */}
      <AnimatePresence>
        {hover && !selected && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 4 }}
            transition={{ duration: 0.15 }}
            className="pointer-events-none absolute z-20 rounded-xl border border-white/10 bg-slate-900/90 px-3.5 py-2.5 shadow-xl backdrop-blur-sm"
            style={{
              left: Math.min(Math.max(hover.x + 14, 8), Math.max(containerWidth - 180, 8)),
              top: Math.max(hover.y - 56, 8),
            }}
          >
            <p className="text-xs font-semibold text-white">{hover.country.name}</p>
            <p className="mt-0.5 text-[11px] font-medium text-danphe-accent">{hover.country.metric}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Selected country popup */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="absolute right-4 bottom-4 left-4 z-20 flex items-center justify-between gap-3 rounded-xl border border-danphe-accent/15 bg-slate-900/85 px-4 py-3.5 shadow-2xl backdrop-blur-md sm:left-auto sm:w-auto sm:min-w-[240px]"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-danphe-accent" aria-hidden />
                <p className="truncate text-[11px] font-semibold text-danphe-accent">
                  {selected.highlighted ? "Headquarters" : "Danphe HMIS Presence"}
                </p>
              </div>
              <p className="mt-1 text-base font-bold text-white">{selected.name}</p>
              <p className="mt-0.5 text-sm font-medium text-white/80">{selected.metric}</p>
            </div>
            <button
              onClick={zoomOut}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white/60 transition-all hover:bg-white/20 hover:text-white"
              aria-label="Close country details"
              type="button"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Simple 2D fallback when WebGL is unavailable. */
function Globe2DFallback({ countries }: { countries: GlobeCountry[] }) {
  const COUNTRIES = countries;
  return (
    <div className="absolute inset-0 flex items-center justify-center" aria-label="World map fallback">
      <div className="relative aspect-square h-[86%] rounded-full bg-gradient-to-br from-danphe-primary to-danphe-accent shadow-premium-lg">
        <div className="absolute inset-3 rounded-full border border-white/20" aria-hidden />
        {COUNTRIES.map((c) => {
          const x = ((c.lng + 180) / 360) * 100;
          const y = ((90 - c.lat) / 180) * 100;
          return (
            <span
              key={c.name}
              title={`${c.name} — ${c.metric}`}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-danphe-accent shadow-[0_0_8px_rgba(13,148,136,0.6)] ${
                c.highlighted ? "h-3.5 w-3.5" : "h-2.5 w-2.5"
              }`}
              style={{ left: `${x}%`, top: `${y}%` }}
            />
          );
        })}
      </div>
    </div>
  );
}
