# Aletheia Canvas

Canvas infinit pentru bisericile de casă și grupele de ucenicie Aletheia. Se deschide în browser, fără instalare și fără cont.

**Aplicația:** <https://miliesi.github.io/aletheia-canvas/>

Tablele se salvează în browserul fiecăruia și nu ajung pe GitHub. Dacă ștergi datele browserului, pierzi tablele pe care nu le-ai salvat ca fișier.

## Pornire locală

```bash
python3 -m http.server 8791 --bind 127.0.0.1
```

Apoi deschide <http://localhost:8791>.

## Teste

```bash
node --test tests/
```

Proba cu 40 de participanți simulați, pe releul local (câteva secunde):

```bash
node tests/live-load.mjs
```

## Sesiunile live

Aplicația comunică printr-un releu Cloudflare (`relay/`). Mesajele sunt criptate în browser (AES-GCM), iar cheia stă doar în link, după `#`, deci nu ajunge la releu. Releul nu stochează table; vede doar numărul de conexiuni, adresele lor și mărimea mesajelor.

Pentru probe pe același calculator, pe lângă serverul de mai sus:

```bash
node relay/dev.mjs 8793
```

Pe `localhost` aplicația folosește releul local, deci codul QR de acolo nu merge pe telefon. Aplicația publică folosește `wss://aletheia-canvas-relay.miliesi.workers.dev`. Adresa este în `js/link.js` și în `connect-src` din `index.html`. Releul primește conexiuni doar de la <https://miliesi.github.io>.

Proba cu 40 de participanți pe releul publicat:

```bash
node tests/live-load.mjs 40 wss://aletheia-canvas-relay.miliesi.workers.dev
```

Releul se publică în Cloudflare din `relay/` (`wrangler.jsonc` are setările). Un push pe GitHub nu îl schimbă.

## Structura

| Fișier | Rol |
|---|---|
| `js/geom.js` | contururi, conectori, traseul săgeților |
| `js/model.js` | elemente, tranzacții, anulare, validarea fișierelor |
| `js/passage.js` | împărțirea textului biblic în versete sau propoziții |
| `js/mindmap.js` | așezarea hărților mentale |
| `js/diagram.js` | simbolurile de diagramă și așezarea cuvintelor |
| `js/render.js` | desenarea pe ecran, în PNG și în miniaturi |
| `js/storage.js` | IndexedDB și formatul de fișier `.aletheia.json` |
| `js/templates.js` | șabloanele pentru table noi |
| `js/app.js` | vedere, mouse, atingere, tastatură, editare, salvare |
| `js/sync.js` | aceeași tablă pentru toți: ordinea schimbărilor, drepturi, blocare |
| `js/link.js` | legătura criptată cu releul, reconectare, linkul de invitație |
| `js/session.js` | regulile unei sesiuni, fără interfață |
| `js/live.js` | sesiunea pe ecran: pornire, intrare, comutator, urmărire, ieșire |
| `js/qr.js` | codul QR, făcut local |
| `relay/worker.js` | releul Cloudflare; `relay/dev.mjs` îl pornește local |
| `js/minimap.js` | harta mică a tablei: deplasare și selectare |
| `js/help.js` | textele ajutorului și căutarea în ele |
| `js/ui.js` | bare, dialoguri, pornire |
| `sw.js` | deschiderea aplicației fără internet |

## Pe celălalt Mac

Pentru folosire ajunge adresa aplicației, <https://miliesi.github.io/aletheia-canvas/>. După prima deschidere merge și fără internet.

Pentru lucrul la cod:

```bash
git clone https://github.com/miliesi/aletheia-canvas.git ~/projects/aletheia-canvas
```

Ramura este `main`, iar GitHub Pages publică direct din ea: orice push schimbă aplicația. Este nevoie doar de `python3` pentru pornirea locală și de Node pentru teste. Proiectul nu folosește Obsidian și nu are pluginuri. `.claude/` este pe dispozitiv și nu se sincronizează.

Tablele se mută cu „Salvează” (iconul din stânga jos) sau „Salvează toate tablele” și „Deschide fișier” pe celălalt Mac.

Pe iPad și iPhone, „Salvează” deschide fereastra sistemului: „Salvează în Fișiere” pune tabla în folderul ales. Fișierul nu trece prin GitHub.

## Fonturi și surse de inspirație

Inter, Montserrat, Literata și Playwrite România (`assets/OFL-PlaywriteRO.txt`), sub SIL Open Font License 1.1 (<https://openfontlicense.org>). Fișierele din `assets/` sunt subseturi care păstrează nota de licență în metadate.

Navigarea între ramuri, comentariile legate și scrierea cu Spațiu sunt idei preluate din [Canvas Branches](https://github.com/max-jesch/obsidian-canvas-branches); codul este scris separat.

Stilurile de card și de chenar pornesc de la ideile din Canvas Candy (TfTHacker), a cărui licență permite doar uz personal și interzice distribuirea. De aceea aici nu există niciun fișier, desen sau cod preluat din el.
