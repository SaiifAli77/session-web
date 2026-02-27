import * as THREE from 'three';
import { isTouchDevice } from './utils.js';

const BOOKS = [
  { title: 'Atomic Habits', author: 'James Clear', file: 'atomic-habits.jpg' },
  { title: 'The Power of Habit', author: 'Charles Duhigg', file: 'power-of-habit.jpg' },
  { title: 'Tiny Habits', author: 'BJ Fogg', file: 'tiny-habits.jpg' },
  { title: 'Mindset', author: 'Carol Dweck', file: 'mindset.jpg' },
  { title: 'Flow', author: 'Mihaly Csikszentmihalyi', file: 'flow.jpg' },
  { title: 'Willpower', author: 'Roy Baumeister', file: 'willpower.jpg' },
  { title: 'Solve for Happy', author: 'Mo Gawdat', file: 'solve-for-happy.jpg' },
  { title: 'Deep Work', author: 'Cal Newport', file: 'deep-work.jpg' },
  { title: 'The Obstacle Is the Way', author: 'Ryan Holiday', file: 'obstacle-is-the-way.jpg' },
  { title: "Man's Search for Meaning", author: 'Viktor Frankl', file: 'mans-search-for-meaning.jpg' },
  { title: 'The Alchemist', author: 'Paulo Coelho', file: 'the-alchemist.jpg' },
  { title: 'Crime and Punishment', author: 'Fyodor Dostoevsky', file: 'crime-and-punishment.jpg' },
  { title: 'Brave New World', author: 'Aldous Huxley', file: 'brave-new-world.jpg' },
  { title: 'Waking Up', author: 'Sam Harris', file: 'waking-up.jpg' },
];

// 3D positions for 14 books scattered from z=-20 to z=-70
function generateBookPositions() {
  const positions = [];
  const zStart = -20;
  const zEnd = -70;
  const zSpan = zEnd - zStart;

  for (let i = 0; i < BOOKS.length; i++) {
    const t = i / (BOOKS.length - 1);
    const z = zStart + t * zSpan;
    // Alternate left/right with some variation
    const side = i % 2 === 0 ? 1 : -1;
    const x = side * (1.5 + Math.random() * 3);
    const y = (Math.random() - 0.5) * 4;
    positions.push(new THREE.Vector3(x, y, z));
  }
  return positions;
}

export function createBooks(scene, camera, tierSettings) {
  const loader = new THREE.TextureLoader();
  const bookMeshes = [];
  const bookData = [];
  const positions = generateBookPositions();
  const labelsContainer = document.getElementById('book-labels-container');

  // Placeholder texture for failed loads (dark fill, no stroke — front face only)
  const placeholderCanvas = document.createElement('canvas');
  placeholderCanvas.width = 128;
  placeholderCanvas.height = 192;
  const ctx = placeholderCanvas.getContext('2d');
  ctx.fillStyle = '#1a1815';
  ctx.fillRect(0, 0, 128, 192);
  const placeholderTexture = new THREE.CanvasTexture(placeholderCanvas);

  // Shared materials (created ONCE, reused across all books)
  const pagesMat = new THREE.MeshStandardMaterial({
    color: 0xF5F0E8,
    roughness: 0.9,
  });
  const spineMat = new THREE.MeshStandardMaterial({
    color: 0x2A2520,
    roughness: 0.6,
    metalness: 0.15,
  });
  const backMat = new THREE.MeshStandardMaterial({
    color: 0x1A1815,
    roughness: 0.7,
  });

  BOOKS.forEach((book, i) => {
    // BoxGeometry: width 3.5, height 5, depth 0.35
    const geometry = new THREE.BoxGeometry(3.5, 5, 0.35);

    // Per-book cover material
    const coverMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0xFFF5EB),
      emissiveIntensity: 0.05,
      roughness: 0.6,
      metalness: 0.02,
      transparent: true,
      opacity: 0,
    });

    // Load cover texture
    const texturePath = `assets/covers/${book.file}`;
    loader.load(
      texturePath,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        coverMat.map = texture;
        coverMat.needsUpdate = true;
      },
      undefined,
      () => {
        coverMat.map = placeholderTexture;
        coverMat.needsUpdate = true;
      }
    );

    // 6-material array (BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z)
    // 0: Pages (right edge), 1: Spine (left edge), 2: Pages (top),
    // 3: Pages (bottom), 4: Front cover, 5: Back cover
    const materials = [pagesMat, spineMat, pagesMat, pagesMat, coverMat, backMat];

    const mesh = new THREE.Mesh(geometry, materials);
    mesh.position.copy(positions[i]);
    mesh.scale.set(0, 0, 0);

    // Base tilt: alternating so spine is visible
    const baseTilt = (i % 2 === 0 ? 1 : -1) * 0.2;
    mesh.rotation.y = baseTilt;

    mesh.userData = { index: i, book, baseY: positions[i].y, baseTilt };
    scene.add(mesh);
    bookMeshes.push(mesh);

    // Create HTML label
    const label = document.createElement('div');
    label.className = 'book-label';
    label.innerHTML = `
      <div class="book-label-title">${book.title}</div>
      <div class="book-label-author">${book.author}</div>
    `;
    labelsContainer.appendChild(label);

    bookData.push({ mesh, coverMat, label, revealed: false });
  });

  // Raycaster for hover/tap
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(-999, -999);
  let activeBook = null;
  let pointerDirty = false;
  let lastRaycastTime = 0;

  function onPointerMove(event) {
    const x = event.clientX || (event.touches && event.touches[0]?.clientX);
    const y = event.clientY || (event.touches && event.touches[0]?.clientY);
    if (x === undefined || y === undefined) return;
    pointer.x = (x / window.innerWidth) * 2 - 1;
    pointer.y = -(y / window.innerHeight) * 2 + 1;
    pointerDirty = true;
  }

  if (isTouchDevice()) {
    window.addEventListener('touchstart', onPointerMove, { passive: true });
    window.addEventListener('touchend', () => {
      pointer.set(-999, -999);
      pointerDirty = true;
    }, { passive: true });
  } else {
    window.addEventListener('mousemove', onPointerMove, { passive: true });
  }

  return {
    bookMeshes,
    bookData,
    bookPositions: positions,
    setVisible(visible) {
      for (const bd of bookData) {
        bd.mesh.visible = visible;
        if (!visible) {
          bd.revealed = false;
          bd.mesh.scale.set(0, 0, 0);
          bd.coverMat.opacity = 0;
        }
      }
    },
    update(time, scrollProgress, camera) {
      // Idle animation: gentle bob + subtle rotation with base tilt
      bookData.forEach((bd, i) => {
        const mesh = bd.mesh;
        if (!bd.revealed) return;
        mesh.position.y = mesh.userData.baseY + Math.sin(time * 0.8 + i * 1.2) * 0.15;
        // Only apply idle rotation if not currently hovered
        if (activeBook !== i) {
          mesh.rotation.y = mesh.userData.baseTilt + Math.sin(time * 0.3 + i * 0.7) * 0.06;
        }
      });

      // Reveal books as camera approaches (within ~30 units)
      bookData.forEach((bd) => {
        if (!bd.mesh.visible) return;   // skip reveal when hidden
        const dist = camera.position.z - bd.mesh.position.z;
        if (dist > 0 && dist < 30 && !bd.revealed) {
          bd.revealed = true;
          const mesh = bd.mesh;
          const mat = bd.coverMat;
          gsap.to(mesh.scale, { x: 1, y: 1, z: 1, duration: 1.2, ease: 'power2.out' });
          gsap.to(mat, { opacity: 1, duration: 1, ease: 'power2.out' });
        }
      });

      // Skip raycasting if pointer hasn't moved, books not visible, or throttled
      const booksEl = document.getElementById('books-section');
      const booksVisible = booksEl && parseFloat(booksEl.style.opacity) > 0;
      const now = performance.now();
      if (!pointerDirty || !booksVisible || now - lastRaycastTime < 100) return;
      lastRaycastTime = now;
      pointerDirty = false;

      // Raycaster for hover glow + rotation
      raycaster.setFromCamera(pointer, camera);
      const intersects = raycaster.intersectObjects(bookMeshes);

      // Reset previously active book
      if (activeBook !== null) {
        const bd = bookData[activeBook];
        const mesh = bd.mesh;
        gsap.to(mesh.rotation, { y: mesh.userData.baseTilt, duration: 0.5, ease: 'power2.out' });
        gsap.to(mesh.scale, { x: 1, y: 1, z: 1, duration: 0.4, ease: 'power2.out' });
        gsap.to(bd.coverMat, { emissiveIntensity: 0.08, duration: 0.4 });
        bd.label.classList.remove('visible');
        activeBook = null;
      }

      if (intersects.length > 0) {
        const hit = intersects[0];
        const idx = hit.object.userData.index;
        if (idx !== undefined && bookData[idx].revealed) {
          activeBook = idx;
          const bd = bookData[idx];
          const mesh = bd.mesh;

          // Hover: rotate to show 3D, scale up, boost emissive
          gsap.to(mesh.rotation, { y: mesh.userData.baseTilt + 0.4, duration: 0.5, ease: 'power2.out' });
          gsap.to(mesh.scale, { x: 1.06, y: 1.06, z: 1.06, duration: 0.4, ease: 'power2.out' });
          gsap.to(bd.coverMat, { emissiveIntensity: 0.25, duration: 0.3 });

          // Position label in screen space
          const screenPos = hit.object.position.clone().project(camera);
          const x = (screenPos.x * 0.5 + 0.5) * window.innerWidth;
          const y = (-screenPos.y * 0.5 + 0.5) * window.innerHeight;
          bd.label.style.left = `${x}px`;
          bd.label.style.top = `${y - 60}px`;
          bd.label.classList.add('visible');
        }
      }
    },
  };
}
