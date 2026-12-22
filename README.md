# Siepacz: Krypta Popiołów

Mroczne action RPG 3D w stylu Diablo, grywalne w przeglądarce na komputerze i telefonie. Własny silnik WebGL 2, bez zewnętrznych bibliotek.

## Uruchomienie

**Najprościej:** pobierz `Siepacz.html` i otwórz go w przeglądarce. To cała gra w jednym pliku, działa bez serwera i bez internetu.

## Aplikacja na Androida

Projekt jest w katalogu `android/` (Android 8.0 lub nowszy). GitHub Actions buduje APK, testuje go na emulatorze i umieszcza w [wydaniu `android`](../../releases/tag/android).

Aplikacja przy starcie porównuje swój numer z `wersja.json` na gałęzi `main` i sama pobiera nowszy `Siepacz.html`. Żeby wydać aktualizację gry: zmień pliki, uruchom `python3 build.py` i wyślij commit. Zapis gracza zostaje.

### Wersja z osobnymi plikami

`index.html` wczytuje pliki przez `fetch`, więc potrzebuje serwera HTTP (samo otwarcie `index.html` z dysku nie zadziała):

```
python3 -m http.server 8000
```

Potem otwórz http://localhost:8000.

## Bohaterowie

- **Siepacz**: ork z toporem i tarczą, walczy w zwarciu.
- **Łuczniczka**: mroczna elfka z łukiem, walczy z dystansu. Model wyrzeźbiony od zera dla tej gry. Mniej życia, więcej trafień krytycznych.

Każda postać ma osobny zapis.

## Sterowanie

| Klawisz | Działanie |
| --- | --- |
| WASD / klik | ruch |
| LPM / J | Cięcie / Strzał, buduje Furię |
| PPM / K | Rozłupanie / Przeszycie |
| 1 / L | Miażdżenie / Gniew księżyca |
| Spacja | Szarża / Unik |
| 2 / R | Ryk krwi / Łaska lasu |
| F (trzymaj) | blok tarczą; blok w ostatniej chwili odbija pociski, atak zza tarczy to uderzenie (ork) |
| Q | mikstura |
| E | użyj |
| I, C, M | ekwipunek, rozwój, mapa |

Na telefonie lewy kciuk prowadzi postać, prawy używa przycisków.

## Pliki

- `Siepacz.html`: cała gra w jednym pliku, tworzona poleceniem `python3 build.py`
- `index.html`: strona i style interfejsu
- `engine.js`: renderer, shadery, GLB, cząstki, dźwięk
- `world.js`: motywy pięter, generator podziemi, modele wrogów
- `game.js`: walka, przedmioty, wrogowie, rysowanie sceny
- `heroes.js`: bohaterowie, umiejętności elfki, lot strzał
- `items.js`: modele 3D przedmiotów, miniatury, podgląd postaci
- `ui.js`: ekwipunek, handlarz, sterowanie, start gry
- `models.json`: model orka i efekty ataków (GLB w base64)
- `elf.json`: model elfki i efekty jej strzał
- `*.wav`, `Elf_*.mp3`: dźwięki bohaterów

Zapis gry trafia do `localStorage` przeglądarki.
