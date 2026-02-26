import { getCameraState } from './cameraPath.js';

// Section boundaries (fraction of master scroll progress 0-1)
// 6 sections (countdown+presenter merged into "final")
const SECTIONS = {
  hero:       { start: 0,    end: 0.14 },
  taglines:   { start: 0.14, end: 0.35 },
  typewriter: { start: 0.35, end: 0.50 },
  books:      { start: 0.48, end: 0.73 },
  more:       { start: 0.73, end: 0.83 },
  final:      { start: 0.83, end: 1.00 },
};

// Helper: remap progress within a section to 0-1
function sectionProgress(globalProgress, section) {
  const { start, end } = section;
  return Math.max(0, Math.min(1, (globalProgress - start) / (end - start)));
}

// Helper: check if progress is within a section
function inSection(globalProgress, section) {
  return globalProgress >= section.start && globalProgress <= section.end;
}

// Bloom strength targets per section
const BLOOM_TARGETS = {
  hero:       1.0,
  taglines:   0.6,
  typewriter: 0.5,
  books:      0.6,
  more:       0.8,
  final:      1.0, // ramps to 1.5 within the section
};

export function setupSections(sceneObj, bokehSystem, booksModule, typewriterModule) {
  const { camera, accentPointLight, bloomPass } = sceneObj;
  let targetBloom = 1.0;

  gsap.registerPlugin(ScrollTrigger);

  let scrollProgress = 0;

  // Single master ScrollTrigger — all section logic in one callback
  ScrollTrigger.create({
    trigger: '#scroll-spacer',
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => {
      scrollProgress = self.progress;
      updateAllSections(self.progress);
    },
  });

  // Hero entrance animations (time-based, not scroll-driven)
  gsap.to('.hero-title-main', { opacity: 1, duration: 1.5, delay: 0.5, ease: 'power2.out' });
  gsap.to('.hero-rule', { width: 'clamp(120px, 30vw, 250px)', duration: 1.5, delay: 1.2, ease: 'power3.out' });
  gsap.to('.hero-title-sub', { opacity: 1, duration: 1.2, delay: 1.8, ease: 'power2.out' });
  gsap.to('.scroll-indicator', { opacity: 1, duration: 1, delay: 2.5, ease: 'power2.out' });

  // Tagline elements
  const taglineEls = [
    document.getElementById('tagline-1'),
    document.getElementById('tagline-2'),
    document.getElementById('tagline-3'),
    document.getElementById('tagline-4'),
  ];

  // Section elements
  const heroEl = document.getElementById('hero-section');
  const taglinesEl = document.getElementById('taglines-section');
  const typewriterEl = document.getElementById('typewriter-section');
  const booksEl = document.getElementById('books-section');
  const moreEl = document.getElementById('more-section');
  const finalEl = document.getElementById('final-section');
  const booksLabelEl = document.querySelector('.books-label');
  const moreTextEl = document.querySelector('.more-text');
  const countdownLabelEl = document.querySelector('.countdown-label');
  const countdownTimerEl = document.querySelector('.countdown-timer');
  const countdownDateEl = document.querySelector('.countdown-date');
  const presenterByEl = document.querySelector('.presenter-by');
  const presenterNameEl = document.querySelector('.presenter-name');
  const presenterLinesEls = document.querySelectorAll('.presenter-lines');

  function updateAllSections(p) {
    // --- Dynamic bloom per section ---
    if (inSection(p, SECTIONS.hero)) targetBloom = BLOOM_TARGETS.hero;
    else if (inSection(p, SECTIONS.taglines)) targetBloom = BLOOM_TARGETS.taglines;
    else if (inSection(p, SECTIONS.typewriter)) targetBloom = BLOOM_TARGETS.typewriter;
    else if (inSection(p, SECTIONS.books)) targetBloom = BLOOM_TARGETS.books;
    else if (inSection(p, SECTIONS.more)) targetBloom = BLOOM_TARGETS.more;
    // Final section bloom handled below with its own ramp

    // --- Section 1: Hero ---
    if (p < SECTIONS.hero.end) {
      const sp = sectionProgress(p, SECTIONS.hero);
      heroEl.style.opacity = sp < 0.6 ? 1 : 1 - ((sp - 0.6) / 0.4);
    } else {
      heroEl.style.opacity = 0;
    }

    // --- Section 2: Taglines ---
    if (inSection(p, SECTIONS.taglines)) {
      taglinesEl.style.opacity = 1;
      const sp = sectionProgress(p, SECTIONS.taglines);
      const sliceSize = 1 / taglineEls.length;
      taglineEls.forEach((el, i) => {
        const localStart = i * sliceSize;
        const localMid = localStart + sliceSize * 0.5;
        const localEnd = localStart + sliceSize;
        if (sp < localStart || sp > localEnd) {
          el.style.opacity = 0;
        } else if (sp < localMid) {
          el.style.opacity = (sp - localStart) / (localMid - localStart);
        } else {
          el.style.opacity = 1 - (sp - localMid) / (localEnd - localMid);
        }
      });
    } else {
      taglinesEl.style.opacity = 0;
      taglineEls.forEach(el => { el.style.opacity = 0; });
    }

    // --- Section 3: Typewriter ---
    if (inSection(p, SECTIONS.typewriter)) {
      typewriterEl.style.opacity = 1;
      const sp = sectionProgress(p, SECTIONS.typewriter);
      typewriterModule.update(sp);
    } else {
      typewriterEl.style.opacity = 0;
    }

    // --- Section 4: Books ---
    if (inSection(p, SECTIONS.books)) {
      booksEl.style.opacity = 1;
      booksLabelEl.style.opacity = 1;
    } else {
      booksEl.style.opacity = 0;
      booksLabelEl.style.opacity = 0;
    }

    // --- Section 5: So Much More ---
    if (inSection(p, SECTIONS.more)) {
      moreEl.style.opacity = 1;
      const sp = sectionProgress(p, SECTIONS.more);
      moreTextEl.style.opacity = Math.min(1, sp * 3);
    } else {
      moreEl.style.opacity = 0;
    }

    // --- Section 6: Final (Countdown + Presenter merged) ---
    if (p >= SECTIONS.final.start) {
      finalEl.style.opacity = 1;
      const sp = sectionProgress(p, SECTIONS.final);

      // Countdown elements fade in during first 40% of section
      countdownLabelEl.style.opacity = Math.min(1, sp * 4);
      countdownTimerEl.style.opacity = Math.min(1, Math.max(0, (sp - 0.1) * 4));
      countdownDateEl.style.opacity = Math.min(1, Math.max(0, (sp - 0.25) * 3));

      // Presenter elements fade in during 40-100% of section
      const lineWidth = Math.min(200, Math.max(0, (sp - 0.4) * 600));
      presenterLinesEls.forEach(el => {
        el.style.width = `${lineWidth}px`;
      });
      presenterByEl.style.opacity = Math.min(1, Math.max(0, (sp - 0.45) * 5));
      presenterNameEl.style.opacity = Math.min(1, Math.max(0, (sp - 0.6) * 4));

      targetBloom = 1.0 + sp * 0.5; // 1.0 → 1.5 crescendo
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
