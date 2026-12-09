# -*- mode: python ; coding: utf-8 -*-
# Build: pyinstaller lite/NestBoxLite.spec   (run from the repo root, on Windows)
import os
import sys
from PyInstaller.utils.hooks import collect_submodules
block_cipher = None
root = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(SPEC)), ".."))
sys.path.insert(0, root)

_app_submodules = collect_submodules("app")
print(f"[NestBoxLite] collect_submodules('app'): {len(_app_submodules)} -> {_app_submodules}")

a = Analysis(
    [os.path.join(root, "lite", "desktop.py")],
    pathex=[root],
    binaries=[],
    datas=[
        (os.path.join(root, "static_lite"), "static_lite"),
        # PyInstaller a veces reclasifica mal algunos .py de un paquete propio entre "código puro" (PYZ) y
        # "dato" al armar un .exe de un solo archivo, y deja algunos módulos fuera de ambos sin avisar — nos
        # pasó con app/main.py y app/boxes.py (quedaban ausentes del extraído en tiempo de ejecución aunque
        # la build terminaba "bien"). Para no depender de esa heurística, se empaca app/ ya compilado a
        # bytecode (.pyc, generado por lite/compile_app.py — sin los .py) como dato: así siempre queda en
        # disco al arrancar y Python lo importa de forma normal, sin pasar por el PYZ ni dejar texto legible.
        (os.path.join(root, "lite", "_app_compiled", "app"), "app"),
    ],
    hiddenimports=_app_submodules + ["uvicorn.logging", "uvicorn.loops.auto", "uvicorn.protocols.http.auto", "uvicorn.protocols.websockets.auto", "uvicorn.lifespan.on"],
    hookspath=[],
    runtime_hooks=[],
    noarchive=False,
    cipher=block_cipher,
)
pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

exe = EXE(
    pyz, a.scripts, a.binaries, a.zipfiles, a.datas, [],
    name="NestBoxLite",
    console=False,          # oculta la ventana de consola/servidor
    onefile=True,
    icon=None,
)
