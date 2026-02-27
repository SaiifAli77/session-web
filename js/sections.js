import { getCameraState } from './cameraPath.js';

// Section boundaries (fraction of master scroll progress 0-1)
const SECTIONS = {
  hero:       { start: 0,    end: 0.14 },
  taglines:   { start: 0.14, end: 0.35 },
  typewriter: { start: 0.35, end: 0.50 },
  books:      { start: 0.48, end: 0.73 },
  more:       { start: 0.73, end: 0.83 },
  final:      { start: 0.83, end: 1.00 },
};

// Helper: check if progress is within a section
function inSection(globalProgress, section) {
  return globalProgress >= section.start && globalProgress <= section.end;
}

// Helper: remap progress within a section to 0-1
function sectionProgress(globalProgress, section) {
  const { start, end } = section;
  return Math.max(0, Math.min(1, (globalProgress - start) / (end - start)));
}

// --- Depth Reveal System ---
function depthReveal(progress, peakStart, peakEnd, approachDur, passDur) {
  const approachStart = peakStart - approachDur;
  const passEnd = peakEnd + passDur;
  if (progress < approachStart || progress > passEnd)
    return { opacity: 0, z: -600 };
  if (progress < peakStart) {
    const t = (progress - approachStart) / approachDur;
    return { opacity: t, z: -600 * (1 - t * t) };
  }
  if (progress <= peakEnd)
    return { opacity: 1, z: 0 };
  const t = (progress - peakEnd) / passDur;
  return { opacity: 1 - t, z: 400 * t * t };
}

function applyDepth(el, d) {
  el.style.opacity = d.opacity;
  el.style.transform = `translateZ(${d.z}px)`;
}

// --- Word Span Initialization ---
// Splits element text into word spans, marks key words
function initWordSpans(el, keyIndices) {
  const text = el.textContent.trim();
  const words = text.split(/\s+/);
  el.textContent = '';
  const spans = [];

  words.forEach((word, i) => {
    const span = document.createElement('span');
    span.className = 'reveal-word';
    span.textContent = word;
    if (keyIndices.includes(i)) {
      span.dataset.key = 'true';
    }
    span.style.opacity = '0';
    span.style.transform = 'translateZ(-400px) translateY(15px)';
    el.appendChild(span);

    // Add space between words (not after last)
    if (i < words.length - 1) {
      el.appendChild(document.createTextNode(' '));
    }
    spans.push(span);
  });

  return spans;
}

// --- Parallax Word Reveal ---
// Key words arrive ~40% earlier during approach; all exit together
function parallaxWordReveal(wordSpans, progress, peakStart, peakEnd, approachDur, passDur, zRange) {
  const zDepth = zRange || 400;
  const approachStart = peakStart - approachDur;
  const passEnd = peakEnd + passDur;

  if (progress < approachStart || progress > passEnd) {
    // Fully hidden
    for (const span of wordSpans) {
      span.style.opacity = '0';
      span.style.transform = `translateZ(${-zDepth}px) translateY(15px)`;
    }
    return { opacity: 0 };
  }

  if (progress < peakStart) {
    // Approach phase
    const rawT = (progress - approachStart) / approachDur;
    for (const span of wordSpans) {
      const isKey = span.dataset.key === 'true';
      // Key words get t mapped ahead by 40% of approach
      const t = isKey ? Math.min(1, rawT + 0.4 * (1 - rawT)) : rawT;
      const eased = t * t; // ease-in
      const opacity = Math.max(0, Math.min(1, t * 1.2));
      const z = -zDepth * (1 - eased);
      const y = 15 * (1 - t);
      span.style.opacity = opacity;
      span.style.transform = `translateZ(${z}px) translateY(${y}px)`;
    }
    return { opacity: 1 };
  }

  if (progress <= peakEnd) {
    // Peak phase — all words fully visible
    for (const span of wordSpans) {
      span.style.opacity = '1';
      span.style.transform = 'translateZ(0) translateY(0)';
    }
    return { opacity: 1 };
  }

  // Pass phase — all exit together
  const t = (progress - peakEnd) / passDur;
  const opacity = 1 - t;
  const z = 400 * t * t;
  for (const span of wordSpans) {
    span.style.opacity = opacity;
    span.style.transform = `translateZ(${z}px)`;
  }
  return { opacity: opacity > 0.01 ? 1 : 0 };
}

// Bloom strength targets per section
const BLOOM_TARGETS = {
  hero:       1.0,
  taglines:   0.4,
  typewriter: 0.3,
  books:      0.6,
  more:       0.8,
  final:      1.0,
};

export function setupSections(sceneObj, bokehSystem, booksModule) {
  const { camera, accentPointLight, bloomPass } = sceneObj;
  let targetBloom = 1.0;

  gsap.registerPlugin(ScrollTrigger);

  let scrollProgress = 0;

  // Single master ScrollTrigger
  ScrollTrigger.create({
    trigger: '#scroll-spacer',
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => {
      scrollProgress = self.progress;
      document.documentElement.style.setProperty('--scroll-progress', self.progress);
      updateAllSections(self.progress);
    },
  });

  // Hero entrance animations
  gsap.to('.hero-title-main', { opacity: 1, duration: 1.5, delay: 0.5, ease: 'power2.out' });
  gsap.to('.hero-rule', { width: 'clamp(120px, 30vw, 250px)', duration: 1.5, delay: 1.2, ease: 'power3.out' });
  gsap.to('.hero-title-sub', { opacity: 1, duration: 1.2, delay: 1.8, ease: 'power2.out' });
  gsap.to('.scroll-indicator', { opacity: 1, duration: 1, delay: 2.5, ease: 'power2.out' });

  // --- Initialize word spans for taglines ---
  const taglineEls = [
    document.getElementById('tagline-1'),
    document.getElementById('tagline-2'),
    document.getElementById('tagline-3'),
    document.getElementById('tagline-4'),
  ];

  const taglineKeyIndices = [
    [3],       // "What drives the **extraordinary**?"
    [3],       // "The answer is **closer** than you think"
    [9, 10],   // "Some called it luck. But what if you could **create luck**?"
    [0, 5],    // "**Talent** is the spark. **Obsession** is the fire."
  ];

  const taglineWordSpans = taglineEls.map((el, i) =>
    initWordSpans(el, taglineKeyIndices[i])
  );

  // --- Initialize word spans for "more" text ---
  const moreTextEl = document.querySelector('.more-text');
  const moreWordSpans = initWordSpans(moreTextEl, [4]); // "...and so much **more**"

  // --- Initialize word spans for countdown label ---
  const countdownLabelEl = document.querySelector('.countdown-label');
  const countdownLabelSpans = initWordSpans(countdownLabelEl, [1, 2]); // "THE **MOMENT APPROACHES**"

  // Section elements
  const heroEl = document.getElementById('hero-section');
  const taglinesEl = document.getElementById('taglines-section');
  const typewriterEl = document.getElementById('typewriter-section');
  const booksEl = document.getElementById('books-section');
  const moreEl = document.getElementById('more-section');
  const finalEl = document.getElementById('final-section');
  const booksLabelEl = document.querySelector('.books-label');
  const countdownTimerEl = document.querySelector('.countdown-timer');
  const countdownDateEl = document.querySelector('.countdown-date');
  const presenterByEl = document.querySelector('.presenter-by');
  const presenterNameEl = document.querySelector('.presenter-name');
  const presenterLinesEls = document.querySelectorAll('.presenter-lines');
  const finalContainerEl = document.querySelector('.final-container');
  const typewriterContainerEl = typewriterEl.querySelector('.typewriter-container');

  // Prose line elements
  const proseLines = [
    document.getElementById('prose-1'),
    document.getElementById('prose-2'),
    document.getElementById('prose-3'),
  ];

  // Tagline peak windows
  const taglinePeaks = [
    { start: 0.16, end: 0.19, approach: 0.03, pass: 0.02 },
    { start: 0.22, end: 0.25, approach: 0.03, pass: 0.02 },
    { start: 0.27, end: 0.30, approach: 0.02, pass: 0.02 },
    { start: 0.32, end: 0.34, approach: 0.02, pass: 0.015 },
  ];

  function updateAllSections(p) {
    // --- Dynamic bloom per section ---
    if (inSection(p, SECTIONS.hero)) targetBloom = BLOOM_TARGETS.hero;
    else if (inSection(p, SECTIONS.taglines)) targetBloom = BLOOM_TARGETS.taglines;
    else if (inSection(p, SECTIONS.typewriter)) targetBloom = BLOOM_TARGETS.typewriter;
    else if (inSection(p, SECTIONS.books)) targetBloom = BLOOM_TARGETS.books;
    else if (inSection(p, SECTIONS.more)) targetBloom = BLOOM_TARGETS.more;
    // Final section bloom handled below

    // --- Section 1: Hero ---
    if (p < 0.14) {
      const sp = p / 0.14;
      heroEl.style.opacity = sp < 0.5 ? 1 : 1 - ((sp - 0.5) / 0.5);
      heroEl.style.transform = `translateZ(${sp * 400}px)`;
    } else {
      heroEl.style.opacity = 0;
    }

    // --- Section 2: Taglines (parallax word reveal) ---
    let anyTaglineVisible = false;
    taglineEls.forEach((el, i) => {
      const pk = taglinePeaks[i];
      const result = parallaxWordReveal(
        taglineWordSpans[i], p, pk.start, pk.end, pk.approach, pk.pass
      );
      // Set parent tagline opacity so it's visible when any word is
      el.style.opacity = result.opacity;
      if (result.opacity > 0) anyTaglineVisible = true;
    });
    taglinesEl.style.opacity = anyTaglineVisible ? 1 : 0;

    // --- Section 3: Prose lines (line-by-line fade) ---
    if (p > 0.36 && p < 0.52) {
      typewriterEl.style.opacity = 1;
      // Container depth reveal
      const d = depthReveal(p, 0.39, 0.48, 0.03, 0.03);
      applyDepth(typewriterContainerEl, d);

      // Line-by-line fade within the stable reading phase
      // Line 1: fade in 39-41%, Line 2: 41-43%, Line 3: 43-45%
      const lineTimings = [
        { fadeIn: 0.39, fadeEnd: 0.41 },
        { fadeIn: 0.41, fadeEnd: 0.43 },
        { fadeIn: 0.43, fadeEnd: 0.45 },
      ];
      proseLines.forEach((line, i) => {
        const lt = lineTimings[i];
        if (p < lt.fadeIn) {
          line.style.opacity = 0;
        } else if (p < lt.fadeEnd) {
          line.style.opacity = (p - lt.fadeIn) / (lt.fadeEnd - lt.fadeIn);
        } else if (p <= 0.48) {
          line.style.opacity = 1;
        } else {
          // During pass phase, lines share container's opacity
          line.style.opacity = 1;
        }
      });
    } else {
      typewriterEl.style.opacity = 0;
      // Reset prose lines on scroll-back
      proseLines.forEach(line => { line.style.opacity = 0; });
    }

    // --- Section 4: Books ---
    if (inSection(p, SECTIONS.books)) {
      booksModule.setVisible(true);
      booksEl.style.opacity = 1;
      booksLabelEl.style.opacity = 1;
    } else {
      booksModule.setVisible(false);
      booksEl.style.opacity = 0;
      booksLabelEl.style.opacity = 0;
    }

    // --- Section 5: "...and so much more" (parallax word reveal) ---
    const moreResult = parallaxWordReveal(moreWordSpans, p, 0.75, 0.81, 0.03, 0.03);
    moreEl.style.opacity = moreResult.opacity;
    moreTextEl.style.opacity = moreResult.opacity;

    // --- Section 6: Final (crescendo) ---
    if (p >= 0.81) {
      finalEl.style.opacity = 1;
      const approach = Math.min(1, (p - 0.81) / 0.06);
      const eased = approach * approach;
      const z = -500 * (1 - eased);
      finalContainerEl.style.transform = `translateZ(${z}px)`;
      finalContainerEl.style.opacity = approach;

      const sp = sectionProgress(p, SECTIONS.final);

      // Countdown label: parallax word reveal with larger z range
      parallaxWordReveal(countdownLabelSpans, p, 0.85, 0.95, 0.03, 0.04, 600);
      countdownLabelEl.style.opacity = Math.min(1, sp * 4);

      // Countdown timer: scale up as it appears (0.85 → 1.0)
      const timerOpacity = Math.min(1, Math.max(0, (sp - 0.1) * 4));
      const timerScale = 0.85 + Math.min(1, Math.max(0, (sp - 0.1) * 4)) * 0.15;
      countdownTimerEl.style.opacity = timerOpacity;
      countdownTimerEl.style.transform = `scale(${timerScale})`;

      countdownDateEl.style.opacity = Math.min(1, Math.max(0, (sp - 0.25) * 3));

      // Presenter elements
      const lineWidth = Math.min(200, Math.max(0, (sp - 0.4) * 600));
      presenterLinesEls.forEach(el => {
        el.style.width = `${lineWidth}px`;
      });
      presenterByEl.style.opacity = Math.min(1, Math.max(0, (sp - 0.45) * 5));

      // "SAIF ALI" dramatic zoom from depth
      const nameProgress = Math.min(1, Math.max(0, (sp - 0.6) * 4));
      const nameZ = -300 * (1 - nameProgress * nameProgress);
      presenterNameEl.style.opacity = nameProgress;
      presenterNameEl.style.transform = `translateZ(${nameZ}px)`;

      // Bloom crescendo: 1.0 → 1.8
      targetBloom = 1.0 + sp * 0.8;
    } else {
      finalEl.style.opacity = 0;
    }

    // Smooth lerp bloom to target
    bloomPass.strength += (targetBloom - bloomPass.strength) * 0.1;
  }

  return {
    getScrollProgress() {
      return scrollProgress;
    },
    updateCamera(progress) {
      const { position, lookAt } = getCameraState(progress);
      camera.position.copy(position);
      camera.lookAt(lookAt);
      accentPointLight.position.copy(camera.position);
      accentPointLight.position.z -= 5;
    },
  };
}
