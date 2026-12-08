"""NestBox Lite — launcher de escritorio para Windows.
Arranca el backend FastAPI en segundo plano (sin ventana de consola visible) y lo muestra
en una ventana nativa (pywebview), sin barra de direcciones ni clic derecho/consola de depuración.
"""
import os
import socket
import threading

os.environ["NESTBOX_LITE"] = "1"
os.environ.setdefault("NESTBOX_DATA", os.path.join(os.environ.get("LOCALAPPDATA", os.path.expanduser("~")), "NestBoxLite", "data"))
os.makedirs(os.environ["NESTBOX_DATA"], exist_ok=True)


def _free_port():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p


def _run_server(port):
    import uvicorn
    from app.main import app
    uvicorn.run(app, host="127.0.0.1", port=port, log_level="warning")


def main():
    import webview
    port = _free_port()
    t = threading.Thread(target=_run_server, args=(port,), daemon=True)
    t.start()
    window = webview.create_window("NestBox Lite — Eticom", f"http://127.0.0.1:{port}", width=1500, height=950, min_size=(1100, 700))
    webview.start(debug=False, private_mode=False)   # debug=False: sin menú contextual ni herramientas de desarrollador


if __name__ == "__main__":
    main()
