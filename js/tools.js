// KINCSJEL — in-game solver tools (#128 anagram, #129 Caesar, #133 morse).
// Rendered into a collapsible "Segédeszközök" panel on the puzzle screen.

const MORSE = { a:'.-',b:'-...',c:'-.-.',d:'-..',e:'.',f:'..-.',g:'--.',h:'....',i:'..',j:'.---',k:'-.-',l:'.-..',m:'--',n:'-.',o:'---',p:'.--.',q:'--.-',r:'.-.',s:'...',t:'-',u:'..-',v:'...-',w:'.--',x:'-..-',y:'-.--',z:'--..','0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.'};

export function toMorse(text) {
  return String(text).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .split('').map((ch) => ch === ' ' ? '/' : (MORSE[ch] || '')).filter(Boolean).join(' ');
}

// Plays a morse string via Web Audio (dot/dash beeps).
export function playMorse(text, wpm = 12) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const unit = 1.2 / wpm; // seconds per dot
    let t = ctx.currentTime + 0.05;
    const beep = (dur) => {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.frequency.value = 620; osc.type = 'sine';
      osc.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.01);
      g.gain.setValueAtTime(0.3, t + dur - 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.start(t); osc.stop(t + dur); t += dur + unit;
    };
    for (const sym of toMorse(text)) {
      if (sym === '.') beep(unit);
      else if (sym === '-') beep(unit * 3);
      else if (sym === ' ') t += unit * 2;
      else if (sym === '/') t += unit * 4;
    }
  } catch { /* audio unavailable */ }
}

export function caesarShift(text, shift) {
  const s = ((shift % 26) + 26) % 26;
  return String(text).replace(/[a-z]/gi, (c) => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + s) % 26) + base);
  });
}

// Renders the three tools into `el`.
export function renderTools(el) {
  if (!el) return;
  el.innerHTML = `
    <div class="tool">
      <label class="field__label" for="tool-anagram">Betűkeverő (anagramma)</label>
      <input class="field__input" id="tool-anagram" placeholder="Írd be a betűket…" autocapitalize="off">
      <p class="tool-out" id="tool-anagram-out"></p>
      <button type="button" class="btn btn--ghost" id="tool-anagram-btn">Keverd újra</button>
    </div>
    <div class="tool">
      <label class="field__label" for="tool-caesar">Caesar-rejtjel (eltolás)</label>
      <input class="field__input" id="tool-caesar" placeholder="Rejtjeles szöveg…" autocapitalize="off">
      <input type="range" id="tool-caesar-shift" min="0" max="25" value="3" style="width:100%;">
      <p class="tool-out" id="tool-caesar-out"></p>
    </div>
    <div class="tool">
      <label class="field__label" for="tool-morse">Morze-lejátszó</label>
      <input class="field__input" id="tool-morse" placeholder="Szöveg vagy .- -...">
      <p class="tool-out mono" id="tool-morse-out"></p>
      <button type="button" class="btn btn--ghost" id="tool-morse-btn">Lejátszás ▶</button>
    </div>`;

  const $ = (id) => el.querySelector('#' + id);
  const shuffle = (s) => s.split('').sort(() => Math.random() - 0.5).join('');
  const doAna = () => { const v = $('tool-anagram').value; $('tool-anagram-out').textContent = v ? shuffle(v) : ''; };
  $('tool-anagram').addEventListener('input', doAna);
  $('tool-anagram-btn').addEventListener('click', doAna);

  const doCaesar = () => { $('tool-caesar-out').textContent = caesarShift($('tool-caesar').value, Number($('tool-caesar-shift').value)); };
  $('tool-caesar').addEventListener('input', doCaesar);
  $('tool-caesar-shift').addEventListener('input', doCaesar);

  $('tool-morse').addEventListener('input', () => { $('tool-morse-out').textContent = toMorse($('tool-morse').value); });
  $('tool-morse-btn').addEventListener('click', () => playMorse($('tool-morse').value));
}
