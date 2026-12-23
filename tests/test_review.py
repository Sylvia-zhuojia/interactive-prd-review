"""Check the template and the distributed offline example without modifying either."""
import base64
import copy
import importlib.util
import json
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / 'skills' / 'interactive-prd-review'


def load_module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def embedded(html, element):
    match = re.search(r'<script id="' + element + r'" type="application/json">(.*?)</script>',
                      html, re.S)
    return json.loads(match.group(1))


class ReviewTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.temp.cleanup)
        cls.project = Path(cls.temp.name) / 'example'
        demo = load_module('demo', ROOT / 'examples' / 'make_demo.py')
        demo.make_example(cls.project)
        cls.build = load_module('example_build', cls.project / 'build.py')
        cls.source = cls.build.read('review-source.json')
        cls.seed = cls.build.read('editor-state.json')
        cls.html = (cls.project / 'review.html').read_text(encoding='utf-8')

    def test_example_is_reproducible_and_has_no_edits(self):
        self.assertEqual(self.html, (ROOT / 'examples' / 'wechat.html').read_text(encoding='utf-8'))
        self.assertEqual(embedded(self.html, 'editor-seed'), {
            'documentId': self.source['documentId'], 'revision': 0, 'entries': {}})
        self.assertEqual(embedded(self.html, 'review-source'), self.source)
        self.assertNotRegex(self.html, r'<(?:script|img|iframe|link)\b[^>]*(?:src|href)=["\x27]https?://')

    def test_embedded_photos_are_the_reviewed_assets(self):
        photos = re.findall(r'data:image/jpeg;base64,([a-zA-Z0-9+/=]+)', self.html)
        self.assertEqual(len(photos), 9)
        self.assertEqual({base64.b64decode(data, validate=True) for data in photos},
                         {path.read_bytes() for path in (ROOT / 'examples' / 'assets').glob('*.jpg')})

    def test_new_project_starts_empty_and_rejects_overwrite(self):
        target = Path(self.temp.name) / 'blank'
        command = [sys.executable, str(SKILL / 'scripts' / 'new_review.py'), str(target)]
        subprocess.run(command, check=True, capture_output=True)
        original = (target / 'review-source.json').read_bytes()
        self.assertEqual(json.loads(original)['changes'], [])
        self.assertNotEqual(subprocess.run(command, capture_output=True).returncode, 0)
        self.assertEqual((target / 'review-source.json').read_bytes(), original)

    def test_unapproved_versions_invalid_dates_and_empty_updates_are_rejected(self):
        for patch in [{'approved': False}, {'date': '2025-02-29'}, {'rows': []}, {'id': 'v1'}]:
            with self.subTest(patch=patch):
                source = copy.deepcopy(self.source)
                source['changes'][-1].update(patch)
                with self.assertRaises((AssertionError, ValueError)):
                    self.build.validate(source, self.seed)

    def test_broken_links_are_rejected(self):
        for patch in [{'pageId': 'removed'}, {'stateId': 'missing'}, {'noteId': 'missing'},
                      {'stateId': 'quote'}, {'summaryKey': 'missing'}]:
            with self.subTest(patch=patch):
                source = copy.deepcopy(self.source)
                row = next(r for r in source['changes'][-1]['rows'] if r['id'] == 'retry')
                row.update(patch)
                with self.assertRaises(AssertionError):
                    self.build.validate(source, self.seed)

    def test_guide_examples_and_documented_data(self):
        source = copy.deepcopy(self.source)
        guide = next(p for p in source['pages'] if p.get('kind') == 'guide')
        self.assertEqual(len(guide['states']), 4)
        self.assertEqual(sum(len(s['tables']) for s in guide['states']), 8)
        self.assertEqual(sum('target' in n for s in guide['states']
                             for n in s['diagram']['nodes']), 20)
        self.assertEqual(sum('target' in row for s in guide['states']
                             for t in s['tables'] for row in t['rows']), 22)
        docs = (SKILL / 'references' / 'guide-pages.md').read_text(encoding='utf-8')
        example = json.loads(docs.split('```json')[1].split('```')[0])
        source = json.loads((SKILL / 'assets/starter/review-source.json').read_text(encoding='utf-8'))
        source['fields'].update(example['fields'])
        source['pages'].insert(0, example['page'])
        seed = {'documentId': source['documentId'], 'entries': {}, 'revision': 0}
        self.assertTrue(self.build.validate(source, seed))
        for page in source['pages']:
            for note in page['notes']:
                note.pop('guide', None)
        source['pages'] = [p for p in source['pages'] if p.get('kind') != 'guide']
        self.assertTrue(self.build.validate(source, seed))

    def test_inconsistent_guides_are_rejected(self):
        for mutate in [
            lambda s: s['diagram']['nodes'][0]['target'].update(pageId='absent'),
            lambda s: s['diagram']['nodes'][0]['target'].update(noteId='absent'),
            lambda s: s['diagram']['edges'][-1].pop('labelKey'),
            lambda s: s['diagram']['edges'][0].update(to='absent'),
            lambda s: s['tables'][0]['rows'][0]['cells'].pop(),
            lambda s: s['tables'][0]['rows'][0]['target'].update(stateId='absent'),
            lambda s: s['tables'][0]['rows'][0].update(id=s['tables'][0]['rows'][1]['id']),
        ]:
            source = copy.deepcopy(self.source)
            mutate(source['pages'][0]['states'][0])
            with self.assertRaises(AssertionError):
                self.build.validate(source, self.seed)
        state = copy.deepcopy(self.seed)
        edges = self.source['pages'][0]['states'][0]['diagram']['edges']
        key = edges[-1]['labelKey']
        for invalid in [' ', '**' + self.source['fields'][edges[-2]['labelKey']] + '**']:
            state['entries'][key] = {'value': invalid, 'revision': 1}
            with self.assertRaises(AssertionError):
                self.build.validate(self.source, state)

    @unittest.skipUnless(shutil.which('node'), 'Node.js is optional for SVG and Mermaid checks')
    def test_diagram_exports_and_search_read_edited_fields(self):
        script = """
const assert = require('assert').strict;
const source = JSON.parse(require('fs').readFileSync(0, 'utf8'));
const $ = () => ({addEventListener() {}});
const edits = {'guide.default.node.start': '点击 <步骤>', 'note.retry.0': '重试按钮状态'};
const value = k => edits[k] ?? source.fields[k];
const plain = s => s;
const esc = s => s.replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const matches = (s, words) => words.every(w => s.includes(w));
const snippet = s => s;
""" + (self.project / 'review-guides.js').read_text(encoding='utf-8') + """
const guide = source.pages[0], d = guide.states[0].diagram;
const svg = drawDiagram(d, true);
assert.ok(svg.includes('点击 &lt;步骤&gt;'));
assert.ok(!svg.includes('data-edit') && !svg.includes('data-guide-node'));
const diagram = guideMermaid(d);
assert.ok(diagram.startsWith('graph LR') && diagram.includes('点击 <步骤>'));
assert.equal(searchGuides(guide,['点击 <步骤>'])[0].fieldKey, 'guide.default.node.start');
assert.equal(searchGuides(guide,['重试按钮状态'])[0].stateId, 'retry');
assert.equal(searchGuides(guide,['同一时刻只显示'])[0].stateId, 'default');
"""
        subprocess.run(['node', '-e', script], input=json.dumps(self.source), text=True, check=True)

    def test_rebuild_preserves_edits_and_escapes_embedded_data(self):
        target = Path(self.temp.name) / 'editing'
        shutil.copytree(self.project, target)
        builder = load_module('editing_build', target / 'build.py')
        key, text = 'change.retry.summary', '保留手动编辑 </script> 及换行\n下一行'
        state = copy.deepcopy(self.seed)
        state.update(revision=1, entries={key: {'revision': 1, 'value': text}})
        (target / 'editor-state.json').write_text(json.dumps(state), encoding='utf-8')
        builder.build()
        html = (target / 'review.html').read_text(encoding='utf-8')
        self.assertEqual(embedded(html, 'review-source')['fields'][key], text)
        self.assertEqual(embedded(html, 'editor-seed'), state)
        self.assertNotIn(text, html)
        self.assertEqual(builder.read('review-source.json'), self.source)

    @unittest.skipUnless(shutil.which('node'), 'Node.js is optional for the JS sorting test')
    def test_ordering_and_search_use_effective_text(self):
        script = """
const assert = require('assert').strict;
const source = JSON.parse(require('fs').readFileSync(0, 'utf8'));
const $ = () => ({addEventListener() {}});
const edits = {'change.retry.summary': '点击感叹号后重发'};
const value = k => edits[k] ?? source.fields[k];
const plain = s => s;
const matches = (s, words) => words.every(w => s.includes(w));
const snippet = s => s;
""" + (self.project / 'review-changes.js').read_text(encoding='utf-8') + """
const before = JSON.stringify(source);
const versions = orderedChanges();
assert.deepEqual(versions.map(v => v.id), ['v3', 'v2', 'v1']);
assert.deepEqual(versions[0].rows.map(r => r.id), ['draft', 'reply', 'retry', 'jump']);
assert.equal(searchChanges(['第三版', '点击感叹号后重发'])[0].row.id, 'retry');
assert.equal(searchChanges(['初版评审稿'])[0].versionIndex, 2);
assert.equal(JSON.stringify(source), before);
source.changes[1].date = source.changes[2].date;
source.changes[1].order = 2;
assert.equal(orderedChanges()[0].id, 'v2');
"""
        subprocess.run(['node', '-e', script], input=json.dumps(self.source), text=True, check=True)


if __name__ == '__main__':
    unittest.main()
