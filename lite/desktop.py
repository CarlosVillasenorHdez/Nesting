"""NestBox Lite — launcher de escritorio para Windows.
Arranca el backend FastAPI en segundo plano (sin ventana de consola visible) y lo muestra
en una ventana nativa (pywebview), sin barra de direcciones ni clic derecho/consola de depuración.
"""
import os
import socket
import threading
import time
import traceback
import urllib.request

os.environ["NESTBOX_LITE"] = "1"
_DATA = os.path.join(os.environ.get("LOCALAPPDATA", os.path.expanduser("~")), "NestBoxLite")
os.environ.setdefault("NESTBOX_DATA", os.path.join(_DATA, "data"))
os.makedirs(os.environ["NESTBOX_DATA"], exist_ok=True)
_LOG = os.path.join(_DATA, "nestboxlite.log")   # para poder diagnosticar sin ventana de consola

_LOADING_HTML = """<!doctype html><html><body style="background:#1e1e1e;color:#ddd;
font:16px sans-serif;display:grid;place-items:center;height:100vh;margin:0">
<div>Cargando NestBox Lite…</div></body></html>"""


def _log(msg):
    try:
        with open(_LOG, "a", encoding="utf-8") as f:
            f.write(time.strftime("%Y-%m-%d %H:%M:%S ") + msg + "\n")
    except Exception:
        pass


def _free_port():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p


def _diag():
    import sys
    lines = [f"sys.path={sys.path}", f"_MEIPASS={getattr(sys, '_MEIPASS', None)}", f"frozen={getattr(sys, 'frozen', False)}"]
    try:
        import app
        lines.append(f"import app OK: app.__file__={getattr(app, '__file__', None)} app.__path__={list(getattr(app, '__path__', []))}")
        import pkgutil
        lines.append(f"pkgutil.iter_modules(app.__path__)={[m.name for m in pkgutil.iter_modules(app.__path__)]}")
    except Exception:
        lines.append("import app FALLÓ:\n" + traceback.format_exc())
    try:
        import importlib
        importlib.import_module("app.main")
        lines.append("importlib.import_module('app.main') OK")
    except Exception:
        lines.append("importlib.import_module('app.main') FALLÓ:\n" + traceback.format_exc())
    _log("diagnóstico:\n" + "\n".join(lines))


def _run_server(port):
    try:
        import uvicorn
        from app.main import app
        config = uvicorn.Config(app, host="127.0.0.1", port=port, log_level="warning")
        server = uvicorn.Server(config)
        server.install_signal_handlers = lambda: None   # corre en un hilo secundario: uvicorn no puede (ni debe) tocar señales aquí
        _log(f"arrancando servidor interno en el puerto {port}")
        server.run()
    except Exception:
        _log("el servidor interno truena al arrancar:\n" + traceback.format_exc())
        _diag()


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
    _log("tiempo de espera agotado esperando /api/health")
    window.load_html("<body style='background:#1e1e1e;color:#f55;font:16px sans-serif;"
                      "display:grid;place-items:center;height:100vh;margin:0'>"
                      f"<div>No se pudo iniciar el servidor interno.<br>Revisa el registro en {_LOG}</div></body>")


_NO_WEBVIEW2_HTML = """<body style="background:#1e1e1e;color:#f55;font:16px sans-serif;
display:grid;place-items:center;height:100vh;margin:0;text-align:center">
<div>Falta el <b>Microsoft Edge WebView2 Runtime</b> en esta computadora.<br><br>
Instálalo desde <u>https://go.microsoft.com/fwlink/p/?LinkId=2124703</u> y vuelve a abrir NestBox Lite.<br>
(Casi siempre ya viene en Windows 10/11, pero puede faltar en equipos con Windows desactualizado.)</div></body>"""


def main():
    import webview
    port = _free_port()
    threading.Thread(target=_run_server, args=(port,), daemon=True).start()
    window = webview.create_window("NestBox Lite — Eticom", html=_LOADING_HTML, width=1500, height=950, min_size=(1100, 700))
    try:
        # gui="edgechromium": fuerza el motor moderno (Edge/Chromium). Sin esto, pywebview puede caer en
        # silencio al motor viejo de Internet Explorer (mshtml) si no encuentra el WebView2 Runtime, y ese
        # motor no entiende buena parte del JS moderno de la app — se ve "medio roto" sin ningún error visible.
        webview.start(_wait_ready, (port, window), gui="edgechromium", debug=False, private_mode=False)
    except Exception:
        _log("no se pudo iniciar con gui='edgechromium' (falta WebView2 Runtime?):\n" + traceback.format_exc())
        window.load_html(_NO_WEBVIEW2_HTML)
        webview.start(debug=False, private_mode=False)   # deja la ventana abierta mostrando el aviso


if __name__ == "__main__":
    main()
