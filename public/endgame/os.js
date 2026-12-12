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

  const desktop = el('section');
  desktop.id = 'eg-desktop';
  desktop.hidden = true;
  desktop.setAttribute('aria-label', 'Endgame desktop');
  ws.append(desktop);

  const top = el('div', 'eg-top');
  const brand = el('strong', '', 'endgame.');
  const clock = el('span');
  top.append(brand, clock);
  desktop.append(top);
  const tick = () => {
    clock.textContent = new Date().toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' });
  };
  tick();
  setInterval(tick, 15000);

  const hero = el('div', 'eg-hero');
  const heroTitle = el('h1');
  for (const [i, ch] of [...'endgame.'].entries()) {
    const letter = el('span', 'eg-ch', ch);
    letter.style.setProperty('--i', i);
    heroTitle.append(letter);
  }
  hero.append(el('p', 'eg-kicker', 'PERSONAL OPERATING ENVIRONMENT'), heroTitle, el('p', 'eg-sub', 'ONE DESK  ·  ONE ROOM'));
  desktop.append(hero);
  const tiles = el('div', 'eg-tiles');
  desktop.append(tiles);

  const assetRoot = (document.currentScript?.src || '').includes('endgame-preview') ? '/endgame-preview/' : '/endgame/';
  const dock = el('nav', 'eg-dock');
  dock.setAttribute('aria-label', 'Applications');
  desktop.append(dock);

  const stage = el('section', 'eg-stage');
  stage.hidden = true;
  const stageBody = el('div', 'eg-content');
  stage.append(stageBody);
  desktop.append(stage);
  stage.append(frame);

  let booted = false;
  function showDesktop() {
    ws.classList.add('eg-desktop-ready');
    desktop.hidden = false;
    ws.classList.remove('eg-ai-open');
    if (!booted) {
      booted = true;
      const boot = el('div', 'eg-boot');
      const lock = el('div');
      lock.append(el('strong', '', 'endgame.'), el('span', '', 'OPENING THE DESK'));
      boot.append(lock);
      desktop.append(boot);
      setTimeout(() => boot.remove(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1200);
    }
  }
  ws.addEventListener('endgame-open', showDesktop);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, reduced.matches ? 0 : ms));
  let active = null;
  let busy = false;
  const built = new Set();
  function syncDock() {
    for (const b of dock.querySelectorAll('button')) b.classList.toggle('on', b.dataset.app === active);
  }
  function reveal(name, build) {
    const ai = name === 'Intelligence';
    stage.classList.toggle('eg-ai', ai);
    frame.removeAttribute('hidden');
    frame.style.display = ai ? 'block' : 'none';
    if (ai) {
      const src = assetRoot + 'intelligence.html?v=2';
      if (frame.getAttribute('src') !== src) frame.src = src;
      return;
    }
    if (!built.has(name)) {
      const node = el('div', 'eg-mount eg-win-' + name.toLowerCase());
      node.dataset.app = name;
      stageBody.append(node);
      built.add(name);
      try { build(node); } catch (e) { node.append(el('p', '', 'Application unavailable: ' + e.message)); }
    }
    for (const child of stageBody.children) {
      const on = child.dataset.app === name;
      child.hidden = !on;
      if (on) {
        child.classList.remove('eg-enter');
        void child.offsetWidth;
        child.classList.add('eg-enter');
      }
    }
  }
  async function shut() {
    stage.classList.remove('eg-in');
    desktop.classList.remove('eg-app-open');
    await wait(620);
    stage.hidden = true;
  }
  async function open(name, build) {
    if (busy) return;
    if (active === name) {
      busy = true;
      active = null;
      syncDock();
      await shut();
      busy = false;
      return;
    }
    busy = true;
    const was = active;
    active = name;
    syncDock();
    if (!was) {
      stage.hidden = false;
      desktop.classList.add('eg-app-open');
      reveal(name, build);
      requestAnimationFrame(() => stage.classList.add('eg-in'));
    } else {
      stage.classList.add('eg-swap');
      await wait(240);
      reveal(name, build);
      stage.classList.remove('eg-swap');
    }
    busy = false;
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
      head.append(titles, membersBtn);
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
      peopleCol.append(el('header', '', 'Here'));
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
      if (savedName) { save('chat-joined', true); start(savedName); return; }
      const name = el('input');
      const agree = el('input');
      name.placeholder = 'Display name';
      name.maxLength = 32;
      name.value = savedName;
      agree.type = 'checkbox';
      const label = el('label');
      label.append(agree, document.createTextNode(' I understand and agree.'));
      const gate = el('div', 'eg-gate');
      gate.append(el('p', 'eg-kicker', 'ENDGAME  ·  ONE SERVER'), el('h2', '', 'Come in.'), el('p', '', notice), name, label, status);
      const go = btn('Join # general', () => {
        if (!agree.checked || !name.value.trim()) { say('Choose a name and accept the notice.'); return; }
        save('chat-joined', true);
        start(name.value.trim());
      });
      go.className = 'eg-primary';
      gate.append(go);
      root.append(gate);
    }
    join();
    return () => { disposed = true; clearInterval(beat); clearInterval(sweep); admin = null; client?.end(); };
  }

  function notes(b) {
    const t = el('textarea');
    t.value = read('notes', '');
    t.placeholder = 'Write. It stays on this browser.';
    t.oninput = () => save('notes', t.value);
    b.append(el('p', 'eg-kicker', 'DESK NOTES'), el('h2', '', 'A quiet page.'), t);
  }

  const themes = {
    forest: 'radial-gradient(900px 520px at 78% 18%,rgba(214,238,138,.16),transparent 60%),linear-gradient(160deg,#1c2822,#121a16 48%,#0c1210)',
    midnight: 'radial-gradient(800px 480px at 70% 20%,rgba(120,150,210,.22),transparent 60%),linear-gradient(160deg,#1a2233,#0e1218 55%,#090c12)',
    sand: 'radial-gradient(800px 480px at 72% 16%,rgba(240,194,122,.2),transparent 58%),linear-gradient(160deg,#3a2e24,#1a140f 60%,#100d0a)'
  };
  function applyTheme() {
    const name = themes[read('theme', 'forest')] ? read('theme', 'forest') : 'forest';
    desktop.dataset.theme = name;
    desktop.style.background = themes[name];
  }
  applyTheme();
  function settings(b) {
    const select = el('select');
    for (const k of Object.keys(themes)) {
      const o = el('option', '', k);
      o.value = k;
      select.append(o);
    }
    select.value = desktop.dataset.theme;
    select.onchange = () => { if (save('theme', select.value)) applyTheme(); };
    b.append(el('p', 'eg-kicker', 'DESK'), el('h2', '', 'Wallpaper.'), el('p', '', 'The room, the notes, and Intelligence use this same light.'), select, el('p', 'eg-muted', 'Saved on this browser. Intelligence still uses its own access password.'));
  }
  let leaveGn = null;
  function games(b) {
    const lib = el('div', 'eg-games');
    const head = el('div', 'eg-games-head');
    head.append(el('p', 'eg-kicker', 'PLAY'), el('h2', '', 'Games.'));
    const grid = el('div', 'eg-launchers');
    const card = btn('', openGn);
    card.className = 'eg-launcher';
    card.append(el('b', '', 'gn-math'), el('span', '', 'ZONES'));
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

  const apps = [
    ['Chat', 'M21 12a8 8 0 0 1-8 8H7l-4 3V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8z', () => open('Chat', chat), 'The only room'],
    ['Notes', 'M6 3h9l3 3v15H6zM9 13h6M9 17h4', () => open('Notes', notes), 'On this browser'],
    ['Games', 'M8 5v14l11-7z', () => {
      if (active === 'Games' && stageBody.querySelector('.eg-gn-stage:not([hidden])') && leaveGn) {
        leaveGn();
        return;
      }
      open('Games', games);
    }, 'gn-math'],
    ['Intelligence', 'M12 3l1.6 5.2L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.8z', () => open('Intelligence'), 'Private models'],
    ['Settings', 'M4 7h16M4 12h10M4 17h16', () => open('Settings', settings), 'Wallpaper']
  ];
  for (const [name, path, action, blurb] of apps) {
    const tile = btn('', action);
    tile.append(el('b', '', name), el('span', '', blurb));
    if (name !== 'Settings') tiles.append(tile);
    const b = btn('', action);
    b.dataset.app = name;
    b.append(icon(path), el('span', '', name));
    dock.append(b);
  }
  const overlayKey = btn('', () => window.__axiomOverlayKey?.('K'));
  overlayKey.className = 'eg-key';
  overlayKey.title = 'App overlay (K)';
  overlayKey.append(el('b', '', 'K'), el('span', '', 'Apps'));
  dock.append(overlayKey);
  const hideDock = btn('', () => desktop.classList.add('eg-dock-away'));
  hideDock.className = 'eg-dock-hide';
  hideDock.title = 'Hide the dock';
  hideDock.setAttribute('aria-label', 'Hide the dock');
  hideDock.append(icon('M15 6l-6 6 6 6'));
  dock.append(hideDock);
  const showDock = btn('', () => desktop.classList.remove('eg-dock-away'));
  showDock.className = 'eg-dock-show';
  showDock.title = 'Show the dock';
  showDock.setAttribute('aria-label', 'Show the dock');
  showDock.append(icon('M9 6l6 6-6 6'));
  desktop.append(showDock);

  const host = document.createElement('div');
  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = ':host{all:initial}.root{position:fixed;inset:0;color:#f6f3ea;font-family:Georgia,"Iowan Old Style",serif}.scrim{position:absolute;inset:0;background:radial-gradient(900px 520px at 50% 42%,rgba(214,238,138,.18),transparent 62%),rgba(5,8,7,.84)}.bar{position:absolute;left:0;right:0;z-index:2;display:flex;justify-content:space-between;align-items:center;padding:26px 34px;font:11px/1 system-ui,sans-serif;letter-spacing:.24em;color:#c5d0c6}.bar.bottom{bottom:0;justify-content:center;gap:22px}.bar b{color:#d6ee8a;font-weight:650;letter-spacing:.16em}.stage{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:88px 20px}.kicker{margin:0;font:12px/1 system-ui,sans-serif;letter-spacing:.38em;color:#d6ee8a}.stage h2{margin:0;font:normal clamp(46px,6vw,78px)/.92 Georgia,serif;letter-spacing:-.045em}.row{display:flex;flex-wrap:wrap;justify-content:center;align-items:stretch;gap:12px;max-width:1120px}button{width:158px;min-height:188px;box-sizing:border-box;border-radius:22px;border:1px solid rgba(255,255,255,.16);background:rgba(14,20,17,.92);color:#f6f3ea;padding:16px 16px 18px;display:flex;flex-direction:column;justify-content:space-between;text-align:left;cursor:pointer;font:inherit}button.on{width:188px;min-height:220px;background:#d6ee8a;color:#142018;border-color:#d6ee8a}button i{font:11px/1 system-ui,sans-serif;letter-spacing:.18em;font-style:normal;opacity:.62}button strong{font:normal 28px/1.05 Georgia,serif;letter-spacing:-.03em}button em{font:12px/1.35 system-ui,sans-serif;font-style:normal;opacity:.78}';
  const root = document.createElement('div');
  root.className = 'root';
  const scrim = document.createElement('div');
  scrim.className = 'scrim';
  const mast = document.createElement('div');
  mast.className = 'bar';
  mast.innerHTML = '<span>ENDGAME</span><span><b>K</b> CLOSE</span>';
  const deck = document.createElement('div');
  deck.className = 'stage';
  const kicker = document.createElement('p');
  kicker.className = 'kicker';
  kicker.textContent = 'SWITCH';
  const title = document.createElement('h2');
  title.textContent = 'Where to.';
  const list = document.createElement('div');
  list.className = 'row';
  const bottom = document.createElement('div');
  bottom.className = 'bar bottom';
  bottom.innerHTML = '<span><b>← →</b> MOVE</span><span><b>ENTER</b> OPEN</span><span><b>K</b> CLOSE</span>';
  deck.append(kicker, title, list);
  root.append(scrim, mast, deck, bottom);
  shadow.append(style, root);
  let overlayOn = false;
  let overlayIndex = 0;
  const choices = () => [
    { name: 'Calculator', blurb: 'Back to the graph', run() { window.__axiomSetWorkspace?.(false); } },
    ...apps.map(([name, , action, blurb]) => ({ name, blurb, run: action }))
  ];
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
    parent.appendChild(host);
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
    const items = choices();
    list.replaceChildren();
    items.forEach((choice, index) => {
      const card = document.createElement('button');
      card.type = 'button';
      if (index === overlayIndex) card.className = 'on';
      const num = document.createElement('i');
      num.textContent = String(index + 1).padStart(2, '0');
      const name = document.createElement('strong');
      name.textContent = choice.name;
      const blurb = document.createElement('em');
      blurb.textContent = choice.blurb;
      card.append(num, name, blurb);
      card.onclick = () => { overlayIndex = index; chooseOverlay(); };
      list.append(card);
    });
  }
  function showOverlay() {
    const items = choices();
    const at = items.findIndex((choice) => choice.name === (active || 'Games'));
    overlayIndex = at < 0 ? 0 : at;
    overlayOn = true;
    window.__axiomOverlayOpen = true;
    paintOverlay();
    placeOverlay();
    setTimeout(() => { if (overlayOn) placeOverlay(); }, 60);
    setTimeout(() => { if (overlayOn) placeOverlay(); }, 280);
  }
  function hideOverlay() {
    overlayOn = false;
    window.__axiomOverlayOpen = false;
    hideHost();
  }
  function chooseOverlay() {
    const choice = choices()[overlayIndex];
    if (!choice) return;
    hideOverlay();
    if (choice.name === active) return;
    leaveFullscreen();
    choice.run();
  }
  scrim.onclick = hideOverlay;
  window.__axiomOverlayKey = (key) => {
    if (!ws.classList.contains('eg-on') && !overlayOn) return;
    if (key === 'K' || key === 'k') { overlayOn ? hideOverlay() : showOverlay(); return; }
    if (!overlayOn) return;
    if (key === 'Escape') { hideOverlay(); return; }
    if (key === 'ArrowLeft' || key === 'ArrowUp') { overlayIndex = (overlayIndex + choices().length - 1) % choices().length; paintOverlay(); return; }
    if (key === 'ArrowRight' || key === 'ArrowDown') { overlayIndex = (overlayIndex + 1) % choices().length; paintOverlay(); }
    if (key === 'Enter') chooseOverlay();
  };
  hideHost();
})();
