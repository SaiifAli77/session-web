import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function createScene(container, tierSettings) {
  // Renderer
  const renderer = new THREE.WebGLRenderer({
    antialias: tierSettings.antialias,
    powerPreference: 'high-performance',
    alpha: true,
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(tierSettings.pixelRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.8;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  // Scene
  const scene = new THREE.Scene();
  scene.background = null;
  // No scene fog — bokeh system handles atmospheric depth

  // Camera
  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );
  camera.position.set(0, 0, 50);

  // Lights
  const ambientLight = new THREE.AmbientLight(0x222222, 0.5);
  scene.add(ambientLight);

  const accentPointLight = new THREE.PointLight(0xEDE0D0, 2.0, 120);
  accentPointLight.position.copy(camera.position);
  scene.add(accentPointLight);

  const blueDirectional = new THREE.DirectionalLight(0x6688AA, 0.3);
  blueDirectional.position.set(0, 5, -20);
  scene.add(blueDirectional);

  // Post-processing
  const bloomResMultiplier = tierSettings.bloomResolution;
  const renderTarget = new THREE.WebGLRenderTarget(
    window.innerWidth * tierSettings.pixelRatio * bloomResMultiplier,
    window.innerHeight * tierSettings.pixelRatio * bloomResMultiplier,
    { type: THREE.HalfFloatType }
  );

  const composer = new EffectComposer(renderer, renderTarget);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(
      window.innerWidth * bloomResMultiplier,
      window.innerHeight * bloomResMultiplier
    ),
    1.0,  // strength
    0.4,  // radius
    0.2   // threshold
  );
  composer.addPass(bloomPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  // Resize handler
  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w * tierSettings.pixelRatio * bloomResMultiplier, h * tierSettings.pixelRatio * bloomResMultiplier);
    bloomPass.resolution.set(w * bloomResMultiplier, h * bloomResMultiplier);
  }
  window.addEventListener('resize', onResize);

  return {
    renderer,
    scene,
    camera,
    composer,
    bloomPass,
    accentPointLight,
    blueDirectional,
    onResize,
  };
}
