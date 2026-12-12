(() => {
  'use strict';

  // The entry page doesn't need the calculator bundle or any desktop apps.
  if (window.__axiomCloaked) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = '/endgame/os.css?v=41';
    const calc = document.createElement('script');
    calc.src = '/calculator.js?v=3';
    calc.onload = () => {
      startCalculator();
      window.axiomReady = true;
    };
    const desktop = document.createElement('script');
    desktop.src = '/endgame/os.js?v=46';
    document.head.append(style, calc, desktop);
    return;
  }

  const gate = document.getElementById('blank-gate');
  // Fan the curves out at the edges, leaving the launch controls clear.
  const waves = gate.querySelector('.ax-waves');
  const lines = waves.querySelector('g');
  for (let i = 0; i <= 48; i++) {
    const path = document.createElementNS(waves.namespaceURI, 'path');
    const t = i / 48;
    const y = 435 - 140 * t;
    path.setAttribute('d', [
      'M', -20, 90 + 345 * t,
      'C', 280, 75 + 415 * t, 390, 545 - 360 * t, 740, y,
      'S', 1170, 50 + 430 * t, 1460, 130 + 225 * t
    ].join(' '));
    path.setAttribute('opacity', .22 + .62 * (1 - t) ** 4);
    lines.append(path);
  }

  const launch = document.getElementById('open-blank');
  const note = document.getElementById('gate-note');
  const motion = document.getElementById('motion');
  const expand = document.getElementById('expand');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function setTool(button, label, path) {
    button.title = label;
    button.setAttribute('aria-label', label);
    button.querySelector('path').setAttribute('d', path);
  }
  motion.onclick = () => {
    const paused = gate.classList.toggle('paused');
    setTool(motion, paused ? 'Play animation' : 'Pause animation',
      paused ? 'M6 4v16l13-8Z' : 'M8 5v14M16 5v14');
  };
  expand.hidden = !document.fullscreenEnabled;
  expand.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { expand.hidden = true; }
  };
  document.addEventListener('fullscreenchange', () => {
    const full = document.fullscreenElement;
    setTool(expand, full ? 'Exit fullscreen' : 'Enter fullscreen',
      full ? 'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5' : 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5');
  });

  function openAboutBlank() {
    if (window.top !== window.self) return false;
    let tab;
    try { tab = window.open('about:blank'); } catch { return false; }
    if (!tab) return false;

    const doc = tab.document;
    doc.open();
    doc.write('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>about:blank</title></head><body style="margin:0;background:#100d21"></body></html>');
    doc.close();
    const base = doc.createElement('base');
    base.href = location.origin + '/';
    // Reuse the loaded same-origin rules. The popup can paint before any new requests finish.
    const css = doc.createElement('style');
    const sheet = document.getElementById('axiom-style').sheet;
    css.textContent = Array.from(sheet?.cssRules || [], rule => rule.cssText).join('\n');
    doc.head.append(base, css);
    const url = new URL(location.href);
    url.searchParams.set('ab', '1');
    const content = doc.importNode(document.getElementById('loader').content, true);
    content.querySelector('iframe').dataset.src = url.href;
    content.querySelector('#veil').prepend(waves.cloneNode(true));
    content.querySelector('#veil').classList.toggle('paused', reduced.matches || gate.classList.contains('paused'));
    doc.body.append(content);
    return true;
  }

  launch.onclick = () => {
    const opened = openAboutBlank();
    note.classList.toggle('blocked', !opened);
    note.textContent = opened ? 'Opens in about:blank' : 'Pop-up blocked. Allow pop-ups and try again.';
  };
  document.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.repeat || event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.target.closest('button')) return;
    event.preventDefault();
    launch.click();
  });
})();
