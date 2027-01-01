"""Optional local BYOK bridge. The caller supplies its own credentials per request."""
from html import escape
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import sys
from urllib import request, error, parse
import webbrowser

root = Path(__file__).resolve().parent
providers = json.loads((root / "src/providers.json").read_text(encoding="utf8"))


def option(name, default=""):
    # Keep existing local gateway setups working after the rename.
    for prefix in ("XIANGSUNI_", "PAGEINLAY_", "PAGEPILOT_", "FOLIO_"):
        if prefix + name in os.environ:
            return os.environ[prefix + name]
    return default


custom = option("ENDPOINT")
custom_model = option("MODEL")
if custom:
    url = parse.urlparse(custom)
    loopback = url.hostname in ("localhost", "127.0.0.1", "::1")
    if not (url.hostname and (url.scheme == "https" or url.scheme == "http" and loopback)
            and url.path.endswith("/chat/completions")
            and not (url.username or url.password or url.query or url.fragment or url.params)):
        sys.exit("XIANGSUNI_ENDPOINT 必须使用 HTTPS 或本机地址，且以 /chat/completions 结尾。")

page = (root / "index.html").read_text(encoding="utf8")
tags = ('<meta name="xiangsuni-proxy" content="on">'
        f'<meta name="xiangsuni-custom" content="{escape(custom)}">'
        f'<meta name="xiangsuni-model" content="{escape(custom_model)}">')
page = page.replace('<meta charset="UTF-8">', '<meta charset="UTF-8">'+tags, 1).encode()


class NoRedirect(request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


class Local(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def respond(self, code, body=b'', mime='application/json'):
        self.send_response(code)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_GET(self):
        if self.headers.get('Host') != host:
            return self.respond(403)
        if self.path not in ('/', '/index.html'):
            return self.respond(404)
        self.respond(200, page, 'text/html; charset=utf-8')

    def do_POST(self):
        if self.path != '/api/chat':
            return self.respond(404)
        if (self.headers.get('Host') != host or self.headers.get('Origin') != 'http://'+host
                or self.headers.get_content_type() != 'application/json'):
            return self.respond(403)
        try:
            size = int(self.headers.get('Content-Length', 0))
            if not 0 < size <= 1500000:
                return self.respond(413)
            data = json.loads(self.rfile.read(size))
            label = data['provider']
            cfg = providers[label]
            workspace = data.get('workspace', '')
            endpoint = custom if label == "custom" else cfg['endpoint']
            if not endpoint:
                return self.respond(403)
            if label == "qwen" and workspace:
                if not re.fullmatch('[a-zA-Z0-9-]{1,80}', workspace):
                    return self.respond(400)
                endpoint = f'https://{workspace}.cn-beijing.maas.aliyuncs.com/compatible-mode/v1/chat/completions'
            body = json.dumps(dict(model=data['model'], messages=data['messages'],
                                   tools=data['tools'], tool_choice=data['tool_choice'],
                                   stream=False, **cfg['options']), ensure_ascii=False).encode()
        except (KeyError, TypeError, ValueError):
            return self.respond(400)
        headers = {'Content-Type': 'application/json'}
        auth = self.headers.get('Authorization', '')
        if auth:
            if not re.fullmatch(r'Bearer [!-~]{1,2048}', auth):
                return self.respond(401)
            headers['Authorization'] = auth
        elif parse.urlparse(endpoint).hostname not in ('localhost','127.0.0.1','::1'):
            return self.respond(401)
        try:
            req = request.Request(endpoint, body, headers)
            with request.build_opener(NoRedirect).open(req, timeout=85) as response:
                answer = response.read(4000001)
                if len(answer) > 4000000:
                    return self.respond(502)
                self.respond(200, answer)
        except error.HTTPError as e:
            self.respond(e.code if e.code >= 400 else 502)
        except (OSError, ValueError):
            self.respond(502)


if __name__ == '__main__':
    server = ThreadingHTTPServer(('127.0.0.1', int(option('PORT','8866'))), Local)
    host = '127.0.0.1:'+str(server.server_port)
    print('http://'+host+'  像素泥 · 本机 BYOK 网关（Ctrl+C 停止）', flush=True)
    if '--open' in sys.argv:
        webbrowser.open('http://'+host)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.server_close()
