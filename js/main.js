import { getPerformanceTier, getTierSettings } from './utils.js';
import { createScene } from './scene.js';
import { createBokeh } from './bokeh.js';
import { createBooks } from './books.js';
import { setupSections } from './sections.js';
import { setupTypewriter } from './typewriter.js';
import { setupCountdown } from './countdown.js';
import { createAirplane } from './airplane.js';

// Detect performance tier
const tier = getPerformanceTier();
const settings = getTierSettings(tier);

// Init Three.js scene
const container = document.getElementById('canvas-container');
const sceneObj = createScene(container, settings);

// Init books (before bokeh so we have positions)
const books = createBooks(sceneObj.scene, sceneObj.camera, settings);

// Init bokeh system with book exclusion zones
const bokeh = createBokeh(sceneObj.scene, settings, books.bookPositions);

// Init paper airplane
const airplane = createAirplane(sceneObj.scene);

// Init typewriter (no audio)
const typewriter = setupTypewriter();

// Init scroll-driven sections + camera
const sections = setupSections(sceneObj, bokeh, books, typewriter);

// Init countdown
setupCountdown();

// Animation loop
const clock = { start: performance.now() };
const frameInterval = tier === 'low' ? 1000 / 30 : 0; // 30fps cap for low tier
let lastFrameTime = 0;
let smoothProgress = 0;

function animate(now) {
  requestAnimationFrame(animate);

  // Frame skip for low-tier devices
  if (frameInterval && now - lastFrameTime < frameInterval) return;
  lastFrameTime = now;

  const elapsed = (performance.now() - clock.start) / 1000;
  const rawProgress = sections.getScrollProgress();

  // Smooth scroll interpolation — ~8 frames of easing
  smoothProgress += (rawProgress - smoothProgress) * 0.12;

  // Update camera position along path
  sections.updateCamera(smoothProgress);

  // Update bokeh (with camera for parallax)
  bokeh.update(elapsed, smoothProgress, sceneObj.camera);

  // Update paper airplane
  airplane.update(elapsed, smoothProgress);

  // Update books (idle animation, hover detection)
  books.update(elapsed, smoothProgress, sceneObj.camera);

  // Render with post-processing
  sceneObj.composer.render();
}

animate(0);
