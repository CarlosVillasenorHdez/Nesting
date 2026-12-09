"""Prepara lite/_app_compiled/app/: una copia de app/ con cada .py compilado a .pyc "legacy" (junto al
módulo, sin carpeta __pycache__) y el .py original borrado. Así el .exe empaca bytecode, no texto legible,
y de paso evita el bug de PyInstaller que reclasificaba mal algunos módulos de un paquete propio al armar
un .exe de un solo archivo (nos pasó con app/main.py y app/boxes.py).
"""
import compileall
import os
import shutil

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(os.path.dirname(ROOT), "app")
DST_BASE = os.path.join(ROOT, "_app_compiled")
DST = os.path.join(DST_BASE, "app")


def main():
    shutil.rmtree(DST_BASE, ignore_errors=True)
    shutil.copytree(SRC, DST, ignore=shutil.ignore_patterns("__pycache__"))
    ok = compileall.compile_dir(DST, legacy=True, quiet=1, optimize=0)
    if not ok:
        raise SystemExit("compileall falló al compilar app/ — revisa errores arriba")
    n = 0
    for base, _, files in os.walk(DST):
        for f in files:
            if f.endswith(".py"):
                os.remove(os.path.join(base, f)); n += 1
    print(f"[compile_app] {DST}: {n} .py compilados a .pyc y borrados (solo queda bytecode)")


if __name__ == "__main__":
    main()
