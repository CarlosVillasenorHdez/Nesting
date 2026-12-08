"""NestBox Lite — launcher de escritorio para Windows.
Arranca el backend FastAPI en segundo plano (sin ventana de consola visible) y lo muestra
en una ventana nativa (pywebview), sin barra de direcciones ni clic derecho/consola de depuración.
"""
import os
import socket
import threading
import time
import urllib.request

os.environ["NESTBOX_LITE"] = "1"
os.environ.setdefault("NESTBOX_DATA", os.path.join(os.environ.get("LOCALAPPDATA", os.path.expanduser("~")), "NestBoxLite", "data"))
os.makedirs(os.environ["NESTBOX_DATA"], exist_ok=True)

_LOADING_HTML = """<!doctype html><html><body style="background:#1e1e1e;color:#ddd;
font:16px sans-serif;display:grid;place-items:center;height:100vh;margin:0">
<div>Cargando NestBox Lite…</div></body></html>"""


def _free_port():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p


def _run_server(port):
    import uvicorn
    from app.main import app
    uvicorn.run(app, host="127.0.0.1", port=port, log_level="warning")


def _wait_ready(port, window, timeout=30):
    url = f"http://127.0.0.1:{port}/api/health"
    t0 = time.time()
    while time.time() - t0 < timeout:
        try:
            urllib.request.urlopen(url, timeout=1)
            window.load_url(f"http://127.0.0.1:{port}")
            return
        except Exception:
            time.sleep(0.2)
    window.load_html("<body style='background:#1e1e1e;color:#f55;font:16px sans-serif;"
                      "display:grid;place-items:center;height:100vh;margin:0'>"
                      "<div>No se pudo iniciar el servidor interno. Cierra y vuelve a abrir NestBox Lite.</div></body>")


def main():
    import webview
    port = _free_port()
    threading.Thread(target=_run_server, args=(port,), daemon=True).start()
    window = webview.create_window("NestBox Lite — Eticom", html=_LOADING_HTML, width=1500, height=950, min_size=(1100, 700))
    # pywebview corre esta función en su propio hilo, ya con el loop de la ventana listo
    webview.start(_wait_ready, (port, window), debug=False, private_mode=False)   # debug=False: sin menú contextual ni herramientas de desarrollador


if __name__ == "__main__":
    main()
