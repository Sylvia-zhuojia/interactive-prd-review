#!/usr/bin/env python3
"""Create an isolated review project; never overwrite an existing directory."""
import argparse
import json
import shutil
import uuid
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path)
    parser.add_argument('--title', default='产品功能评审')
    parser.add_argument('--width', type=int, default=402)
    parser.add_argument('--height', type=int, default=874)
    args = parser.parse_args()
    if args.width < 280 or args.height < 400:
        parser.error('画布尺寸过小，请提供目标产品的逻辑尺寸')
    target = args.directory.expanduser().resolve()
    if target.exists():
        parser.error('目录已存在；为保护原稿，请用新目录，已有项目应局部修改')
    template = Path(__file__).resolve().parents[1] / 'assets' / 'starter'
    shutil.copytree(template, target, ignore=shutil.ignore_patterns('__pycache__', '*.pyc'))
    source_path = target / 'review-source.json'
    source = json.loads(source_path.read_text(encoding='utf-8'))
    source.update(documentId='review-' + uuid.uuid4().hex[:16], title=args.title)
    source['device'] = dict(width=args.width, height=args.height)
    source_path.write_text(json.dumps(source, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    state = dict(documentId=source['documentId'], revision=0, entries={})
    (target/'editor-state.json').write_text(json.dumps(state, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    print(f'已创建：{target}\n先替换示例内容，再运行 build.py 与 serve.py；原项目未修改。')


if __name__ == '__main__':
    main()
