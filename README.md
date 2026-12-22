# Krew i Stal

<img src="ikona.png" width="160" alt="Ikona gry: zakrwawiony topór">

Mroczne action RPG 3D w stylu Diablo, grywalne w przeglądarce na komputerze i telefonie. Własny silnik WebGL 2, bez zewnętrznych bibliotek.

## Uruchomienie

**Najprościej:** pobierz `Siepacz.html` i otwórz go w przeglądarce. To cała gra w jednym pliku, działa bez serwera i bez internetu.

## Aplikacja na Androida

Projekt jest w katalogu `android/` (Android 8.0 lub nowszy). GitHub Actions buduje APK, testuje go na emulatorze i umieszcza w [wydaniu `android`](../../releases/tag/android).

Aplikacja przy starcie porównuje swój numer z `wersja.json` na gałęzi `main` i sama pobiera nowszy `Siepacz.html`. Żeby wydać aktualizację gry: zmień pliki, uruchom `python3 build.py` i wyślij commit. Zapis gracza zostaje.

Przycisk „Przenieś zapis gry” na ekranie tytułowym kopiuje postępy między aplikacjami i przeglądarką.

### Wersja z osobnymi plikami

`index.html` wczytuje pliki przez `fetch`, więc potrzebuje serwera HTTP (samo otwarcie `index.html` z dysku nie zadziała):

```
python3 -m http.server 8000
```

Potem otwórz http://localhost:8000.

## Bohaterowie

- **Siepacz**: ork z toporem i tarczą, walczy w zwarciu.
- **Łuczniczka**: mroczna elfka z łukiem, walczy z dystansu. Model wyrzeźbiony od zera dla tej gry. Mniej życia, więcej trafień krytycznych.

- **Paladyn**: rycerz z mieczem i tarczą. Uświęca ziemię, razi nieumarłych światłem i leczy się modlitwą.

Każda postać ma osobny zapis.

## Sterowanie

| Klawisz | Działanie |
| --- | --- |
| WASD / klik | ruch |
| LPM / J | Cięcie / Strzał / Cięcie mieczem, buduje Furię |
| PPM / K | Rozłupanie / Przeszycie / Młot wiary |
| 1 / L | Miażdżenie / Gniew księżyca / Słup światła |
| Spacja | Szarża / Unik / Szarża wiary |
| 2 / R | Ryk krwi / Łaska lasu / Modlitwa |
| F (trzymaj) | blok tarczą; blok w ostatniej chwili odbija pociski, atak zza tarczy to uderzenie (ork i paladyn) |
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
- `paladin.json`: model paladyna
- `*.wav`, `Elf_*.mp3`: dźwięki bohaterów

## Autorzy modeli

Paladyn: ["The Forgotten Knight"](https://sketchfab.com/3d-models/the-forgotten-knight-d14eb14d83bd4e7ba7cbe443d76a10fd), autor dark_igorek, licencja [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Model zmieniony: uproszczona siatka, nowy szkielet i animacje, połączone tekstury, usunięta podstawka z różami.

Zapis gry trafia do `localStorage` przeglądarki.
