"""A read-only install folder must not break the catalogue: it falls back to a temp folder."""
import os, subprocess, sys, tempfile
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
code = f"""
import os, sys, builtins
sys.path.insert(0, {root!r})
real = os.makedirs; mk = os.path.realpath(os.path.join({root!r}, 'data'))
def fake(p, *a, **k):
    if os.path.realpath(p).startswith(mk): raise OSError(30, 'Read-only file system', p)
    return real(p, *a, **k)
os.makedirs = fake
import tempfile; fd = tempfile.mkstemp
def mks(*a, **k):
    if os.path.realpath(k.get('dir') or '').startswith(mk): raise OSError(30, 'Read-only file system')
    return fd(*a, **k)
tempfile.mkstemp = mks
os.environ.pop('NESTBOX_DATA', None)
from app import boxes
assert boxes.EPHEMERAL and not boxes.DATA.startswith(mk), boxes.DATA
b = boxes.save_box({{'name': 'ro-test', 'kind': 'x', 'params': {{}}, 'paths': []}}) if hasattr(boxes, 'save_box') else None
print('fallback data dir:', boxes.DATA, 'catalogue entries:', len(boxes.list_boxes()))
"""
r = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True); print(r.stdout.strip(), r.stderr.strip()[-400:]); assert r.returncode == 0
print("READONLY OK")
