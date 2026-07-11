// KINCSJEL — shared card content renderer.
//
// Used by BOTH the real player page (app/rejtveny.html) and the admin live
// preview, so the preview is behavior-accurate to what players actually see
// — same block rendering, same sliding-puzzle engine, not a second
// reimplementation that could quietly drift out of sync.

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

/**
 * Renders an ordered block stream (text/image/video/audio/puzzle) into
 * `container`. Puzzle blocks are interactive; whenever a puzzle's solved
 * state changes, `onGateChange(pendingUnsolvedCount)` fires so the caller
 * can enable/disable whatever gates progression.
 * Returns the initial pending-puzzle count.
 */
export function renderBlockStream(container, blocks, onGateChange) {
  container.innerHTML = '';
  let pending = 0;
  (blocks || []).forEach((b) => {
    const el = document.createElement('div');
    el.className = 'block block--' + b.type;
    if (b.type === 'text' && b.text) {
      el.innerHTML = `<p class="block--text">${esc(b.text)}</p>`;
      container.appendChild(el);
    } else if (b.type === 'image' && b.url) {
      el.innerHTML = `<img src="${esc(b.url)}" alt="${esc(b.alt || '')}">`;
      container.appendChild(el);
    } else if (b.type === 'video' && b.url) {
      el.innerHTML = `<video src="${esc(b.url)}" controls playsinline></video>`;
      container.appendChild(el);
    } else if (b.type === 'audio' && b.url) {
      el.innerHTML = `<audio src="${esc(b.url)}" controls></audio>`;
      container.appendChild(el);
    } else if (b.type === 'puzzle' && b.image_url) {
      pending++;
      el.appendChild(buildSlidePuzzle(b, () => {
        pending = Math.max(0, pending - 1);
        onGateChange(pending);
      }));
      container.appendChild(el);
    }
  });
  if (!container.children.length) {
    container.innerHTML = '<p class="block--text">Ehhez a kártyához még nincs tartalom.</p>';
  }
  onGateChange(pending);
  return pending;
}

/** Builds one interactive sliding-tile (8/15-puzzle style) DOM node. */
export function buildSlidePuzzle(block, onSolved) {
  const n = block.grid === 4 ? 4 : 3;
  const total = n * n;
  const wrap = document.createElement('div');
  wrap.className = 'puzzle-gate';
  const status = document.createElement('p');
  status.className = 'puzzle-gate__status';
  status.textContent = 'Csúsztasd a kockákat, amíg ki nem rakod a képet.';
  const grid = document.createElement('div');
  grid.className = 'slide-puzzle';
  grid.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
  wrap.appendChild(status);
  wrap.appendChild(grid);

  let order = shuffledSolvable(n);
  let solved = false;

  function draw() {
    grid.innerHTML = '';
    order.forEach((tile, idx) => {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'slide-puzzle__tile' + (tile === 0 ? ' is-empty' : '');
      if (tile !== 0) {
        const r = Math.floor((tile - 1) / n), c = (tile - 1) % n;
        cell.style.backgroundImage = `url(${block.image_url})`;
        cell.style.backgroundSize = `${n * 100}% ${n * 100}%`;
        cell.style.backgroundPosition = `${(c * 100) / (n - 1)}% ${(r * 100) / (n - 1)}%`;
      }
      cell.disabled = solved;
      cell.addEventListener('click', () => tryMove(idx));
      grid.appendChild(cell);
    });
  }
  function tryMove(idx) {
    if (solved) return;
    const emptyIdx = order.indexOf(0);
    const r1 = Math.floor(idx / n), c1 = idx % n;
    const r2 = Math.floor(emptyIdx / n), c2 = emptyIdx % n;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;
    [order[idx], order[emptyIdx]] = [order[emptyIdx], order[idx]];
    draw();
    if (isSolved()) {
      solved = true;
      grid.classList.add('is-solved');
      status.textContent = 'Megoldva ✓';
      status.classList.add('is-solved');
      onSolved();
    }
  }
  function isSolved() {
    for (let i = 0; i < total - 1; i++) if (order[i] !== i + 1) return false;
    return order[total - 1] === 0;
  }
  draw();
  return wrap;
}

function shuffledSolvable(n) {
  const total = n * n;
  let arr;
  let tries = 0;
  do {
    arr = Array.from({ length: total - 1 }, (_, i) => i + 1);
    arr.push(0);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    tries++;
  } while ((isAlreadySolved(arr) || !isSolvable(arr, n)) && tries < 200);
  return arr;
}
function isAlreadySolved(arr) {
  for (let i = 0; i < arr.length - 1; i++) if (arr[i] !== i + 1) return false;
  return true;
}
function isSolvable(arr, n) {
  const flat = arr.filter((v) => v !== 0);
  let inversions = 0;
  for (let i = 0; i < flat.length; i++) for (let j = i + 1; j < flat.length; j++) if (flat[i] > flat[j]) inversions++;
  if (n % 2 === 1) return inversions % 2 === 0;
  const rowFromBottom = n - Math.floor(arr.indexOf(0) / n);
  return rowFromBottom % 2 === 0 ? inversions % 2 === 1 : inversions % 2 === 0;
}
