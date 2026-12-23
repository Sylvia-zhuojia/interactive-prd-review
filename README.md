# 交互式 PRD 评审 · Interactive PRD Review

把**能点击的原型、写给研发的批注、每一版的变更记录**放在同一个 HTML 里。适合产品经理在会上演示，设计师核对状态，研发和测试按页面查规则。

[查看示例文件](examples/workshop.html) · [安装与使用](#安装与使用) · [批注怎么写](skills/interactive-prd-review/references/annotation-writing.md) · [变更表规范](skills/interactive-prd-review/references/change-log.md) · [MIT](LICENSE)

![周末手作预约评审。中间是可操作原型，左右的同号批注通过连线指向分类、场次卡片和预约按钮](docs/images/overview.png)

## 我们为什么做这个项目

评审时，大家很容易在同一个按钮上问出三个问题。点哪里能进？什么情况下不能点？这一版改了哪条规则？

我们把反复用到的评审方法整理成了一个 Codex Skill。它带着一套批注写法、一份能运行的 HTML 模板和一个可复现的示例。产品经理可以带着设计稿和会议结论开始，也可以在已有评审上继续改。

**先试一分钟。** 在仓库的 Releases 下载 `workshop.html`，或打开[示例源码](examples/workshop.html)并选择 **Download raw file**。保存到本地，用浏览器打开就能操作。示例中的课程、文案和版本均为虚构，预约只在页面里演示。

| 想核对什么 | 在示例里这样试 |
| --- | --- |
| 点击范围 | 点原型旁的 **2**，再点右侧同号批注。界面区域、连线和批注会一起高亮。点击陶杯图片也能进入填写页。 |
| 输入与返回 | 姓名只填空格，确认按钮保持置灰。填入虚构昵称和备注，返回列表再进入，输入仍在。 |
| 折叠规则 | 在左上角搜 **延迟响应**，按回车。原型会切到对应分类，展开批注并标出命中词。 |
| 版本差异 | 搜 **第三版 加载失败**，先看命中的变更行，再点「预约列表 → 加载失败」，直接进入能点「重试」的状态。 |

## 让研发找到规则

界面编号贴着对应组件，两侧用同号批注写明展示、操作和判断条件。一个组件只占一个编号。切换分类或状态时，批注跟着界面变化。小屏可在原型和批注间切换。

例如，预约列表要处理延迟返回的请求。写成「点击重试只刷新当前分类。若此时切换分类，上一分类的延迟响应不能覆盖当前列表」，研发知道如何处理，测试也能复现这个场景。

![搜索延迟响应后，左侧显示命中摘要，右侧自动展开完整规则并定位关键词](docs/images/search.png)

## 让变更记录能回到现场

左侧第一项是变更记录。最新版本在上，先按目录里的页面顺序归类，同一页先列新增，再列变更。**本版修改的内容标红，历史记录保留深色。** 点所属页面可以查看当时涉及的页面状态和对应批注。

只要求整理差异时，先给候选表。确认写入后再更新指定版本。只替换一行时，保留其他行、历史原文和已保存的编辑。首版可以只写「初版评审稿」。

![三版变更记录。第三版按页面归类并标红，第二版保留深色，首版只写初版评审稿](docs/images/changes.png)

## 会上改字，会后接着用

开启「编辑模式」，点击可编辑的界面文案、批注或变更单元格。退出编辑后恢复正常跳转。可用 `**重点**` 加粗，用 `[[red]]改动句[[/red]]` 标红。搜索会使用编辑后的内容。

- **直接打开 HTML** 时，修改暂存在当前浏览器。要交给别人，请点「导出 HTML」保存一份新文件。
- **运行本地服务** 时，修改写入独立的 `editor-state.json`，重新生成时保留。两个窗口同时改同一字段时，页面显示两份文字供选择。不同字段可合并。

<details>
<summary>查看编辑批注的界面</summary>

![编辑模式下单独修改一段交互规则，保留原来的界面布局和链接](docs/images/editor.png)

</details>

## 安装与使用

### 在 Codex 里使用

从仓库的 Releases 下载 `interactive-prd-review.zip`。解压后，将包含 `SKILL.md` 的整个 `interactive-prd-review` 目录放到 `~/.codex/skills/`，重启 Codex。如果已有同名技能，先对比并保留自己的定制文件。

新建评审时，可以直接这样说。

> 用 $interactive-prd-review 把这份预约需求和定稿图做成可编辑的 HTML。把列表、填写、提交成功串起来，补空列表和加载失败。标出点击区域，批注写清可操作条件、返回路径和重试结果。涉及费用或权限的未定规则先集中问我。

迭代时，分开确认页面和变更表。

> 用 $interactive-prd-review 对比第二版和今天的会议结论。按页面给我一张候选表，先不要写入 HTML。

> 将我确认的两行补到第三版。只标红这次修改的句子，保留现场改过的文案和历史版本。

### 直接使用模板

下载或克隆仓库，在仓库根目录运行以下命令。生成和保存只需 Python 3.9 及以上版本的标准库。

```bash
python3 skills/interactive-prd-review/scripts/new_review.py ./my-review --title "预约流程评审"
python3 my-review/build.py --check
python3 my-review/serve.py --port 4190
```

打开 [本机评审页](http://127.0.0.1:4190/index.html)。服务只监听本机。新建命令要求目标目录尚不存在。要生成独立文件，运行 `python3 my-review/build.py`，打开 `my-review/review.html`。

| 想改什么 | 对应文件 |
| --- | --- |
| 页面、状态、批注、确认过的版本 | `review-source.json` |
| 原型内容、组件与跳转 | `prototype.js` |
| 画面样式及局部素材 | `style.css`，可按需新增 `assets/` |
| 现场修改及保存历史 | `editor-state.json` 和首次保存后生成的 `editor-history.jsonl` |

模板自带通用预约示例。改成自己的项目时，替换示例页面和数据，保留已有字段的稳定标识。详见[流程与状态核对](skills/interactive-prd-review/references/interaction-and-coverage.md)和[编辑与保存](skills/interactive-prd-review/references/persistence-and-starter.md)。

### 复现示例与运行检查

```bash
python3 examples/make_demo.py
python3 -m unittest discover -s tests -v
```

如果本机装有 Node.js，检查会额外验证版本排序与搜索。脚本从模板和虚构数据生成 `examples/workshop.html`。插图用 CSS 绘制。截图取自这份可运行的示例，仓库不依赖外部图片服务。

## 公开分享前

导出文件会带上原型、内嵌素材、规则和编辑数据。**导出不会自动脱敏。** 对外展示时请从空项目构造虚构示例，检查 HTML 源码、截图、图像元数据和提交记录。把真实评审目录、浏览器缓存、草稿和修改历史留在自己的工作区。

本项目采用 [MIT 许可](LICENSE)。欢迎提交改进建议和可复现的虚构示例。
