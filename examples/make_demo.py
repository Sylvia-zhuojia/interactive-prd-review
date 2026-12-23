"""Build the fictional workshop example from the public template alone."""
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
SKILL = HERE.parent / 'skills' / 'interactive-prd-review'


def make_example(project):
    subprocess.run([sys.executable, str(SKILL/'scripts/new_review.py'), str(project),
                    '--title', '周末手作 · 预约评审', '--height', '730'], check=True)
    source = json.loads((project/'review-source.json').read_text(encoding='utf-8'))
    source['documentId'] = 'example-pottery-public-1'
    source['reviewNotice'] = '虚构示例 · 提交仅在本页演示'
    source['baselineLabel'] = '第二版'
    source['fields'].update({
        'ui.brand': '周末手作',
        'ui.greeting': '周六，做一只小陶杯',
        'ui.description': '揉泥、拉坯、上色，初次体验也能参加。',
        'ui.cardMeta': '周六   14:00 – 16:00',
        'ui.cardTitle': '陶艺体验课',
        'ui.cardDescription': '含陶泥、工具和烧制，每次预约一人。',
        'ui.namePlaceholder': '用虚构昵称试填即可',
        'note.tabs.display': '默认打开**可预约**。切到“已结束”时，只展示已结束的场次。',
        'note.tabs.interaction': '从填写页返回，保留原来的分类和滚动位置。',
        'note.active.title': '可预约的场次',
        'note.active.display': '每张卡片展示课程名称、场次时间和课程简介。',
        'note.active.interaction': '[[red]]点击卡片任意位置，进入该场次的填写页。[[/red]]',
        'note.active.fallback': '没有场次时保留分类栏。[[red]]加载失败时显示“重试”。[[/red]]',
        'note.active.ops': '课程名、场次、封面和展示顺序。',
        'note.active.detail': '[[red]]点击“重试”只刷新当前分类。[[/red]]若此时切换分类，上一分类的延迟响应不能覆盖当前列表。',
        'note.button.title': '填写预约',
        'note.button.action': '点击按钮进入当前场次的填写页。',
        'note.button.back': '返回列表再进同一场次，保留已填姓名[[red]]和备注[[/red]]。',
        'note.form.display': '显示姓名、[[red]]选填备注[[/red]]及确认按钮。',
        'note.form.interaction': '填写有效姓名后手动点击确认。返回列表再进入时，保留姓名[[red]]和备注[[/red]]。',
        'note.form.validation': '[[red]]姓名为空或只有空格时不能提交。[[/red]]提交中按钮禁用，避免重复提交。'
    })
    source['pages'][0]['notes'].insert(2, {
        'id':'book-button','titleKey':'note.button.title','selector':'.app-event .app-button',
        'contexts':['active'],'states':['default'],'side':'left',
        'sections':[{'label':'交互','key':'note.button.action'},{'label':'返回规则','key':'note.button.back'}]
    })

    def row(key, kind, title, summary, page, note, state='default'):
        base='change.'+key+'.'
        source['fields'].update({base+'type':kind, base+'page':title, base+'summary':summary})
        return dict(id=key, typeKey=base+'type', pageKey=base+'page', summaryKey=base+'summary',
                    pageId=page, noteId=note, stateId=state)

    # Deliberately unsorted to demonstrate grouping by page, then by type.
    source['changes'] = [
        dict(id='v1',title='第一版',date='2025-04-01',approved=True,rows=[]),
        dict(id='v2',title='第二版',date='2025-04-08',approved=True,rows=[
            row('tab','新增','预约列表 → 分类','增加“已结束”分类，可查看往期场次。','list','past-list'),
            row('loading','变更','填写预约 → 提交','提交中禁用按钮，避免重复提交。','form','form-fields'),
            row('return','新增','提交成功 → 返回','点击“返回列表”，回到提交前的列表。','success','form-result')]),
        dict(id='v3',title='第三版',date='2025-04-15',approved=True,rows=[
            row('empty-name','变更','填写预约 → 姓名','姓名为空或只有空格时，确认按钮保持置灰。','form','form-fields'),
            row('card','变更','预约列表 → 场次卡片','点击卡片任意位置都能进入填写页。','list','active-list'),
            row('retry','新增','预约列表 → 加载失败','加载失败时显示“重试”，点击后只刷新当前分类。','list','active-list','error'),
            row('memo','新增','填写预约 → 备注','预约时可选填备注，返回列表后再次进入仍保留已填内容。','form','form-fields')])
    ]
    seed = dict(documentId=source['documentId'], revision=0, entries={})
    for filename,obj in [('review-source.json',source),('editor-state.json',seed)]:
        (project/filename).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    with (project/'style.css').open('a',encoding='utf-8') as f:
        f.write((HERE/'workshop.css').read_text(encoding='utf-8'))
    subprocess.run([sys.executable, str(project/'build.py'), '--check'],check=True)
    subprocess.run([sys.executable, str(project/'build.py')],check=True)


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp:
        project = Path(tmp)/'workshop'
        make_example(project)
        shutil.copyfile(project/'review.html', HERE/'workshop.html')
