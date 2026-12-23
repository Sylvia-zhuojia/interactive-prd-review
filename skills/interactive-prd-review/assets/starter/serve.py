#!/usr/bin/env python3
"""Local editor with per-field revision checks and atomic file persistence."""
import argparse
import copy
import json
import threading
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from build import ROOT, atomic, build, read, validate

LOCK = threading.RLock()
BUILD_ERROR = ''


def timestamp():
    return datetime.now(timezone.utc).isoformat(timespec='milliseconds')


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, format, *args):
        pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def respond(self, code, data):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json;charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if urlsplit(self.path).path == '/__review__/state':
            with LOCK:
                self.respond(200, dict(state=read('editor-state.json'), buildError=BUILD_ERROR))
        else:
            super().do_GET()

    def do_POST(self):
        global BUILD_ERROR
        if urlsplit(self.path).path != '/__review__/save':
            return self.respond(404, dict(error='接口不存在'))
        try:
            # The server is local; reject browser writes originating at another site.
            origin = self.headers.get('Origin')
            if origin and urlsplit(origin).netloc != self.headers.get('Host'):
                return self.respond(403, dict(error='来源不匹配'))
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 1024*1024:
                raise ValueError('请求长度无效')
            payload = json.loads(self.rfile.read(size))
            with LOCK:
                source, old = read('review-source.json'), read('editor-state.json')
                if payload.get('documentId') != source['documentId']:
                    raise ValueError('文档不匹配')
                operations = payload.get('operations')
                if not isinstance(operations, list) or not 0 < len(operations) <= 100:
                    raise ValueError('没有有效修改')
                state = copy.deepcopy(old)
                conflicts, changes, seen = [], [], set()
                for op in operations:
                    key, value = op.get('key'), op.get('value')
                    if key not in source['fields'] or key in seen or not isinstance(value, str) or len(value) > 60000:
                        raise ValueError('字段、长度或内容无效')
                    seen.add(key)
                    prior = state['entries'].get(key)
                    revision = prior['revision'] if prior else 0
                    if prior and prior['value'] == value:
                        continue
                    if op.get('baseRevision') != revision:
                        conflicts.append(key)
                        continue
                    state['revision'] += 1
                    state['entries'][key] = dict(value=value, revision=state['revision'], updatedAt=timestamp())
                    changes.append(dict(key=key, before=prior, after=state['entries'][key]))
                validate(source, state)
                if changes:
                    atomic(ROOT/'editor-state.json', json.dumps(state, ensure_ascii=False, indent=2)+'\n')
                    with (ROOT/'editor-history.jsonl').open('a', encoding='utf-8') as out:
                        out.write(json.dumps(dict(at=timestamp(), client=payload.get('client'), changes=changes), ensure_ascii=False)+'\n')
                    try:
                        build()
                        BUILD_ERROR = ''
                    except Exception as error:
                        BUILD_ERROR = str(error)
                self.respond(409 if conflicts else 200, dict(state=state, conflicts=conflicts, buildError=BUILD_ERROR))
        except (ValueError, KeyError, TypeError, AssertionError) as error:
            self.respond(400, dict(error=str(error)))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=4190, help='0表示自动选择空闲端口')
    args = parser.parse_args()
    build()
    server = ThreadingHTTPServer(('127.0.0.1', args.port), Handler)
    print(f'可编辑评审：http://127.0.0.1:{server.server_port}/index.html', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.server_close()
