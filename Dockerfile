# Imagen para hospedar NestBox Lite (motor de nesting para ingeniería) como web app.
# No empaqueta nada de escritorio (PyInstaller/pywebview) — eso es solo para el .exe de respaldo.

FROM node:20-slim AS staticbuild
WORKDIR /src
COPY static ./static
COPY lite/build_static_lite.sh lite/minify.mjs lite/package.json* lite/package-lock.json* ./lite/
RUN cd lite && (npm ci || npm install) && cd .. && bash lite/build_static_lite.sh

FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app
COPY --from=staticbuild /src/static_lite ./static_lite

ENV NESTBOX_LITE=1
ENV NESTBOX_DATA=/data
# /data debe ser un volumen persistente en el host (si no, los diseños subidos se pierden al reiniciar).
VOLUME ["/data"]

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
