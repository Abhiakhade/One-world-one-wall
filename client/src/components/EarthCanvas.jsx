import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const HUB_COORDS = [
  { code: "IN", lat: 20.59, lon: 78.96 },
  { code: "US", lat: 37.09, lon: -95.71 },
  { code: "GB", lat: 55.37, lon: -3.43 },
  { code: "DE", lat: 51.16, lon: 10.45 },
  { code: "JP", lat: 36.2, lon: 138.25 },
  { code: "BR", lat: -14.23, lon: -51.92 },
];

function latLonToVec3(lat, lon, radius) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

export default function EarthCanvas({
  countries = [],
  selectedCountry,
  onSelectCountry,
}) {
  const mountRef = useRef(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const isLowPower =
      (navigator.hardwareConcurrency || 4) <= 4 || window.innerWidth < 640;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isLowPower,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = el.clientWidth || 420;
    const height = el.clientHeight || 420;
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, isLowPower ? 1.25 : 2),
    );
    renderer.setSize(width, height);
    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.z = 3.1;

    const globeGeo = new THREE.SphereGeometry(
      1.15,
      isLowPower ? 28 : 48,
      isLowPower ? 28 : 48,
    );
    const globeMat = new THREE.MeshStandardMaterial({
      color: "#173C31",
      roughness: 0.65,
      metalness: 0.15,
      wireframe: false,
    });
    const globe = new THREE.Mesh(globeGeo, globeMat);
    scene.add(globe);

    const gridMat = new THREE.MeshBasicMaterial({
      color: "#D8E3DC",
      wireframe: true,
      transparent: true,
      opacity: 0.12,
    });
    scene.add(new THREE.Mesh(globeGeo, gridMat));

    const activeCodes = new Set(countries.map((c) => c.country_code));
    const pinGeo = new THREE.SphereGeometry(0.045, 10, 10);
    HUB_COORDS.forEach((hub) => {
      const active = selectedCountry === hub.code || activeCodes.has(hub.code);
      const pinMat = new THREE.MeshBasicMaterial({
        color:
          selectedCountry === hub.code
            ? "#FFFFFF"
            : active
              ? "#FF2E88"
              : "#9FB3A7",
      });
      const pin = new THREE.Mesh(pinGeo, pinMat);
      pin.position.copy(latLonToVec3(hub.lat, hub.lon, 1.17));
      globe.add(pin);
    });

    scene.add(new THREE.AmbientLight("#D8E3DC", 1.1));
    const dirLight = new THREE.DirectionalLight("#FFFFFF", 1.6);
    dirLight.position.set(3, 2, 4);
    scene.add(dirLight);

    let rafId = 0;
    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      if (!prefersReduced) {
        globe.rotation.y += isLowPower ? 0.0025 : 0.004;
      }
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!el) return;
      const w = el.clientWidth || 420;
      const h = el.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      globeGeo.dispose();
      globeMat.dispose();
      gridMat.dispose();
      pinGeo.dispose();
      renderer.dispose();
    };
  }, [countries, selectedCountry]);

  if (webglFailed) {
    return (
      <div className="flex h-[340px] flex-col items-center justify-center rounded-2xl border border-sage/20 bg-forest-elevated p-6 text-center">
        <p className="text-sm font-semibold text-sage">
          Interactive 2D Country Fallback
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {HUB_COORDS.map((hub) => (
            <button
              key={hub.code}
              type="button"
              onClick={() => onSelectCountry?.(hub.code)}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                selectedCountry === hub.code
                  ? "bg-hotpink text-white"
                  : "bg-forest text-sage"
              }`}
            >
              {hub.code}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <div
        ref={mountRef}
        className="h-[340px] w-full sm:h-[420px]"
        aria-label="Interactive 3D Earth"
      />
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        {HUB_COORDS.map((hub) => (
          <button
            key={hub.code}
            type="button"
            onClick={() =>
              onSelectCountry?.(selectedCountry === hub.code ? null : hub.code)
            }
            className={`rounded-full border px-2.5 py-1 text-xs transition ${
              selectedCountry === hub.code
                ? "border-hotpink bg-hotpink text-white"
                : "border-sage/20 bg-forest-elevated text-sage-muted hover:text-sage"
            }`}
          >
            {hub.code}
          </button>
        ))}
      </div>
    </div>
  );
}
