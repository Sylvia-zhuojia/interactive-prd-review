# 交互式 PRD 评审 · Interactive PRD Review

**会上点原型，会后查规则。一个 HTML，讲清一次改动。**

这个 Codex Skill 能把需求稿、设计图和会议结论做成一份可交互的 HTML 产品需求文档。评审时，产品经理边演示边改批注。开发时，研发点一下界面编号，就能查到判断条件、边界情况和本版改动。

**[下载微信示例，点开试试](https://github.com/Sylvia-zhuojia/interactive-prd-review/releases/latest/download/wechat.html)**　·　[下载 Skill](https://github.com/Sylvia-zhuojia/interactive-prd-review/releases/latest/download/interactive-prd-review.zip)　·　[安装与使用](#安装与使用)　·　[批注写法](skills/interactive-prd-review/references/annotation-writing.md)　·　[边界情况](skills/interactive-prd-review/references/edge-cases.md)

![微信群聊评审。点原型旁的 3 可定位到左侧的引用回复规则，修改过的句子用红色标出](docs/images/overview.png)

## 为什么做这个项目

写下「支持引用回复」只要六个字。到了评审会，大家关心的是这些细节。

> 「我打了一大段字，取消引用，字还在吗？」
>
> 「点了引用，原消息已经删了，页面往哪儿跳？」

以前，原型里能看到回复长什么样，取消后的处理写在文档里，原消息失效的规则可能只在会上提过一次。等研发做到这里，大家又得翻聊天记录，确认当时怎么定的。

我们把答案写在对应的界面旁。打开示例，点引用消息旁的 **③**，展开完整规则，正常流程和边界情况一目了然。会上有了新结论，直接改这条批注。下次研发搜「原消息已不存在」，就能找到对应的界面和原话。

研发要查的是「这一种情况怎么办」。从流程图点进具体页面，再看旁边的判断条件，能省下翻文档和来回确认的时间。

| 谁在用 | 具体能省下什么 |
| --- | --- |
| 产品经理 | 切换「日常聊天」「引用回复」「发送失败」就能演示不同分支，节省会上切屏、翻页和重复解释的时间。 |
| 研发 | 从变更表点进具体状态，红字标出本版改动。接手一个页面时，能直接分清哪里沿用、哪里要改。 |
| 设计师 | 对照同一处界面检查长文案、空状态和操作反馈，现场指出哪一步缺了画面。 |
| 测试 | 按批注里的触发条件复现问题，核对输入有没有丢、消息有没有重复、返回位置对不对。 |

## 一张图看走向，一张表看例外

在[离线示例](https://github.com/Sylvia-zhuojia/interactive-prd-review/releases/latest/download/wechat.html)里打开左侧第一项「群聊流程与规则」。沿着「引用回复」走到「原消息还在吗？」，点下面那条分支的终点，就会打开消息失效的界面和第 3 条批注。点「返回流程与规则」，接着看表里的验收用例。

![引用回复的两个分支、状态反馈和测试用例放在一页中，场景名称可以跳转到对应界面](docs/images/flow.png)

示例有 **4 张流程图、8 张研发表**。每个主题只回答一个问题。

| 主题 | 流程图回答什么 | 图下可以查什么 |
| --- | --- | --- |
| 引用回复 | 原消息已经失效，点摘要会怎样？ | 状态与反馈、测试用例 |
| 发送与重试 | 取消重发，原消息还在吗？ | 重试条件、群聊与会话列表的同步 |
| 会话与草稿 | 退出聊天，列表应该显示哪段文字？ | 各入口展示差异、未读计数与清除 |
| 查找记录 | 同一个词命中多条消息，点哪条就回哪条吗？ | 搜索范围与字段、不同入口的返回路径 |

<details>
<summary>查看草稿恢复和未读清除的示例</summary>

![从会话返回到列表的流程、各入口对草稿的处理和未读数清除规则](docs/images/tables.png)

</details>

更换产品时，Skill 会根据问题选图表。在登录模块，入口流程和不同身份的权益放在同一页。在视频模块，自然循环和中途打断拆成两张图，再用表格写清每种情况下先播什么、结束后回到哪里。

- [8 种流程图](skills/interactive-prd-review/references/flow-diagrams.md)提供 Mermaid 源码，覆盖入口分流、重试、返回、循环、中断、异步结果、授权和推荐。
- [18 种研发交付表](skills/interactive-prd-review/references/engineering-tables.md)附表头和已填写的示例，包括判断优先级、额度重置、素材配置、异常恢复与验收。
- [图表页接入](skills/interactive-prd-review/references/guide-pages.md)说明如何在模块首项放图、挂接同号批注，以及让表格和批注共用一句规则。

## 用一分钟，试试研发会追问的三个细节

下载 [微信聊天示例](https://github.com/Sylvia-zhuojia/interactive-prd-review/releases/latest/download/wechat.html)，用浏览器打开。体验示例无需安装 Codex。

| 在「群聊消息」里切换状态 | 试着这样操作 | 预期结果 |
| --- | --- | --- |
| **引用回复** | 看一眼输入框，点引用条右侧的 × | 引用消失，刚才输入的文字还在，可以直接发送。 |
| **原消息失效** | 把输入框内容改成「八点见」，再点绿色气泡下的灰色摘要 | 提示「未找到原消息」。聊天停在原来的位置，「八点见」还在输入框里。 |
| **发送失败** | 点红色感叹号，先取消，再重试并确认 | 取消后仍可重试。重发成功后，感叹号消失，原消息只显示一次。 |

![模拟原消息失效。引用摘要旁的同号批注说明处理方式，聊天中出现未找到原消息的提示，输入框仍保留八点见](docs/images/boundary.png)

<details>
<summary>再试试草稿恢复、图片预览和聊天记录搜索</summary>

- 输入文字后返回会话列表，再进「周末去看海」。检查列表摘要和输入框里的草稿是否一致。
- 点海边照片放大，再点一次关闭。检查是否回到刚才的聊天位置。
- 点群聊右上角的「···」，选「查找聊天记录」，输入「点」。两条消息都含有这个字，点击其中一条，检查高亮的是哪条。

![会话列表里的草稿摘要、群头像、未读数和同号批注](docs/images/list.png)

![引用回复状态，输入框与引用内容可以分别操作](docs/images/quote.png)

</details>

示例参考微信 iOS 端的聊天界面，供交互评审教学使用，与微信或腾讯无隶属或合作关系。人物、对话和版本均为虚构，头像和配图由 AI 生成。消息只在本地模拟，语音、通讯录等外围入口仅作展示。

## 把「如果……」写成能验收的规则

写批注时，先把正常操作讲清楚，再检查哪些条件会让结果发生变化。遇到业务上还没定的选择，Skill 会按页面集中列出问题，等确认后再写进正式评审。

| 原来的写法 | 研发和测试可以直接用的写法 |
| --- | --- |
| 支持草稿 | 有未发送的文字时，列表优先展示草稿。只有空格时不生成草稿。再次进入同一会话，恢复已输入的文字。 |
| 搜索结果支持跳转 | 同一个词命中多条消息时，点击哪一条就定位到哪一条。引用摘要不单独计入结果。 |
| 支持失败重试 | 点击感叹号后弹出确认框。取消后保留失败标记。重发成功后，在原位置移除标记，消息只显示一次。 |

[批注写作规范](skills/interactive-prd-review/references/annotation-writing.md)　·　[边界情况与验收示例](skills/interactive-prd-review/references/edge-cases.md)　·　[流程与状态核对](skills/interactive-prd-review/references/interaction-and-coverage.md)

### 记得一句话，就能找到对应页面

在评审左上角搜 **原消息已不存在**，按回车。页面会展开第 3 条批注，滚动到命中词并高亮。点批注也能反向定位界面。手机原型里的搜索只查聊天内容，两处搜索分别使用。

![评审搜索定位到引用回复的折叠规则](docs/images/search.png)

### 这版改了什么，点进去看

试着搜 **第三版 发送失败**。从命中的变更行点击「群聊消息 → 发送失败」，就能看到那个红色感叹号，并试一次重发。

[变更表](skills/interactive-prd-review/references/change-log.md)按版本倒序，先按页面归类，同一页先新增后变更。当前版改动标红，历史记录保留深色。要求先整理时，Skill 先给候选表。确认写入后，只更新指定版本和条目。

![变更记录按页面归类，当前版标红，点击所属页面可打开对应状态](docs/images/changes.png)

## 一边看原型，一边把结论写进侧栏

开启「编辑模式」，点第 3 条批注里的文字。右侧「编辑内容」会显示当前页面、批注编号和字段。原型留在旁边，可以对着界面改规则，选中文字加粗或标红，实时预览效果。

界面文案、流程节点、分支条件、表格单元格和变更记录也能在同一侧栏修改。流程图可以放大，下载为 SVG 图片或 Mermaid 文本。点「保存修改」后即可搜到新内容。点「取消」保留原文。退出编辑模式后，原型恢复正常跳转。

- **直接打开 HTML** 时，修改暂存在当前浏览器。要交给别人，请点「导出 HTML」保存一份新文件。
- **运行本地服务** 时，修改写入独立的 `editor-state.json`，重新生成时保留。两个窗口同时改同一字段时，页面显示两份文字供选择。不同字段可合并。

![在右侧栏编辑第 3 条引用回复批注，左侧仍能对照原型和同号说明](docs/images/editor.png)

## 安装与使用

### 在 Codex 里使用

[下载 interactive-prd-review.zip](https://github.com/Sylvia-zhuojia/interactive-prd-review/releases/latest/download/interactive-prd-review.zip)。解压后，将包含 `SKILL.md` 的整个 `interactive-prd-review` 目录放到 `~/.codex/skills/`，重启 Codex。如果已有同名技能，先对比并保留自己的定制文件。

新建评审时，可以直接这样说。

> 用 $interactive-prd-review 把这份群聊需求和定稿图做成可编辑的 HTML。串起会话列表、群聊和查找聊天记录。把引用回复、草稿恢复和失败重试写在对应组件旁。每个关键操作都检查边界情况，尤其是取消、原消息失效和重复点击。把会改变用户权益或数据的未定规则集中问我。

已有评审，也可以只查漏。

> 用 $interactive-prd-review 查一下这版的边界情况。按页面列出容易漏掉的条件、用户会看到什么、还缺哪个决定。先不要改文件。

也可以交代一个具体的评审问题。

> 用 $interactive-prd-review 把邀请成员的流程放到团队模块第一项。画出未登录、已有权限、待审批三条路径。同页放权限对照表，再写审批失败、邀请过期、重复点击的验收用例。表里点场景能跳到原型，规则没定的先汇总给我。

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
| 页面、状态、批注、流程图、研发表和已确认版本 | `review-source.json` |
| 原型内容、组件与跳转 | `prototype.js` |
| 画面样式及局部素材 | `style.css`，可按需新增 `assets/` |
| 现场修改及保存历史 | `editor-state.json` 和首次保存后生成的 `editor-history.jsonl` |

通用模板自带预约表单、提交判断图和两张规则表。微信示例的页面和样式独立维护，另见 [examples](examples)。改成自己的项目时，替换示例页面和数据，保留已有字段的稳定标识。详见[流程与状态核对](skills/interactive-prd-review/references/interaction-and-coverage.md)和[编辑与保存](skills/interactive-prd-review/references/persistence-and-starter.md)。

### 复现示例与运行检查

```bash
python3 examples/make_demo.py
python3 -m unittest discover -s tests -v
```

如果本机装有 Node.js，检查会额外验证版本排序、图表导出与搜索。生成脚本使用 [页面与批注](examples/wechat.json)、[交互代码](examples/wechat.js)、[样式](examples/wechat.css)和[虚构素材](examples/assets)生成 [wechat.html](examples/wechat.html)。截图取自这份可运行的示例。素材已内嵌，离线打开也可使用。

## 公开分享前

导出文件会带上原型、内嵌素材、规则和编辑数据。**导出不会自动脱敏。** 对外展示时请从空项目构造虚构示例，检查 HTML 源码、截图、图像元数据和提交记录。把真实评审目录、浏览器缓存、草稿和修改历史留在自己的工作区。

本项目自写代码和文档采用 [MIT 许可](LICENSE)。微信及 WeChat 名称和相关商标归各自权利人所有。欢迎提交改进建议和可复现的虚构示例。
