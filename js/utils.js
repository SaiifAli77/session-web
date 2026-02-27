// Device detection and performance tier helpers

export function getPerformanceTier() {
  const isMobile = /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  const dpr = window.devicePixelRatio || 1;
  const cores = navigator.hardwareConcurrency || 2;
  const memory = navigator.deviceMemory || 4; // GB, Chrome only

  // Low-end: old phones, low memory, few cores
  if (isMobile && (cores <= 4 || memory <= 2 || dpr <= 1.5)) {
    return 'low';
  }

  if (isMobile) {
    return 'mobile';
  }

  return 'desktop';
}

export function getTierSettings(tier) {
  const settings = {
    desktop: {
      pixelRatio: Math.min(window.devicePixelRatio, 2),
      bokehCount: 30,
      bloomResolution: 1,
      antialias: true,
      bookTextureSize: 512,
    },
    mobile: {
      pixelRatio: Math.min(window.devicePixelRatio, 1.5),
      bokehCount: 16,
      bloomResolution: 0.35,
      antialias: false,
      bookTextureSize: 256,
    },
    low: {
      pixelRatio: 1.0,
      bokehCount: 8,
      bloomResolution: 0.25,
      antialias: false,
      bookTextureSize: 256,
    },
  };

  return settings[tier] || settings.mobile;
}

export function isTouchDevice() {
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
