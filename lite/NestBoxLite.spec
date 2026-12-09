# -*- mode: python ; coding: utf-8 -*-
# Build: pyinstaller lite/NestBoxLite.spec   (run from the repo root, on Windows)
import os
import sys
from PyInstaller.utils.hooks import collect_submodules
block_cipher = None
root = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(SPEC)), ".."))
sys.path.insert(0, root)   # collect_submodules("app") corre antes de que Analysis() aplique pathex: sin esto no encuentra el paquete y se queda callado

_app_submodules = collect_submodules("app")
if not _app_submodules:
    raise SystemExit("collect_submodules('app') no encontró nada — revisa que 'root' apunte al repo (tiene app/__init__.py)")
print(f"[NestBoxLite] empacando {len(_app_submodules)} submódulos de app/: {_app_submodules}")

a = Analysis(
    [os.path.join(root, "lite", "desktop.py")],
    pathex=[root],
    binaries=[],
    datas=[
        (os.path.join(root, "static_lite"), "static_lite"),
    ],
    # "from app.main import app" está dentro de una función, no a nivel de módulo: el análisis estático de
    # PyInstaller a veces no baja a los submódulos de un paquete propio en ese caso (ModuleNotFoundError:
    # app.main en tiempo de ejecución aunque la build compile bien). collect_submodules fuerza a incluirlos todos.
    hiddenimports=_app_submodules + ["uvicorn.logging", "uvicorn.loops.auto", "uvicorn.protocols.http.auto", "uvicorn.protocols.websockets.auto", "uvicorn.lifespan.on"],
    hookspath=[],
    runtime_hooks=[],
    # main.py importa todos los módulos de app/ siempre (las rutas de CNC/plan/verify/stock solo quedan
    # desactivadas en tiempo de ejecución por NESTBOX_LITE=1 en desktop.py). Van empacados como bytecode
    # compilado dentro del .exe, no como .py legible — no se puede excluirlos de la build sin romper el import.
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
