"""Składa grę w jeden samodzielny plik Siepacz.html."""
import base64, pathlib, re

root = pathlib.Path(__file__).parent
html = (root / 'index.html').read_text(encoding='utf-8')
data = ''
for name in ['models.json', 'Light_Attack.wav', 'Heavy_Attack.wav', 'Critical_Attack.wav']:
    raw = (root / name).read_bytes()
    text = raw.decode() if name.endswith('.json') else base64.b64encode(raw).decode()
    data += f'<script type="text/plain" id="f:{name}">{text}</script>\n'
code = lambda m: '<script>\n' + (root / m.group(1)).read_text(encoding='utf-8') + '</script>\n'
html = re.sub(r'<script src="([^"]+)"></script>', code, html)
html = html.replace('<script>\n', data + '<script>\n', 1)
(root / 'Siepacz.html').write_text(html, encoding='utf-8')
print('Siepacz.html', round(len(html) / 1e6, 1), 'MB')
