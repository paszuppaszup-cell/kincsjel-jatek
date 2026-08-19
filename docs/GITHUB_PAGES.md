# KINCSJEL — GitHub Pages deploy leírás

Ez a dokumentum mindent tartalmaz, ami ahhoz kell, hogy **egy másik projekt / ügynök
fel tudja tölteni a kódot erre a GitHub Pages oldalra**. Az itt leírt adatok a
2026-08-19-i élő állapotot tükrözik (ellenőrizve: az élő oldal bájtra azonos a
`master` ág tartalmával).

---

## 1. Alapadatok (ezekre van szükség)

| Adat | Érték |
| --- | --- |
| Repository | `paszuppaszup-cell/kincsjel-jatek` |
| Repo URL (HTTPS) | `https://github.com/paszuppaszup-cell/kincsjel-jatek` |
| Repo URL (SSH) | `git@github.com:paszuppaszup-cell/kincsjel-jatek.git` |
| Láthatóság | publikus |
| Deploy ág | **`master`** (ez egyben a default branch is) |
| Publikált könyvtár | **repo gyökér (`/`)**, nem `/docs` |
| Pages forrás típusa | *Deploy from a branch* (klasszikus mód, nincs Actions workflow) |
| Élő URL | **https://paszuppaszup-cell.github.io/kincsjel-jatek/** |
| Base path (al-útvonal!) | **`/kincsjel-jatek/`** |
| Build lépés | **nincs** — tiszta statikus HTML/CSS/JS, ahogy a repóban van |
| Custom domain | nincs (nincs `CNAME` fájl) |
| HTTPS | GitHub Pages kényszeríti |

Mivel ez **project page** (nem `<user>.github.io` repo), az oldal a
`/kincsjel-jatek/` al-útvonalon fut. Ez a legfontosabb tudnivaló: minden abszolút
hivatkozásnak tartalmaznia kell ezt a prefixet, különben 404-et ad.

---

## 2. Hogyan tölts fel kódot (3 út)

### 2/a. Git push a `master` ágra (ez történik ma)

Amint a `master` ágra bekerül egy commit, a GitHub Pages automatikusan újrapublikál
(általában 30–90 másodperc, plusz max. 10 perc CDN cache — lásd 6. pont).

```bash
git clone https://github.com/paszuppaszup-cell/kincsjel-jatek.git
cd kincsjel-jatek
# ... fájlok módosítása ...
git add -A
git commit -m "Deploy: <mi változott>"
git push -u origin master
```

Hitelesítés tokennel (nem interaktív környezetben):

```bash
git remote set-url origin https://x-access-token:${GITHUB_TOKEN}@github.com/paszuppaszup-cell/kincsjel-jatek.git
git push -u origin master
```

### 2/b. Push egy **másik** repóból (cross-repo deploy)

Ha a forráskód másik projektben van, és onnan kell ide tolni a kész (statikus)
kimenetet, a másik repo workflow-jába ez kerüljön:

```yaml
name: Deploy to kincsjel-jatek Pages

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      # ha van build lépés, itt fusson, és a kimenet legyen ./dist
      # - run: npm ci && npm run build

      - name: Push to Pages repo
        uses: peaceiris/actions-gh-pages@v4
        with:
          # PAT (nem a GITHUB_TOKEN!), mert másik repóba írunk
          personal_token: ${{ secrets.KINCSJEL_PAGES_TOKEN }}
          external_repository: paszuppaszup-cell/kincsjel-jatek
          publish_branch: master
          publish_dir: ./dist       # vagy ./ ha nincs build
          # force_orphan: true      # csak ha a teljes history-t el akarod dobni
          user_name: github-actions[bot]
          email: github-actions[bot]@users.noreply.github.com
```

Ugyanez action nélkül, nyers gittel:

```bash
git config --global user.name  "deploy-bot"
git config --global user.email "deploy-bot@users.noreply.github.com"
git clone --depth 1 --branch master \
  https://x-access-token:${KINCSJEL_PAGES_TOKEN}@github.com/paszuppaszup-cell/kincsjel-jatek.git out
rsync -a --delete --exclude .git ./dist/ ./out/
cd out && git add -A && git commit -m "Deploy $(date -u +%F_%T)" && git push origin master
```

### 2/c. GitHub Contents API (git kliens nélkül)

```
PUT https://api.github.com/repos/paszuppaszup-cell/kincsjel-jatek/contents/<útvonal>
Authorization: Bearer <token>
Body: { "message": "...", "content": "<base64>", "branch": "master", "sha": "<meglévő fájl sha-ja>" }
```

---

## 3. Jogosultságok / token

A választott feltöltési módtól függően:

| Mód | Szükséges jog |
| --- | --- |
| Push ugyanebből a repóból (Actions) | beépített `GITHUB_TOKEN`, `permissions: contents: write` |
| Push **másik** repóból | **fine-grained PAT** a `paszuppaszup-cell/kincsjel-jatek` repóra: `Contents: Read and write` (több nem kell) |
| Klasszikus PAT | `repo` scope |
| Deploy key | write jogú SSH deploy key a repón (`Settings → Deploy keys → Allow write access`) |

A tokent a forrás repo `Settings → Secrets and variables → Actions` alatt kell
titkosított secretként tárolni (pl. `KINCSJEL_PAGES_TOKEN`). Tokent soha ne
commitolj a repóba.

> Ha valaki később átállítja a Pages forrását „GitHub Actions”-re, akkor az ottani
> workflow-nak `permissions: { pages: write, id-token: write, contents: read }` kell,
> és az `actions/upload-pages-artifact` + `actions/deploy-pages` párost használja
> (példa a 8. pontban). **A jelenlegi beállítás mellett erre nincs szükség.**

---

## 4. Mit vár el az oldal a feltöltött fájloktól

- **Minden a repo gyökerében van**, alkönyvtárak: `app/`, `js/`, `styles/`, `docs/`,
  `supabase/`. A belépési pont a gyökér `index.html`.
- **`404.html`** a gyökérben — a GitHub Pages ezt szolgálja ki ismeretlen útvonalra.
- **Relatív útvonalak** használandók (`./js/kincsjel.js`, `palyak.html`). Az oldal ma
  végig relatív hivatkozásokat használ; kivétel a `404.html`, ami szándékosan
  abszolút `/kincsjel-jatek/...` prefixet használ (mert tetszőleges mélységű URL-en
  is megjelenhet).
- **`/kincsjel-jatek/` prefix** minden abszolút hivatkozásnál. Gyökérre mutató
  `/styles/...` alakú hivatkozás 404-et ad.
- **`manifest.webmanifest`**: `"scope": "./"`, `"start_url": "palyak.html"` — relatív,
  ne írd át abszolútra.
- **Service worker**: `service-worker.js` a gyökérben; a regisztráció az
  `import.meta.url`-hez képest oldja fel az útvonalat, így a scope automatikusan
  `/kincsjel-jatek/` lesz. A fájlnak a gyökérben kell maradnia, különben a scope
  leszűkül és megszűnik az offline működés.
- **Nincs Jekyll-igény.** Jelenleg nincs aláhúzással (`_`) kezdődő fájl vagy mappa,
  ezért a Jekyll feldolgozás nem tesz kárt. Ha a feltöltő projekt ilyen fájlokat
  generálna (pl. `_next/`, `_assets/`), **kötelező egy üres `.nojekyll` fájl** a
  gyökérbe, különben azokat a Pages kihagyja.
- **Nagyságrendi limitek** (GitHub Pages): max. 1 GB publikált tartalom, max. 100 MB
  fájlonként, ~10 build/óra. A projekt jelenleg néhány száz KB.

---

## 5. SEO / abszolút URL-ek, amiket együtt kell tartani a domainnel

Ha a domain valaha változik (pl. custom domain), ezeket kell átírni:

- `sitemap.xml` — minden `<loc>` teljes URL-lel
- `robots.txt` — `Sitemap:` sor (és a `Disallow` sorok: `admin.html`,
  `jelszo-uj.html`, `jatekos.html`)
- `index.html` — `og:url`, `og:image`, `canonical`, JSON-LD `url`/`image`
- `palyak.html`, `terkep.html`, `ranglista.html` — `canonical`
- `js/ui.js` (~263. sor) — a megosztókártyára rajzolt szöveg:
  `paszuppaszup-cell.github.io/kincsjel-jatek`
- Custom domain esetén: `CNAME` fájl a gyökérbe (csak a domain neve, egy sorban) +
  DNS beállítás, és a base path `/` lesz, tehát a `404.html` abszolút hivatkozásait
  is át kell írni.

---

## 6. Deploy után — kötelező lépések

1. **Service worker verzió bump.** A `service-worker.js` első sorai:
   `const CACHE = 'kincsjel-v2';` — **minden deploynál növeld** (`v3`, `v4`, …),
   különben a visszatérő látogatók a régi shellt kapják. (A cache network-first,
   de az `activate` handler csak új verzióstring esetén purge-öl.)
2. **CDN cache**: a Pages `cache-control: max-age=600` fejlécet ad, tehát a friss
   tartalom akár 10 percig késhet a böngészőkben. Ellenőrzéshez: hard reload vagy
   `curl -sI https://paszuppaszup-cell.github.io/kincsjel-jatek/`.
3. **Ellenőrzés**:
   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" https://paszuppaszup-cell.github.io/kincsjel-jatek/
   ```
4. **Smoke teszt az élő oldalon** (Playwright, lásd `tests/smoke.spec.js`):
   ```bash
   npm i -D @playwright/test
   BASE_URL=https://paszuppaszup-cell.github.io/kincsjel-jatek npx playwright test
   ```
   `BASE_URL` nélkül lokálisan `python -m http.server 5503`-mal fut.

---

## 7. Backend (nem Pages, de a deploy szempontjából tudni kell)

Az oldal statikus, de futásidőben Supabase-t hív:

- Supabase URL: `https://loqrbxiesihtedmzixvd.supabase.co`
- Publishable (anon) kulcs: a `js/kincsjel.js` 12–13. sorában, **szándékosan
  kliensoldali** — RLS védi, nem titok, nem kell secretbe tenni.
- Nincs build-time env változó, nincs `.env` — a feltöltő projektnek **semmilyen
  titkot nem kell injektálnia**.
- Auth redirect: a `redirectTo` az aktuális `location.href`-ből számolódik, tehát a
  Supabase dashboardban a **Redirect URL-ek közé fel kell venni**:
  `https://paszuppaszup-cell.github.io/kincsjel-jatek/**`

---

## 8. Opcionális: átállás GitHub Actions-alapú Pages deployra

Csak akkor kell, ha build lépés lesz, vagy nem a `master` gyökeréből akarunk
publikálni. Ilyenkor a repo `Settings → Pages → Source` értékét **„GitHub Actions”**-re
kell állítani (ez UI-ban vagy API-n történik, nem elég a workflow fájl!), és a
`.github/workflows/pages.yml` így néz ki:

```yaml
name: Deploy Pages

on:
  push:
    branches: [master]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: .          # statikus site a gyökérben
      - id: deployment
        uses: actions/deploy-pages@v4
```

Figyelem: az átállás után a puszta `master` push már **nem** publikál magától,
csak a workflow lefutása.

---

## 9. Gyors checklist a feltöltő projektnek

- [ ] Cél: `paszuppaszup-cell/kincsjel-jatek`, ág `master`, könyvtár: gyökér
- [ ] Token: fine-grained PAT, `Contents: Read and write` (secretben)
- [ ] A feltöltött fa gyökerében van `index.html` és `404.html`
- [ ] Minden abszolút hivatkozás `/kincsjel-jatek/` prefixszel
- [ ] `_`-sal kezdődő mappa esetén `.nojekyll` a gyökérben
- [ ] `service-worker.js` a gyökérben, `CACHE` verzió megnövelve
- [ ] Push után HTTP 200 a `https://paszuppaszup-cell.github.io/kincsjel-jatek/` címen
- [ ] (opcionális) smoke teszt `BASE_URL`-lel az élő oldal ellen
