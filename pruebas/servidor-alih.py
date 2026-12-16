#!/usr/bin/env python3
# Server uji yang MENIRU Cloudflare Workers Static Assets:
# /index.html -> 307 Location: /   (persis perilaku produksi)
# Selain itu menyajikan berkas statis dari root proyek.
import http.server, os, socketserver, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)
    def do_GET(self):
        if self.path.split('?')[0] == '/index.html':
            self.send_response(307)
            self.send_header('Location', '/')
            self.send_header('Content-Length', '0')
            self.end_headers()
            return
        super().do_GET()
    def log_message(self, *a):
        pass

if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8792
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(('127.0.0.1', port), H) as s:
        s.serve_forever()
