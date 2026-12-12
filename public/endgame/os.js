(() => {
  'use strict';
  if (window.__axiomCloaked === false) return;
  const ws = document.getElementById('endgame-workspace');
  const frame = document.getElementById('endgame-frame');
  if (!ws || !frame) return;

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const btn = (label, fn) => {
    const b = el('button', '', label);
    b.type = 'button';
    b.onclick = fn;
    return b;
  };
  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem('eg-os:' + key)) ?? fallback; } catch { return fallback; }
  };
  const save = (key, value) => {
    try { localStorage.setItem('eg-os:' + key, JSON.stringify(value)); return true; } catch { return false; }
  };
  const icon = (d) => {
    const ns = 'http://www.w3.org/2000/svg';
    const s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('fill', 'none');
    s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-width', '1.6');
    s.setAttribute('stroke-linecap', 'round');
    s.setAttribute('stroke-linejoin', 'round');
    s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', d);
    s.append(p);
    return s;
  };

  const assetRoot = (document.currentScript?.src || '').includes('endgame-preview') ? '/endgame-preview/' : '/endgame/';
  const desktop = el('section');
  desktop.id = 'eg-desktop';
  desktop.hidden = true;
  desktop.setAttribute('aria-label', 'Endgame desktop');
  ws.append(desktop);

  const paths = {
    Chat: 'M21 11.5a9 9 0 0 1-9 9c-1.5 0-2.9-.3-4.1-1L3 21l1.5-4.8a9 9 0 1 1 16.5-4.7ZM8 10h8m-8 4h5',
    Notes: 'M20 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h7M17 4l3 3m-11 8 1-4 8-8a2.12 2.12 0 0 1 3 3l-8 8Z',
    Games: 'M8 6h8c3 0 4 1 5 5l1 5c.6 3.5-2 4.8-4.1 2.7L15 16H9l-2.9 2.7C4 20.8 1.4 19.5 2 16l1-5c1-4 2-5 5-5ZM8 9v4m-2-2h4m5 1h.1M18 10h.1',
    Intelligence: 'M10 4c.9 6 2 7.1 8 8-6 .9-7.1 2-8 8-.9-6-2-7.1-8-8 6-.9 7.1-2 8-8Zm9-2v6m-3-3h6m-3 12v4m-2-2h4',
    Settings: 'm10 2-.4 2a8 8 0 0 0-3 1.7L4.7 5 2.5 8.6 4 10v4l-1.5 1.4L4.7 19l1.9-.7a8 8 0 0 0 3 1.7l.4 2h4l.4-2a8 8 0 0 0 3-1.7l1.9.7 2.2-3.6L20 14v-4l1.5-1.4L19.3 5l-1.9.7a8 8 0 0 0-3-1.7L14 2ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z',
    Calculator: 'M7 2h10q3 0 3 3v14q0 3-3 3H7q-3 0-3-3V5q0-3 3-3ZM8 7h8m-8 5h.1m3.9 0h.1m3.9 0h.1M8 17h.1m3.9 0h.1m3.9 0h.1',
    Home: 'M3 10l9-8 9 8v9q0 2-2 2h-5v-7h-4v7H5q-2 0-2-2Z',
    Apps: 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
    arrow: 'M5 19 19 5M6 5h13v13',
    back: 'M19 12H5m6-6-6 6 6 6',
    hide: 'M15 6l-6 6 6 6',
    show: 'M9 6l6 6-6 6'
  };
  function tool(label, path, action, cls = '') {
    const button = btn('', action);
    button.className = cls;
    button.title = label;
    button.setAttribute('aria-label', label);
    button.append(icon(path));
    return button;
  }

  const calculator = () => window.__axiomSetWorkspace?.(false);
  const switchApps = () => window.__axiomOverlayKey?.('K');
  const home = el('div', 'eg-home');
  const top = el('header', 'eg-top');
  const brand = el('div', 'eg-brand');
  const mark = el('img');
  mark.src = '/ui/mark.svg';
  mark.alt = '';
  brand.append(mark, 'Axiom');
  const clock = el('time');
  function tick() {
    const now = new Date();
    clock.dateTime = now.toISOString();
    clock.textContent = now.toLocaleString(undefined, {weekday: 'short', hour: 'numeric', minute: '2-digit'});
    clock.title = now.toLocaleDateString(undefined, {dateStyle: 'full'});
  }
  const back = tool('Back to calculator', paths.back, calculator, 'eg-back');
  back.append(el('span', '', 'Calculator'));
  top.append(brand, clock, tool('Settings', paths.Settings, () => open('Settings', settings), 'eg-gear'), back);
  const hero = el('section', 'eg-hero');
  const title = el('h1', '', 'endgame');
  title.append(el('span', '', '.'));
  const tiles = el('nav', 'eg-tiles');
  tiles.setAttribute('aria-label', 'Launch an app');
  hero.append(title, tiles);
  const shortcuts = tool('Switch apps (K)', paths.Apps, switchApps, 'eg-shortcuts');
  shortcuts.append('Switch apps', el('kbd', '', 'K'));
  home.append(top, hero, shortcuts);
  const dock = el('nav', 'eg-dock');
  dock.setAttribute('aria-label', 'Applications');
  const stage = el('section', 'eg-stage');
  stage.hidden = true;
  const stageBody = el('div', 'eg-content');
  stage.append(stageBody, frame);
  desktop.append(home, dock, stage);

  let active = null;
  const built = new Set();
  function syncTheme() {
    if (frame.contentDocument) frame.contentDocument.documentElement.dataset.theme = desktop.dataset.theme;
  }
  frame.addEventListener('load', syncTheme);
  ws.addEventListener('endgame-open', () => {
    tick();
    desktop.hidden = false;
  });
  setInterval(() => { if (ws.classList.contains('eg-on')) tick(); }, 15000);

  function open(name, build) {
    const previous = active;
    active = name === active ? null : name;
    for (const b of dock.querySelectorAll('[data-app]')) {
      b.setAttribute('aria-pressed', String(b.dataset.app === active));
    }
    desktop.classList.toggle('eg-app-open', !!active);
    home.inert = !!active;
    stage.hidden = !active;
    if (!active) {
      const last = home.querySelector('[data-app="' + previous + '"]') || home.querySelector('.eg-gear');
      last.focus({ preventScroll: true });
      return;
    }
    const ai = active === 'Intelligence';
    stage.setAttribute('aria-label', active);
    frame.hidden = !ai;
    stageBody.hidden = ai;
    if (ai) {
      if (!frame.hasAttribute('src')) frame.src = assetRoot + 'intelligence.html?v=3';
    } else {
      if (!built.has(name)) {
        const node = el('div', 'eg-mount eg-win-' + name.toLowerCase());
        node.dataset.app = name;
        stageBody.append(node);
        built.add(name);
        try { build(node); } catch (e) { node.append(el('p', '', 'Application unavailable: ' + e.message)); }
      }
      for (const child of stageBody.children) child.hidden = child.dataset.app !== name;
    }
    stage.tabIndex = -1;
    stage.focus({ preventScroll: true });
  }

  function egMqtt(url) {
    const enc = new TextEncoder();
    const dec = new TextDecoder();
    const events = new Map();
    const topics = new Set();
    let sock = null;
    let stopped = false;
    let ready = false;
    let seq = 0;
    let ping = null;
    let retry = null;
    let buffer = new Uint8Array(0);
    const emit = (name, ...args) => { for (const fn of events.get(name) || []) fn(...args); };
    const str = (s) => { const a = enc.encode(s); return [a.length >> 8, a.length & 255, ...a]; };
    function send(header, body) {
      if (sock?.readyState !== WebSocket.OPEN) return;
      let n = body.length;
      const len = [];
      do { let d = n % 128; n = Math.floor(n / 128); len.push(d | (n ? 128 : 0)); } while (n);
      sock.send(new Uint8Array([header, ...len, ...body]));
    }
    const next = () => { seq = seq % 65535 + 1; return [seq >> 8, seq & 255]; };
    function sub(t) { send(0x82, [...next(), ...str(t), 0]); }
    function packet(header, body) {
      const type = header >> 4;
      if (type === 2) {
        if (body[1] !== 0) { sock.close(); return; }
        ready = true;
        for (const t of topics) sub(t);
        clearInterval(ping);
        ping = setInterval(() => send(0xc0, []), 15000);
        emit('connect');
        return;
      }
      if (type !== 3 || body.length < 2) return;
      const size = (body[0] << 8) | body[1];
      let at = 2 + size;
      if (at > body.length) return;
      const topic = dec.decode(body.subarray(2, at));
      const qos = (header >> 1) & 3;
      if (qos) {
        if (at + 2 > body.length) return;
        if (qos === 1) send(0x40, [body[at], body[at + 1]]);
        at += 2;
      }
      emit('message', topic, dec.decode(body.subarray(at)));
    }
    function openSock() {
      if (stopped) return;
      buffer = new Uint8Array(0);
      sock = new WebSocket(url, 'mqtt');
      sock.binaryType = 'arraybuffer';
      sock.onopen = () => send(0x10, [...str('MQTT'), 4, 2, 0, 30, ...str('eg-' + crypto.randomUUID())]);
      sock.onmessage = (e) => {
        const chunk = new Uint8Array(e.data);
        if (buffer.length + chunk.length > 1048576) { sock.close(); return; }
        const all = new Uint8Array(buffer.length + chunk.length);
        all.set(buffer);
        all.set(chunk, buffer.length);
        let at = 0;
        while (at + 2 <= all.length) {
          let i = at + 1;
          let n = 0;
          let m = 1;
          let d;
          do {
            if (i >= all.length) { buffer = all.slice(at); return; }
            d = all[i++];
            n += (d & 127) * m;
            m *= 128;
            if (m > 268435456) { sock.close(); return; }
          } while (d & 128);
          if (i + n > all.length) break;
          packet(all[at], all.subarray(i, i + n));
          at = i + n;
        }
        buffer = all.slice(at);
      };
      sock.onerror = () => emit('error');
      sock.onclose = () => {
        ready = false;
        clearInterval(ping);
        if (!stopped) { emit('offline'); retry = setTimeout(openSock, 3000); }
      };
    }
    const api = {
      on(name, fn) { if (!events.has(name)) events.set(name, []); events.get(name).push(fn); return api; },
      subscribe(value) { for (const t of Array.isArray(value) ? value : [value]) { topics.add(t); if (ready) sub(t); } },
      unsubscribe(t) { topics.delete(t); if (ready) send(0xa2, [...next(), ...str(t)]); },
      publish(t, value, options) { if (!ready) throw Error('Chat relay offline'); send(options?.retain ? 0x31 : 0x30, [...str(t), ...enc.encode(value)]); },
      end() { stopped = true; ready = false; clearTimeout(retry); clearInterval(ping); send(0xe0, []); sock?.close(); }
    };
    openSock();
    return api;
  }

  const COMMANDS = [
    ['announce', '<text>', 'Pin a note in # general'],
    ['unannounce', '', 'Remove the pin'],
    ['warn', '<name> <reason>', 'Warning they must acknowledge'],
    ['kick', '<name> [reason]', 'Disconnect someone'],
    ['ban', '<name> [reason]', 'Ban them from the room'],
    ['unban', '<name>', 'Lift a ban'],
    ['slowmode', '<seconds | off>', 'Limit how often # general can speak'],
    ['lock', '', 'Only admin can speak in # general'],
    ['unlock', '', 'Let everyone speak again'],
    ['clear', '[count]', 'Hide the newest # general messages']
  ];

  function chat(b) {
    b.classList.add('eg-v2');
    const status = el('p', 'eg-muted', '');
    status.setAttribute('role', 'status');
    const root = el('div', 'eg-v2');
    b.append(root);
    const notice = 'Public server messages are public. DMs are encrypted for the people in them and, when enabled, the administrator. Deleted messages may be kept for moderation. This is an experimental public relay, not a confidential service.';
    let disposed = false;
    let client;
    let admin = null;
    let keys;
    let identity;
    let view = 'server';
    let target = '';
    let online = false;
    let banned = null;
    const people = new Map();
    const messages = new Map();
    const archive = new Map();
    const deleted = new Set();
    let announcement = null;
    let room = { locked: false, slowmode: 0, bans: [], at: 0 };
    let lastSent = 0;
    let unreadServer = 0;
    const unreadDm = new Map();
    let warnBox = null;
    let beat = 0;
    let sweep = 0;
    const ns = 'endgame-os-chat-v2-akkofunds/';
    const enc = new TextEncoder();
    const dec = new TextDecoder();
    const sub = crypto.subtle;

    function b64(bytes) {
      const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
      let s = '';
      for (let i = 0; i < arr.length; i++) s += String.fromCharCode(arr[i]);
      return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
    }
    function un(value) {
      const norm = value.replaceAll('-', '+').replaceAll('_', '/');
      const s = atob(norm + '==='.slice((norm.length + 3) % 4));
      const out = new Uint8Array(s.length);
      for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
      return out;
    }
    const alg = { name: 'ECDH', namedCurve: 'P-256' };
    const sigalg = { name: 'ECDSA', namedCurve: 'P-256' };
    const pub = ({ x, y }) => ({ kty: 'EC', crv: 'P-256', x, y, ext: true });
    const gen = async (a) => sub.exportKey('jwk', (await sub.generateKey(a, true, a.name === 'ECDH' ? ['deriveKey'] : ['sign', 'verify'])).privateKey);
    const idOf = async (p) => b64(await sub.digest('SHA-256', enc.encode(p.x + '.' + p.y)));
    const sign = async (p, text) => b64(await sub.sign({ name: 'ECDSA', hash: 'SHA-256' }, await sub.importKey('jwk', p, sigalg, false, ['sign']), enc.encode(text)));
    const verify = async (p, text, s) => {
      try { return await sub.verify({ name: 'ECDSA', hash: 'SHA-256' }, await sub.importKey('jwk', pub(p), sigalg, false, ['verify']), un(s), enc.encode(text)); }
      catch { return false; }
    };
    const wrap = async (priv, p) => sub.deriveKey({ name: 'ECDH', public: await sub.importKey('jwk', pub(p), alg, false, []) }, priv, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    async function seal(value, readers) {
      const eph = await sub.generateKey(alg, true, ['deriveKey']);
      const raw = crypto.getRandomValues(new Uint8Array(32));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const cek = await sub.importKey('raw', raw, 'AES-GCM', false, ['encrypt']);
      const ct = await sub.encrypt({ name: 'AES-GCM', iv }, cek, enc.encode(JSON.stringify(value)));
      const slots = {};
      for (const [id, p] of Object.entries(readers)) {
        const wiv = crypto.getRandomValues(new Uint8Array(12));
        slots[id] = { iv: b64(wiv), ct: b64(await sub.encrypt({ name: 'AES-GCM', iv: wiv }, await wrap(eph.privateKey, p), raw)) };
      }
      return { e: await sub.exportKey('jwk', eph.publicKey), iv: b64(iv), ct: b64(ct), slots };
    }
    async function unseal(s, id, p) {
      try {
        const slot = s.slots[id];
        const priv = await sub.importKey('jwk', p, alg, false, ['deriveKey']);
        const raw = await sub.decrypt({ name: 'AES-GCM', iv: un(slot.iv) }, await wrap(priv, s.e), un(slot.ct));
        const cek = await sub.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
        return JSON.parse(dec.decode(await sub.decrypt({ name: 'AES-GCM', iv: un(s.iv) }, cek, un(s.ct))));
      } catch { return null; }
    }
    const say = (t) => { status.textContent = t; };
    const send = (topic, value, retain = true) => {
      if (!online) throw Error('Chat relay offline');
      client.publish(ns + topic, JSON.stringify(value), { retain, qos: 1 });
    };
    const packet = async (value) => {
      const p = JSON.stringify(value);
      return { p, s: await sign(identity.sign, p), key: pub(identity.sign) };
    };
    async function unpack(x) {
      if (!x || typeof x.p !== 'string' || x.p.length > 16000) return null;
      if (!await verify(x.key, x.p, x.s)) return null;
      const m = JSON.parse(x.p);
      return m.from === await idOf(x.key) ? m : null;
    }
    async function readAdmin(x) {
      if (!keys?.adminEnabled || !x || typeof x.p !== 'string' || x.p.length > 16000) return null;
      if (!await verify(keys.sign, x.p, x.s)) return null;
      try { return JSON.parse(x.p); } catch { return null; }
    }
    async function adminSend(topic, body, retain) {
      if (!admin) throw Error('Admin required');
      const p = JSON.stringify(body);
      send(topic, { p, s: await sign(admin.sign, p) }, retain);
    }
    function hue(id) { let h = 0; for (const c of id || '') h = (h * 33 + c.charCodeAt(0)) % 360; return h; }
    function initials(name) { return (name || '?').split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase() || '?'; }
    function face(name, id, cls) {
      const n = el('i', cls || 'eg-avatar', initials(name));
      n.style.setProperty('--h', String(hue(id)));
      n.setAttribute('aria-hidden', 'true');
      return n;
    }
    const LIVE = 45000;
    const RECENT = 12 * 60 * 60 * 1000;
    function isLive(p) { return !!p && Date.now() - (p.seen || 0) < LIVE; }
    function others() {
      return [...people.values()].filter((p) => p.id !== identity.id);
    }
    function nameOf(id) {
      return people.get(id)?.name || [...messages.values()].find((m) => m.kind === 'dm' && m.from === id)?.name || 'Saved chat';
    }
    function dmPeople() {
      const map = new Map();
      const talked = new Set();
      for (const m of messages.values()) {
        if (m.kind !== 'dm' || deleted.has(m.id)) continue;
        const id = m.from === identity.id ? m.to : m.from;
        if (id && id !== identity.id) talked.add(id);
      }
      for (const id of talked) {
        const known = people.get(id);
        map.set(id, known || { id, name: nameOf(id), seen: 0 });
      }
      for (const p of others()) {
        if (isLive(p) || map.has(p.id)) continue;
        if (p.seen && Date.now() - p.seen < RECENT) map.set(p.id, p);
      }
      if (view === 'dm' && target && target !== identity.id && !map.has(target)) {
        const known = people.get(target);
        map.set(target, known || { id: target, name: nameOf(target), seen: known?.seen || 0 });
      }
      return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
    }
    function resolveUser(args) {
      const words = args.trim().split(/\s+/).filter(Boolean);
      if (!words.length) return { error: 'Say who.' };
      const list = others();
      for (let n = words.length; n >= 1; n--) {
        const guess = words.slice(0, n).join(' ').toLowerCase();
        const hits = list.filter((p) => p.name.toLowerCase() === guess || p.id === guess || p.id.startsWith(guess));
        if (hits.length === 1) return { user: hits[0], rest: words.slice(n).join(' ') };
        if (hits.length > 1 && n > 1) return { error: 'More than one person matches. Use more of the name.' };
      }
      const partial = list.filter((p) => p.name.toLowerCase().startsWith(words[0].toLowerCase()));
      if (partial.length === 1) return { user: partial[0], rest: words.slice(1).join(' ') };
      return { error: partial.length > 1 ? 'That name matches more than one person.' : 'No one here by that name.' };
    }
    function amBanned() { return room.bans.some((x) => x.id === identity.id); }

    let navScroll;
    let log;
    let titleEl;
    let subEl;
    let pinEl;
    let form;
    let input;
    let slash;
    let peopleBox;
    let submit;
    let membersBtn;

    function showBan(reason) {
      banned = reason || room.bans.find((x) => x.id === identity.id)?.reason || 'Removed from the room';
      client?.end();
      online = false;
      root.replaceChildren();
      const gate = el('div', 'eg-gate');
      gate.append(el('p', 'eg-kicker', 'ENDGAME'), el('h2', '', 'You are banned.'), el('p', '', banned), el('p', 'eg-muted', 'The room will not take messages from this profile.'));
      root.append(gate);
    }
    function showWarn(reason) {
      warnBox?.remove();
      warnBox = el('div', 'eg-warn');
      const card = el('div');
      card.append(el('p', 'eg-kicker', 'ADMIN'), el('h3', '', 'A warning.'), el('p', '', reason || 'Watch the room.'));
      card.append(btn('I understand', () => { warnBox.remove(); warnBox = null; }));
      warnBox.append(card);
      root.append(warnBox);
    }

    function paintLists() {
      if (!navScroll || disposed || banned) return;
      const navAt = navScroll.scrollTop;
      const peopleAt = peopleBox.scrollTop;
      navScroll.replaceChildren();
      navScroll.append(el('div', 'eg-label', 'SERVER'));
      const general = btn('', () => { view = 'server'; target = ''; unreadServer = 0; render(); });
      general.className = 'eg-chan' + (view === 'server' ? ' on' : '');
      general.append(el('span', 'eg-hash', '#'), el('span', '', 'general'));
      if (unreadServer && view !== 'server') general.append(el('i', 'eg-badge', String(Math.min(unreadServer, 99))));
      navScroll.append(general);
      navScroll.append(el('div', 'eg-label', 'MESSAGES'));
      const saved = dmPeople();
      for (const p of saved) {
        const row = btn('', () => { view = 'dm'; target = p.id; unreadDm.set(p.id, 0); render(); });
        row.className = 'eg-dm' + (view === 'dm' && target === p.id ? ' on' : '');
        const dot = el('i', 'eg-dot' + (isLive(p) ? ' on' : ''));
        row.append(face(p.name, p.id), el('span', '', p.name), dot);
        const n = unreadDm.get(p.id) || 0;
        if (n && !(view === 'dm' && target === p.id)) row.append(el('i', 'eg-badge', String(Math.min(n, 99))));
        navScroll.append(row);
      }
      if (!saved.length) navScroll.append(el('p', 'eg-muted', 'Saved chats, and people who just left, show up here.'));
      if (admin) {
        navScroll.append(el('div', 'eg-label', 'ADMIN'));
        const archiveBtn = btn('Moderation archive', () => { view = 'audit'; render(); });
        archiveBtn.className = 'eg-chan';
        const lockBtn = btn(room.locked ? 'Unlock # general' : 'Lock # general', async () => {
          try { room.locked = !room.locked; await publishControl(); }
          catch (e) { room.locked = !room.locked; say(e.message); }
        });
        lockBtn.className = 'eg-chan';
        const leaveBtn = btn('Lock admin', () => {
          admin = null;
          archive.clear();
          client.unsubscribe(ns + 'audit/+');
          adminBtn.textContent = 'Admin access';
          view = 'server';
          render();
        });
        leaveBtn.className = 'eg-chan';
        navScroll.append(archiveBtn, lockBtn, leaveBtn);
      }
      titleEl.textContent = view === 'server' ? '# general' : view === 'dm' ? nameOf(target) : view === 'audit' ? 'Moderation archive' : 'Announcement';
      subEl.textContent = view === 'server'
        ? (room.locked ? 'Locked' : room.slowmode ? 'Slowmode ' + room.slowmode + 's' : 'The only room')
        : view === 'dm' ? (isLive(people.get(target)) ? 'Here now' : 'Away') : view === 'audit' ? 'Admin only' : 'Pinned for everyone';
      const here = others().filter(isLive);
      peopleBox.replaceChildren(el('div', 'eg-label', 'HERE — ' + (here.length + 1)));
      const me = el('div', 'eg-person');
      me.append(face(identity.name, identity.id), el('div', '', ''));
      me.lastChild.append(el('b', '', identity.name + ' · you'), el('small', '', 'Here'));
      me.append(el('i', 'eg-dot on'));
      peopleBox.append(me);
      for (const p of here) {
        const row = el('div', 'eg-person eg-live');
        row.tabIndex = 0;
        row.title = 'Message ' + p.name;
        row.onclick = (e) => { if (e.target.closest('button')) return; view = 'dm'; target = p.id; unreadDm.set(p.id, 0); render(); };
        row.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); row.click(); } };
        row.append(face(p.name, p.id), el('div', '', ''));
        row.lastChild.append(el('b', '', p.name), el('small', '', 'Active'));
        if (admin && p.id !== identity.id) {
          const mods = el('div', 'eg-mods');
          mods.append(btn('Warn', () => moderate('warn', p, 'Read the room.')));
          mods.append(btn('Kick', () => moderate('kick', p, '')));
          mods.append(btn('Ban', () => moderate('ban', p, 'Broke the room rules.')));
          row.append(mods);
        } else row.append(el('i', 'eg-dot on'));
        peopleBox.append(row);
      }
      navScroll.scrollTop = navAt;
      peopleBox.scrollTop = peopleAt;
      const lockedOut = view === 'server' && room.locked && !admin;
      const wait = view === 'server' && !admin && room.slowmode && Date.now() - lastSent < room.slowmode * 1000;
      input.disabled = view === 'audit' || lockedOut;
      if (!submit.dataset.busy) submit.disabled = input.disabled;
      input.placeholder = view === 'audit' ? 'Archive is read only' : lockedOut ? '# general is locked' : view === 'announce' ? 'Announcement…' : view === 'dm' ? 'Message ' + nameOf(target) : 'Message # general';
      if (wait) input.placeholder = 'Slowmode · wait ' + Math.ceil((room.slowmode * 1000 - (Date.now() - lastSent)) / 1000) + 's';
      form.hidden = view === 'audit';
      paintSlash();
    }
    function paintThread() {
      if (!log || disposed || banned) return;
      const near = log.scrollHeight - log.scrollTop - log.clientHeight < 90;
      const top = log.scrollTop;
      pinEl.replaceChildren();
      if (announcement?.text && view !== 'audit') pinEl.append(el('div', 'eg-pin', announcement.text));
      log.replaceChildren();
      const list = (view === 'audit' ? [...archive.values()] : [...messages.values()].filter((m) => !deleted.has(m.id) && (view === 'server' ? m.kind === 'server' : view === 'dm' && m.kind === 'dm' && (m.from === target || m.to === target)))).sort((a, b) => a.at - b.at).slice(-200);
      let prev = null;
      const seen = paintThread.seen || (paintThread.seen = new Set());
      if (!list.length) log.append(el('p', 'eg-muted', view === 'server' ? 'Nothing here yet. Say the first thing.' : view === 'dm' ? 'No messages with them yet.' : 'No moderation copies.'));
      for (const m of list) {
        const compact = prev && prev.from === m.from && m.at - prev.at < 300000 && prev.name === m.name;
        const mine = m.from === identity.id;
        const fresh = paintThread.ready && !seen.has(m.id);
        const row = el('article', 'eg-msg' + (compact ? ' compact' : '') + (mine ? ' mine' : '') + (fresh ? ' eg-in' : ''));
        const stamp = new Date(m.at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
        if (compact) row.append(el('time', 'eg-stamp', stamp));
        row.append(compact ? el('i', 'eg-ph', '') : face(m.name, m.from));
        const body = el('div', 'eg-body');
        if (!compact) {
          const head = el('header');
          const name = el('b', '', m.name);
          name.style.color = 'hsl(' + hue(m.from) + ' 58% 74%)';
          head.append(name);
          if (m.kind === 'dm') head.append(el('span', 'eg-kind', 'DM'));
          head.append(el('time', '', stamp));
          body.append(head);
        }
        body.append(el('p', '', m.text));
        if (view !== 'audit' && mine) {
          const actions = el('div', 'eg-row');
          actions.append(btn('Delete', async () => {
            try { send('delete/' + m.id, await packet({ from: identity.id, id: m.id, kind: 'delete' })); deleted.add(m.id); render(); }
            catch (e) { say(e.message); }
          }));
          row.append(actions);
        }
        row.append(body);
        log.append(row);
        seen.add(m.id);
        prev = m;
      }
      paintThread.ready = true;
      log.scrollTop = near ? log.scrollHeight : top;
    }
    function render() {
      paintLists();
      paintThread();
    }

    function paintSlash() {
      const raw = input.value || '';
      slash.replaceChildren();
      if (!admin || !raw.startsWith('/')) { slash.hidden = true; return; }
      const head = raw.slice(1).split(/\s/)[0].toLowerCase();
      const hits = COMMANDS.filter((c) => !head || c[0].startsWith(head));
      if (!hits.length) { slash.hidden = true; return; }
      slash.hidden = false;
      for (const [name, args, help] of hits) {
        const b = btn('', () => { input.value = '/' + name + (args ? ' ' : ''); input.focus(); paintSlash(); });
        b.append(el('b', '', '/' + name + (args ? ' ' + args : '')), el('small', '', help));
        slash.append(b);
      }
    }

    async function publishControl() {
      room.at = Date.now();
      await adminSend('control', { kind: 'control', at: room.at, locked: !!room.locked, slowmode: room.slowmode | 0, bans: room.bans.slice(0, 200) }, true);
      render();
    }
    async function moderate(kind, user, reason) {
      if (!admin) return;
      if (kind === 'ban') {
        if (!room.bans.some((x) => x.id === user.id)) room.bans.push({ id: user.id, name: user.name, reason });
        await publishControl();
        await adminSend('mod/' + crypto.randomUUID(), { kind: 'ban', target: user.id, reason, at: Date.now() }, false);
        say('Banned ' + user.name);
        return;
      }
      if (kind === 'unban') {
        room.bans = room.bans.filter((x) => x.id !== user.id);
        await publishControl();
        say('Unbanned ' + user.name);
        return;
      }
      await adminSend('mod/' + crypto.randomUUID(), { kind, target: user.id, reason, at: Date.now() }, false);
      say(kind[0].toUpperCase() + kind.slice(1) + ' ' + user.name);
    }
    async function runSlash(text) {
      const body = text.trim().slice(1);
      const name = body.split(/\s/)[0].toLowerCase();
      const args = body.slice(name.length).trim();
      if (!COMMANDS.some((c) => c[0] === name)) throw Error('Unknown command. Type / to see them.');
      if (name === 'announce') {
        if (!args) throw Error('Usage: /announce <text>');
        await adminSend('announce', { text: args, at: Date.now() }, true);
        return 'Announcement posted';
      }
      if (name === 'unannounce') { await adminSend('announce', { text: '', at: Date.now() }, true); return 'Announcement cleared'; }
      if (name === 'slowmode') {
        const v = args.toLowerCase();
        const secs = v === 'off' || v === '0' ? 0 : Math.round(Number(v.replace(/s$/, '')));
        if (!v || !Number.isFinite(secs) || secs < 0 || secs > 3600) throw Error('Usage: /slowmode <seconds | off>');
        room.slowmode = secs;
        await publishControl();
        return secs ? 'Slowmode ' + secs + 's' : 'Slowmode off';
      }
      if (name === 'lock' || name === 'unlock') { room.locked = name === 'lock'; await publishControl(); return room.locked ? '# general locked' : '# general unlocked'; }
      if (name === 'clear') {
        const n = args ? Math.round(Number(args)) : 10;
        if (!Number.isFinite(n) || n < 1) throw Error('Usage: /clear [count]');
        const ids = [...messages.values()].filter((m) => m.kind === 'server' && !deleted.has(m.id)).sort((a, c) => c.at - a.at).slice(0, Math.min(n, 100)).map((m) => m.id);
        if (!ids.length) return 'Nothing to clear';
        await adminSend('mod/' + crypto.randomUUID(), { kind: 'purge', ids, at: Date.now() }, false);
        ids.forEach((id) => deleted.add(id));
        return 'Hid ' + ids.length + ' messages';
      }
      const found = resolveUser(args);
      if (found.error) throw Error(found.error);
      if (name === 'warn' && !found.rest) throw Error('Usage: /warn <name> <reason>');
      await moderate(name, found.user, found.rest || (name === 'ban' ? 'Broke the room rules' : ''));
      return name + ' · ' + found.user.name;
    }

    async function post(text) {
      if (!text.trim() || text.length > 2000) return;
      if (amBanned()) { showBan(); return; }
      if (text.startsWith('/') && admin && view !== 'announce') { say(await runSlash(text)); return; }
      if (view === 'announce') {
        await adminSend('announce', { text, at: Date.now() }, true);
        return;
      }
      if (view === 'server' && room.locked && !admin) throw Error('# general is locked');
      if (view === 'server' && !admin && room.slowmode && Date.now() - lastSent < room.slowmode * 1000) throw Error('Slowmode is on');
      const m = { id: crypto.randomUUID(), from: identity.id, name: identity.name, kind: view === 'dm' ? 'dm' : 'server', to: view === 'dm' ? target : null, text, at: Date.now() };
      const signed = await packet(m);
      let audit = null;
      if (keys.adminEnabled) {
        try { audit = await seal(m, { admin: keys.box }); }
        catch (e) { say('Moderation key invalid; message not sent.'); throw e; }
      }
      if (view === 'dm') {
        const peer = people.get(target);
        if (!peer?.box) throw Error('No key for them yet. They have to open chat once.');
        const sealed = await seal(signed, { [identity.id]: pub(identity.box), [target]: peer.box, ...(keys.adminEnabled ? { admin: keys.box } : {}) });
        send('inbox/' + target + '/' + m.id, sealed);
        send('inbox/' + identity.id + '/' + m.id, sealed);
      } else send('history/' + m.id, signed);
      if (audit) send('audit/' + m.id, audit);
      if (view === 'server') lastSent = Date.now();
      messages.set(m.id, m);
      render();
    }

    function layout() {
      root.replaceChildren();
      const roomEl = el('div', 'eg-room');
      const servers = el('aside', 'eg-servers');
      const mark = btn('', () => { view = 'server'; unreadServer = 0; render(); });
      mark.className = 'eg-mark on';
      mark.textContent = 'eg';
      mark.title = 'endgame';
      servers.append(mark);
      const nav = el('nav', 'eg-nav');
      nav.append(el('header', '', 'endgame'));
      navScroll = el('div', 'eg-scroll');
      const foot = el('footer');
      const me = el('div', 'eg-person');
      me.append(face(identity.name, identity.id), el('div'));
      me.lastChild.append(el('b', '', identity.name), el('small', '', admin ? 'Admin' : 'You'));
      foot.append(me);
      const adminBtn = btn(admin ? 'Admin unlocked' : 'Admin access', async () => {
        if (admin) return;
        if (!keys.adminEnabled) { say('Chat admin is not configured.'); return; }
        const code = prompt('Chat admin password');
        if (!code) return;
        try {
          const r = await fetch('/endgame/api/mqtt-admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
          const body = await r.json().catch(() => null);
          if (!r.ok) throw Error(body?.error || 'Admin verification failed');
          admin = body;
          adminBtn.textContent = 'Admin unlocked';
          client.subscribe(ns + 'audit/+');
          say('Admin unlocked');
          render();
        } catch (e) { say(e.message); }
      });
      foot.append(adminBtn, status);
      nav.append(navScroll, foot);
      const thread = el('section', 'eg-thread');
      const head = el('header');
      const titles = el('div');
      titleEl = el('strong', '', '# general');
      subEl = el('span', '', '');
      titles.append(titleEl, subEl);
      membersBtn = btn('People', () => peopleCol.classList.toggle('show'));
      membersBtn.className = 'eg-iconbtn';
      const menu = tool('Channels', 'M4 6h16M4 12h16M4 18h16', () => nav.classList.toggle('show'), 'eg-channels');
      head.append(menu, titles, membersBtn);
      nav.addEventListener('click', event => { if (event.target.closest('button')) nav.classList.remove('show'); });
      thread.addEventListener('click', event => {
        if (!menu.contains(event.target)) nav.classList.remove('show');
        if (!membersBtn.contains(event.target)) peopleCol.classList.remove('show');
      });
      const closeNav = tool('Close channels', 'M6 6l12 12M6 18 18 6', () => nav.classList.remove('show'), 'eg-channels');
      nav.firstChild.append(closeNav);
      pinEl = el('div');
      log = el('div', 'eg-log');
      log.setAttribute('role', 'log');
      slash = el('div', 'eg-slash');
      slash.hidden = true;
      const compose = el('div', 'eg-compose');
      form = el('form');
      input = el('textarea');
      input.rows = 1;
      input.maxLength = 2000;
      submit = btn('Send', () => {});
      submit.type = 'submit';
      form.append(input, submit);
      form.onsubmit = async (e) => {
        e.preventDefault();
        const value = input.value.trim();
        if (!value) return;
        submit.dataset.busy = '1';
        try { await post(value); input.value = ''; input.style.height = ''; slash.hidden = true; }
        catch (err) { say(err.message); }
        finally { delete submit.dataset.busy; submit.disabled = input.disabled; input.focus(); }
      };
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); }
      });
      input.addEventListener('input', () => {
        input.style.height = 'auto';
        input.style.height = Math.min(input.scrollHeight, 120) + 'px';
        paintSlash();
      });
      const footline = el('div', 'eg-foot');
      footline.append(status, el('span', '', 'Enter to send'));
      compose.append(form, footline);
      thread.append(head, pinEl, log, slash, compose);
      const peopleCol = el('aside', 'eg-people');
      const peopleHead = el('header', '', 'Here');
      peopleHead.append(tool('Close people', 'M6 6l12 12M6 18 18 6', () => peopleCol.classList.remove('show'), 'eg-close-people'));
      peopleCol.append(peopleHead);
      peopleBox = el('div', 'eg-scroll');
      peopleCol.append(peopleBox);
      roomEl.append(servers, nav, thread, peopleCol);
      root.append(roomEl);
      render();
    }

    async function receive(topic, raw) {
      try {
        if (disposed || raw.length > 40000) return;
        const path = topic.slice(ns.length);
        const x = JSON.parse(raw.toString());
        if (path === 'announce') {
          const a = await readAdmin(x);
          if (a && typeof a.text === 'string' && a.text.length <= 2000 && (!announcement || a.at >= announcement.at)) {
            announcement = a.text ? a : null;
            render();
          }
          return;
        }
        if (path === 'control') {
          const a = await readAdmin(x);
          if (!a || a.kind !== 'control' || typeof a.at !== 'number' || a.at < room.at) return;
          const bans = Array.isArray(a.bans) ? a.bans.filter((item) => item && typeof item.id === 'string' && item.id.length < 80).slice(0, 200) : [];
          room = { locked: !!a.locked, slowmode: Math.max(0, Math.min(3600, a.slowmode | 0)), bans, at: a.at };
          if (amBanned()) { showBan(); return; }
          render();
          return;
        }
        if (path.startsWith('mod/')) {
          const a = await readAdmin(x);
          if (!a) return;
          if (a.kind === 'purge' && Array.isArray(a.ids)) { a.ids.forEach((id) => deleted.add(id)); render(); }
          else if (a.target === identity.id && a.kind === 'kick') {
            client?.end();
            online = false;
            root.replaceChildren();
            const gate = el('div', 'eg-gate');
            gate.append(el('h2', '', 'Removed.'), el('p', '', a.reason || 'An admin disconnected you.'), btn('Back', () => { disposed = false; root.replaceChildren(); join(); }));
            root.append(gate);
            disposed = true;
          } else if (a.target === identity.id && a.kind === 'ban') showBan(a.reason);
          else if (a.target === identity.id && a.kind === 'warn') showWarn(typeof a.reason === 'string' ? a.reason : '');
          return;
        }
        if (path.startsWith('audit/')) {
          if (admin) {
            const m = await unseal(x, 'admin', admin.box);
            if (m && typeof m.text === 'string' && m.text.length <= 2000) { archive.set(m.id, m); render(); }
          }
          return;
        }
        if (path.startsWith('inbox/')) {
          const opened = await unseal(x, identity.id, identity.box);
          if (!opened) return;
          const m = await unpack(opened);
          if (m?.kind === 'dm' && (m.from === identity.id || m.to === identity.id) && typeof m.text === 'string' && m.text.length <= 2000) {
            const fresh = !messages.has(m.id);
            messages.set(m.id, m);
            if (fresh && m.from !== identity.id && !(view === 'dm' && target === m.from)) unreadDm.set(m.from, (unreadDm.get(m.from) || 0) + 1);
            render();
          }
          return;
        }
        const m = await unpack(x);
        if (!m) return;
        if (path.startsWith('people/') && m.kind === 'presence' && path === 'people/' + m.from && typeof m.name === 'string' && m.name.length <= 32 && m.box?.x && m.box?.y) {
          const at = typeof m.at === 'number' ? m.at : 0;
          const fresh = at > Date.now() - 120000 && at < Date.now() + 60000;
          const prev = people.get(m.from);
          people.set(m.from, { id: m.from, name: m.name, box: m.box, at, seen: fresh ? Date.now() : (prev?.seen || 0) });
          paintLists();
        } else if (path.startsWith('history/') && m.kind === 'server' && path === 'history/' + m.id && typeof m.text === 'string' && m.text.length <= 2000) {
          const fresh = !messages.has(m.id);
          messages.set(m.id, m);
          if (fresh && m.from !== identity.id && view !== 'server') unreadServer++;
          render();
        } else if (path.startsWith('delete/') && m.kind === 'delete') {
          const old = messages.get(m.id) || archive.get(m.id);
          if (old?.from === m.from) { deleted.add(m.id); render(); }
        }
      } catch { /* ignore malformed relay payloads */ }
    }

    async function start(name) {
      try {
        say('Connecting…');
        const r = await fetch('/endgame/api/mqtt-admin', { cache: 'no-store', headers: { Accept: 'application/json' } });
        const body = await r.json().catch(() => null);
        if (!r.ok) throw Error(body?.error || 'Chat key endpoint returned HTTP ' + r.status);
        if (body?.adminEnabled !== false && (!body?.box?.x || !body?.box?.y || !body?.sign?.x || !body?.sign?.y)) throw Error('Chat key endpoint returned invalid data.');
        keys = { ...body, adminEnabled: body.adminEnabled !== false };
        identity = read('mqtt-identity', null);
        if (!identity?.sign || !identity?.box) {
          identity = { sign: await gen(sigalg), box: await gen(alg) };
          identity.id = await idOf(pub(identity.sign));
        }
        identity.name = name.slice(0, 32);
        save('mqtt-identity', identity);
        if (disposed) return;
        layout();
        client = egMqtt('wss://broker.emqx.io:8084/mqtt');
        client.on('connect', async () => {
          if (disposed) return;
          online = true;
          say(keys.adminEnabled ? 'Connected' : 'Connected · admin off');
          client.subscribe([ns + 'history/+', ns + 'people/+', ns + 'delete/+', ns + 'announce', ns + 'control', ns + 'mod/+', ns + 'inbox/' + identity.id + '/+']);
          if (admin) client.subscribe(ns + 'audit/+');
          const pulse = async () => {
            if (disposed || !online) return;
            try { send('people/' + identity.id, await packet({ kind: 'presence', from: identity.id, name: identity.name, box: pub(identity.box), at: Date.now() })); }
            catch (e) { say(e.message); }
          };
          await pulse();
          clearInterval(beat);
          beat = setInterval(pulse, 15000);
          clearInterval(sweep);
          sweep = setInterval(() => { if (!disposed) paintLists(); }, 10000);
        });
        client.on('message', receive);
        client.on('offline', () => { online = false; if (!banned) say('Reconnecting…'); });
        client.on('error', () => say('Relay unavailable. Retrying…'));
      } catch (e) { say(e.message || 'Chat unavailable'); }
    }

    function join() {
      const savedName = (read('mqtt-identity', {})?.name || '').trim();
      if (savedName) {
        save('chat-joined', true);
        const gate = el('div', 'eg-gate');
        async function reconnect() {
          retry.hidden = true;
          await start(savedName);
          retry.hidden = false;
        }
        const retry = btn('Try again', reconnect);
        retry.className = 'eg-primary';
        gate.append(el('h2', '', 'Chat'), status, retry);
        root.append(gate);
        reconnect();
        return;
      }
      const name = el('input');
      const agree = el('input');
      name.placeholder = 'Display name';
      name.setAttribute('aria-label', 'Display name');
      name.maxLength = 32;
      name.value = savedName;
      agree.type = 'checkbox';
      const label = el('label');
      label.append(agree, document.createTextNode(' I understand and agree.'));
      const gate = el('div', 'eg-gate');
      gate.append(el('h2', '', 'Join chat'), el('p', '', notice), name, label, status);
      const go = btn('Join #general', async () => {
        if (!agree.checked || !name.value.trim()) { say('Choose a name and accept the notice.'); return; }
        save('chat-joined', true);
        go.disabled = true;
        await start(name.value.trim());
        go.disabled = false;
      });
      go.className = 'eg-primary';
      gate.append(go);
      root.append(gate);
    }
    join();
    return () => { disposed = true; clearInterval(beat); clearInterval(sweep); admin = null; client?.end(); };
  }

  function notes(b) {
    const title = el('h2', '', 'Notes');
    const header = el('header', 'eg-notes-head');
    const count = el('span', 'eg-muted');
    const status = el('span', 'eg-muted');
    const text = el('textarea');
    text.value = read('notes', '');
    text.placeholder = 'Start writing…';
    text.setAttribute('aria-label', 'Notes');
    const updateCount = () => {
      const words = text.value.match(/\S+/g)?.length || 0;
      count.textContent = words.toLocaleString() + (words === 1 ? ' word' : ' words');
    };
    status.setAttribute('role', 'status');
    status.textContent = 'Local to this browser';
    text.oninput = () => {
      status.textContent = save('notes', text.value) ? 'Saved on this browser' : 'Couldn’t save changes';
      updateCount();
    };
    updateCount();
    header.append(title, count);
    const page = el('div', 'eg-page');
    page.append(header, text, status);
    b.append(page);
  }

  const themes = ['eclipse', 'forest', 'midnight', 'sand'];
  const savedTheme = read('theme', 'eclipse');
  desktop.dataset.theme = themes.includes(savedTheme) ? savedTheme : 'eclipse';
  function settings(b) {
    const page = el('div', 'eg-page');
    const options = el('div', 'eg-themes');
    const status = el('p', 'eg-muted', 'Your choice is saved on this browser.');
    status.setAttribute('role', 'status');
    for (const key of themes) {
      const option = btn('', () => {
        desktop.dataset.theme = key;
        syncTheme();
        for (const item of options.children) item.setAttribute('aria-pressed', String(option === item));
        status.textContent = save('theme', key) ? 'Saved on this browser.' : 'Applied for this session only.';
      });
      option.dataset.theme = key;
      option.setAttribute('aria-pressed', String(desktop.dataset.theme === key));
      option.append(el('i'), el('b', '', key), icon('M5 12l5 5L20 7'));
      options.append(option);
    }
    const keys = el('div', 'eg-key-list');
    for (const [key, action] of [['`', 'Switch between Endgame and calculator'], ['K', 'Switch apps'], ['Esc', 'Dismiss the app switcher']]) {
      const row = el('div');
      row.append(action, el('kbd', '', key));
      keys.append(row);
    }
    page.append(el('h2', '', 'Settings'), el('h3', '', 'Appearance'), options, status, el('h3', '', 'Keyboard shortcuts'), keys);
    b.append(page);
  }

  let leaveGn = null;
  function games(b) {
    const lib = el('div', 'eg-games');
    const head = el('div', 'eg-games-head');
    head.append(el('h2', '', 'Games'));
    const grid = el('div', 'eg-launchers');
    const card = btn('', openGn);
    card.className = 'eg-launcher';
    card.append(appIcon('Games'), el('b', '', 'gn-math'), el('span', '', 'Open library'), icon(paths.arrow));
    grid.append(card);
    lib.append(head, grid);
    const stage = el('div', 'eg-gn-stage');
    stage.hidden = true;
    const view = el('iframe');
    view.className = 'eg-gn';
    view.title = 'gn-math';
    view.setAttribute('allow', 'fullscreen; autoplay');
    stage.append(view);
    b.append(lib, stage);
    leaveGn = () => { stage.hidden = true; lib.hidden = false; };
    function openGn() {
      lib.hidden = true;
      stage.hidden = false;
      if (!view.getAttribute('src')) view.src = assetRoot + 'gn-math.html?v=5';
    }
  }

  // Each app uses the same family of nested outlines with its own rotation and scale.
  function appIcon(name) {
    const glyph = el('div', 'eg-glyph');
    const styles = {
      Chat: [50, 0, 1, .96],
      Notes: [14, -1.8, .94, .74],
      Games: [25, 1.6, .76, .85],
      Intelligence: [50, -4.5, .62, 1]
    };
    const [corner, rotation, ratio, size] = styles[name];
    const rings = el('div', 'eg-rings');
    rings.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 25; i++) {
      const ring = el('i');
      const scale = .4 + i * (size - .4) / 24;
      ring.style.borderRadius = corner + '%';
      ring.style.transform = 'rotate(' + (rotation * i) + 'deg) scale(' + scale + ', ' + (scale * ratio) + ')';
      rings.append(ring);
    }
    glyph.append(rings, icon(paths[name]));
    return glyph;
  }

  const apps = [
    ['Chat', () => open('Chat', chat), 'Group chat & DMs'],
    ['Notes', () => open('Notes', notes), 'Local scratchpad'],
    ['Games', () => {
      if (active === 'Games' && stageBody.querySelector('.eg-gn-stage:not([hidden])') && leaveGn) {
        leaveGn();
        return;
      }
      open('Games', games);
    }, 'Game library'],
    ['Intelligence', () => open('Intelligence'), 'AI workspace'],
    ['Settings', () => open('Settings', settings), 'Appearance & shortcuts']
  ];
  const hideDock = tool('Hide dock', paths.hide, () => {
    desktop.classList.add('eg-dock-away');
    showDock.focus();
  }, 'eg-dock-hide');
  const showDock = tool('Show dock', paths.show, () => {
    desktop.classList.remove('eg-dock-away');
    hideDock.focus();
  }, 'eg-dock-show');
  desktop.append(showDock);
  dock.append(hideDock, tool('Home', paths.Home, () => open(null), 'eg-to-home'));
  for (const [name, action, blurb] of apps) {
    if (name !== 'Settings') {
      const tile = btn('', action);
      tile.dataset.app = name;
      const label = el('div');
      label.append(el('b', '', name), el('span', '', blurb));
      tile.append(appIcon(name), label, icon(paths.arrow));
      tiles.append(tile);
    }
    const button = tool(name, paths[name], action);
    button.dataset.app = name;
    button.append(el('span', '', name));
    dock.append(button);
  }
  dock.append(tool('Switch apps (K)', paths.Apps, switchApps, 'eg-key'),
    tool('Back to calculator', paths.Calculator, calculator));

  // The switcher can move into a fullscreen app, so keep its styles self-contained.
  const host = el('div');
  const shadow = host.attachShadow({ mode: 'open' });
  const style = el('style');
  style.textContent = `
    :host { all: initial }
    * { box-sizing: border-box }
    .root {
      position: fixed; inset: 0; display: grid; place-items: center;
      font: 500 14px/1.4 Jakarta, system-ui, sans-serif; color: #faf8ff;
    }
    .scrim { position: absolute; inset: 0; background: #080712ab; backdrop-filter: blur(16px) }
    .deck {
      position: relative; width: min(450px, 92vw); max-height: 92dvh; overflow: auto;
      padding: 14px; background: #161420f5; border: 1px solid #fff2; border-radius: 24px;
      box-shadow: 0 24px 80px #0008;
    }
    header, button { display: flex; align-items: center; gap: 14px; }
    header { justify-content: space-between; padding: 4px 8px 14px 12px; font-size: 18px; font-weight: 700 }
    svg { width: 22px; height: 22px; flex: none }
    button {
      background: none; color: inherit; width: 100%; border: 1px solid transparent; border-radius: 14px;
      padding: 11px 14px; cursor: pointer; font: inherit; text-align: left;
    }
    header button { width: auto; padding: 6px; color: #dcd6f2 }
    button:hover { background: #ffffff0f }
    button.on { background: var(--highlight); color: #151121; font-weight: 700 }
    button span { margin-left: auto; font-weight: 500; font-size: 12px; opacity: .8 }
    footer { text-align: center; font-size: 12px; color: #c7c1d8; padding: 16px 6px 2px; word-spacing: 4px }
    @media (max-width: 390px) { button span { display: none } }
  `;
  const root = el('div', 'root');
  const scrim = el('div', 'scrim');
  const deck = el('div', 'deck');
  deck.setAttribute('role', 'dialog');
  deck.setAttribute('aria-label', 'Switch apps');
  deck.setAttribute('aria-modal', 'true');
  const mast = el('header', '', 'Switch apps');
  mast.append(tool('Close', 'M6 6l12 12M6 18 18 6', hideOverlay));
  const list = el('div');
  deck.append(mast, list, el('footer', '', '↑ ↓  Move　 ↵  Open　 Esc  Close'));
  root.append(scrim, deck);
  shadow.append(style, root);
  let overlayOn = false;
  let overlayIndex = 0;
  let previousFocus;
  const choices = [
    ['Calculator', calculator, 'Back to the graph'],
    ...apps
  ];
  choices.forEach(([name, , blurb], i) => {
    const item = btn('', () => { overlayIndex = i; chooseOverlay(); });
    item.append(icon(paths[name]), name, el('span', '', blurb));
    list.append(item);
  });
  function showHost() {
    const s = host.style;
    s.setProperty('all', 'initial', 'important');
    s.setProperty('position', 'fixed', 'important');
    s.setProperty('top', '0', 'important');
    s.setProperty('left', '0', 'important');
    s.setProperty('width', '100%', 'important');
    s.setProperty('height', '100%', 'important');
    s.setProperty('z-index', '2147483647', 'important');
    s.setProperty('display', 'block', 'important');
    s.setProperty('pointer-events', 'auto', 'important');
  }
  function hideHost() {
    host.style.setProperty('display', 'none', 'important');
    host.style.setProperty('pointer-events', 'none', 'important');
  }
  function placeTarget() {
    let target = { parent: desktop };
    function walk(doc) {
      let node;
      try { node = doc.fullscreenElement; } catch (e) { return; }
      if (!node) {
        try { doc.querySelectorAll('iframe').forEach((frame) => { if (frame.contentDocument) walk(frame.contentDocument); }); } catch (e) {}
        return;
      }
      if (node.tagName === 'IFRAME' && node.contentDocument) {
        target = { parent: node.contentDocument.body || node.contentDocument.documentElement };
        walk(node.contentDocument);
        return;
      }
      if (node !== doc.documentElement && node.tagName !== 'BODY' && node.tagName !== 'DIV') {
        try { doc.exitFullscreen(); doc.documentElement.requestFullscreen(); } catch (e) {}
        target = { parent: doc.body || doc.documentElement };
        return;
      }
      target = { parent: node === doc.documentElement || node === doc.body ? (doc.body || node) : node };
    }
    walk(document);
    return target.parent || desktop;
  }
  function placeOverlay() {
    const parent = placeTarget();
    if (!parent) return;
    const doc = parent.ownerDocument || document;
    if (host.ownerDocument !== doc) doc.adoptNode(host);
    if (host.parentNode !== parent) parent.appendChild(host);
    showHost();
  }
  function leaveFullscreen() {
    function walk(doc) {
      try {
        if (doc.fullscreenElement) doc.exitFullscreen().catch(() => {});
        doc.querySelectorAll('iframe').forEach((frame) => { if (frame.contentDocument) walk(frame.contentDocument); });
      } catch (e) {}
    }
    walk(document);
  }
  function paintOverlay() {
    for (const [i, button] of [...list.children].entries()) {
      button.classList.toggle('on', i === overlayIndex);
      button.tabIndex = i === overlayIndex ? 0 : -1;
    }
    list.children[overlayIndex].focus({preventScroll: true});
    list.children[overlayIndex].scrollIntoView({block: 'nearest'});
  }
  function showOverlay() {
    const at = choices.findIndex(([name]) => name === (active || 'Games'));
    overlayIndex = at < 0 ? 0 : at;
    overlayOn = true;
    window.__axiomOverlayOpen = true;
    previousFocus = document.activeElement;
    root.style.setProperty('--highlight', getComputedStyle(desktop).getPropertyValue('--accent'));
    placeOverlay();
    paintOverlay();
    setTimeout(() => { if (overlayOn) placeOverlay(); }, 60);
    setTimeout(() => { if (overlayOn) placeOverlay(); }, 280);
  }
  function hideOverlay() {
    overlayOn = false;
    window.__axiomOverlayOpen = false;
    hideHost();
    previousFocus?.focus();
  }
  function chooseOverlay() {
    const [name, run] = choices[overlayIndex];
    hideOverlay();
    if (name === active) return;
    leaveFullscreen();
    run();
  }
  scrim.onclick = hideOverlay;
  window.__axiomOverlayKey = (key, shift) => {
    if (!ws.classList.contains('eg-on') && !overlayOn) return;
    if (key === 'K' || key === 'k') { overlayOn ? hideOverlay() : showOverlay(); return; }
    if (!overlayOn) return;
    if (key === 'Escape') { hideOverlay(); return; }
    if (key === 'Enter' || key === ' ') { chooseOverlay(); return; }
    if (['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'Tab'].includes(key)) {
      const dir = key === 'ArrowLeft' || key === 'ArrowUp' || (key === 'Tab' && shift) ? -1 : 1;
      overlayIndex = (overlayIndex + choices.length + dir) % choices.length;
      paintOverlay();
    }
  };
  hideHost();
})();
