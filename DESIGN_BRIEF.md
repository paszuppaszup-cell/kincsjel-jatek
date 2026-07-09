# KINCSJEL — Éjjeli Jel dizájnrendszer és oldalterv

Munkacím: **KINCSJEL** (szabadon cserélhető). Kültéri, mobilra optimalizált kincskereső játék: egy régi legenda szerint elrejtett kincset kell megtalálni térkép, rejtvények és titkos jelek alapján. A választott márkairány neve **Éjjeli Jel** — a legenda jelei csak szürkületkor/éjszaka izzanak fel; sötét, rejtélyes, kicsit félelmetes, mintha zseblámpafénynél fejtenél meg egy rejtjelet.

## Hangnem (minden szövegre érvényes)

- Rejtélyes, atmoszférikus, tömör mondatok. Felszólító mód, második személy: "Keresd...", "Kövesd...", "Dekódold...".
- Soha nem cukiskodó vagy vicces (az egy másik irány stílusa) — komoly, kicsit félelmetes, de nem ijesztő/horror.
- Konkrét, érzékletes részletek (fény-árnyék határa, harmadik fa, rovásjel), nem általános kalandcsépszó.
- Hibaüzenetek/UI-szövegek: pontosak, sosem bocsánatkérők, mindig mutatnak kiutat.

## Fájlok

- `styles/tokens.css` — SSOT szín-, típus-, spacing-, radius-, glow-, motion-tokenek. Minden oldal ezt linkeli elsőként.
- `styles/components.css` — gombok, kártyák, inputok, badge/progress, tabbar, topbar, sheet/modal, eszközkeret. Épül a tokenekre.
- Minden oldal `<head>`-jében: `<meta charset="UTF-8">`, `<meta name="viewport" content="width=device-width, initial-scale=1">`, `<link rel="stylesheet" href="../styles/tokens.css">` (relatív útvonal az oldal mélységétől függően), majd `components.css`.
- Ékezetes magyar szöveg mindenhol előfordul (ő, ű, á, é stb.) — a charset meta enélkül mojibake-el.

## Szín-, típus- és mozgásnyelv (lásd tokens.css a pontos értékekért)

- Alap: `--void` közel fekete kék-fekete háttér, `--void-deep`/`--void-raised` mélyebb felületekhez (kártyák, sheet, topbar).
- Akcent: `--signal` (izzó borostyán) az elsődleges CTA-khoz és a "jelzés" motívumhoz; `--cipher` (hideg türkiz) a másodlagos/meta adatokhoz (kódok, koordináták, másodlagos gombok).
- Szemantikus (NEM az akcent szín!): `--success` (zöldes), `--danger` (tört piros) — kizárólag állapotjelzésre (form validáció, sikeres/hibás akció).
- Tipográfia: display = `Cormorant SC` (kis kapitälchen jellegű szerif, csak címekhez/wordmarkhoz, visszafogottan), body = `IBM Plex Sans`, mono = `IBM Plex Mono` (kódok, koordináták, számlálók — mindig `font-variant-numeric: tabular-nums`).
- Sarkok: alapból élesek/HUD-szerűek (`--radius-sm` 2px), csak a bottom sheet kap nagyobb lekerekítést felül (`--radius-sheet`).
- Mozgás: finom, célja van (nem díszítő). `.reveal` osztály scroll-in animációhoz (JS: IntersectionObserver, lásd lent). `signal-pulse` keyframe lassú izzás-pulzáláshoz. Minden animáció `prefers-reduced-motion` mögé van rejtve a tokens.css-ben és components.css-ben már definiált módon — új animációt ugyanígy kell gate-elni.
- Ikonok: egyszerű, szögletes vonalas SVG-k (1.5–2px stroke), visszatérő motívum a hatszög-keretes rúna jel (lásd `.rune-icon` és a meglévő márka-artifact hexagon SVG-je — ugyanazt a polygon-alapú rúnát használd újra, ne emojit).

## Reveal-on-scroll JS minta (illeszd be minden oldalra ahol `.reveal` elemek vannak)

```html
<script>
(function () {
  var targets = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) { targets.forEach(function(t){t.classList.add('is-visible');}); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
    });
  }, { threshold: 0.12 });
  targets.forEach(function (t) { io.observe(t); });
})();
</script>
```

## Technikai elvárások minden oldalon

- Érvényes, teljes HTML5 dokumentum (`<!doctype html>`, `<html lang="hu">`, `<head>`, `<body>`).
- Touch target min. 44×44px, min. 8px térköz interaktív elemek közt.
- Kontraszt: törzsszöveg `--parchment`/`--parchment-soft` a sötét háttereken (`--void*`) — ez már AA-kontrasztot ad, ne írj felül halványabb szürkével.
- `:focus-visible` állapot mindenhol látható (a tokens.css globálisan definiálja, ne írd felül `outline:none`-nal).
- Ne használj emojit strukturális ikonként.
- Ne írj inline stílusban nyers hex színt vagy px-es betűméretet — mindig `var(--token)`.
- Reszponzív: mobil-first, max 1120px konténer széles kijelzőn (landing/rendszer oldalakon), az app képernyők (`app/*.html`) mobil-elsődlegesek (max ~480px tartalmi szélesség, középre rendezve nagyobb viewporton, mint egy telefon nézet).

## Navigáció az oldalak között

- `index.html` (Nyitóoldal) → CTA linkel az `app/aktiv-vadaszat.html`-ra ("Kipróbálom" demó gombként) és a `rendszer.html`-ra egy diszkrét lábléc-linkkel ("Dizájnrendszer").
- `rendszer.html` (Rendszer) → önálló referencia oldal, felül egy kis nav sáv vissza az `index.html`-ra.
- Az `app/` oldalak (`aktiv-vadaszat.html`, `rejtveny.html`, `megtalaltad.html`) egymásra linkelnek egy közös alsó tabbar-ral (`.tabbar`, 3 elem: Vadászat / Napló / Profil — a Profil és Napló lehet placeholder link, csak a Vadászat aktív), és a rejtvény→megtalált út gombokkal kövesse a valódi user flow-t (aktív vadászat "Folytatom" → rejtvény oldal → helyes válasz beküldése után → megtaláltad oldal).

## Oldalak részletes tartalmi terve

### 1. `index.html` — Nyitóoldal (marketing, publikus)

- Hero: a hexagon-rúna ikon (pulzáló `.rune-icon--pulse`), `KINCSJEL` wordmark Cormorant SC-ben, tagline: "Egy régi legenda. Egy elrejtett kincs. Csak azoknak mutatja magát, akik tudják, hogy nézzenek." Elsődleges CTA gomb: "Kezdem a vadászatot" (linkeljen az `app/aktiv-vadaszat.html`-ra demóként).
- "Hogyan működik" szekció — ITT jogos a sorszámozás, mert ez a játék valódi, sorrendi mechanikája: 1. Megszerzed a térképet · 2. Megfejted a rejtvényeket · 3. Követed a titkos jeleket · 4. Megtalálod a kincset. Rövid, érzékletes mondat mindegyikhez.
- "A legenda" szekció — egy rövid, atmoszférikus történet-bekezdés (kitalált, de hihető helyi legenda a kincsről — te írd meg, 80-120 szó, második személyben vagy elbeszélő hangon).
- Képernyő-bemutató szekció — 2-3 `.device` keretben mutass be mini mockupokat (Aktív vadászat + Rejtvény screen kivonat, akár leegyszerűsített HTML/CSS-ben újra megrajzolva, nem képfájl).
- Záró CTA + lábléc (halvány "Dizájnrendszer" link a `rendszer.html`-ra).
- `.reveal` osztály a fő szekciókon, entrance animáció.

### 2. `rendszer.html` — Rendszer (élő stíluskalauz / komponenskatalógus)

- Rövid bevezető: mire való ez az oldal (belső referencia a további oldalak építéséhez).
- Színpaletta bemutatása: minden token (surface, accent, semantic) swatch + név + hex + CSS-változó neve.
- Tipográfia specimen: mindhárom betűtípus (display/body/mono) méretskála szerint, valódi mintaszöveggel (idézd az "Éjjeli Jel" hangnemhez illő rövid rejtvényszöveget).
- Spacing-skála vizuális bemutatása (sávok a `--space-*` értékekkel).
- Komponens-galéria élő, működő elemekkel: `.btn` mind a 4 variáns × normal/hover/disabled állapot; `.field` normál/error/success állapotban (valódi `<input>`-tal, ki lehessen tölteni); `.card` és `.card--raised`; `.badge` mind a 3 variáns; `.progress-dots`; egy `.tabbar` minta; egy gomb ami megnyit egy `.sheet`/`.scrim` modált (valódi interakció, JS-sel zárható is legyen — Escape és háttérre kattintás is zárja).
- Ikon-nyelv bemutatása: a rúna-ikon + 2-3 további, ugyanabban a vonalstílusban rajzolt ikon (pl. térkép, lakat/megoldva jelzés).

### 3. `app/aktiv-vadaszat.html` — Aktív vadászat (kezdőképernyő / dashboard)

Mobil app képernyő (`.screen` scaffold, `.topbar` + `.tabbar`). Tartalma:
- Topbar: `KINCSJEL` wordmark + `.topbar__meta`-ban "3 / 7 JEL".
- Egy "utazás/nyomvonal" vizuális elem: egyszerű SVG-vel rajzolt függőleges vagy enyhén hullámzó ösvény, rajta állomás-pontok (kitöltött = teljesített, aktív = izzó signal színnel kiemelve, jövőbeli = `--ash-dim`, lakattal/kisebb átlátszósággal jelezve, hogy még zárva van).
- Aktuális nyom kártya (`.card`): "3. jel" címke, egy rövid clue-teaser szöveg, `.badge--cipher` egy helyszín/idő infóval, elsődleges CTA "Folytatom a nyomozást" → linkel a `rejtveny.html`-ra.
- Statisztika sor (pl. eltelt idő, felhasznált segítségek száma) kis meta szövegekkel.
- Tabbar lent: Vadászat (aktív) / Napló / Profil.

### 4. `app/rejtveny.html` — Rejtvény képernyő

Mobil app képernyő. Tartalma:
- Topbar: vissza-nyíl (linkel `aktiv-vadaszat.html`-ra) + "3. JEL" cím.
- Teljes rejtvényszöveg egy `.card--raised`-ban, atmoszférikus, konkrét (pl. a korábbi márka-artifactban használt "A jel csak alkonyatkor mutatja magát..." stílusú szöveg, írj hozzá egy folytatást/új verziót, ne másold szó szerint).
- Progresszív "Kérek egy segítséget" gomb (`.btn--ghost`), amire kattintva megjelenik egy hint-szöveg (JS-sel toggle-özve, ne legyen alapból látható — progressive disclosure).
- Válasz beküldő form: `.field` label "A válaszod" + input + `.btn--primary` "Beküldöm". Implementálj egyszerű kliensoldali JS validációt: ha a mező üres → `.field--error` + helyer szöveg ("Írd be a választ, mielőtt beküldöd."); ha van érték → `.field--success` állapot rövid időre, majd navigálj/linkelj a `megtalaltad.html`-ra (mivel nincs backend, egy hard-kódolt "helyes" válasz is elfogadható demóként, de a UX-nek működnie kell végig).
- Tabbar lent, ugyanaz mint az előző oldalon.

### 5. `app/megtalaltad.html` — Megtaláltad! (ünneplő állapot)

Mobil app képernyő. Tartalma:
- Nincs topbar-vissza-nyíl (ez egy végállapot), helyette egy központi ünneplő elrendezés.
- Nagy, izzó rúna/kincs-ikon (`.rune-icon--pulse`, nagyobb méretben).
- Cím: "Megtaláltad a jelet." vagy hasonló, Cormorant SC-ben, nagy méretben.
- Rövid gratuláló szöveg, ami visszautal a legendára.
- Statisztika kártya: összesített idő, segítségek száma, hányadik jel volt ez a 7-ből.
- Két CTA: `.btn--primary` "Folytatom a következő jelre" (vissza az `aktiv-vadaszat.html`-ra), `.btn--secondary` "Megosztom az eredményt" (elég egy `alert()` vagy no-op demó, ne építs valós share API-t).
- Tabbar lent (Profil legyen aktívnak jelölve is elfogadható, vagy Vadászat — döntsd el logikusan).

## Amit KERÜLJ

- Ne találj ki új színt/betűtípust a tokeneken kívül.
- Ne írj lorem ipsumot — mindig valódi, hangnemhez illő magyar szöveget.
- Ne tegyél emoji ikont struktúrába.
- Ne hagyj `console.error`-t vagy törött linket (minden hivatkozott fájl/oldal létezzen).
- Ne animálj `width`/`height`/`top`/`left`-et — csak `transform`/`opacity`.
