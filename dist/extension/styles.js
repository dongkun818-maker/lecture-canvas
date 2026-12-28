// 界面的外观：颜色、字体、按钮、工具栏和题目本。
// 位置、层级和能否点击这些影响功能的样式，写在各自的代码里，不在这里。

const lectureCanvasStyles = `
#lecture-canvas-root {
  --lc-surface: #ffffff;
  --lc-page: #f1f3f8;
  --lc-ink: #1b2336;
  --lc-muted: #5d677e;
  --lc-line: #dfe3ec;
  --lc-hover: #eef1f7;
  --lc-accent: #2f54d0;
  --lc-accent-soft: #e6ebfb;
  --lc-on-accent: #ffffff;
  --lc-danger: #c62b35;
  --lc-danger-soft: #fbe7e8;
  --lc-shadow: 0 1px 2px rgba(20, 28, 50, 0.16), 0 8px 28px rgba(20, 28, 50, 0.22);
  --lc-font: -apple-system, "PingFang SC", "Microsoft YaHei UI", "Microsoft YaHei", sans-serif;
  color-scheme: light;
}

@media (prefers-color-scheme: dark) {
  #lecture-canvas-root {
    --lc-surface: #1e2330;
    --lc-page: #141822;
    --lc-ink: #eef1f8;
    --lc-muted: #a3adc2;
    --lc-line: #353e52;
    --lc-hover: #2a3142;
    --lc-accent: #8aa4ff;
    --lc-accent-soft: #2b3658;
    --lc-on-accent: #10172b;
    --lc-danger: #ff8a8f;
    --lc-danger-soft: #45262c;
    --lc-shadow: 0 1px 2px rgba(0, 0, 0, 0.5), 0 8px 28px rgba(0, 0, 0, 0.55);
    color-scheme: dark;
  }
}

/* ---------- 按钮 ---------- */

#lecture-canvas-root .lc-button {
  all: unset;
  box-sizing: border-box;
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 38px;
  padding: 0 14px;
  border-radius: 9px;
  background: var(--lc-surface);
  box-shadow: inset 0 0 0 1px var(--lc-line);
  color: var(--lc-ink);
  font: 500 14px/1 var(--lc-font);
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 0.12s, color 0.12s, box-shadow 0.12s;
}

#lecture-canvas-root .lc-button:hover {
  background: var(--lc-hover);
}

#lecture-canvas-root .lc-button:focus-visible {
  outline: 2px solid var(--lc-accent);
  outline-offset: 2px;
}

#lecture-canvas-root .lc-button.is-primary,
#lecture-canvas-root .lc-button.is-primary:hover {
  background: var(--lc-accent);
  box-shadow: none;
  color: var(--lc-on-accent);
}

#lecture-canvas-root .lc-button.is-selected {
  background: var(--lc-accent-soft);
  box-shadow: inset 0 0 0 1px var(--lc-accent);
  color: var(--lc-accent);
}

#lecture-canvas-root .lc-button.is-danger {
  background: var(--lc-danger-soft);
  box-shadow: inset 0 0 0 1px var(--lc-danger);
  color: var(--lc-danger);
}

/* ---------- 工具栏 ---------- */

#lecture-canvas-root .lc-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px;
  padding: 5px 6px 5px 2px;
  border-radius: 16px;
  background: var(--lc-surface);
  box-shadow: var(--lc-shadow);
  color: var(--lc-ink);
  font: 500 11px/1 var(--lc-font);
}

#lecture-canvas-root .lc-handle {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 46px;
  color: var(--lc-muted);
  cursor: grab;
}

#lecture-canvas-root .lc-toolbar .lc-button {
  flex-direction: column;
  gap: 5px;
  min-width: 46px;
  height: 46px;
  padding: 0 5px;
  border-radius: 11px;
  background: transparent;
  box-shadow: none;
  font-size: 11px;
}

#lecture-canvas-root .lc-toolbar .lc-button:hover {
  background: var(--lc-hover);
}

#lecture-canvas-root .lc-toolbar .lc-button.is-selected {
  background: var(--lc-accent-soft);
  color: var(--lc-accent);
}

#lecture-canvas-root .lc-toolbar .lc-write {
  flex-direction: row;
  gap: 6px;
  width: 86px;
  margin-right: 4px;
  background: var(--lc-accent);
  color: var(--lc-on-accent);
  font-size: 14px;
}

#lecture-canvas-root .lc-toolbar .lc-write:hover {
  background: var(--lc-accent);
}

#lecture-canvas-root .lc-toolbar .lc-write.is-writing {
  background: var(--lc-accent-soft);
  box-shadow: inset 0 0 0 1.5px var(--lc-accent);
  color: var(--lc-accent);
}

#lecture-canvas-root .lc-toolbar .lc-color {
  min-width: 34px;
  width: 34px;
  padding: 0;
}

#lecture-canvas-root .lc-color-dot {
  box-sizing: border-box;
  width: 22px;
  height: 22px;
  border: 1px solid rgba(128, 138, 160, 0.6);
  border-radius: 50%;
}

#lecture-canvas-root .lc-toolbar .lc-color.is-selected {
  background: transparent;
}

#lecture-canvas-root .lc-color.is-selected .lc-color-dot {
  box-shadow: 0 0 0 2px var(--lc-surface), 0 0 0 4px var(--lc-accent);
}

#lecture-canvas-root .lc-size {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 5px;
  width: 104px;
  height: 46px;
  margin: 0 6px;
  color: var(--lc-ink);
}

#lecture-canvas-root .lc-size-text {
  font-variant-numeric: tabular-nums;
}

#lecture-canvas-root .lc-size input {
  width: 100%;
  height: 20px;
  margin: 0;
  accent-color: var(--lc-accent);
  cursor: pointer;
}

#lecture-canvas-root .lc-divider {
  width: 1px;
  height: 28px;
  margin: 0 5px;
  background: var(--lc-line);
}

/* 收起后只剩一个圆点。 */
#lecture-canvas-root .lc-toolbar .lc-dot {
  display: none;
}

#lecture-canvas-root .lc-toolbar.is-collapsed {
  padding: 0;
  border-radius: 50%;
}

#lecture-canvas-root .lc-toolbar.is-collapsed > * {
  display: none;
}

#lecture-canvas-root .lc-toolbar.is-collapsed .lc-dot {
  display: inline-flex;
  min-width: 44px;
  width: 44px;
  height: 44px;
  padding: 0;
  border-radius: 50%;
}

#lecture-canvas-root .lc-toolbar .lc-dot.is-writing {
  box-shadow: inset 0 0 0 2.5px var(--lc-accent);
}

/* 竖排：两列按钮，把手、书写和滑块占满一行。 */
#lecture-canvas-root .lc-toolbar.is-vertical:not(.is-collapsed) {
  display: grid;
  grid-template-columns: 48px 48px;
  grid-auto-flow: dense;
  justify-items: center;
  padding: 2px 5px 6px;
}

#lecture-canvas-root .is-vertical .lc-handle {
  grid-column: 1 / -1;
  width: 100%;
  height: 24px;
}

#lecture-canvas-root .is-vertical .lc-handle svg {
  transform: rotate(90deg);
}

#lecture-canvas-root .lc-toolbar.is-vertical .lc-write {
  grid-column: 1 / -1;
  width: 100%;
  margin-right: 0;
}

#lecture-canvas-root .lc-toolbar.is-vertical .lc-color {
  height: 38px;
}

#lecture-canvas-root .is-vertical .lc-size {
  grid-column: 1 / -1;
  width: 86px;
}

#lecture-canvas-root .is-vertical .lc-divider {
  display: none;
}

/* iPad 竖屏：缩小间距，让工具栏仍然排成一行。 */
@media (max-width: 800px) {
  #lecture-canvas-root .lc-divider {
    display: none;
  }

  #lecture-canvas-root .lc-toolbar .lc-button {
    min-width: 40px;
    padding: 0 3px;
  }

  #lecture-canvas-root .lc-toolbar .lc-color {
    min-width: 34px;
    padding: 0;
  }

  #lecture-canvas-root .lc-size {
    width: 92px;
  }
}

/* ---------- 提示 ---------- */

#lecture-canvas-root .lc-message {
  padding: 12px 18px;
  border-radius: 12px;
  background: var(--lc-ink);
  box-shadow: var(--lc-shadow);
  color: var(--lc-surface);
  font: 500 14px/1.4 var(--lc-font);
}

/* ---------- 题目本 ---------- */

#lecture-canvas-root .lc-notebook {
  background: var(--lc-page);
  color: var(--lc-ink);
  font: 400 15px/1.5 var(--lc-font);
  text-align: left;
}

#lecture-canvas-root .lc-header {
  position: sticky;
  top: 0;
  z-index: 1;
  background: var(--lc-surface);
  box-shadow: 0 1px 0 var(--lc-line);
}

#lecture-canvas-root .lc-header-content,
#lecture-canvas-root .lc-body {
  box-sizing: border-box;
  max-width: 1160px;
  margin: 0 auto;
  padding: 12px 20px;
}

#lecture-canvas-root .lc-header-content {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

#lecture-canvas-root .lc-heading {
  flex: 1;
  font: 600 20px/1.3 var(--lc-font);
  white-space: nowrap;
}

#lecture-canvas-root .lc-count {
  margin-left: 8px;
  color: var(--lc-muted);
  font-weight: 400;
  font-size: 15px;
}

#lecture-canvas-root .lc-body {
  padding-top: 20px;
  padding-bottom: 48px;
}

#lecture-canvas-root .lc-warning {
  margin-bottom: 16px;
  padding: 10px 14px;
  border-radius: 10px;
  background: var(--lc-danger-soft);
  color: var(--lc-danger);
}

#lecture-canvas-root .lc-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 20px;
}

#lecture-canvas-root .lc-filters:empty {
  display: none;
}

#lecture-canvas-root .lc-filters .lc-button {
  height: 34px;
  border-radius: 17px;
}

#lecture-canvas-root .lc-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr));
  gap: 20px;
  align-items: start;
}

#lecture-canvas-root .lc-empty {
  padding: 72px 20px;
  color: var(--lc-muted);
  text-align: center;
}

#lecture-canvas-root .lc-empty-title {
  margin-bottom: 6px;
  color: var(--lc-ink);
  font: 600 18px/1.4 var(--lc-font);
}

/* ---------- 题目卡片 ---------- */

#lecture-canvas-root .lc-card {
  min-width: 0;
  overflow: hidden;
  border-radius: 14px;
  background: var(--lc-surface);
  box-shadow: 0 0 0 1px var(--lc-line);
}

#lecture-canvas-root .lc-card.is-enlarged {
  grid-column: 1 / -1;
}

#lecture-canvas-root .lc-picture {
  position: relative;
  background: var(--lc-hover);
}

#lecture-canvas-root .lc-picture-button {
  all: unset;
  display: block;
  width: 100%;
  cursor: zoom-in;
}

#lecture-canvas-root .lc-picture-button:focus-visible {
  outline: 3px solid var(--lc-accent);
  outline-offset: -3px;
}

#lecture-canvas-root .lc-picture img {
  display: block;
  width: 100%;
  max-width: 100%;
  height: auto;
  aspect-ratio: 16 / 9;
  object-fit: contain;
}

#lecture-canvas-root .is-enlarged .lc-picture img {
  aspect-ratio: auto;
}

#lecture-canvas-root .is-enlarged .lc-picture-button {
  cursor: default;
}

#lecture-canvas-root .lc-time {
  position: absolute;
  right: 8px;
  bottom: 8px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 10px 0 7px;
  border-radius: 8px;
  background: rgba(16, 20, 32, 0.82);
  color: #ffffff;
  font: 500 13px/1 var(--lc-font);
  font-variant-numeric: tabular-nums;
  text-decoration: none;
}

#lecture-canvas-root .lc-time:hover {
  background: rgba(16, 20, 32, 0.95);
}

#lecture-canvas-root .lc-time:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 1px;
}

#lecture-canvas-root .lc-card-content {
  padding: 12px 14px 14px;
}

#lecture-canvas-root .lc-title {
  display: -webkit-box;
  overflow: hidden;
  min-height: 42px;
  margin-bottom: 10px;
  font: 500 15px/21px var(--lc-font);
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

#lecture-canvas-root .lc-actions {
  display: flex;
  gap: 2px;
  margin: 10px -6px -6px;
}

#lecture-canvas-root .lc-actions .lc-button {
  flex: 1;
  gap: 5px;
  height: 36px;
  padding: 0 4px;
  background: transparent;
  box-shadow: none;
  color: var(--lc-muted);
  font-size: 13px;
}

#lecture-canvas-root .lc-actions .lc-button:hover {
  background: var(--lc-hover);
  color: var(--lc-ink);
}

#lecture-canvas-root .lc-actions .lc-button.is-danger {
  background: var(--lc-danger-soft);
  color: var(--lc-danger);
}

/* ---------- 输入 ---------- */

/* 字号不能小于 16px，否则 iPad 会在输入时自动放大网页。 */
#lecture-canvas-root .lc-field {
  box-sizing: border-box;
  height: 38px;
  margin: 0;
  padding: 0 10px;
  border: 1px solid var(--lc-line);
  border-radius: 9px;
  background: var(--lc-surface);
  color: var(--lc-ink);
  font: 400 16px/1.4 var(--lc-font);
}

#lecture-canvas-root .lc-field:focus-visible {
  outline: 2px solid var(--lc-accent);
  outline-offset: 0;
}

#lecture-canvas-root select.lc-field {
  width: 100%;
}

#lecture-canvas-root .lc-form {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
}

#lecture-canvas-root .lc-form .lc-field {
  flex: 1;
  min-width: 130px;
}

/* ---------- AI 提示词 ---------- */

#lecture-canvas-root .lc-prompts {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  gap: 20px;
  margin-bottom: 28px;
  padding: 20px;
  border-radius: 14px;
  background: var(--lc-surface);
  box-shadow: 0 0 0 1px var(--lc-line);
}

@media (max-width: 720px) {
  #lecture-canvas-root .lc-prompts {
    grid-template-columns: minmax(0, 1fr);
  }
}

#lecture-canvas-root .lc-prompt-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

#lecture-canvas-root .lc-prompt-list .lc-button {
  flex-direction: column;
  align-items: flex-start;
  gap: 5px;
  height: auto;
  padding: 11px 12px;
  background: transparent;
  box-shadow: none;
  white-space: normal;
}

#lecture-canvas-root .lc-prompt-list .lc-button:hover {
  background: var(--lc-hover);
}

#lecture-canvas-root .lc-prompt-list .lc-button.is-selected {
  background: var(--lc-accent-soft);
}

#lecture-canvas-root .lc-prompt-description {
  color: var(--lc-muted);
  font: 400 13px/1.3 var(--lc-font);
}

#lecture-canvas-root .lc-prompt-text {
  display: block;
  width: 100%;
  height: 244px;
  padding: 12px;
  resize: vertical;
  line-height: 1.6;
}

#lecture-canvas-root .lc-prompt-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
}

#lecture-canvas-root .lc-prompt-help {
  flex: 1;
  min-width: 220px;
  color: var(--lc-muted);
  font-size: 13px;
}

@media (prefers-reduced-motion: reduce) {
  #lecture-canvas-root .lc-button {
    transition: none;
  }
}
`;
