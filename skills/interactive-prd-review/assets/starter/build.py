#!/usr/bin/env python3
"""Build a self-contained review document while retaining every saved overlay."""
import argparse
from datetime import date
import base64
import json
import mimetypes
import os
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def read(name):
    return json.loads((ROOT/name).read_text(encoding='utf-8'))


def atomic(path, text):
    path = Path(path)
    temp = path.with_name(path.name+'.building')
    with temp.open('w', encoding='utf-8') as f:
        f.write(text)
        f.flush()
        os.fsync(f.fileno())
    os.replace(temp, path)


def merged(source, state):
    value = json.loads(json.dumps(source))
    if state.get('documentId') != source['documentId']:
        raise ValueError('编辑保存层不属于当前文档，不能覆盖')
    for key, entry in state['entries'].items():
        if key in value['fields']:
            value['fields'][key] = entry['value']
    return value


def validate(source, state):
    assert source['documentId'] and isinstance(source['fields'], dict)
    assert all(isinstance(v, str) for v in source['fields'].values())
    assert state['documentId'] == source['documentId']
    assert all(isinstance(v.get('value'), str) and isinstance(v.get('revision'), int) for v in state['entries'].values())
    ids = [p['id'] for p in source['pages']]
    assert len(ids) == len(set(ids)) and source['initialPage'] in ids
    assert source['device']['width'] >= 280 and source['device']['height'] >= 400
    note_ids = set()
    for page in source['pages']:
        assert page['titleKey'] in source['fields']
        assert len({s['id'] for s in page['states']}) == len(page['states'])
        for s in page['states']:
            assert s['labelKey'] in source['fields']
        for note in page['notes']:
            assert note['id'] not in note_ids, '模块ID重复'
            note_ids.add(note['id'])
            assert note['titleKey'] in source['fields'] and note.get('selector')
            assert note.get('side', 'right') in ('left', 'right')
            if note.get('states'):
                assert set(note['states']) <= {s['id'] for s in page['states']}
            for section in note['sections']:
                assert section['key'] in source['fields']
            if note.get('detailsKey'):
                assert note['detailsKey'] in source['fields']
    version_ids = set()
    pages = {p['id']: p for p in source['pages']}
    initial = min(range(len(source['changes'])), default=None, key=lambda i: (
        source['changes'][i]['date'], source['changes'][i].get('order', 0), i))
    for index, version in enumerate(source['changes']):
        version_id = version.get('id') or version['title']
        assert version_id and version_id not in version_ids, '版本 ID 重复'
        version_ids.add(version_id)
        assert version['title'] and type(version.get('order', 0)) is int
        assert version['rows'] or index == initial, '只有初版可以没有变更行'
        row_ids = set()
        assert version.get('approved') is True, '变更记录尚未确认'
        assert re.fullmatch(r'\d{4}-\d{2}-\d{2}', version['date'])
        date.fromisoformat(version['date'])
        for row in version['rows']:
            row_id = row.get('id') or row['summaryKey']
            assert row_id not in row_ids, '同一版本内行 ID 重复'
            row_ids.add(row_id)
            assert row['pageId'] in pages, '变更记录的目标页面不存在'
            page = pages[row['pageId']]
            if 'stateId' in row:
                assert row['stateId'] in {s['id'] for s in page['states']}, '目标状态不存在'
            if 'noteId' in row:
                note = next((n for n in page['notes'] if n['id'] == row['noteId']), None)
                assert note, '变更记录的目标批注不存在'
                if 'stateId' in row and note.get('states'):
                    assert row['stateId'] in note['states'], '目标状态下没有这条批注'
                if 'context' in row and note.get('contexts'):
                    assert row['context'] in note['contexts'], '该分类没有这条批注'
            for key in ['typeKey','pageKey','summaryKey']:
                assert row[key] in source['fields']
    validate_guides(pages, merged(source, state)['fields'])
    return True


def validate_guides(pages, fields):
    def destination(target, guide=False):
        if target is None:
            return
        assert target.get('pageId') in pages, '规则跳转的目标页面不存在'
        page = pages[target['pageId']]
        assert (page.get('kind') == 'guide') == guide, '规则页和原型页的跳转方向错误'
        assert target['stateId'] in {s['id'] for s in page['states']}, '规则跳转状态不存在'
        if target.get('noteId'):
            note = next((n for n in page['notes'] if n['id'] == target['noteId']), None)
            assert note and (not note.get('states') or target['stateId'] in note['states']), '目标状态下批注不存在'
            if note.get('contexts') and 'context' in target:
                assert target['context'] in note['contexts'], '批注分类不存在'

    for page in pages.values():
        for note in page['notes']:
            destination(note.get('guide'), True)
        if page.get('kind') != 'guide':
            continue
        assert not page['notes'] and page['states']
        for state in page['states']:
            d = state.get('diagram')
            tables = state['tables']
            assert d or tables, '规则页缺少可展示的图表'
            if d:
                nodes = d['nodes']
                ids = {node['id'] for node in nodes}
                assert d['titleKey'] in fields and len(nodes) == len(ids) > 0
                assert len({(n['x'], n['y']) for n in nodes}) == len(ids), '节点位置重复'
                for node in nodes:
                    assert node['id'], '流程节点缺少 ID'
                    assert node['kind'] in ('start', 'step', 'decision', 'end', 'exception')
                    assert node['key'] in fields and node['x'] >= 0 and node['y'] >= 0
                    destination(node.get('target'))
                    if node['kind'] == 'decision':
                        labels = [re.sub(r'\*\*|\[\[/?red\]\]', '', fields.get(e.get('labelKey'), '')).strip()
                                  for e in d['edges'] if e['from'] == node['id']]
                        assert all(labels) and len(set(labels)) == len(labels) >= 2, '判断须有明确且不同的分支'
                for edge in d['edges']:
                    assert edge['from'] in ids and edge['to'] in ids, '连线目标缺失'
                    assert not edge.get('labelKey') or edge['labelKey'] in fields
            assert len({t['id'] for t in tables}) == len(tables)
            for table in tables:
                assert table['titleKey'] in fields and table['columns'] and table['rows']
                for group in ('columns', 'rows'):
                    assert len({item['id'] for item in table[group]}) == len(table[group])
                assert all(col['key'] in fields for col in table['columns'])
                for row in table['rows']:
                    assert len(row['cells']) == len(table['columns']), '表头和数据列数不一致'
                    assert all(key in fields for key in row['cells'])
                    destination(row.get('target'))


def asset_url(relative):
    path = (ROOT/relative).resolve()
    if not path.is_relative_to(ROOT) or not path.is_file():
        raise ValueError('素材路径不可用：'+relative)
    mime = mimetypes.guess_type(path)[0] or 'application/octet-stream'
    return 'data:'+mime+';base64,'+base64.b64encode(path.read_bytes()).decode()


def seed_json(value):
    return json.dumps(value, ensure_ascii=False).replace('<', '\\u003c')


def build():
    source, state = read('review-source.json'), read('editor-state.json')
    validate(source, state)
    # Confirmed source changes are separate from user edits; overlays always win.
    config = merged(source, state)
    proto = (ROOT/'prototype.js').read_text(encoding='utf-8')
    css = (ROOT/'style.css').read_text(encoding='utf-8')
    proto = re.sub(r'\basset\([\'"]([^\'"]+)[\'"]\)', lambda m: json.dumps(asset_url(m[1])), proto)
    css = re.sub(r'url\([\'"]?assets/([^\)\'"]+)[\'"]?\)', lambda m: 'url("'+asset_url('assets/'+m[1])+'")', css)
    shell = (ROOT/'shell.html').read_text(encoding='utf-8')
    runtime = (ROOT/'review.js').read_text(encoding='utf-8')
    for placeholder, name in [('__REVIEW_MAP_SEARCH__','review-map-search.js'),
                              ('__REVIEW_CHANGES__','review-changes.js'),
                              ('__REVIEW_EDITOR__','review-editor.js'),
                              ('__REVIEW_GUIDES__','review-guides.js')]:
        runtime = runtime.replace(placeholder, (ROOT/name).read_text(encoding='utf-8'))
    replacements = {'__STYLE__':css, '__SOURCE__':seed_json(config), '__STATE__':seed_json(state),
                    '__RUNTIME__':runtime, '__PROTOTYPE__':proto}
    for key, value in replacements.items():
        shell = shell.replace(key, value)
    atomic(ROOT/'index.html', shell)
    atomic(ROOT/'review.html', shell)
    return config


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    if args.check:
        validate(read('review-source.json'), read('editor-state.json'))
        print('结构检查通过；请继续用浏览器验证交互与保存。')
    else:
        config = build()
        print('已生成 index.html / review.html；保留全部编辑覆盖。页面数：', len(config['pages']))
