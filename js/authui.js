// KINCSJEL — shared auth-form UX helpers (#102 strength meter, #103 show/hide).

// Scores a password 0–4 with a label + colour for a strength meter.
export function passwordStrength(pw) {
  pw = String(pw || '');
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  score = Math.min(4, score);
  const map = [
    { label: 'Túl gyenge', color: 'var(--danger)' },
    { label: 'Gyenge', color: 'var(--danger)' },
    { label: 'Közepes', color: 'var(--signal)' },
    { label: 'Jó', color: 'var(--cipher)' },
    { label: 'Erős', color: 'var(--success)' },
  ];
  return { score, ...map[score] };
}

// Wires an eye button to toggle a password field's visibility.
export function wirePasswordToggle(input, button) {
  if (!input || !button) return;
  button.addEventListener('click', () => {
    const showing = input.type === 'text';
    input.type = showing ? 'password' : 'text';
    button.setAttribute('aria-label', showing ? 'Jelszó mutatása' : 'Jelszó elrejtése');
    button.style.color = showing ? 'var(--ash)' : 'var(--signal)';
  });
}
