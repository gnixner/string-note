# String Note（吉他谱编辑器）

String Note 是一个基于 Vue 3 的吉他谱编辑器 MVP，面向弹唱谱的快速编辑与实时预览。

当前版本重点覆盖：

- 曲谱元信息编辑
- 段落与内容块管理
- 和弦歌词编辑（`lyrics + positioned chords`）
- 六线谱网格编辑（多小节）
- 编辑区与预览区联动
- 本地持久化与 JSON 导入导出

## 技术栈

- Vue 3
- TypeScript
- Vite
- Pinia
- Vue Router

## 已实现功能

- 曲谱基础信息编辑：标题、作者、速度、拍号
- 段落管理：新增、删除、选中高亮
- Block 管理：和弦歌词块、六线谱块新增与删除
- Chord-Lyric 编辑：
  - 整行歌词 + 和弦位置模型
  - 新增/删除行
  - 新增/删除和弦
  - 快捷键：`Cmd/Ctrl + K` 插入和弦、`Tab/Shift+Tab` 跳转
- Tab 编辑：
  - 多小节编辑
  - 6 弦 x 16 列输入
  - 方向键移动
- 预览能力：
  - 实时预览整谱
  - 选中段落高亮与自动滚动
  - 预览点击反向定位编辑行
  - 预览拖动和弦调整位置（MVP）
- 数据能力：
  - `localStorage` 持久化
  - `hydrate` 恢复
  - v1 -> v2 基础迁移
  - JSON 导入/导出
- 独立预览页：`/preview`，支持打印入口

## 本地运行

```bash
npm install
npm run dev
```

构建验证：

```bash
npm run build
```

## 项目结构概览

```text
src/
  components/
    chord/           # 和弦歌词编辑
    tab/             # 六线谱编辑
    sections/        # 段落管理
    blocks/          # block 分发容器
    preview/         # 预览渲染
    meta/            # 曲谱元信息表单
  stores/editor.ts   # 集中式编辑器 store
  types/editor.ts    # 核心类型定义
  views/
    EditorView.vue   # 主编辑页
    PreviewView.vue  # 独立预览页
  router/index.ts
  constants/
docs/
  architecture.md
  data-model.md
  editor-flow.md
  roadmap.md
```

## 当前限制

- chord 拖动仅支持鼠标，不支持触屏
- 和弦/歌词排版为基础字符槽位对齐，不含复杂排版算法
- 未实现段落/块拖拽排序
- 未覆盖高级乐谱记号与专业排版
- 当前缺少自动化测试（单测/E2E）

## 后续规划（简述）

- 增加导入 JSON 的更细粒度错误提示
- 补充 store 与关键交互测试
- 持续完善打印样式与只读预览体验
- 在保持核心模型稳定前提下迭代编辑效率
