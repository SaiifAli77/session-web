const TYPEWRITER_TEXT = "Everyone talks about achievement.\nAlmost nobody talks about what actually makes it happen.\n\nWhat if the answer has been hiding in plain sight?";

export function setupTypewriter() {
  const container = document.getElementById('typewriter-text');
  const cursor = document.querySelector('.typewriter-cursor');
  const chars = [];

  // Wrap each character in a span — handle \n as <br> for stanza breaks
  TYPEWRITER_TEXT.split('').forEach((char) => {
    if (char === '\n') {
      const br = document.createElement('br');
      container.appendChild(br);
      // Push a placeholder so char count stays aligned with progress
      chars.push(br);
    } else {
      const span = document.createElement('span');
      span.className = 'char';
      span.textContent = char;
      container.appendChild(span);
      chars.push(span);
    }
  });

  // Append cursor after all chars
  container.appendChild(cursor);

  let lastRevealedIndex = -1;

  return {
    update(sectionProgress) {
      // Map section progress (0-1) to character reveal
      const targetIndex = Math.min(Math.floor(sectionProgress * chars.length), chars.length - 1);

      if (targetIndex === lastRevealedIndex) return;

      // Reveal or hide characters based on direction
      if (targetIndex > lastRevealedIndex) {
        for (let i = Math.max(0, lastRevealedIndex + 1); i <= targetIndex && i < chars.length; i++) {
          if (chars[i].classList) chars[i].classList.add('revealed');
        }
      } else {
        for (let i = Math.min(lastRevealedIndex, chars.length - 1); i > targetIndex && i >= 0; i--) {
          if (chars[i].classList) chars[i].classList.remove('revealed');
        }
      }

      lastRevealedIndex = targetIndex;

      // Show/hide cursor
      cursor.style.opacity = sectionProgress > 0 && sectionProgress < 0.98 ? '1' : '0';
    },
  };
}
