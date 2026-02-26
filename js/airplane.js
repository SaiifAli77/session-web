import * as THREE from 'three';
import { cameraPath } from './cameraPath.js';

export function createAirplane(scene) {
  // Build origami paper airplane from triangular faces
  const geometry = new THREE.BufferGeometry();

  // Airplane vertices (nose at front/+z, wings spread on x, tail at -z)
  const vertices = new Float32Array([
    // Nose cone (top) — triangle
     0,    0.05,  0.8,   // nose tip
    -0.4,  0,    -0.3,   // left wing root
     0.4,  0,    -0.3,   // right wing root

    // Left wing — triangle
     0,    0.05,  0.8,   // nose tip
    -1.2, -0.05, -0.6,   // left wingtip
    -0.4,  0,    -0.3,   // left wing root

    // Right wing — triangle
     0,    0.05,  0.8,   // nose tip
     0.4,  0,    -0.3,   // right wing root
     1.2, -0.05, -0.6,   // right wingtip

    // Left tail — triangle
    -0.4,  0,    -0.3,   // left wing root
    -0.3,  0.15, -0.7,   // left tail tip
     0,    0,    -0.5,   // tail center

    // Right tail — triangle
     0.4,  0,    -0.3,   // right wing root
     0,    0,    -0.5,   // tail center
     0.3,  0.15, -0.7,   // right tail tip

    // Bottom fold — triangle
     0,    0.05,  0.8,   // nose tip
     0.4,  0,    -0.3,   // right wing root
    -0.4,  0,    -0.3,   // left wing root (reversed winding for bottom)
  ]);

  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();

  // White paper material with subtle blue emissive
  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xC9A87C),
    emissiveIntensity: 0.15,
    roughness: 0.7,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const airplane = new THREE.Mesh(geometry, material);
  airplane.scale.set(0.5, 0.5, 0.5);

  // Edge glow outline
  const edgesGeometry = new THREE.EdgesGeometry(geometry, 15);
  const edgesMaterial = new THREE.LineBasicMaterial({
    color: 0xC9A87C,
    transparent: true,
    opacity: 0.4,
  });
  const edges = new THREE.LineSegments(edgesGeometry, edgesMaterial);
  airplane.add(edges);

  scene.add(airplane);

  // Build airplane's own path: offset from camera path
  const pathPoints = [];
  const steps = 50;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const camPos = cameraPath.getPoint(t);
    pathPoints.push(new THREE.Vector3(
      camPos.x + 2.0,
      camPos.y + 1.5,
      camPos.z + 3
    ));
  }
  const airplanePath = new THREE.CatmullRomCurve3(pathPoints, false, 'catmullrom', 0.3);

  return {
    mesh: airplane,
    update(time, scrollProgress) {
      const t = Math.max(0, Math.min(1, scrollProgress));
      const pos = airplanePath.getPoint(t);
      airplane.position.copy(pos);

      // Idle bob
      airplane.position.y += Math.sin(time * 2) * 0.05;

      // Orient along path tangent
      const tangent = airplanePath.getTangent(t);
      const lookTarget = pos.clone().add(tangent);
      airplane.lookAt(lookTarget);

      // Subtle banking based on tangent x change
      airplane.rotation.z += tangent.x * -0.3;
    },
  };
}
