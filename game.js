/* Mahjong Criollo — classic Mahjong Solitaire logic.
   Coordinates are half-tile units: a tile spans 2 units in x and y, and layers are z + 1. */
(() => {
  'use strict';

  const LEVELS = [
    {
      name: 'La Picada', designs: 4, kicker: '¡Qué picada!',
      layers: [[4, 4, 0, 0]]
    },
    {
      name: 'La Merienda', designs: 8, kicker: '¡Merienda lista!',
      layers: [[5, 4, 0, 0], [4, 3, 1, 1]]
    },
    {
      name: 'El Asado', designs: 12, kicker: '¡Asado perfecto!',
      layers: [[6, 4, 0, 0], [6, 3, 0, 1], [3, 2, 3, 2]]
    },
    {
      name: 'El Gran Bodegón', designs: 18, kicker: '¡Bodegón completo!',
      layers: [[7, 5, 0, 0], [6, 4, 1, 1], [3, 3, 4, 3], [2, 2, 5, 4]]
    }
  ];

  const TILE_ASPECT = 1.3;      // height / width
  const MAX_TILE_W = 82;        // px on large screens
  const MIN_TILE_W = 34;        // safety floor for very small screens
  const LIFT_FACTOR = 0.055;    // per-layer vertical lift, relative to tile width
  const TILE_SPAN = 2;          // tile size in half-tile units
  const MODAL_DELAY = 450;      // let the match fade finish before a modal appears
  const HINT_DELAY = 3200;

  const $ = (id) => document.getElementById(id);
  const board = $('board');
  const boardStage = $('boardStage');
  const caption = $('caption');
  const masthead = document.querySelector('.masthead');
  const toolbar = document.querySelector('.toolbar');
  const levelValue = $('levelValue');
  const levelName = $('levelName');
  const remainingValue = $('remainingValue');
  const pairsNote = $('pairsNote');
  const timerValue = $('timerValue');
  const timerNote = $('timerNote');
  const hintBtn = $('hintBtn');
  const undoBtn = $('undoBtn');
  const shuffleBtn = $('shuffleBtn');
  const restartBtn = $('restartBtn');
  const modalBackdrop = $('modalBackdrop');
  const modalKicker = $('modalKicker');
  const modalTitle = $('modalTitle');
  const modalText = $('modalText');
  const modalStats = $('modalStats');
  const modalActions = $('modalActions');
  const toastEl = $('toast');

  const state = {
    level: 1,
    tiles: [],
    bounds: { maxX: 8, maxY: 8, maxZ: 0 },
    status: 'playing',          // playing | complete | dead
    selectedId: null,
    hintIds: [],
    hintTimer: null,
    history: [],
    moves: 0,
    shuffles: 0,
    elapsed: 0,
    runSince: 0,
    timerRunning: false,
    tick: null,
    modalTimer: null
  };
  let toastTimer = null;
  let lastFocus = null;
  let fitRaf = 0;

  // ── Small utilities ────────────────────────────────────────────
  const shuffleArray = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  const formatTime = (ms) => {
    const total = Math.max(0, Math.floor(ms / 1000));
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const activeTiles = () => state.tiles.filter((t) => !t.removed);

  const levelTotal = (level) => level.layers.reduce((sum, [cols, rows]) => sum + cols * rows, 0);

  // ── Geometry & the free-tile rule ──────────────────────────────
  function isFree(tile, tiles) {
    let blockedLeft = false;
    let blockedRight = false;
    for (const other of tiles) {
      if (other === tile || other.removed) continue;
      if (other.z === tile.z + 1 &&
          Math.abs(other.x - tile.x) < TILE_SPAN &&
          Math.abs(other.y - tile.y) < TILE_SPAN) {
        return false; // something is resting on top of this tile
      }
      if (other.z === tile.z && Math.abs(other.y - tile.y) < TILE_SPAN) {
        if (other.x === tile.x - TILE_SPAN) blockedLeft = true;
        if (other.x === tile.x + TILE_SPAN) blockedRight = true;
      }
    }
    return !(blockedLeft && blockedRight); // a tile is free if at least one side is open
  }

  function makeSlots(levelIndex) {
    const slots = [];
    LEVELS[levelIndex - 1].layers.forEach(([cols, rows, x0, y0], z) => {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) slots.push({ x: x0 + c * 2, y: y0 + r * 2, z });
      }
    });
    return slots;
  }

  function boundsOf(slots) {
    let maxX = 0;
    let maxY = 0;
    let maxZ = 0;
    for (const s of slots) {
      maxX = Math.max(maxX, s.x + TILE_SPAN);
      maxY = Math.max(maxY, s.y + TILE_SPAN);
      maxZ = Math.max(maxZ, s.z);
    }
    return { maxX, maxY, maxZ };
  }

  // A flat grid is always peelable. Used only if a heavily picked-over stack
  // has become structurally dead and a simple in-place relabel cannot fix it.
  function flatSlots(n) {
    const cols = n <= 4 ? n : n <= 12 ? 4 : n <= 24 ? 6 : 8;
    const rows = Math.ceil(n / cols);
    const slots = [];
    for (let r = 0; r < rows; r++) {
      const inRow = Math.min(cols, n - r * cols);
      const shift = cols - inRow; // center a shorter last row (in half-tile units)
      for (let c = 0; c < inRow; c++) slots.push({ x: c * 2 + shift, y: r * 2, z: 0 });
    }
    return slots;
  }

  // ── Reverse-pairing deal ───────────────────────────────────────
  // Peel two free slots at a time from the finished stack; that order is a
  // guaranteed solution. Then hand each peeled pair its design from a shuffled
  // pair pool (each design appears four times = two pairs at full level).
  function peelOnce(live) {
    const remaining = live.slice();
    const pairs = [];
    while (remaining.length) {
      const free = remaining.filter((t) => isFree(t, remaining));
      if (free.length < 2) return null;
      const ai = Math.floor(Math.random() * free.length);
      let bi = Math.floor(Math.random() * (free.length - 1));
      if (bi >= ai) bi++;
      const a = free[ai];
      const b = free[bi];
      pairs.push([a, b]);
      remaining.splice(remaining.indexOf(a), 1);
      remaining.splice(remaining.indexOf(b), 1);
    }
    return pairs;
  }

  function pairsFromPool(pool) {
    const counts = new Map();
    for (const type of pool) counts.set(type, (counts.get(type) || 0) + 1);
    const pairs = [];
    for (const [type, count] of counts) {
      if (count % 2 !== 0) throw new Error('Mahjong Criollo: odd tile count for design ' + type);
      for (let i = 0; i < count / 2; i++) pairs.push(type);
    }
    return pairs;
  }

  function assignSolvable(live, pool, attempts = 300) {
    if (!live.length) return true;
    const pairTypes = pairsFromPool(pool);
    for (let attempt = 0; attempt < attempts; attempt++) {
      const pairs = peelOnce(live);
      if (!pairs) continue;
      const shuffledPairTypes = shuffleArray(pairTypes.slice());
      pairs.forEach(([a, b], i) => { a.type = b.type = shuffledPairTypes[i]; });
      return true;
    }
    return false;
  }

  function applyFlat(tiles) {
    const live = tiles.filter((t) => !t.removed);
    const slots = flatSlots(live.length);
    live.forEach((t, i) => { t.x = slots[i].x; t.y = slots[i].y; t.z = slots[i].z; });
    state.bounds = boundsOf(slots);
  }

  // ── Finding moves & hints ──────────────────────────────────────
  function findMatchingPair() {
    const seen = new Map();
    for (const tile of activeTiles()) {
      if (!isFree(tile, state.tiles)) continue;
      if (seen.has(tile.type)) return [seen.get(tile.type), tile];
      seen.set(tile.type, tile);
    }
    return null;
  }

  function findHintPair() {
    const selected = getSelectedTile();
    if (selected && selected.free) {
      const mate = activeTiles().find((t) =>
        t !== selected && t.type === selected.type && isFree(t, state.tiles));
      if (mate) return [selected, mate];
    }
    return findMatchingPair();
  }

  // ── Rendering & responsive sizing ──────────────────────────────
  function scheduleFit() {
    if (fitRaf) return;
    fitRaf = requestAnimationFrame(() => {
      fitRaf = 0;
      fitBoard();
    });
  }

  function fitBoard() {
    const stageRect = boardStage.getBoundingClientRect();
    const appPad = parseFloat(getComputedStyle($('app')).paddingBottom) || 0;
    const reserve = caption.offsetHeight + 8 + 6 + appPad;
    const availH = Math.max(window.innerHeight - stageRect.top - reserve, 200);
    const availW = Math.max(boardStage.clientWidth - 10, 160);
    const { maxX, maxY, maxZ } = state.bounds;
    const widthLimit = availW / (maxX / 2);
    const heightLimit = availH / ((maxY / 2) * TILE_ASPECT + maxZ * LIFT_FACTOR);
    const tw = Math.max(MIN_TILE_W, Math.min(MAX_TILE_W, widthLimit, heightLimit));
    const th = tw * TILE_ASPECT;
    const lift = tw * LIFT_FACTOR;

    board.style.setProperty('--tw', tw.toFixed(2) + 'px');
    board.style.setProperty('--th', th.toFixed(2) + 'px');
    board.style.setProperty('--ux', (tw / 2).toFixed(2) + 'px');
    board.style.setProperty('--uy', (th / 2).toFixed(2) + 'px');
    board.style.setProperty('--lift', lift.toFixed(2) + 'px');
    board.style.width = ((maxX / 2) * tw).toFixed(2) + 'px';
    board.style.height = ((maxY / 2) * th + maxZ * lift).toFixed(2) + 'px';
  }

  function makeTileEl(tile, order, animate) {
    const type = TILE_TYPES[tile.type];
    const el = document.createElement('div');
    el.className = 'tile' + (animate ? ' enter' : '');
    el.dataset.id = String(tile.id);
    el.dataset.type = String(tile.type);
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.setAttribute('aria-pressed', 'false');
    el.style.setProperty('--x', tile.x);
    el.style.setProperty('--y', tile.y);
    el.style.setProperty('--z', tile.z);
    el.style.setProperty('--order', order);
    el.innerHTML =
      '<div class="tile-face">' +
        '<div class="tile-art">' + type.icon + '</div>' +
        '<div class="' + (type.label.length > 8 ? 'tile-label long' : 'tile-label') + '">' + type.label + '</div>' +
      '</div>';
    if (animate) {
      // Drop the entrance class once its animation ends so selection, hint
      // and match animations can never be overridden by it.
      const order = Number(el.style.getPropertyValue('--order')) || 0;
      setTimeout(() => el.classList.remove('enter'), 370 + order * 7);
    }
    return el;
  }

  function updateFreeClasses() {
    const live = activeTiles();
    for (const tile of state.tiles) {
      if (tile.removed) { tile.free = false; continue; }
      tile.free = isFree(tile, live);
      if (!tile.el) continue;
      const selected = state.selectedId === tile.id;
      tile.el.classList.toggle('free', tile.free);
      tile.el.classList.toggle('blocked', !tile.free);
      tile.el.classList.toggle('selected', selected);
      tile.el.setAttribute('aria-pressed', selected ? 'true' : 'false');
      tile.el.setAttribute('aria-label',
        TILE_TYPES[tile.type].label + (tile.free ? ', free' : ', blocked') + (selected ? ', selected' : ''));
    }
  }

  function renderBoard(animate) {
    clearHints();
    state.tiles.forEach((t) => { t.el = null; });
    board.innerHTML = '';
    activeTiles().forEach((tile, i) => {
      const el = makeTileEl(tile, i, animate);
      tile.el = el;
      board.appendChild(el);
    });
    updateFreeClasses();
    fitBoard();
  }

  // ── Timer & HUD ────────────────────────────────────────────────
  const elapsedNow = () => state.elapsed + (state.timerRunning ? performance.now() - state.runSince : 0);

  function updateTimerText() {
    timerValue.textContent = formatTime(elapsedNow());
  }

  function startTimer() {
    if (state.timerRunning) return;
    state.timerRunning = true;
    state.runSince = performance.now();
    clearInterval(state.tick);
    state.tick = setInterval(updateTimerText, 250);
    updateUI();
  }

  function pauseTimer() {
    if (state.timerRunning) {
      state.elapsed += performance.now() - state.runSince;
      state.timerRunning = false;
    }
    if (state.tick) { clearInterval(state.tick); state.tick = null; }
    updateTimerText();
    updateUI();
  }

  function resetTimer() {
    if (state.tick) { clearInterval(state.tick); state.tick = null; }
    state.timerRunning = false;
    state.elapsed = 0;
    state.runSince = 0;
    timerValue.textContent = '00:00';
  }

  function renderCaption() {
    const selected = getSelectedTile();
    let html = 'Match identical free tiles. A tile is free when nothing rests on it and its left or right side is open.';
    if (state.status === 'complete') {
      html = '<b>¡Mesa limpia!</b> Every last pair is cleared.';
    } else if (state.status === 'dead') {
      html = '<b>No moves left.</b> Shuffle the leftovers to keep the fiesta going.';
    } else if (state.hintIds.length) {
      html = '<b>Hint:</b> the two glowing tiles make a pair.';
    } else if (selected) {
      html = '<b>' + TILE_TYPES[selected.type].label + '</b> selected — click its identical twin.';
    }
    caption.innerHTML = html;
    scheduleFit();
  }

  function updateUI() {
    const remaining = activeTiles().length;
    const level = LEVELS[state.level - 1];
    levelValue.innerHTML = state.level + ' <small>/ ' + LEVELS.length + '</small>';
    levelName.textContent = level.name;
    remainingValue.textContent = String(remaining);
    pairsNote.textContent = remaining === 0 ? '¡mesa limpia!' : remaining === 2 ? '1 pair left' : (remaining / 2) + ' pairs left';
    hintBtn.disabled = state.status !== 'playing';
    undoBtn.disabled = state.history.length === 0;
    shuffleBtn.disabled = remaining === 0 || state.status === 'complete';
    restartBtn.disabled = false;
    timerNote.textContent = state.status === 'playing'
      ? (state.timerRunning ? 'en juego' : 'en pausa')
      : state.status === 'complete' ? '¡listo!' : 'en pausa';
    renderCaption();
  }

  function toast(message) {
    clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.classList.add('show');
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1900);
  }

  // ── Selection & tile clicks ────────────────────────────────────
  function getSelectedTile() {
    return state.selectedId === null ? null : state.tiles.find((t) => t.id === state.selectedId) || null;
  }

  function clearSelection() {
    const prev = getSelectedTile();
    if (prev && prev.el) {
      prev.el.classList.remove('selected');
      prev.el.setAttribute('aria-pressed', 'false');
    }
    state.selectedId = null;
  }

  function clearHints() {
    if (state.hintTimer) { clearTimeout(state.hintTimer); state.hintTimer = null; }
    for (const id of state.hintIds) {
      const tile = state.tiles.find((t) => t.id === id);
      if (tile && tile.el) tile.el.classList.remove('hint');
    }
    state.hintIds = [];
  }

  function shake(tile) {
    if (!tile || !tile.el) return;
    const el = tile.el;
    el.classList.remove('shake');
    void el.offsetWidth; // restart the CSS animation
    el.classList.add('shake');
    clearTimeout(tile.shakeTimer);
    tile.shakeTimer = setTimeout(() => el.classList.remove('shake'), 430);
  }

  function handleTileClick(id) {
    if (state.status !== 'playing') return;
    const tile = state.tiles.find((t) => t.id === id);
    if (!tile || tile.removed || !tile.el) return;

    clearHints();
    if (!tile.free) {
      shake(tile);
      renderCaption();
      return;
    }
    const selected = getSelectedTile();
    if (selected === tile) {
      clearSelection();
      updateFreeClasses();
      renderCaption();
      return;
    }
    if (!selected) {
      state.selectedId = tile.id;
      updateFreeClasses();
      renderCaption();
      return;
    }
    if (selected.type !== tile.type) {
      shake(selected);
      shake(tile);
      renderCaption();
      return;
    }
    matchPair(selected, tile);
  }

  function matchPair(a, b) {
    state.history.push(takeSnapshot());
    clearSelection();
    a.removed = true;
    b.removed = true;
    for (const t of [a, b]) {
      clearTimeout(t.shakeTimer);
      t.el.classList.remove('free', 'blocked', 'hint', 'selected', 'shake');
      t.el.classList.add('matched');
      t.el.setAttribute('aria-pressed', 'false');
      t.el.setAttribute('aria-label', TILE_TYPES[t.type].label + ', matched');
      if (document.activeElement === t.el) t.el.blur();
    }
    state.moves++;
    updateFreeClasses();

    if (activeTiles().length === 0) {
      state.status = 'complete';
      pauseTimer();
      scheduleModal('complete');
    } else if (!findMatchingPair()) {
      state.status = 'dead';
      pauseTimer();
      scheduleModal('dead');
    } else {
      updateUI();
    }
  }

  // ── Undo (snapshot-based, so it survives shuffles too) ─────────
  function takeSnapshot() {
    return {
      tiles: state.tiles.map((t) => [t.x, t.y, t.z, t.type, t.removed]),
      bounds: { ...state.bounds },
      moves: state.moves,
      shuffles: state.shuffles
    };
  }

  function applySnapshot(snapshot) {
    snapshot.tiles.forEach((row, i) => {
      const t = state.tiles[i];
      t.x = row[0]; t.y = row[1]; t.z = row[2]; t.type = row[3]; t.removed = row[4];
      t.el = null; t.free = false;
    });
    state.bounds = { ...snapshot.bounds };
    state.moves = snapshot.moves;
    state.shuffles = snapshot.shuffles;
  }

  function cancelPendingModal() {
    if (state.modalTimer) { clearTimeout(state.modalTimer); state.modalTimer = null; }
  }

  function undo() {
    if (!state.history.length) return;
    cancelPendingModal();
    hideModal(false);
    clearHints();
    clearSelection();
    applySnapshot(state.history.pop());
    state.status = 'playing';
    renderBoard(false);
    if (!state.timerRunning) startTimer(); else updateUI();
    toast('Move undone');
  }

  // ── Hint, shuffle & restart ────────────────────────────────────
  function showHint() {
    if (state.status !== 'playing') return;
    const pair = findHintPair();
    if (!pair) {
      state.status = 'dead';
      pauseTimer();
      scheduleModal('dead');
      return;
    }
    clearHints();
    state.hintIds = [pair[0].id, pair[1].id];
    for (const t of pair) if (t.el) t.el.classList.add('hint');
    state.hintTimer = setTimeout(() => {
      clearHints();
      renderCaption();
    }, HINT_DELAY);
    renderCaption();
  }

  function doShuffle() {
    const live = activeTiles();
    if (!live.length || state.status === 'complete') return;
    cancelPendingModal();
    hideModal(false);
    clearHints();
    clearSelection();

    const pool = live.map((t) => t.type);
    let restacked = false;
    if (!assignSolvable(live, pool, 300)) {
      // Rare structural dead end: re-stack the leftovers in a flat, always-solvable grid.
      restacked = true;
      applyFlat(state.tiles);
      if (!assignSolvable(live, pool, 800)) console.error('Mahjong Criollo: shuffle failed');
    }
    state.status = 'playing';
    state.shuffles++;
    renderBoard(false);
    if (!state.timerRunning) startTimer(); else updateUI();
    toast(restacked ? 'Tiles re-stacked and shuffled!' : 'Tiles shuffled!');
  }

  function startLevel(levelNumber, isRestart = false) {
    cancelPendingModal();
    hideModal(false);
    clearHints();
    clearSelection();

    const level = LEVELS[levelNumber - 1];
    state.level = levelNumber;
    state.tiles = makeSlots(levelNumber).map((slot, i) => ({
      id: i, x: slot.x, y: slot.y, z: slot.z, type: 0, removed: false, free: false, el: null
    }));
    state.bounds = boundsOf(state.tiles);
    const pool = [];
    for (let i = 0; i < level.designs; i++) pool.push(i, i, i, i);
    if (!assignSolvable(state.tiles, pool, 400)) {
      applyFlat(state.tiles);
      if (!assignSolvable(state.tiles, pool, 800)) throw new Error('Mahjong Criollo: unable to deal level');
    }

    state.history = [];
    state.selectedId = null;
    state.hintIds = [];
    state.moves = 0;
    state.shuffles = 0;
    state.status = 'playing';
    resetTimer();
    renderBoard(true);
    startTimer();
    toast(isRestart ? 'Level restarted · ' + level.name : 'Level ' + levelNumber + ' · ' + level.name);
  }

  // ── Modals ─────────────────────────────────────────────────────
  function showModal({ kicker, title, text, stats, actions }) {
    modalKicker.textContent = kicker;
    modalTitle.textContent = title;
    modalText.textContent = text;
    modalStats.innerHTML = stats.map((s) =>
      '<div class="modal-stat"><span>' + s.label + '</span><strong>' + s.value + '</strong></div>').join('');
    modalActions.innerHTML = '';
    for (const action of actions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn ' + (action.variant === 'primary' ? 'btn-primary' : 'btn-ghost');
      btn.textContent = action.label;
      btn.disabled = Boolean(action.disabled);
      btn.addEventListener('click', () => {
        hideModal(false);
        action.onClick();
      });
      modalActions.appendChild(btn);
    }
    lastFocus = document.activeElement;
    modalBackdrop.hidden = false;
    requestAnimationFrame(() => modalBackdrop.classList.add('open'));
    setTimeout(() => {
      if (modalBackdrop.hidden) return;
      const target = modalActions.querySelector('.btn-primary:not(:disabled)') ||
                     modalActions.querySelector('button:not(:disabled)');
      if (target) target.focus({ preventScroll: true });
    }, 70);
  }

  function hideModal(restoreFocus = true) {
    if (modalBackdrop.hidden) return;
    modalBackdrop.classList.remove('open');
    modalBackdrop.hidden = true;
    modalActions.innerHTML = '';
    if (restoreFocus && lastFocus && document.contains(lastFocus)) {
      lastFocus.focus({ preventScroll: true });
    }
  }

  function scheduleModal(kind) {
    cancelPendingModal();
    state.modalTimer = setTimeout(() => {
      state.modalTimer = null;
      if (kind === 'complete' && state.status === 'complete') showCompleteModal();
      if (kind === 'dead' && state.status === 'dead') showNoMovesModal();
    }, MODAL_DELAY);
  }

  function showCompleteModal() {
    const level = LEVELS[state.level - 1];
    const finalLevel = state.level === LEVELS.length;
    const next = LEVELS[state.level];
    const text = finalLevel
      ? 'You cleared El Gran Bodegón: all 72 tiles and 18 sabores. The table is yours — ¡salud!'
      : level.name + ' is cleared. Next up: ' + next.name + ' with ' + levelTotal(next) +
        ' tiles and ' + next.designs + ' sabores.';
    showModal({
      kicker: level.kicker,
      title: 'Level Complete!',
      text,
      stats: [
        { label: 'Time', value: formatTime(elapsedNow()) },
        { label: 'Moves', value: String(state.moves) },
        { label: 'Shuffles', value: String(state.shuffles) }
      ],
      actions: [{
        label: finalLevel ? 'Play Again' : 'Next Level',
        variant: 'primary',
        onClick: () => startLevel(finalLevel ? 1 : state.level + 1)
      }]
    });
  }

  function showNoMovesModal() {
    showModal({
      kicker: 'Sin salida',
      title: 'No More Moves',
      text: 'No matching free tiles remain. Shuffle the leftovers to keep the fiesta going.',
      stats: [
        { label: 'Tiles Left', value: String(activeTiles().length) },
        { label: 'Time', value: formatTime(elapsedNow()) }
      ],
      actions: [
        { label: 'Undo', variant: 'ghost', disabled: state.history.length === 0, onClick: undo },
        { label: 'Shuffle', variant: 'primary', onClick: doShuffle }
      ]
    });
  }

  // ── Events & boot ──────────────────────────────────────────────
  board.addEventListener('click', (e) => {
    const el = e.target.closest('.tile');
    if (el) handleTileClick(Number(el.dataset.id));
  });

  board.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = e.target.closest('.tile');
    if (!el) return;
    e.preventDefault();
    handleTileClick(Number(el.dataset.id));
  });

  modalBackdrop.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || modalBackdrop.hidden) return;
    const focusable = Array.from(modalActions.querySelectorAll('button:not(:disabled)'));
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && (document.activeElement === first || !modalActions.contains(document.activeElement))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (document.activeElement === last || !modalActions.contains(document.activeElement))) {
      e.preventDefault();
      first.focus();
    }
  });

  hintBtn.addEventListener('click', showHint);
  undoBtn.addEventListener('click', undo);
  shuffleBtn.addEventListener('click', doShuffle);
  restartBtn.addEventListener('click', () => startLevel(state.level, true));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (modalBackdrop.hidden) {
        clearHints();
        clearSelection();
        updateFreeClasses();
        renderCaption();
      }
      return;
    }
    if (!modalBackdrop.hidden || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const shortcuts = { h: hintBtn, u: undoBtn, s: shuffleBtn, r: restartBtn };
    const btn = shortcuts[e.key.toLowerCase()];
    if (btn) {
      e.preventDefault();
      btn.click();
    }
  });

  window.addEventListener('resize', scheduleFit);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', scheduleFit);
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(scheduleFit);
    ro.observe(masthead);
    ro.observe(toolbar);
    ro.observe(caption);
  }

  startLevel(1);
})();
