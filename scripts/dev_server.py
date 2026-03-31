#!/usr/bin/env python3

import argparse
import json
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
NOTES_PATH = ROOT / "data" / "notes.json"


def default_db():
    return {"characters": [], "notes": []}


def ensure_notes_file():
    NOTES_PATH.parent.mkdir(parents=True, exist_ok=True)
    if not NOTES_PATH.exists():
        NOTES_PATH.write_text(json.dumps(default_db(), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


class AppHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        if self.path == "/api/notes":
            self.handle_get_notes()
            return
        super().do_GET()

    def do_PUT(self):
        if self.path == "/api/notes":
            self.handle_put_notes()
            return
        self.send_error(HTTPStatus.NOT_FOUND, "Not found")

    def handle_get_notes(self):
        ensure_notes_file()
        payload = NOTES_PATH.read_text(encoding="utf-8")
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(payload.encode("utf-8"))

    def handle_put_notes(self):
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length)
        try:
            payload = json.loads(raw.decode("utf-8"))
        except json.JSONDecodeError:
            self.send_error(HTTPStatus.BAD_REQUEST, "Invalid JSON")
            return

        if not isinstance(payload, dict):
            self.send_error(HTTPStatus.BAD_REQUEST, "Expected object")
            return
        if not isinstance(payload.get("characters"), list) or not isinstance(payload.get("notes"), list):
            self.send_error(HTTPStatus.BAD_REQUEST, "Invalid schema")
            return

        ensure_notes_file()
        NOTES_PATH.write_text(
            json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        self.send_response(HTTPStatus.NO_CONTENT)
        self.send_header("Cache-Control", "no-store")
        self.end_headers()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--port", type=int, default=8080)
    args = parser.parse_args()

    ensure_notes_file()
    server = ThreadingHTTPServer((args.host, args.port), AppHandler)
    print(f"Serving {ROOT} on http://{args.host}:{args.port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
