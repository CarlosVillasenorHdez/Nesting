# NestBox Lite (versión para Ingeniería)

Build reducido para el equipo de ingeniería de Eticom: **subir archivo → editar diseño → sangrado →
cotas → acomodo (nesting) de 2 o más diseños de caja → exportar PDF y DXF del nesting.**
No incluye CNC, ficha técnica del suaje, verificación de defectos, sobrantes de papel ni planeación
de trabajos — esas rutas del backend quedan deshabilitadas (no solo ocultas en pantalla) cuando corre
en modo Lite, y el .exe no abre consola ni permite clic derecho / herramientas de desarrollador.

**Importante sobre "protección":** el JS de este proyecto corre en el navegador; aun minificado y
empacado dentro de un .exe, alguien con las herramientas correctas (y tiempo) puede extraerlo. Esto
desalienta la copia casual, no la detiene por completo. El código fuente completo (este repo) nunca
se entrega a ingeniería — solo el .exe compilado.

## Generar el .exe
Se compila en Windows (PyInstaller no cruza de Linux a Windows), vía GitHub Actions:

```
gh workflow run build-lite.yml
gh run watch                      # o revisa la pestaña Actions en GitHub
gh run download <run-id> -n NestBoxLite-windows -D dist_lite
```

El artefacto `NestBoxLite.exe` queda en `dist_lite/`. Entrega solo ese archivo a ingeniería.

## Desarrollo local (Linux/Mac, para probar antes de compilar)
```
bash lite/build_static_lite.sh                 # genera static_lite/ (copia recortada y minificada)
NESTBOX_LITE=1 python -m uvicorn app.main:app --port 8766
```

## Nota sobre protección (pendiente de endurecer)
`lite/compile_app.py` compila `app/` a bytecode (.pyc) para no empacar el .py legible, pero el análisis
automático de PyInstaller (necesario para detectar fastapi/shapely/numpy/etc.) a veces también extrae
algunos .py de `app/` como dato en texto plano por su cuenta (es el mismo bug que nos hacía perder
`app/main.py` — ver commits de diagnóstico). Mientras no se excluya `app` del análisis automático y se
declaren a mano sus dependencias externas, no hay garantía de que *ningún* .py quede legible en
`%TEMP%` mientras corre el programa. Pendiente si se quiere subir el nivel de protección.
