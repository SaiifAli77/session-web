import * as THREE from 'three';

// Camera path aligned to scroll section boundaries (6 sections):
// Hero: 0-14%, Taglines: 14-35%, Typewriter: 35-50%,
// Books: 48-73%, More: 73-83%, Final: 83-100%
//
// 16 points → 15 segments → each segment ≈ 6.67% of scroll
// Point positions are designed so z matches the section at that t value.

const cameraPoints = [
  // Hero zone (t=0.00-0.13)
  new THREE.Vector3(0, 0, 50),         // t=0.000 — hero start
  new THREE.Vector3(0.3, 0.2, 43),     // t=0.067 — hero mid
  new THREE.Vector3(-0.2, 0.3, 35),    // t=0.133 — hero exit / taglines start

  // Taglines zone (t=0.13-0.33)
  new THREE.Vector3(0.3, 0.5, 25),     // t=0.200 — taglines early
  new THREE.Vector3(-0.2, 0.3, 16),    // t=0.267 — taglines mid
  new THREE.Vector3(0.2, 0.1, 8),      // t=0.333 — taglines late

  // Typewriter zone (t=0.33-0.47)
  new THREE.Vector3(-0.3, 0.2, 0),     // t=0.400 — typewriter mid
  new THREE.Vector3(0.2, 0, -8),       // t=0.467 — typewriter end, books approach

  // Books zone (t=0.47-0.73) — camera dives through z=-15 to z=-72
  new THREE.Vector3(-0.3, -0.2, -20),  // t=0.533 — early books
  new THREE.Vector3(0.2, 0.2, -35),    // t=0.600 — mid books
  new THREE.Vector3(-0.2, -0.1, -52),  // t=0.667 — late books
  new THREE.Vector3(0, 0.3, -72),      // t=0.733 — books end

  // "So much more" zone (t=0.73-0.83)
  new THREE.Vector3(0.1, 0.5, -85),    // t=0.800 — phantom zone

  // Final zone: countdown+presenter merged (t=0.83-1.00)
  new THREE.Vector3(0, 0.8, -97),      // t=0.867 — countdown
  new THREE.Vector3(0, 0.8, -107),     // t=0.933 — presenter reveal
  new THREE.Vector3(0, 0.5, -115),     // t=1.000 — final rest
];

// LookAt target path (same count, always looking ahead)
const lookAtPoints = [
  new THREE.Vector3(0, 0, 40),
  new THREE.Vector3(0, 0, 33),
  new THREE.Vector3(0, 0, 25),
  new THREE.Vector3(0, 0, 15),
  new THREE.Vector3(0, 0, 6),
  new THREE.Vector3(0, 0, -2),
  new THREE.Vector3(0, 0, -10),
  new THREE.Vector3(0, 0, -18),
  new THREE.Vector3(0, 0, -30),
  new THREE.Vector3(0, 0, -45),
  new THREE.Vector3(0, 0, -62),
  new THREE.Vector3(0, 0, -80),
  new THREE.Vector3(0, 0, -93),
  new THREE.Vector3(0, 0, -105),
  new THREE.Vector3(0, 0, -115),
  new THREE.Vector3(0, 0, -125),
];

export const cameraPath = new THREE.CatmullRomCurve3(cameraPoints, false, 'catmullrom', 0.3);
export const lookAtPath = new THREE.CatmullRomCurve3(lookAtPoints, false, 'catmullrom', 0.3);

export function getCameraState(progress) {
  const t = Math.max(0, Math.min(1, progress));
  const position = cameraPath.getPoint(t);
  const lookAt = lookAtPath.getPoint(t);
  return { position, lookAt };
}
