"""Build an offline, unofficial WeChat interaction study using only fictional content."""
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
SKILL = HERE.parent / 'skills' / 'interactive-prd-review'


def make_example(project):
    source = json.loads((HERE/'wechat.json').read_text(encoding='utf-8'))
    subprocess.run([sys.executable, str(SKILL/'scripts/new_review.py'), str(project),
                    '--title', source['title']], check=True)
    seed = dict(documentId=source['documentId'], revision=0, entries={})
    for filename, obj in [('review-source.json', source), ('editor-state.json', seed)]:
        (project/filename).write_text(json.dumps(obj, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    shutil.copytree(HERE/'assets', project/'assets')
    shutil.copyfile(HERE/'wechat.js', project/'prototype.js')
    style = project/'style.css'
    css = style.read_text(encoding='utf-8')
    start = css.index('/* Sample product styling.')
    end = css.index('@media(min-width:1700px)', start)
    style.write_text(css[:start]+css[end:]+'\n'+(HERE/'wechat.css').read_text(encoding='utf-8'),
                     encoding='utf-8')
    subprocess.run([sys.executable, str(project/'build.py'), '--check'], check=True)
    subprocess.run([sys.executable, str(project/'build.py')], check=True)


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp:
        project = Path(tmp)/'wechat'
        make_example(project)
        shutil.copyfile(project/'review.html', HERE/'wechat.html')
