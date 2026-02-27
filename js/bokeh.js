import * as THREE from 'three';

// Generate a soft bokeh circle texture via canvas
function createBokehTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,0.8)');
  gradient.addColorStop(0.3, 'rgba(255,255,255,0.3)');
  gradient.addColorStop(0.7, 'rgba(255,255,255,0.05)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

// Check if a position is inside the book exclusion zone
function isInBookZone(z) {
  return z > -75 && z < -15;
}

export function createBokeh(scene, settings, bookPositions, tier) {
  const isMobile = tier === 'low' || tier === 'mid';
  let frameCount = 0;
  const bokehTexture = createBokehTexture();
  const spriteCount = settings.bokehCount;

  // 3 shared materials — brass (60%), cream (30%), silver (10%)
  const brassMat = new THREE.SpriteMaterial({
    map: bokehTexture,
    color: 0xC9A87C,
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const creamMat = new THREE.SpriteMaterial({
    map: bokehTexture,
    color: 0xEDE0D0,
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const silverMat = new THREE.SpriteMaterial({
    map: bokehTexture,
    color: 0xA0A8B8,
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const sprites = [];
  let placed = 0;
  let attempts = 0;

  while (placed < spriteCount && attempts < spriteCount * 20) {
    attempts++;
    const x = (Math.random() - 0.5) * 50;
    const y = (Math.random() - 0.5) * 50;
    const z = 60 - Math.random() * 210; // z: +60 to -150

    // Skip book exclusion zone
    if (isInBookZone(z)) continue;

    // Pick material by weighted random: 60% brass, 30% cream, 10% silver
    const roll = Math.random();
    let mat;
    if (roll < 0.6) mat = brassMat;
    else if (roll < 0.9) mat = creamMat;
    else mat = silverMat;

    const sprite = new THREE.Sprite(mat);
    const scale = 8 + Math.random() * 17; // 8-25
    sprite.scale.set(scale, scale, 1);
    sprite.position.set(x, y, z);

    // Per-sprite opacity variation (0.12 - 0.30)
    const opacity = 0.12 + Math.random() * 0.18;
    // Clone material only for opacity variation — still only 3 base colors
    sprite.material = mat.clone();
    sprite.material.opacity = opacity;

    sprite.userData = {
      baseX: x,
      baseY: y,
      baseOpacity: opacity,
      offset: Math.random() * Math.PI * 2,
    };

    scene.add(sprite);
    sprites.push(sprite);
    placed++;
  }

  return {
    update(time, scrollProgress, camera) {
      frameCount++;
      const camZ = camera ? camera.position.z : 50;
      // On mobile, only update opacity every 3rd frame
      const updateOpacity = !isMobile || frameCount % 3 === 0;

      for (const sprite of sprites) {
        const ud = sprite.userData;
        // Very slow subtle drift for organic feel
        sprite.position.x = ud.baseX + Math.sin(time * 0.02 + ud.offset) * 0.5;
        sprite.position.y = ud.baseY + Math.cos(time * 0.015 + ud.offset * 1.3) * 0.4;

        // Distance-based brightness — sprites near camera glow brighter
        if (updateOpacity) {
          const dz = Math.abs(sprite.position.z - camZ);
          const proximity = Math.max(0.3, 1.0 - dz / 60);
          sprite.material.opacity = ud.baseOpacity * proximity;
        }
      }
    },
  };
}
