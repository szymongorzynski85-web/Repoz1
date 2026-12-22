"""Składa grę w Siepacz.html i podbija numer w wersja.json, po którym aplikacja poznaje aktualizację."""
import base64, hashlib, json, pathlib, re

root = pathlib.Path(__file__).parent
html = (root / 'index.html').read_text(encoding='utf-8')
data = ''
for name in ['models.json', 'elf.json', 'paladin.json', 'demon.json', 'goblin.json', 'wilk.json', 'krol.json', 'ruiny.json', 'dzwieki.json', 'ziemia.webp', *sorted(p.name for p in root.glob('Elf_*.mp3')), *sorted(p.name for p in root.glob('muz_*.mp3')), *sorted(p.name for p in root.glob('tlo_*.mp3'))]:
    raw = (root / name).read_bytes()
    text = raw.decode() if name.endswith('.json') else base64.b64encode(raw).decode()
    data += f'<script type="text/plain" id="f:{name}">{text}</script>\n'
code = lambda m: '<script>\n' + (root / m.group(1)).read_text(encoding='utf-8') + '</script>\n'
html = re.sub(r'<script src="([^"]+)"></script>', code, html)
html = html.replace('<script>\n', data + '<script>\n', 1)
(root / 'Siepacz.html').write_bytes(html.encode())
opis = root / 'wersja.json'
stara = json.loads(opis.read_text(encoding='utf-8')) if opis.exists() else {'numer': 0, 'sha256': ''}
sha = hashlib.sha256((root / 'Siepacz.html').read_bytes()).hexdigest()
if sha != stara['sha256']:
    n = stara['numer'] + 1
    opis.write_text(json.dumps({'numer': n, 'nazwa': f'1.{n}', 'sha256': sha}, indent=1) + '\n', encoding='utf-8')
print('Siepacz.html', round(len(html) / 1e6, 1), 'MB')
