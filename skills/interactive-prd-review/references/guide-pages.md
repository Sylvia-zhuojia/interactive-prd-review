# 给模块加一页可交互的流程图和研发表

完整可运行的数据见 [预约示例](../assets/starter/review-source.json) 的第一个页面。先选[流程图](flow-diagrams.md)和[研发表](engineering-tables.md)。已有评审沿用原来的编辑、构建和目录机制，按需接入同等能力，保留现场编辑。

## 数据组织

1. 把 `kind: "guide"` 的页面插到所属模块第一项，沿用该模块的 `module` 名。它使用全宽评审区，`notes` 为空数组，无需在 `prototype.js` 注册产品界面。`initialPage` 仍可指向实际产品入口。
2. `states` 对应主题 Tab，第一个用 `default`。每个主题可以有一张 `diagram` 和多张 `tables`。仅有表格时省略 `diagram`，仅有图时写 `"tables": []`。不要留空白主题。
3. 页面、状态、节点、列、行使用稳定 ID。标题、图中步骤、分支标签、列名、单元格均通过 `fields` 引用文字键。与批注逐字共用的规则可以复用现有键，改一处两边都更新。不要让两条独立规则因为目前文案一样就共用键。不要把当前规则键复用到历史变更记录。
4. 在可定位的图中步骤或表格行加 `target`。写明 `pageId`、`stateId`，优先带 `noteId`。批注仅在特定 Tab 出现时，加上 `context`。目标状态必须能看到对应组件，不能用链接假装完成了真实交易。
5. 产品页的批注增加 `"guide": {"pageId":"guide","stateId":"default"}`。点「流程图与规则表」后可以返回原批注。从图表点进原型可点「返回流程与规则」。这两个按钮属于评审工具，不画进产品界面。

## 最小可运行结构

以下示例依赖预约底座已有的 `form` 页面和 `form-fields` 批注。复制时将 `page` 对象追加到 `pages`，把 `fields` 的键合并进原有 `fields`。如要从批注反向打开此例，把该批注的 `guide.pageId` 改为 `form-guide`。

```json
{
  "page": {
    "id": "form-guide", "kind": "guide", "module": "01 核心流程",
    "titleKey": "formGuide.title", "notes": [],
    "states": [{
      "id": "default", "labelKey": "formGuide.tab",
      "diagram": {
        "titleKey": "formGuide.question",
        "nodes": [
          {"id":"enter","kind":"start","x":0,"y":0.5,"key":"formGuide.start"},
          {"id":"check","kind":"decision","x":1,"y":0.5,"key":"formGuide.check"},
          {"id":"ready","kind":"end","x":2,"y":0,"key":"formGuide.ready",
           "target":{"pageId":"form","stateId":"default","noteId":"form-fields"}},
          {"id":"empty","kind":"exception","x":2,"y":1,"key":"formGuide.empty",
           "target":{"pageId":"form","stateId":"default","noteId":"form-fields"}}
        ],
        "edges": [
          {"from":"enter","to":"check"},
          {"from":"check","to":"ready","labelKey":"formGuide.yes"},
          {"from":"check","to":"empty","labelKey":"formGuide.no"},
          {"from":"empty","to":"check","labelKey":"formGuide.again"}
        ]
      },
      "tables": [{
        "id":"buttons","titleKey":"formGuide.table",
        "columns":[{"id":"when","key":"formGuide.when"},{"id":"then","key":"formGuide.then"}],
        "rows":[
          {"id":"empty","cells":["formGuide.blank","formGuide.empty"],
           "target":{"pageId":"form","stateId":"default","noteId":"form-fields"}},
          {"id":"ready","cells":["formGuide.filled","formGuide.ready"],
           "target":{"pageId":"form","stateId":"default","noteId":"form-fields"}}
        ]
      }]
    }]
  },
  "fields": {
    "formGuide.title":"预约流程与规则", "formGuide.tab":"姓名校验",
    "formGuide.question":"何时可以提交预约？", "formGuide.start":"进入填写页",
    "formGuide.check":"姓名有效吗？", "formGuide.ready":"允许确认",
    "formGuide.empty":"确认按钮置灰", "formGuide.yes":"有效", "formGuide.no":"无效",
    "formGuide.again":"修改后再判断", "formGuide.table":"姓名与按钮状态",
    "formGuide.when":"输入内容", "formGuide.then":"页面反馈",
    "formGuide.blank":"空或纯空格", "formGuide.filled":"已填写有效姓名"
  }
}
```

## 排版和检查

- `x` 是列号，`y` 是行号，从 0 开始。主线从左往右，分支用上下两行，判断放在中间的 0.5 行。相邻节点至少留一列或一行间隔。节点类型为 `start`、`step`、`decision`、`end`、`exception`。分支条件写在连线上，同一判断至少两个不同且非空的条件。
- 底座以坐标排版。回到左侧的线会从底部绕行，起点和终点下方留空，不要安排纵向重叠的回路。每图宜控制在三到五列，复杂流程按问题拆成多个主题。节点写短动作，长解释放表里。
- 首列写场景名，其他列按 `columns` 排序，`cells` 数量与列数一致。窄屏在图表内左右滚动。编辑模式点击图中文字或单元格，统一在右侧栏修改。改分支走向、增删行列、调整坐标时修改源数据，保存原来的文字键。
- 在项目目录运行 `python3 build.py --check` 和 `python3 build.py`。结构检查覆盖跳转目标、判断分支、节点位置和表格列数。仍需打开 HTML，逐个点图中步骤、表格场景和批注链接，核对返回到原来的 Tab、滚动位置和同号批注。
- 搜一个只在单元格出现的词、一个判断条件和一条刚改过的文字。检查命中位置和标亮。下载 SVG 检查视觉，下载 Mermaid 查看 `graph LR` 和分支。用导出的 HTML 离线复核，确保现场改动仍在。
