# String Note 数据模型说明

## 1. 顶层文档：`SongDocument`

核心字段：

- `id`
- `version`（当前为 `2`）
- `meta: SongMeta`
- `sections: SongSection[]`
- `createdAt` / `updatedAt`

该对象是 store 持久化与导入导出的核心载体。

## 2. 曲谱基础信息：`SongMeta`

包含标题、作者、速度、拍号、调弦等。

- `title`
- `artist`
- `tempo?`
- `timeSignature?`：`{ beatsPerBar, beatUnit }`
- `tuning?`：6 弦调弦数组

## 3. 段落模型：`SongSection`

- `id`
- `type`：`intro | verse | chorus | bridge | solo | outro | custom`
- `title`
- `blocks: SectionBlock[]`

段落内容统一通过 `SectionBlock` 联合类型承载。

## 4. Chord-Lyric 新模型（v2）

`ChordLyricBlock`：

- `id`
- `kind: 'chord-lyric'`
- `lines: ChordLyricLine[]`

`ChordLyricLine`：

- `id`
- `lyrics: string`
- `chords: PositionedChord[]`

`PositionedChord`：

- `id`
- `chord: string`
- `position: number`

约束（由 store 运行时规范化）：

- `position` 语义为歌词 0-based 插槽
- 有效范围 `0..lyrics.length`
- 同一行 `position` 保持唯一
- chords 按 position 排序

## 5. Tab 模型

`TabBlock`：

- `id`
- `kind: 'tab'`
- `bars: TabBar[]`

`TabBar`：

- `id`
- `beatsPerBar`
- `subdivision`
- `strings`（固定 6 根弦）

`TabString`：

- `id`
- `stringNumber: 1..6`
- `notes: TabNote[]`

`TabNote`：

- `id`
- `columnIndex`（0-based）
- `fret: number | null`

当前编辑器默认采用 16 列网格。

## 6. Selection 模型

`EditorSelection` 采用判别联合（`kind` 字段）。

当前交互主要使用：

- `none`
- `section`
- `meta`
- `tab-note`（类型预留）

