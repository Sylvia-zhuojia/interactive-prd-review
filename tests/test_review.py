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
