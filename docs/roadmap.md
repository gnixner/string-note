# String Note Roadmap（基于当前代码）

## 1. 当前已完成功能

- 曲谱基础信息编辑（标题、作者、速度、拍号）
- 段落管理（新增、删除、选中）
- block 管理（和弦歌词块、六线谱块新增/删除）
- chord-lyric 编辑（整行歌词 + PositionedChord）
- tab 网格编辑（多小节、6 弦 x 16 列）
- 预览区实时渲染（Song/Section/ChordLyric/Tab）
- 预览区 section 高亮与自动滚动
- 预览点击行反向定位到编辑行
- 预览拖动和弦调整 position（MVP）
- localStorage 持久化 + hydrate
- JSON 导入/导出
- 独立预览页与打印入口

## 2. 当前已知限制

- chord 拖动仅支持鼠标，不支持触屏
- chord 预览排版是基础字符槽位，不含复杂宽度测量
- 未实现段落/块拖拽排序
- chord/tab 高级乐谱记号未覆盖
- 缺少自动化测试（单测/E2E）

## 3. 下一阶段建议（低风险优先）

1. 增加导入 JSON 的更细粒度错误提示（字段级）
2. 为关键 store action 增加单元测试
3. 为 chord/tab 关键交互增加快捷键说明文档
4. 完善打印样式（分页与标题信息）
5. 增加只读分享预览模式（基于现有 `/preview`）

## 4. 中期建议（需评估）

1. section 与 block 排序能力
2. 更完善的 chord 对齐渲染策略
3. tab 小节级节拍信息可视化
