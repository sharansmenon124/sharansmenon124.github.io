const root = document.documentElement;
const themeButton = document.querySelector('.theme-toggle');
function displayTheme(dark) {
  root.dataset.theme = dark ? 'dark' : 'light';
  themeButton.setAttribute('aria-pressed', String(dark));
}
displayTheme(root.dataset.theme === 'dark');
themeButton.hidden = false;
themeButton.addEventListener('click', () => {
  const apply = () => {
    displayTheme(root.dataset.theme !== 'dark');
    try { localStorage.setItem('portfolio-theme', root.dataset.theme); } catch {}
  };
  if (document.startViewTransition && !reducedMotion.matches) document.startViewTransition(apply);
  else apply();
});
window.addEventListener('storage', event => {
  if (event.key === 'portfolio-theme') displayTheme(event.newValue === 'dark');
});

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
function typeHeading(heading, interval) {
  // The original heading reserves its final height and remains accessible.
  const overlay = document.createElement('span');
  overlay.className = 'typed-overlay';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = heading.innerHTML;
  const walker = document.createTreeWalker(overlay, NodeFilter.SHOW_TEXT);
  const parts = [];
  while (walker.nextNode()) {
    parts.push({ node: walker.currentNode, text: walker.currentNode.data });
    walker.currentNode.data = '';
  }
  heading.classList.add('typing');
  heading.append(overlay);
  const start = performance.now();
  const total = parts.reduce((sum, part) => sum + part.text.length, 0);
  function render(now) {
    let visible = Math.floor((now - start) / interval) + 1;
    if (visible >= total || reducedMotion.matches) {
      overlay.remove();
      heading.classList.remove('typing');
      return;
    }
    for (const part of parts) {
      part.node.data = part.text.slice(0, Math.max(0, visible));
      visible -= part.text.length;
    }
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
}
if (!reducedMotion.matches) {
  typeHeading(document.querySelector('h1'), document.querySelector('.hero') ? 75 : 27);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.remove('awaiting-reveal');
        observer.unobserve(entry.target);
      }
    });
    for (const row of document.querySelectorAll('.projects li')) {
      row.classList.add('reveal-row', 'awaiting-reveal');
      observer.observe(row);
    }
  }
}

const hero = document.querySelector('.home .hero');
{
  const anchor = hero || document.querySelector('.story h1');
  const header = document.querySelector('header');
  new IntersectionObserver(([entry]) => {
    header.classList.toggle('floating', !entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
  }).observe(anchor);
}

const signature = document.querySelector('.signature-wrap');
if (signature && matchMedia('(any-hover: hover)').matches) {
  const glow = signature.firstElementChild.cloneNode(true);
  glow.classList.add('signature-light');
  glow.setAttribute('aria-hidden', 'true');
  signature.append(glow);
  signature.addEventListener('pointermove', event => {
    const box = signature.getBoundingClientRect();
    glow.style.setProperty('--x', (event.clientX - box.left) + 'px');
    glow.style.setProperty('--y', (event.clientY - box.top) + 'px');
    signature.classList.add('lit');
  });
  signature.addEventListener('pointerleave', () => signature.classList.remove('lit'));
}

// Animate the outgoing page before following an internal link.
document.addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey || link.target || link.hasAttribute('download') || reducedMotion.matches) return;
  const url = new URL(link.href);
  if (url.origin !== location.origin || !/\/(index|composites|gravity)\.html$/.test(url.pathname) ||
      (url.pathname === location.pathname && url.hash)) return;
  const bounds = link.getBoundingClientRect();
  const x = event.detail ? event.clientX : bounds.left + bounds.width / 2;
  const y = event.detail ? event.clientY : bounds.top + bounds.height / 2;
  if (!Element.prototype.animate) return;
  event.preventDefault();
  if (document.querySelector('.departure-circle')) return;
  const prefetch = document.createElement('link');
  prefetch.rel = 'prefetch';
  prefetch.href = url.href;
  document.head.append(prefetch);
  const circle = document.createElement('div');
  circle.className = 'departure-circle';
  circle.setAttribute('aria-hidden', 'true');
  Object.assign(circle.style, {
    position: 'fixed', inset: '0', zIndex: '10000', background: 'var(--green)'
  });
  document.body.append(circle);
  const radius = Math.ceil(Math.hypot(Math.max(x, innerWidth-x), Math.max(y, innerHeight-y)));
  const origin = ' at ' + x + 'px ' + y + 'px)';
  const animation = circle.animate([
    {clipPath: 'circle(0px' + origin},
    {clipPath: 'circle(' + radius + 'px' + origin}
  ], {duration: 493, easing: 'ease-out', fill: 'both'});
  animation.onfinish = () => location.assign(url.href);
});
window.addEventListener('pageshow', () => document.querySelector('.departure-circle')?.remove());
