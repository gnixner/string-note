# String Note 架构说明

## 1. 项目整体结构

- `src/views/EditorView.vue`：主编辑页（左编辑、右预览）
- `src/views/PreviewView.vue`：独立预览页（含打印入口）
- `src/stores/editor.ts`：集中式 Pinia store（`document`、`selection`、`persist/hydrate`）
- `src/types/editor.ts`：核心数据模型定义
- `src/components/sections/*`：段落管理 UI
- `src/components/blocks/*`：block 容器与分发
- `src/components/chord/*`：和弦歌词编辑器
- `src/components/tab/*`：六线谱编辑器
- `src/components/preview/*`：预览渲染层

## 2. 页面与路由

- `/`：编辑页（`EditorView`）
- `/preview`：独立预览页（`PreviewView`）

路由文件：`src/router/index.ts`

## 3. 编辑区 / 预览区结构

`EditorView` 使用两栏布局：

- 左侧 `editor-pane`
  - `SongMetaForm`
  - `SectionList`
    - `SectionItem`
      - `SectionBlocks`
        - `BlockItem`
          - `ChordLyricEditor` 或 `TabGridEditor`
- 右侧 `preview-pane`
  - `SongPreview`
    - `SectionPreview`
      - `ChordLyricPreview` 或 `TabPreviewGrid`

全局样式中 `body` 禁止整体滚动，左右 pane 各自 `overflow-y: auto`。

## 4. 核心组件关系

- `BlockItem` 根据 `block.kind` 分发编辑组件
- `SectionPreview` 根据 `block.kind` 分发预览组件
- `SongPreview` 读取 store 的 `selection`，负责预览区 section 高亮与滚动定位
- `ChordLyricPreview` 与 `ChordLyricEditor` 通过自定义事件实现“预览点击反向定位编辑行”

## 5. 架构边界

- 编辑逻辑在 editor 组件与 store
- 预览组件只负责展示（当前仅 chord 拖动位置会调用 store 更新）
- store 仍是单文件集中式管理，未拆分模块
