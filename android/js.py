"""Wykonuje JavaScript w grze uruchomionej na emulatorze (tylko do testów)."""
import json, sys, urllib.request, websocket
u = next(p for p in json.load(urllib.request.urlopen('http://127.0.0.1:9222/json')) if p['type'] == 'page')['webSocketDebuggerUrl']
w = websocket.create_connection(u, timeout=20, suppress_origin=True)
w.send(json.dumps({'id': 1, 'method': 'Runtime.evaluate', 'params': {'expression': sys.argv[1], 'returnByValue': True}}))
while True:
    m = json.loads(w.recv())
    if m.get('id') == 1: break
r = m['result']; print(r['result'].get('value', r))
