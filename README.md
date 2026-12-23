# 交互式 PRD 评审 · Interactive PRD Review

把**能点击的原型、写给研发的批注、每一版的变更记录**放在同一个 HTML 里。产品经理在会上演示，设计师核对状态，研发和测试按页面查规则。

[下载微信聊天示例](https://github.com/Sylvia-zhuojia/interactive-prd-review/releases/latest/download/wechat.html) · [下载 Skill](https://github.com/Sylvia-zhuojia/interactive-prd-review/releases/latest/download/interactive-prd-review.zip) · [安装与使用](#安装与使用) · [批注写法](skills/interactive-prd-review/references/annotation-writing.md) · [变更表规范](skills/interactive-prd-review/references/change-log.md)

![微信聊天交互示例，原型中央展示周末去看海群的照片和引用回复，两侧同号批注与组件连线](docs/images/overview.png)

> 这是参照微信 iOS 端设计的非官方交互示例。聊天人物、对话和版本记录均为虚构，头像和照片由 AI 生成。无需登录，消息只在本地模拟。示例与微信或腾讯没有隶属或合作关系。

## 我们为什么做这个项目

评审一条群聊回复，产品经理需要演示长按哪里，研发要知道点击引用后怎么定位，测试还得确认原消息消失时用户会看到什么。我们希望大家打开同一个页面就能核对这些细节。

于是我们把日常评审方法做成了一个 Codex Skill，附上批注写法、可编辑的 HTML 模板和可复现的完整示例。可以从设计稿和会议结论开始，也可以在已有评审上继续改。

## 一分钟体验群聊评审

下载 [wechat.html](https://github.com/Sylvia-zhuojia/interactive-prd-review/releases/latest/download/wechat.html)，用浏览器打开。演示覆盖会话列表、群聊消息、聊天信息和聊天记录搜索。语音、通讯录等外围入口只用于展示。

| 在哪里试 | 怎么操作 | 能核对什么 |
| --- | --- | --- |
| 群聊消息 | 点原型旁的 **2**，再点同号批注。点海边照片放大，再点一次关闭。 | 编号、连线和批注一起高亮。关闭图片后保留聊天位置。 |
| 引用回复 | 长按「好呀！几点集合？」或点击鼠标右键，选「引用」，输入文字并发送。 | 点击气泡下方的摘要，定位到原消息。 |
| 会话列表 | 输入文字后直接返回列表，再点「周末去看海」。 | 群聊摘要优先显示草稿，重新进入时恢复输入。 |
| 聊天信息 | 点群聊右上角的「···」，选「查找聊天记录」，输入「点」。 | 结果按时间倒序。点击任一结果，高亮对应的那条消息。 |
| 变更记录 | 在评审左上角搜「第三版 发送失败」，点命中行的页面名。 | 直达失败状态。点击红色感叹号，确认重发后原消息只显示一次。 |

<details>
<summary>查看会话列表与引用回复</summary>

![会话列表中的草稿摘要、群头像、未读数和同号批注](docs/images/list.png)

![引用回复状态，引用内容列在输入框下方，编辑中的消息可以发送](docs/images/quote.png)

</details>

## 从关键词找到具体规则

试试在评审页左上角输入 **原消息已不存在**，按回车。页面会打开群聊，展开第 3 条批注，标出折叠内容中的关键词。手机原型内的搜索则只查群内消息。

一个组件只占一个编号。切换状态时，批注跟着界面变化。小屏可在原型和批注间切换。

![搜索原消息已不存在，左侧显示命中摘要，批注展开后标出具体规则](docs/images/search.png)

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

> 用 $interactive-prd-review 把这份群聊需求和定稿图做成可编辑的 HTML。串起会话列表、群聊和查找聊天记录。把引用回复、草稿恢复和失败重试写在对应组件旁。涉及隐私或不可逆操作的未定规则，先集中问我。

迭代时，分开确认页面和变更表。

> 用 $interactive-prd-review 对比第二版和今天的会议结论。按页面给我一张候选表，先不要写入 HTML。

> 将我确认的两行补到第三版。只标红这次修改的句子，保留现场改过的文案和历史版本。

### 直接使用模板

下载或克隆仓库，在仓库根目录运行以下命令。生成和保存只需 Python 3.9 及以上版本的标准库。

```bash
python3 skills/interactive-prd-review/scripts/new_review.py ./my-review --title "产品功能评审"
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

通用模板自带一个精简表单。微信示例的页面和样式独立维护，另见 [examples](examples)。改成自己的项目时，替换示例页面和数据，保留已有字段的稳定标识。详见[流程与状态核对](skills/interactive-prd-review/references/interaction-and-coverage.md)和[编辑与保存](skills/interactive-prd-review/references/persistence-and-starter.md)。

### 复现示例与运行检查

```bash
python3 examples/make_demo.py
python3 -m unittest discover -s tests -v
```

如果本机装有 Node.js，检查会额外验证版本排序与搜索。生成脚本使用 [页面与批注](examples/wechat.json)、[交互代码](examples/wechat.js)、[样式](examples/wechat.css)和[虚构素材](examples/assets)生成 [wechat.html](examples/wechat.html)。截图取自这份可运行的示例。素材已内嵌，离线打开也可使用。

## 公开分享前

导出文件会带上原型、内嵌素材、规则和编辑数据。**导出不会自动脱敏。** 对外展示时请从空项目构造虚构示例，检查 HTML 源码、截图、图像元数据和提交记录。把真实评审目录、浏览器缓存、草稿和修改历史留在自己的工作区。

本项目自写代码和文档采用 [MIT 许可](LICENSE)。微信及 WeChat 名称和相关商标归各自权利人所有。欢迎提交改进建议和可复现的虚构示例。
