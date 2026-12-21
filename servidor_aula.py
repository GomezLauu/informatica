"""
Servidor local del portal de Informática (modo aula / base para .exe).

Uso:
    python servidor_aula.py

- Sirve el portal y admin.html en http://127.0.0.1:8000
- Al primer uso te pide crear una clave de acceso docente (se guarda hasheada en admin_config.json).
- Valida la clave del lado del servidor para permitir guardar directo en datos.json.
"""

import getpass
import hashlib
import hmac
import http.cookies
import http.server
import json
import os
import secrets
import shutil
import socketserver
import sys
import urllib.parse
import webbrowser
from pathlib import Path

BASE_DIR = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))
# Si se empaqueta como .exe, datos.json y admin_config.json viven junto al ejecutable
DATA_DIR = Path(sys.executable).resolve().parent if getattr(sys, "frozen", False) else Path(__file__).resolve().parent

DATOS_FILE = DATA_DIR / "datos.json"
BACKUP_FILE = DATA_DIR / "datos.backup.json"
CONFIG_FILE = DATA_DIR / "admin_config.json"

SESSIONS = set()


def hash_password(password: str, salt: str) -> str:
    return hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        120_000,
    ).hex()


def load_or_create_config() -> dict:
    if CONFIG_FILE.exists():
        try:
            cfg = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
            if "salt" in cfg and "passwordHash" in cfg:
                return cfg
        except Exception:
            pass

    env_pw = os.environ.get("ADMIN_PASSWORD", "").strip()
    if env_pw:
        pw = env_pw
    elif sys.stdin.isatty():
        print("\n=== Configuración inicial: Acceso docente ===")
        print("Elegí una contraseña para poder editar el portal desde admin.html.")
        while True:
            pw = getpass.getpass("Nueva clave docente: ").strip()
            if len(pw) < 4:
                print("Usá al menos 4 caracteres.")
                continue
            pw2 = getpass.getpass("Repetila para confirmar: ").strip()
            if pw != pw2:
                print("No coinciden, probá de nuevo.")
                continue
            break
    else:
        raise RuntimeError(
            "No existe admin_config.json. Ejecutá el script en una terminal o definí ADMIN_PASSWORD."
        )

    salt = secrets.token_hex(16)
    cfg = {
        "salt": salt,
        "passwordHash": hash_password(pw, salt),
    }
    CONFIG_FILE.write_text(json.dumps(cfg, indent=2), encoding="utf-8")
    print(f"Clave guardada en {CONFIG_FILE.name} (de forma segura, no en texto plano).\n")
    return cfg


class PortalHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE_DIR), **kwargs)

    def log_message(self, format, *args):
        print(f"[{self.address_string()}] {format % args}")

    def _get_session_token(self) -> str:
        raw = self.headers.get("Cookie", "")
        cookie = http.cookies.SimpleCookie()
        cookie.load(raw)
        morsel = cookie.get("itsb_session")
        return morsel.value if morsel else ""

    def _is_authenticated(self) -> bool:
        token = self._get_session_token()
        return bool(token) and token in SESSIONS

    def _send_json(self, status: int, payload: dict, extra_headers: list | None = None):
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        if extra_headers:
            for k, v in extra_headers:
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(data)

    def _read_body(self) -> bytes:
        length = int(self.headers.get("Content-Length", "0"))
        if length < 0 or length > 10 * 1024 * 1024:
            raise ValueError("Tamaño de solicitud inválido")
        return self.rfile.read(length)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)

        # Bloquear acceso web al archivo de configuración de clave
        if parsed.path.lower().endswith("admin_config.json"):
            self._send_json(403, {"error": "Acceso denegado"})
            return

        if parsed.path == "/api/estado":
            self._send_json(
                200,
                {
                    "servidorLocal": True,
                    "autenticado": self._is_authenticated(),
                },
            )
            return

        # Servir datos.json siempre desde DATA_DIR (junto al .exe si está congelado)
        if parsed.path == "/datos.json" and DATOS_FILE.exists():
            data = DATOS_FILE.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)
            return

        return super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)

        if parsed.path == "/api/login":
            try:
                body = json.loads(self._read_body().decode("utf-8"))
                password = str(body.get("password", ""))
            except Exception:
                self._send_json(400, {"error": "Solicitud inválida"})
                return

            cfg = self.server.admin_config
            expected = cfg["passwordHash"]
            actual = hash_password(password, cfg["salt"])
            if hmac.compare_digest(actual, expected):
                token = secrets.token_urlsafe(32)
                SESSIONS.add(token)
                cookie = f"itsb_session={token}; Path=/; HttpOnly; SameSite=Strict"
                self._send_json(200, {"ok": True}, [("Set-Cookie", cookie)])
            else:
                self._send_json(401, {"ok": False, "error": "Clave incorrecta"})
            return

        if parsed.path == "/api/logout":
            token = self._get_session_token()
            SESSIONS.discard(token)
            cookie = "itsb_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0"
            self._send_json(200, {"ok": True}, [("Set-Cookie", cookie)])
            return

        if parsed.path == "/api/guardar":
            if not self._is_authenticated():
                self._send_json(401, {"ok": False, "error": "Tenés que iniciar sesión como docente."})
                return

            try:
                raw = self._read_body().decode("utf-8")
                parsed_data = json.loads(raw)
                if not isinstance(parsed_data, dict) or "site" not in parsed_data or "courses" not in parsed_data:
                    raise ValueError("Faltan las secciones 'site' o 'courses'.")
            except Exception as err:
                self._send_json(400, {"ok": False, "error": f"JSON inválido: {err}"})
                return

            try:
                if DATOS_FILE.exists():
                    shutil.copy2(DATOS_FILE, BACKUP_FILE)
                tmp_file = DATOS_FILE.with_suffix(".json.tmp")
                tmp_file.write_text(json.dumps(parsed_data, indent=2, ensure_ascii=False), encoding="utf-8")
                os.replace(tmp_file, DATOS_FILE)
                self._send_json(200, {"ok": True})
            except Exception as err:
                self._send_json(500, {"ok": False, "error": f"No se pudo guardar: {err}"})
            return

        self._send_json(404, {"error": "Endpoint no encontrado"})


class ReuseTCPServer(socketserver.TCPServer):
    allow_reuse_address = True


def main():
    admin_config = load_or_create_config()
    host = "127.0.0.1"
    port = int(os.environ.get("PORT", "8000"))

    try:
        httpd = ReuseTCPServer((host, port), PortalHandler)
    except OSError:
        httpd = ReuseTCPServer((host, 0), PortalHandler)
        port = httpd.server_address[1]

    httpd.admin_config = admin_config
    url = f"http://{host}:{port}/index.html"
    print(f"Portal de Informática corriendo en: {url}")
    print(f"Acceso docente: http://{host}:{port}/admin.html")
    print("Presioná Ctrl+C para cerrar.\n")

    if os.environ.get("NO_BROWSER") != "1":
        webbrowser.open(url)

    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor cerrado.")
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
