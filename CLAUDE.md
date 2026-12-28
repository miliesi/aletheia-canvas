# Aletheia Canvas

Canvas infinit în română pentru bisericile de casă și grupele de ucenicie Aletheia. HTML, CSS și JavaScript simplu, fără biblioteci și fără build. Structura și comenzile sunt în `README.md`.

## Agreed starting point (2026-12-28)

Stabilit prin grilling și confirmat de utilizator.

- **La ce folosește**: brainstorming cu bilețele, scheme de texte biblice, hărți mentale și conceptuale.
- **Cine**: utilizatorul conduce de pe laptop; uneori grupa lucrează independent. De obicei 10-15 persoane, uneori 25-40.
- **Dispozitive**: editare pe laptop și tabletă. Pe telefon, la început, vizualizare și „Adaugă bilețel”; din 2026-12-28, telefonul este editor complet (cerut).
- **Unelte**: bilețele, text, forme, săgeți, desen liber, imagini, hărți mentale, text biblic lipit manual și împărțit în blocuri, anulare, mai multe table, fișiere, export PNG.
- **Săgeți**: se prind de conectorii elementelor și nu se desprind când elementul se mută, se redimensionează, se rotește sau își schimbă forma.
- **Date**: tablele și imaginile stau doar pe dispozitivele participanților, niciodată pe GitHub. Codul este public.
- **Sesiuni live (etapa 2)**: releu Cloudflare care transmite mesaje criptate și nu stochează nimic; cheia stă în link. Intrare prin link sau cod QR și prenume, fără cont. Comutator „Conduc eu / Lucru liber”. În Lucru liber oricine poate modifica orice, anularea afectează doar acțiunile proprii, iar conducătorul poate bloca elemente. Copia rămâne pe dispozitivul participantului, cu un buton de ștergere; există și sesiuni din care nu se păstrează copii. „Adaugă bilețel” de pe telefon merge doar în Lucru liber. Test cu 40 de conexiuni simulate.
- **Aspect**: bleumarin `#0f1e33`, crem `#f3ebdd`, auriu `#d9b35f`, cărămiziu `#5a1f1f`, Montserrat și Inter.
- **În afara primei versiuni**: AI, grafice, conturi, legătura cu bible.com (posibilă mai târziu).
- **Ordinea**: etapa 1, canvasul local, pe care utilizatorul îl încearcă; apoi etapa 2, sesiunile live.
- **Gata înseamnă**: o întâlnire condusă de pe laptop, grupa intrată prin QR și lucrând liber, tabla redeschisă corect din fișier pe celălalt Mac.
- **Cer acordul separat pentru**: commit, crearea repo-ului public, publicarea releului în Cloudflare.

## Adăugat după prima încercare (2026-12-28)

- Fonturi la alegere pentru orice text: Sans (Inter), Serif (Literata), Cursiv (Playwrite România, ales de utilizator).
- Bara de unelte se închide cu triunghiul și se mută la stânga, dreapta, sus sau jos; poziția se ține minte pe dispozitiv.
- Bilețelele au chenar reglabil în pixeli (0-24), implicit 1 px, în nuanța bilețelului sau într-o culoare aleasă.
- Preluate ca idei din Canvas Branches: navigare cu săgeți între ramuri, ordonare cu Shift, selectarea ramurii, comentarii legate, Spațiu pentru scris, imagine lipită pe o ramură. Nepreluate: culorile după adâncime. Așezarea liberă a ramurilor a fost adăugată mai târziu, la cerere.
- Diagrame biblice (cerute cu o captură de ecran ca model): paleta „Diagramă” se deschide cu triunghi lângă bara de unelte și are cele 26 de simboluri și linii, plus legare și dezlegare. La „Biblie”, „Pe cuvinte” face din fiecare cuvânt un element separat; un bloc existent se desparte din bara de opțiuni. Cuvintele și liniile se aliniază la margini (Alt le lasă libere), iar `,` și `.` rotesc cu 15°.
- Gruparea și separarea sunt pentru orice elemente de pe tablă, nu doar pentru diagrame: butoane cu text în paletă, plus „Alege mai multe” pentru tabletă.
- Zone cu nume (tip `zone`): dreptunghi colorat cu titlu, sub celelalte elemente. Apartenența se deduce din poziție (mijlocul elementului e înăuntru), nu se salvează. Zona se mută cu tot conținutul; ștergerea ei lasă elementele.
- Textul din bilețele și forme se micșorează la desenare ca să încapă; mărimea lui proprie (`fs`) rămâne. `fit` arată că mărimea formei a fost aleasă manual.
- Aliniere: stânga, centru, dreapta, justified.
- „Bilețel” se numește acum „Card” în interfață (tipul intern rămâne `note`, ca fișierele vechi să se deschidă). Cardurile au stiluri gata făcute, chenar continuu, întrerupt, punctat sau dublu, pe laturi alese, colțuri, umbră, degrade, antet, subsol și etichete laterale.
- Sursa de idei pentru carduri: vault-ul Canvas Candy. Licența lui e doar pentru uz personal și interzice distribuirea, iar repo-ul nostru va fi public: nu se copiază din el CSS, SVG-uri sau stickere.
- Hartă: aliniere automată (implicit) sau liberă, pentru fiecare hartă în parte. Câmpul `loose` stă pe rădăcină. În modul liber `layout` schimbă doar mărimea ramurilor; la revenirea în automat se păstrează partea și ordinea de pe tablă.
- Bara de unelte urmează modelul Excalidraw: numai iconuri, numele la trecerea mouse-ului (`#tip`), câte o tastă pentru fiecare unealtă, implicit sus, tot mobilă și pliabilă. Lacătul (Q) păstrează unealta.
- Paleta de stil (`#style`, tasta P) ține tot ce schimbă înfățișarea, după unealta aleasă sau după selecție. `A.style[unealtă]` păstrează stilul pentru elementele noi.
- Câmpuri noi: `op` (opacitate 10-99), `rg` (trasare de mână 1 sau 2; card, formă, săgeată), `dash: 'dot'` la săgeți. Desenul de mână este scris aici, fără cod din Excalidraw.
- Tastele uneltelor sunt inițialele românești; când inițiala e ocupată, altă literă din nume (rOmb, deseN, săgeAtă, diaGramă). Q rămâne pentru lacăt. Comentariul este ⇧ C.
- Fără bară superioară (cerut 2026-12-28): iconul cu paleta de pictor (`#easel`, tasta P) stă în stânga jos. Panoul lui (`#easel-box`) are numele tablei, salvare, meniul (≡, `#menu`) și stilurile (`#style`). Stilurile apar singure când e ceva de stilizat; meniul se închide la prima apăsare pe tablă. Dacă salvarea nu reușește, iconul primește un „!” roșu. Panoul este cu 40% mai mic decât la început (164 px, cerut), cu text de minimum 11 px, în afară de butonul „Cursiv”.
- Textele interfeței sunt mici, la cerere: 13 px de bază, minimum 11 px. Textul de pe table nu depinde de ele.
- Fără bară de jos (cerut 2026-12-28): acțiunile selecției (`actions` în `ui.js`) sunt prima secțiune din paletă. Elementul `#panel` nu mai există.
- Colțul din stânga jos (`.corner`): paleta, apoi anulează și refă, apoi zoomul (îngust), apoi harta. În dreapta jos stă singur ajutorul „?” (`#help-corner`). Fiecare colț urcă atunci când bara de unelte trece peste el.
- În bara de unelte, textul biblic și diagramele biblice formează un grup separat, la capăt.
- Bara de unelte orizontală nu lasă niciodată butoane rămase pe al doilea rând (cerut după proba pe iPad): se îngustează până la 36 px pe buton (`snug`), iar sub atât trece pe două rânduri egale (`two`).
- Harta mică (`js/minimap.js`, buton separat după zoom): tragerea mută vederea, atingerea unui element îl selectează și îl aduce în mijloc.
- Ajutorul (`js/help.js`, butonul „?”) are capitole și căutare fără diacritice. Uneltele și tastele lor vin din `TOOLS`. Când se schimbă o funcție, se schimbă și textul ei de aici.

## Telefonul ca editor (2026-12-28)

- Telefonul poate face tot ce face tableta. `A.phone` mai înseamnă doar ecran mic, nu drepturi mai puține.
- Sus: meniul, anulează și refă, toată tabla, harta, ajutorul. Jos, pe rânduri care se trag în lateral: uneltele, simbolurile, iar deasupra lor `#quick`, cu acțiunile selecției. `placePhone` din `ui.js` le așază.
- Paleta mare deschide doar meniul, iar butonul de stil din `#quick` deschide stilurile. Ele nu apar singure, fiindcă ar acoperi tabla.
- Prima atingere selectează, abia apoi trasul mută elementul. Altfel, pe o tablă plină, orice deplasare ar muta ceva.
- La scris, `closeUp` mărește și ține textul deasupra tastaturii, după `visualViewport`. „+ Ramură”, „+ Alături” și „+ Card” țin loc de Tab și Enter.
- Butonul și fereastra „Adaugă card” cu prenume au fost scoase. Câmpul `by` rămâne în fișiere; etapa 2 va cere prenumele la intrare.
- Făcut pe ramura `telefon-editor`, unită cu `main` și ștearsă în aceeași zi.

## Etapa 2, sesiunile live (2026-12-28)

- Făcută pe ramura `sesiuni-live`, unită cu `main` în aceeași zi. Releul `aletheia-canvas-relay` este publicat în contul Cloudflare al utilizatorului (cu acordul lui, 2026-12-28). Orice republicare cere din nou acordul. Un push pe GitHub nu schimbă releul.
- Tabla adevărată este la conducător. Releul dă ordinea mesajelor, iar fiecare dispozitiv ține `base` (confirmat) și `pending` (schimbările proprii). Când conducătorul lipsește, participanții doar privesc sau aleg „Continuă singur”.
- Drepturile sunt verificate la fiecare dispozitiv în `Sync.remote`, nu doar ascunse în interfață. Conducătorul se dovedește printr-un secret al cărui hash este numele camerei.
- Prenumele autorului (`by`) apare pe carduri și, cerut după prima probă reală (Mac, iPad, iPhone), sub forme.
- „Cine a scris”: `who` ține, pentru fiecare rând al textului, prenumele celor care l-au scris. `Board._sign` îl pune la scris (`Board.author`, gol în afara sesiunii), `AC.joinWho` îl îmbină la fel pe toate dispozitivele. Ce s-a scris înainte sau a fost lipit nu are nume. `anon` = sesiune fără nume: `Sync.write` scoate `who` și `by` din ce se adaugă, iar numele puse mai demult rămân.
- `AC.changes` compară întâi rândurile, apoi cuvintele: pe litere, un rând șters lua cu el rândul altcuiva care începea la fel. Un rând abia început („- ”, „2. ”) pleacă doar după două litere sau 3 secunde (`sendText`), ca două rânduri începute deodată să nu se confunde. Rămâne un caz: doi oameni încep în aceeași clipă cu aceleași litere.
- `A.readonly` (doar privește), `A.guest` (nu poate bloca), `A.meta.temp` (sesiune fără copii, totul în memorie).
- Pe `localhost` codul QR nu merge pe alte dispozitive; proba cu telefoane se face doar din aplicația publică.
- Safari pe iPhone și iPad pierde tasta apăsată dacă se schimbă câmpul de text între timp. De aceea textul altora intră în câmp (`adopt`) doar după o pauză de 450 ms și cu `setRangeText` pe partea schimbată, niciodată cu `value =`; până atunci tabla le are pe toate, iar câmpul doar ce s-a scris acolo. De verificat în simulatorul iPhone după orice schimbare la `onInput`, `adopt` sau `closeUp`.
- Textul pleacă în timpul scrisului (`sendText`, la 400 ms). Modificarea unui text poartă și textul dinainte (`was`), iar `AC.mergeText` o îmbină cu ce au scris alții, la fel pe toate dispozitivele. `board.run` strânge scrisul dintr-o editare într-un singur pas de anulare. O versiune veche a aplicației nu cunoaște `was`: după publicare, toți reîncarcă pagina înainte de sesiune.
- După orice schimbare în `sync`, `link`, `session` sau `relay/`: `node tests/live-load.mjs`.

## Reguli de lucru

- Orice schimbare a unei table trece prin `Board.begin/edit/add/remove/commit` din `js/model.js`. Patch-urile care rezultă sunt cele pe care le va transmite etapa 2.
- Tot ce vine din fișier (și, mai târziu, din rețea) trece prin `AC.cleanElements`.
- Textul se rupe doar la spații, niciodată la cratimă.
- După o schimbare rulează `node --test tests/`, apoi verifică în browser.
