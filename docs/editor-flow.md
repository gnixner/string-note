# String Note 编辑数据流

## 1. 主数据流：Editor -> Store -> Preview

1. 编辑区组件触发交互（输入、按钮、快捷键）
2. 调用 `useEditorStore()` 的 action 更新 `document`
3. store 内执行：
   - 数据更新
   - `touchDocument()` 更新时间
   - `persist()` 写入 `localStorage`
4. 预览组件通过响应式读取 store 状态，自动刷新

## 2. 初始化与恢复流程

编辑页和预览页都会在 `onMounted` 时执行：

1. `hydrate()` 尝试从 `localStorage` 恢复
2. 若无数据或恢复失败，保留默认文档并 `persist()`

## 3. persist / hydrate / migration

### persist

- 写入键：`string-note:editor-state`
- payload：`{ document, selection }`

### hydrate

- 先尝试按 v2 结构读取
- 若为 v1，走迁移后写回 v2
- 成功返回 `true`，失败返回 `false`

### migration（v1 -> v2）

- chord token 旧结构迁移到 `lyrics + positioned chords`
- 旧 selection 做安全降级与转换
- 最终写回 `version = 2`

## 4. 典型交互流

### A. 歌词中快捷插入和弦（Cmd/Ctrl + K）

- 在 `ChordLyricEditor` 的 lyrics input 捕获快捷键
- 读取 caret 位置并调用 `addPositionedChord`
- DOM 更新后自动聚焦新建 chord input

### B. 预览区拖动和弦

- `ChordLyricPreview` 记录拖动状态
- 鼠标位置映射到歌词插槽位置
- 鼠标释放后调用 `updatePositionedChord`

### C. 预览点击反向定位编辑

- 预览行点击派发事件（带 `blockId + lineId`）
- 编辑器监听事件后滚动到目标行并聚焦歌词输入框

