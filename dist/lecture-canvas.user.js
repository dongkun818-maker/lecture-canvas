// ==UserScript==
// @name         lecture-canvas
// @description  在网课视频上盖一层透明画布，边看边写
// @version      0.10.0
// @license      MIT
// @match        https://*.bilibili.com/*
// @match        https://*.youtube.com/*
// @noframes
// @run-at       document-end
// @inject-into  content
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.deleteValue
// @grant        GM.listValues
// ==/UserScript==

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

// 各部分共用的小工具：图标、创建按钮、显示提示。

const lectureCanvasShared = (function createShared() {
  "use strict";

  const HIGHEST_Z_INDEX = "2147483647";
  const MESSAGE_DURATION_MILLISECONDS = 3000;
  const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

  // 线条图标，画在 24x24 的格子里。
  const ICON_PATHS = {
    grip: "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01",
    pen: "M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500",
    check: "M5 12.500l4.500 4.500L19 7.500",
    eraser: "M8.500 19L4 14.500a1.500 1.500 0 010-2L12.500 4a1.500 1.500 0 012 0L20 9.500a1.500 1.500 0 010 2L12.500 19zM8 8.500l7.500 7.500M8.500 19H20",
    undo: "M8.500 5L4.500 9l4 4M4.500 9H14a5.500 5.500 0 010 11h-3",
    trash: "M5 7h14M10 7V4.500h4V7M7 7l.8 12.500h8.400L17 7",
    eye: "M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 9.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5z",
    eyeOff: "M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM4.500 4.500l15 15",
    camera: "M4 8h3.500L9 5.500h6L16.500 8H20v11H4zM12 10a3.300 3.300 0 100 6.600 3.300 3.300 0 000-6.600z",
    notebook: "M6 4h13v16H6zM9.500 4v16M12.500 8.500H16M12.500 12H16M4 8h3M4 12h3M4 16h3",
    prompt: "M4 5h16v11h-8.500L7 20v-4H4zM8 9h8M8 12.300h5",
    minimize: "M9.500 4.500v5h-5M14.500 19.500v-5h5M9.500 9.500L4 4M14.500 14.500L20 20",
    close: "M6 6l12 12M18 6L6 18",
    copy: "M9 9h11v11H9zM6 15H4V4h11v2",
    save: "M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14",
    page: "M6 3.500h8l4 4v13H6zM14 3.500V8h4M9 12h6M9 15.500h6",
    archive: "M4 5h16v4H4zM5.500 9v10.500h13V9M10 13h4",
    restore: "M4.500 5v5h5M5 10a7.500 7.500 0 111.500 7.500M12 8.500V12l2.500 2",
    enlarge: "M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5",
    shrink: "M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5",
    play: "M8 5.500v13L18.500 12z",
    edit: "M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19z"
  };

  // 插件的所有元素都放在这个容器里。播放器全屏时，只要把它移进全屏的元素，
  // 画布和工具栏就能继续显示。
  const rootElement = document.createElement("div");
  rootElement.id = "lecture-canvas-root";
  setImportantStyles(rootElement, { "display": "none" });

  const styleElement = document.createElement("style");
  styleElement.textContent = lectureCanvasStyles;
  rootElement.appendChild(styleElement);

  // 记录每个按钮被点击时要执行的函数。
  // 点击事件统一由 canvas-core.js 处理，这样网页收不到这些点击。
  const buttonActions = new WeakMap();

  let messageElement = null;
  let messageTimer = null;

  function setImportantStyles(element, styles) {
    for (const [propertyName, propertyValue] of Object.entries(styles)) {
      element.style.setProperty(propertyName, propertyValue, "important");
    }
  }

  // text 是可选的文字内容。
  function createElement(tagName, className, text) {
    const element = document.createElement(tagName);
    element.className = className;
    if (text !== undefined) {
      element.textContent = text;
    }
    return element;
  }

  function createIcon(iconName, size) {
    const svgElement = document.createElementNS(SVG_NAMESPACE, "svg");
    svgElement.setAttribute("viewBox", "0 0 24 24");
    svgElement.setAttribute("aria-hidden", "true");
    setImportantStyles(svgElement, {
      "display": "block",
      "flex": "none",
      "width": size + "px",
      "height": size + "px",
      "fill": "none",
      "stroke": "currentColor",
      "stroke-width": "1.7",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "pointer-events": "none"
    });
    if (iconName === "grip") {
      setImportantStyles(svgElement, { "stroke-width": "2.6" });
    }
    const pathElement = document.createElementNS(SVG_NAMESPACE, "path");
    pathElement.setAttribute("d", ICON_PATHS[iconName]);
    svgElement.appendChild(pathElement);
    return svgElement;
  }

  // options 的格式：{ title, action, icon, label, className }
  // icon、label、className 可以不写。
  function createButton(options) {
    const buttonElement = createElement("button", "lc-button");
    if (options.className !== undefined) {
      buttonElement.classList.add(options.className);
    }
    buttonElement.type = "button";
    buttonElement.title = options.title;
    buttonElement.setAttribute("aria-label", options.title);
    setImportantStyles(buttonElement, {
      "touch-action": "manipulation",
      "pointer-events": "auto"
    });
    setButtonContent(buttonElement, options.icon, options.label);
    buttonActions.set(buttonElement, options.action);
    return buttonElement;
  }

  function setButtonContent(buttonElement, iconName, label) {
    buttonElement.replaceChildren();
    if (iconName !== undefined) {
      buttonElement.appendChild(createIcon(iconName, 20));
    }
    if (label !== undefined) {
      const labelElement = createElement("span", "lc-label", label);
      // 点到文字或图标时，点击的目标仍然是按钮本身。
      setImportantStyles(labelElement, { "pointer-events": "none" });
      buttonElement.appendChild(labelElement);
    }
  }

  // 没有对应的函数时返回 undefined。
  function getButtonAction(element) {
    return buttonActions.get(element);
  }

  // 在屏幕上方显示一条几秒后消失的提示。
  function showMessage(text) {
    if (messageElement === null) {
      messageElement = createElement("div", "lc-message");
      messageElement.setAttribute("role", "status");
      setImportantStyles(messageElement, {
        "position": "fixed",
        "left": "50%",
        "top": "24px",
        "transform": "translateX(-50%)",
        "max-width": "90vw",
        "z-index": HIGHEST_Z_INDEX,
        "pointer-events": "none"
      });
    }
    messageElement.textContent = text;
    // 重新放到最后，这样会显示在题目本上面。
    rootElement.appendChild(messageElement);

    if (messageTimer !== null) {
      clearTimeout(messageTimer);
    }
    messageTimer = setTimeout(function hideMessage() {
      messageElement.remove();
      messageTimer = null;
    }, MESSAGE_DURATION_MILLISECONDS);
  }

  return {
    HIGHEST_Z_INDEX,
    rootElement,
    setImportantStyles,
    createElement,
    createIcon,
    createButton,
    setButtonContent,
    getButtonAction,
    showMessage
  };
})();

// 保存题目、笔迹和工具栏设置。只存在用户自己的设备上，不联网。
// 使用插件自己的存储，不使用网页的存储，所以网站读不到，
// 而且 bilibili 和 YouTube 共用同一个题目本。

const lectureCanvasStorage = (function createStorage() {
  "use strict";

  // 每道题分成两份保存：题目信息（含小图）和原图。
  // 打开题目本时只读题目信息，这样比较快。
  const PROBLEM_KEY_PREFIX = "lecture-canvas:problem:";
  const IMAGE_KEY_PREFIX = "lecture-canvas:image:";
  const INK_KEY_PREFIX = "lecture-canvas:ink:";
  const TOOLBAR_SETTINGS_KEY = "lecture-canvas:toolbar-settings";

  const backend = chooseBackend();

  function chooseBackend() {
    if (typeof GM !== "undefined" && typeof GM.setValue === "function") {
      return createUserscriptBackend();
    }
    if (
      typeof chrome !== "undefined" &&
      chrome.storage !== undefined &&
      chrome.storage.local !== undefined
    ) {
      return createExtensionBackend(chrome.storage.local);
    }
    return createMemoryBackend();
  }

  // iPad Safari 的 Userscripts 插件。
  function createUserscriptBackend() {
    return {
      isPersistent: true,
      readValue: function readValue(key) {
        return GM.getValue(key);
      },
      writeValue: function writeValue(key, value) {
        return GM.setValue(key, value);
      },
      deleteValue: function deleteValue(key) {
        return GM.deleteValue(key);
      },
      listKeys: function listKeys() {
        return GM.listValues();
      }
    };
  }

  // 电脑 Chrome 和 Edge 扩展。
  function createExtensionBackend(extensionStorage) {
    return {
      isPersistent: true,
      readValue: async function readValue(key) {
        const result = await extensionStorage.get(key);
        return result[key];
      },
      writeValue: function writeValue(key, value) {
        return extensionStorage.set({ [key]: value });
      },
      deleteValue: function deleteValue(key) {
        return extensionStorage.remove(key);
      },
      listKeys: async function listKeys() {
        if (typeof extensionStorage.getKeys === "function") {
          return extensionStorage.getKeys();
        }
        // 旧版浏览器没有 getKeys，只能读出全部内容再取名称。
        const allValues = await extensionStorage.get(null);
        return Object.keys(allValues);
      }
    };
  }

  // 本地测试页等没有插件存储的环境：只存在内存里，刷新后消失。
  function createMemoryBackend() {
    const values = new Map();
    return {
      isPersistent: false,
      readValue: async function readValue(key) {
        return values.get(key);
      },
      writeValue: async function writeValue(key, value) {
        values.set(key, value);
      },
      deleteValue: async function deleteValue(key) {
        values.delete(key);
      },
      listKeys: async function listKeys() {
        return Array.from(values.keys());
      }
    };
  }

  // ---------- 题目 ----------

  // problem 的格式：
  // { id, title, videoTime, pageUrl, createdAt, thumbnailDataUrl, category }
  // category 是分类名称，空文字表示未分类。
  async function saveProblem(problem, imageDataUrl) {
    // 先存原图。这样只要能看到题目，就一定有原图。
    await backend.writeValue(IMAGE_KEY_PREFIX + problem.id, imageDataUrl);
    await backend.writeValue(PROBLEM_KEY_PREFIX + problem.id, JSON.stringify(problem));
  }

  async function listProblemIds() {
    const keys = await backend.listKeys();
    const problemIds = [];
    for (const key of keys) {
      if (key.startsWith(PROBLEM_KEY_PREFIX) === true) {
        problemIds.push(key.slice(PROBLEM_KEY_PREFIX.length));
      }
    }
    return problemIds;
  }

  async function countProblems() {
    const problemIds = await listProblemIds();
    return problemIds.length;
  }

  // 返回全部题目，最新的在最前面。
  async function listProblems() {
    const problemIds = await listProblemIds();
    const problems = [];
    for (const problemId of problemIds) {
      const problemText = await backend.readValue(PROBLEM_KEY_PREFIX + problemId);
      // 可能刚好在另一个标签页里被删除。
      if (typeof problemText === "string") {
        problems.push(parseProblem(problemText));
      }
    }
    problems.sort(function compareProblems(firstProblem, secondProblem) {
      return secondProblem.createdAt - firstProblem.createdAt;
    });
    return problems;
  }

  function parseProblem(problemText) {
    const problem = JSON.parse(problemText);
    // 早期版本保存的题目没有分类信息，这里补上。
    if (typeof problem.category !== "string") {
      problem.category = "";
    }
    return problem;
  }

  // 只修改题目的一部分信息，例如 { category: "数学" }。
  async function updateProblem(problemId, changes) {
    const problemText = await backend.readValue(PROBLEM_KEY_PREFIX + problemId);
    if (typeof problemText !== "string") {
      throw new Error("这道题已经被删除");
    }
    const updatedProblem = Object.assign(parseProblem(problemText), changes);
    await backend.writeValue(PROBLEM_KEY_PREFIX + problemId, JSON.stringify(updatedProblem));
  }

  async function loadImage(problemId) {
    const imageDataUrl = await backend.readValue(IMAGE_KEY_PREFIX + problemId);
    if (typeof imageDataUrl !== "string") {
      throw new Error("找不到这道题的原图");
    }
    return imageDataUrl;
  }

  async function deleteProblem(problemId) {
    await backend.deleteValue(PROBLEM_KEY_PREFIX + problemId);
    await backend.deleteValue(IMAGE_KEY_PREFIX + problemId);
  }

  // ---------- 笔迹 ----------

  // 返回这个视频保存过的笔迹。没有时返回空列表。
  async function loadInk(videoKey) {
    const inkText = await backend.readValue(INK_KEY_PREFIX + videoKey);
    if (typeof inkText !== "string") {
      return [];
    }
    return JSON.parse(inkText).map(unpackStroke);
  }

  async function saveInk(videoKey, strokes) {
    if (strokes.length === 0) {
      await backend.deleteValue(INK_KEY_PREFIX + videoKey);
      return;
    }
    await backend.writeValue(INK_KEY_PREFIX + videoKey, JSON.stringify(strokes.map(packStroke)));
  }

  // 为了节省空间，把坐标保存成一列数字：x, y, x, y……，并且只保留 5 位小数。
  function packStroke(stroke) {
    const numbers = [];
    for (const point of stroke.points) {
      numbers.push(Math.round(point.x * 100000) / 100000);
      numbers.push(Math.round(point.y * 100000) / 100000);
    }
    return {
      isEraser: stroke.isEraser,
      color: stroke.color,
      width: stroke.width,
      numbers: numbers
    };
  }

  function unpackStroke(packedStroke) {
    const points = [];
    for (let index = 0; index < packedStroke.numbers.length; index += 2) {
      points.push({ x: packedStroke.numbers[index], y: packedStroke.numbers[index + 1] });
    }
    return {
      isEraser: packedStroke.isEraser,
      color: packedStroke.color,
      width: packedStroke.width,
      points: points
    };
  }

  // ---------- 工具栏设置 ----------

  // 没有保存过时返回 null。
  async function loadToolbarSettings() {
    const settingsText = await backend.readValue(TOOLBAR_SETTINGS_KEY);
    if (typeof settingsText !== "string") {
      return null;
    }
    return JSON.parse(settingsText);
  }

  async function saveToolbarSettings(settings) {
    await backend.writeValue(TOOLBAR_SETTINGS_KEY, JSON.stringify(settings));
  }


  return {
    isPersistent: backend.isPersistent,
    saveProblem,
    listProblemIds,
    countProblems,
    listProblems,
    updateProblem,
    loadImage,
    deleteProblem,
    loadInk,
    saveInk,
    loadToolbarSettings,
    saveToolbarSettings
  };
})();

// 找到网页里的主视频，算出它的位置，并判断现在看的是哪个视频。

const lectureCanvasVideo = (function createVideoTools() {
  "use strict";

  const MINIMUM_VIDEO_WIDTH = 200;
  const MINIMUM_VIDEO_HEIGHT = 100;

  // 首页等页面也有自动播放的小预览，所以要用网址判断是不是视频页。
  function isVideoPage() {
    const hostname = window.location.hostname;
    const path = window.location.pathname;
    if (hostname.endsWith("youtube.com") === true) {
      return (
        path === "/watch" ||
        path.startsWith("/live/") === true ||
        path.startsWith("/shorts/") === true
      );
    }
    if (hostname === "live.bilibili.com") {
      return /^\/(blanc\/)?\d+/.test(path);
    }
    if (hostname.endsWith("bilibili.com") === true) {
      return /\/(video|bangumi\/play|cheese\/play|list|medialist\/play|festival)\//.test(path);
    }
    // 其他网址只可能是本地测试页。
    return true;
  }

  // 返回代表当前视频的文字。同一个视频总是得到同样的文字，
  // 即使网站修改了网址里的语言或跟踪参数。
  function getVideoKey() {
    const parameters = new URLSearchParams(window.location.search);
    const youtubeVideoId = parameters.get("v");
    if (youtubeVideoId !== null) {
      return "v:" + youtubeVideoId;
    }

    // bilibili 的一个视频可能有很多集，用参数 p 区分，没有写时是第 1 集。
    let partNumber = parameters.get("p");
    if (partNumber === null) {
      partNumber = "1";
    }
    const pathMatch = window.location.pathname.match(/BV[0-9A-Za-z]+|av\d+|ep\d+|ss\d+/);
    if (pathMatch !== null) {
      return pathMatch[0] + ":" + partNumber;
    }
    const listVideoId = parameters.get("bvid");
    if (listVideoId !== null) {
      return listVideoId + ":" + partNumber;
    }
    return window.location.hostname + window.location.pathname + ":" + partNumber;
  }

  // 优先继续使用原来的视频，这样滚动到看不见视频时也不会换成别的视频。
  function findMainVideo(previousVideo) {
    if (
      previousVideo !== null &&
      previousVideo.isConnected === true &&
      isLargeEnough(previousVideo) === true
    ) {
      return previousVideo;
    }
    let mainVideo = null;
    let largestArea = 0;
    for (const videoElement of document.querySelectorAll("video")) {
      if (videoElement.videoWidth > 0 && isLargeEnough(videoElement) === true) {
        const rectangle = videoElement.getBoundingClientRect();
        const area = rectangle.width * rectangle.height;
        if (area > largestArea) {
          largestArea = area;
          mainVideo = videoElement;
        }
      }
    }
    return mainVideo;
  }

  function isLargeEnough(videoElement) {
    const rectangle = videoElement.getBoundingClientRect();
    return rectangle.width >= MINIMUM_VIDEO_WIDTH && rectangle.height >= MINIMUM_VIDEO_HEIGHT;
  }

  // 视频元素里可能有黑边。这里算出真正的画面在屏幕上的位置，
  // 这样笔迹和画面才能对齐。视频还没有画面时返回 null。
  function getPictureArea(videoElement) {
    const rectangle = videoElement.getBoundingClientRect();
    if (videoElement.videoWidth === 0 || rectangle.width === 0 || rectangle.height === 0) {
      return null;
    }
    const objectFit = window.getComputedStyle(videoElement).objectFit;
    if (objectFit === "fill") {
      return {
        left: rectangle.left,
        top: rectangle.top,
        width: rectangle.width,
        height: rectangle.height
      };
    }

    const horizontalScale = rectangle.width / videoElement.videoWidth;
    const verticalScale = rectangle.height / videoElement.videoHeight;
    let pictureScale = Math.min(horizontalScale, verticalScale);
    if (objectFit === "cover") {
      pictureScale = Math.max(horizontalScale, verticalScale);
    }
    const pictureWidth = videoElement.videoWidth * pictureScale;
    const pictureHeight = videoElement.videoHeight * pictureScale;
    return {
      left: rectangle.left + (rectangle.width - pictureWidth) / 2,
      top: rectangle.top + (rectangle.height - pictureHeight) / 2,
      width: pictureWidth,
      height: pictureHeight
    };
  }

  function isShowingAd() {
    return document.querySelector("#movie_player.ad-showing") !== null;
  }

  return { isVideoPage, getVideoKey, findMainVideo, getPictureArea, isShowingAd };
})();

// 把视频当前画面和笔迹合成一张图片。

const lectureCanvasScreenshot = (function createScreenshot() {
  "use strict";

  const MAXIMUM_IMAGE_SIDE = 2000;
  const THUMBNAIL_WIDTH = 360;
  const IMAGE_QUALITY = 0.9;
  const THUMBNAIL_QUALITY = 0.75;
  // 笔迹超出视频时，在笔迹周围多留一点空白。
  const INK_MARGIN = 12;

  // inkCanvasElement 是画布。笔迹隐藏时传入 null，截图里就没有笔迹。
  function captureProblem(videoElement, inkCanvasElement) {
    if (lectureCanvasVideo.isShowingAd() === true) {
      throw new Error("正在播放广告，请等广告结束再截图");
    }
    let videoArea = null;
    if (videoElement !== null && videoElement.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      videoArea = lectureCanvasVideo.getPictureArea(videoElement);
    }
    if (videoArea === null) {
      throw new Error("视频还没有画面，请稍后再试");
    }

    let imageArea = videoArea;
    if (inkCanvasElement !== null) {
      const inkArea = findInkArea(inkCanvasElement);
      if (inkArea !== null) {
        imageArea = combineAreas(videoArea, inkArea);
      }
    }

    // 尽量使用视频原本的清晰度，但限制最大尺寸，避免占用太多空间。
    const naturalScale = videoElement.videoWidth / videoArea.width;
    const wantedScale = Math.max(naturalScale, window.devicePixelRatio);
    const longestSide = Math.max(imageArea.width, imageArea.height);
    const scale = Math.min(wantedScale, MAXIMUM_IMAGE_SIDE / longestSide);

    const imageCanvas = document.createElement("canvas");
    imageCanvas.width = Math.round(imageArea.width * scale);
    imageCanvas.height = Math.round(imageArea.height * scale);
    const imageContext = imageCanvas.getContext("2d");
    // 视频以外的部分用白色背景。
    imageContext.fillStyle = "#ffffff";
    imageContext.fillRect(0, 0, imageCanvas.width, imageCanvas.height);
    imageContext.drawImage(
      videoElement,
      (videoArea.left - imageArea.left) * scale,
      (videoArea.top - imageArea.top) * scale,
      videoArea.width * scale,
      videoArea.height * scale
    );
    if (inkCanvasElement !== null) {
      imageContext.drawImage(
        inkCanvasElement,
        (0 - imageArea.left) * scale,
        (0 - imageArea.top) * scale,
        window.innerWidth * scale,
        window.innerHeight * scale
      );
    }

    const createdAt = Date.now();
    const videoTime = Math.floor(videoElement.currentTime);
    return {
      problem: {
        id: createdAt + "-" + Math.random().toString(36).slice(2, 8),
        title: getVideoTitle(),
        videoTime: videoTime,
        pageUrl: getVideoUrl(videoTime),
        createdAt: createdAt,
        thumbnailDataUrl: createThumbnail(imageCanvas),
        category: ""
      },
      imageDataUrl: exportImage(imageCanvas, IMAGE_QUALITY)
    };
  }

  // 找出笔迹在屏幕上的范围。没有笔迹时返回 null。
  function findInkArea(inkCanvasElement) {
    // 在缩小的副本上查找，速度更快，也不影响画布本身。
    const searchWidth = Math.ceil(window.innerWidth / 2);
    const searchHeight = Math.ceil(window.innerHeight / 2);
    const searchCanvas = document.createElement("canvas");
    searchCanvas.width = searchWidth;
    searchCanvas.height = searchHeight;
    const searchContext = searchCanvas.getContext("2d", { willReadFrequently: true });
    searchContext.drawImage(inkCanvasElement, 0, 0, searchWidth, searchHeight);
    const pixels = searchContext.getImageData(0, 0, searchWidth, searchHeight).data;

    let left = searchWidth;
    let right = -1;
    let top = searchHeight;
    let bottom = -1;
    for (let y = 0; y < searchHeight; y += 1) {
      for (let x = 0; x < searchWidth; x += 1) {
        const opacity = pixels[(y * searchWidth + x) * 4 + 3];
        if (opacity > 0) {
          left = Math.min(left, x);
          right = Math.max(right, x);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y);
        }
      }
    }
    if (right === -1) {
      return null;
    }

    const horizontalScale = window.innerWidth / searchWidth;
    const verticalScale = window.innerHeight / searchHeight;
    const areaLeft = Math.max(left * horizontalScale - INK_MARGIN, 0);
    const areaTop = Math.max(top * verticalScale - INK_MARGIN, 0);
    const areaRight = Math.min((right + 1) * horizontalScale + INK_MARGIN, window.innerWidth);
    const areaBottom = Math.min((bottom + 1) * verticalScale + INK_MARGIN, window.innerHeight);
    return {
      left: areaLeft,
      top: areaTop,
      width: areaRight - areaLeft,
      height: areaBottom - areaTop
    };
  }

  // 返回能同时装下两个范围的最小范围。
  function combineAreas(firstArea, secondArea) {
    const left = Math.min(firstArea.left, secondArea.left);
    const top = Math.min(firstArea.top, secondArea.top);
    const right = Math.max(
      firstArea.left + firstArea.width,
      secondArea.left + secondArea.width
    );
    const bottom = Math.max(
      firstArea.top + firstArea.height,
      secondArea.top + secondArea.height
    );
    return { left: left, top: top, width: right - left, height: bottom - top };
  }

  function createThumbnail(imageCanvas) {
    const thumbnailScale = Math.min(THUMBNAIL_WIDTH / imageCanvas.width, 1);
    const thumbnailCanvas = document.createElement("canvas");
    thumbnailCanvas.width = Math.round(imageCanvas.width * thumbnailScale);
    thumbnailCanvas.height = Math.max(Math.round(imageCanvas.height * thumbnailScale), 1);
    thumbnailCanvas
      .getContext("2d")
      .drawImage(imageCanvas, 0, 0, thumbnailCanvas.width, thumbnailCanvas.height);
    return exportImage(thumbnailCanvas, THUMBNAIL_QUALITY);
  }

  function exportImage(canvasElement, quality) {
    try {
      return canvasElement.toDataURL("image/jpeg", quality);
    } catch (error) {
      throw new Error("这个视频不允许截图");
    }
  }

  function getVideoTitle() {
    const title = document.title
      // YouTube 有未读通知时，标题前面会有“(3) ”。
      .replace(/^\(\d+\)\s*/, "")
      .replace(/\s*-\s*YouTube$/, "")
      .replace(/_哔哩哔哩_bilibili$/, "")
      .trim();
    if (title.length === 0) {
      return "未命名视频";
    }
    return title;
  }

  // 生成能回到这个时间点的链接。只保留必要的参数，去掉跟踪参数。
  function getVideoUrl(videoTime) {
    const currentParameters = new URLSearchParams(window.location.search);
    const videoParameters = new URLSearchParams();
    // v 是 YouTube 的视频编号，p 是 bilibili 的分集编号，bvid 用于 bilibili 的播放列表。
    for (const parameterName of ["v", "p", "bvid"]) {
      const parameterValue = currentParameters.get(parameterName);
      if (parameterValue !== null) {
        videoParameters.set(parameterName, parameterValue);
      }
    }
    videoParameters.set("t", String(videoTime));
    return window.location.origin + window.location.pathname + "?" + videoParameters.toString();
  }

  return { captureProblem };
})();

// 把截图存成用户自己的文件，或复制到剪贴板。

const lectureCanvasExport = (function createExport() {
  "use strict";

  const DOWNLOAD_LINK_LIFETIME_MILLISECONDS = 60000;
  const UNCATEGORIZED_NAME = "未分类";
  const { showMessage } = lectureCanvasShared;

  let isExporting = false;
  // iPad 分享时，提前准备好的图片文件。键是题目的 id。
  const preparedFiles = new Map();

  // iPad 的 Safari 会自称是苹果电脑，但只有 iPad 支持多点触摸。
  function isTablet() {
    return /Macintosh|iPad/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
  }

  // 避免连续点击时重复导出，并统一显示错误。
  async function runExport(exportAction) {
    if (isExporting === true) {
      return;
    }
    isExporting = true;
    try {
      await exportAction();
    } catch (error) {
      // AbortError 表示用户自己点了取消，不是错误。
      if (error.name !== "AbortError") {
        showMessage("保存失败：" + error.message);
      }
    } finally {
      isExporting = false;
    }
  }

  // ---------- 存成图片文件 ----------

  function saveImage(problem) {
    return runExport(async function saveOneImage() {
      if (isTablet() === true) {
        await shareImages([problem]);
        return;
      }
      const blob = await loadImageBlob(problem);
      downloadBlob(blob, createImageFileName(problem));
    });
  }

  function saveAllImages(problems) {
    return runExport(async function saveEveryImage() {
      if (problems.length === 0) {
        showMessage("题目本是空的");
        return;
      }
      if (isTablet() === true) {
        await shareImages(problems);
        return;
      }
      if (typeof window.showDirectoryPicker === "function") {
        await saveImagesToFolder(problems);
        return;
      }
      showMessage("这个浏览器不能选择文件夹，请用“导出网页”，或逐张保存");
    });
  }

  // 电脑：用户选择一个文件夹，在里面按分类建立子文件夹。
  async function saveImagesToFolder(problems) {
    // 必须在点击之后马上打开选择窗口，所以前面不能有别的 await。
    const chosenFolder = await window.showDirectoryPicker({ mode: "readwrite" });
    // 每次都放进新的文件夹，不会覆盖以前的文件。
    const exportFolder = await chosenFolder.getDirectoryHandle(
      "题目本 " + formatDateAndTime(Date.now()),
      { create: true }
    );
    const usedNames = new Set();
    for (const problem of problems) {
      const categoryFolderName = createSafeFileName(getCategoryName(problem.category));
      const categoryFolder = await exportFolder.getDirectoryHandle(categoryFolderName, {
        create: true
      });
      const fileName = createUniqueName(categoryFolderName, createImageFileName(problem), usedNames);
      const fileHandle = await categoryFolder.getFileHandle(fileName, { create: true });
      const writableFile = await fileHandle.createWritable();
      await writableFile.write(await loadImageBlob(problem));
      await writableFile.close();
    }
    showMessage("已保存 " + problems.length + " 张截图到“" + exportFolder.name + "”");
  }

  // 同一秒截了两张图时，文件名会相同，这时在后面加上数字。
  function createUniqueName(folderName, fileName, usedNames) {
    const nameWithoutExtension = fileName.replace(/\.jpg$/, "");
    let uniqueName = fileName;
    let number = 2;
    while (usedNames.has(folderName + "/" + uniqueName) === true) {
      uniqueName = nameWithoutExtension + " (" + number + ").jpg";
      number += 1;
    }
    usedNames.add(folderName + "/" + uniqueName);
    return uniqueName;
  }

  // iPad：打开系统的分享菜单，可以选“存储到文件”，也可以直接发给 AI 应用。
  async function shareImages(problems) {
    const files = [];
    for (const problem of problems) {
      if (preparedFiles.has(problem.id) === false) {
        const blob = await loadImageBlob(problem);
        preparedFiles.set(
          problem.id,
          new File([blob], createImageFileName(problem), { type: "image/jpeg" })
        );
      }
      files.push(preparedFiles.get(problem.id));
    }
    if (typeof navigator.canShare !== "function" || navigator.canShare({ files: files }) === false) {
      showMessage("这个浏览器不能分享图片，请点“大图”，再长按图片保存");
      return;
    }
    try {
      await navigator.share({ files: files });
      preparedFiles.clear();
    } catch (error) {
      // 准备图片花的时间太长时，浏览器会要求用户重新点击。图片已经准备好，再点就很快。
      if (error.name === "NotAllowedError") {
        showMessage("图片准备好了，请再点一次");
        return;
      }
      throw error;
    }
  }

  // ---------- 复制到剪贴板 ----------

  async function copyImage(problem) {
    try {
      // 剪贴板只支持 PNG。把还没完成的图片直接交给浏览器，这样不会错过用户点击的时机。
      const clipboardItem = new ClipboardItem({ "image/png": createPngBlob(problem) });
      await navigator.clipboard.write([clipboardItem]);
      showMessage("图片已复制，可以粘贴给 AI");
    } catch (error) {
      showMessage("复制图片失败，请改用“存文件”：" + error.message);
    }
  }

  async function createPngBlob(problem) {
    const imageBitmap = await createImageBitmap(await loadImageBlob(problem));
    const canvasElement = document.createElement("canvas");
    canvasElement.width = imageBitmap.width;
    canvasElement.height = imageBitmap.height;
    canvasElement.getContext("2d").drawImage(imageBitmap, 0, 0);
    return new Promise(function convertToPng(resolve, reject) {
      canvasElement.toBlob(function handleBlob(blob) {
        if (blob === null) {
          reject(new Error("图片转换失败"));
        } else {
          resolve(blob);
        }
      }, "image/png");
    });
  }

  // ---------- 导出成网页 ----------

  // 导出成一个网页文件，图片都在里面，用任何浏览器都能打开或打印。
  function exportWebPage(problems) {
    return runExport(async function createWebPage() {
      if (problems.length === 0) {
        showMessage("题目本是空的");
        return;
      }
      const fileParts = [
        "<!DOCTYPE html>\n<html lang=\"zh-CN\">\n<head>\n<meta charset=\"utf-8\">\n" +
          "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n" +
          "<title>题目本</title>\n<style>\n" +
          "body { font-family: sans-serif; max-width: 960px; margin: 0 auto; padding: 16px; }\n" +
          "section { margin-bottom: 32px; break-inside: avoid; }\n" +
          "h3 { font-size: 17px; }\nimg { max-width: 100%; }\n" +
          "</style>\n</head>\n<body>\n<h1>题目本</h1>\n"
      ];
      let currentCategory = null;
      for (const problem of sortByCategory(problems)) {
        if (problem.category !== currentCategory) {
          currentCategory = problem.category;
          fileParts.push("<h2>" + escapeHtml(getCategoryName(currentCategory)) + "</h2>\n");
        }
        const imageDataUrl = await lectureCanvasStorage.loadImage(problem.id);
        fileParts.push(
          "<section>\n<h3>" + escapeHtml(problem.title) + "</h3>\n" +
            "<p><a href=\"" + escapeHtml(problem.pageUrl) + "\">回到视频 " +
            formatVideoTime(problem.videoTime) + "</a></p>\n" +
            "<img alt=\"题目截图\" src=\"" + escapeHtml(imageDataUrl) + "\">\n</section>\n"
        );
      }
      fileParts.push("</body>\n</html>\n");
      const fileBlob = new Blob(fileParts, { type: "text/html" });
      downloadBlob(fileBlob, "题目本 " + formatDateAndTime(Date.now()) + ".html");
      showMessage("已导出 " + problems.length + " 道题");
    });
  }

  // 返回新的列表：同一分类的题目排在一起，未分类的放在最后。
  function sortByCategory(problems) {
    return Array.from(problems).sort(function compareProblems(firstProblem, secondProblem) {
      if (firstProblem.category === secondProblem.category) {
        return 0;
      }
      if (firstProblem.category.length === 0) {
        return 1;
      }
      if (secondProblem.category.length === 0) {
        return -1;
      }
      return firstProblem.category.localeCompare(secondProblem.category, "zh-CN");
    });
  }

  // 视频标题来自网页，写进导出文件之前必须转义，避免被当成代码执行。
  function escapeHtml(text) {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ---------- 备份 ----------

  function saveBackup() {
    return runExport(async function createBackupFile() {
      const { blob, problemCount } = await lectureCanvasBackup.createBackupBlob();
      if (problemCount === 0) {
        showMessage("题目本是空的");
        return;
      }
      downloadBlob(blob, "题目本备份 " + formatDateAndTime(Date.now()) + ".json");
      showMessage("已备份 " + problemCount + " 道题");
    });
  }

  // ---------- 文件 ----------

  async function loadImageBlob(problem) {
    const imageDataUrl = await lectureCanvasStorage.loadImage(problem.id);
    const base64Text = imageDataUrl.slice(imageDataUrl.indexOf(",") + 1);
    const binaryText = atob(base64Text);
    const bytes = new Uint8Array(binaryText.length);
    for (let byteIndex = 0; byteIndex < binaryText.length; byteIndex += 1) {
      bytes[byteIndex] = binaryText.charCodeAt(byteIndex);
    }
    return new Blob([bytes], { type: "image/jpeg" });
  }

  function createImageFileName(problem) {
    const time = formatVideoTime(problem.videoTime).replace(/:/g, "-");
    return createSafeFileName(problem.title) + " " + time + ".jpg";
  }

  // 去掉文件名里不允许使用的符号，以及开头和结尾的点和空格。
  function createSafeFileName(text) {
    const safeName = text
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_")
      .slice(0, 60)
      .replace(/^[. ]+|[. ]+$/g, "");
    if (safeName.length === 0) {
      return "未命名";
    }
    return safeName;
  }

  function downloadBlob(blob, fileName) {
    const blobUrl = URL.createObjectURL(blob);
    const linkElement = document.createElement("a");
    linkElement.href = blobUrl;
    linkElement.download = fileName;
    linkElement.click();
    setTimeout(function releaseBlobUrl() {
      URL.revokeObjectURL(blobUrl);
    }, DOWNLOAD_LINK_LIFETIME_MILLISECONDS);
  }

  // ---------- 文字格式 ----------

  function getCategoryName(category) {
    if (category.length === 0) {
      return UNCATEGORIZED_NAME;
    }
    return category;
  }

  function padWithZero(number) {
    return String(number).padStart(2, "0");
  }

  // 例如 83 秒变成 1:23，3723 秒变成 1:02:03。
  function formatVideoTime(totalSeconds) {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) {
      return hours + ":" + padWithZero(minutes) + ":" + padWithZero(seconds);
    }
    return minutes + ":" + padWithZero(seconds);
  }

  // 用于文件名，例如 2026-12-28 15-04-05。
  function formatDateAndTime(timestamp) {
    const date = new Date(timestamp);
    return (
      date.getFullYear() + "-" +
      padWithZero(date.getMonth() + 1) + "-" +
      padWithZero(date.getDate()) + " " +
      padWithZero(date.getHours()) + "-" +
      padWithZero(date.getMinutes()) + "-" +
      padWithZero(date.getSeconds())
    );
  }

  return {
    saveImage,
    saveAllImages,
    copyImage,
    exportWebPage,
    saveBackup,
    getCategoryName,
    formatVideoTime
  };
})();

// 备份和恢复题目本。备份是一个 JSON 文件，里面有全部题目和截图。

const lectureCanvasBackup = (function createBackup() {
  "use strict";

  const BACKUP_FORMAT = "lecture-canvas-backup";
  const BACKUP_VERSION = 1;
  const MAXIMUM_TITLE_LENGTH = 500;
  const MAXIMUM_CATEGORY_LENGTH = 30;

  // 返回备份文件的内容。
  async function createBackupBlob() {
    const problems = await lectureCanvasStorage.listProblems();
    // 一道一道地加入，避免拼出一个特别长的文字。
    const fileParts = [
      "{\"format\":\"" + BACKUP_FORMAT + "\",\"version\":" + BACKUP_VERSION + ",\"problems\":["
    ];
    for (let problemIndex = 0; problemIndex < problems.length; problemIndex += 1) {
      const problem = problems[problemIndex];
      const imageDataUrl = await lectureCanvasStorage.loadImage(problem.id);
      if (problemIndex > 0) {
        fileParts.push(",");
      }
      fileParts.push(JSON.stringify({ problem: problem, imageDataUrl: imageDataUrl }));
    }
    fileParts.push("]}");
    return {
      blob: new Blob(fileParts, { type: "application/json" }),
      problemCount: problems.length
    };
  }

  // 把备份里的题目加进题目本。已经有的题目不会改动。
  // 返回 { addedCount, existingCount, invalidCount }。
  async function restoreBackup(file) {
    let backup = null;
    try {
      backup = JSON.parse(await file.text());
    } catch (error) {
      throw new Error("这个文件不是题目本的备份");
    }
    if (backup === null || backup.format !== BACKUP_FORMAT || Array.isArray(backup.problems) === false) {
      throw new Error("这个文件不是题目本的备份");
    }
    if (backup.version !== BACKUP_VERSION) {
      throw new Error("这个备份来自更新的版本，请先更新插件");
    }

    const existingIds = new Set(await lectureCanvasStorage.listProblemIds());
    const result = { addedCount: 0, existingCount: 0, invalidCount: 0 };
    for (const item of backup.problems) {
      const problem = readProblem(item);
      if (problem === null) {
        result.invalidCount += 1;
      } else if (existingIds.has(problem.id) === true) {
        result.existingCount += 1;
      } else {
        await lectureCanvasStorage.saveProblem(problem, item.imageDataUrl);
        existingIds.add(problem.id);
        result.addedCount += 1;
      }
    }
    return result;
  }

  // 备份文件可能来自别人，所以要逐项检查，只取需要的内容。不正确时返回 null。
  function readProblem(item) {
    if (typeof item !== "object" || item === null) {
      return null;
    }
    const problem = item.problem;
    if (typeof problem !== "object" || problem === null) {
      return null;
    }
    const isValid =
      typeof problem.id === "string" &&
      /^\d{1,16}-[a-z0-9]{1,12}$/.test(problem.id) === true &&
      typeof problem.title === "string" &&
      typeof problem.category === "string" &&
      Number.isFinite(problem.videoTime) === true &&
      problem.videoTime >= 0 &&
      Number.isFinite(problem.createdAt) === true &&
      isWebAddress(problem.pageUrl) === true &&
      isJpegDataUrl(problem.thumbnailDataUrl) === true &&
      isJpegDataUrl(item.imageDataUrl) === true;
    if (isValid === false) {
      return null;
    }
    return {
      id: problem.id,
      title: problem.title.slice(0, MAXIMUM_TITLE_LENGTH),
      videoTime: Math.floor(problem.videoTime),
      pageUrl: problem.pageUrl,
      createdAt: problem.createdAt,
      thumbnailDataUrl: problem.thumbnailDataUrl,
      category: problem.category.trim().slice(0, MAXIMUM_CATEGORY_LENGTH)
    };
  }

  // 只接受普通网址，不接受 javascript: 这类会执行代码的地址。
  function isWebAddress(text) {
    if (typeof text !== "string") {
      return false;
    }
    try {
      const url = new URL(text);
      return url.protocol === "https:" || url.protocol === "http:";
    } catch (error) {
      return false;
    }
  }

  function isJpegDataUrl(text) {
    const PREFIX = "data:image/jpeg;base64,";
    return (
      typeof text === "string" &&
      text.startsWith(PREFIX) === true &&
      /^[A-Za-z0-9+/]+=*$/.test(text.slice(PREFIX.length)) === true
    );
  }

  return { createBackupBlob, restoreBackup };
})();

// 自带的 AI 提示词。插件不会联网，也不会替你发送；
// 由用户自己复制，再粘贴到自己常用的 AI 里。

const lectureCanvasPrompts = (function createPrompts() {
  "use strict";

  const IMAGE_DESCRIPTION =
    "我会发给你网课题目的截图，图上可能有我的手写笔迹。" +
    "如果有看不清的地方，请直接告诉我，不要猜。\n\n";

  // categories 是用户已有的分类名称。
  function createClassifyPrompt(categories) {
    let categoryText = "请自己拟定简短的分类名称，例如“导数”“电磁感应”，不超过 10 个字。";
    if (categories.length > 0) {
      categoryText =
        "我已有的分类：" + categories.join("、") + "。\n" +
        "请优先使用已有的分类；都不合适时，再拟定一个不超过 10 个字的新分类。";
    }
    return (
      IMAGE_DESCRIPTION +
      "请判断每道题属于哪个知识点分类。\n" + categoryText + "\n\n" +
      "请用表格回答，包含：第几张图、分类、主要知识点、难度（简单/中等/困难）。"
    );
  }

  function createExplainPrompt() {
    return (
      IMAGE_DESCRIPTION +
      "请像老师一样讲解这道题：\n" +
      "1. 先写出题目和已知条件，让我确认你看对了。\n" +
      "2. 说明解题思路：为什么想到用这个方法。\n" +
      "3. 一步一步写出过程，不要跳步。\n" +
      "4. 最后总结用到的知识点和容易出错的地方。"
    );
  }

  function createCheckPrompt() {
    return (
      IMAGE_DESCRIPTION +
      "请检查我手写的解题过程：\n" +
      "1. 逐步检查，指出第一处出错的地方和原因。\n" +
      "2. 先给我提示，不要马上给出完整答案。\n" +
      "3. 如果我做对了，告诉我有没有更简单的方法。"
    );
  }

  function createPracticePrompt() {
    return (
      IMAGE_DESCRIPTION +
      "请根据这道题的知识点，出 3 道类似的练习题：\n" +
      "1. 难度分别是：更简单、差不多、更难。\n" +
      "2. 先只给题目，答案和过程放在最后面，方便我先自己做。\n" +
      "3. 给出答案前，请自己验算一遍。"
    );
  }

  return [
    { name: "分类整理", description: "按知识点和难度归类", createText: createClassifyPrompt },
    { name: "讲解题目", description: "一步一步讲清楚思路", createText: createExplainPrompt },
    { name: "检查我的过程", description: "找出我手写过程里的错误", createText: createCheckPrompt },
    { name: "出类似的题", description: "三道由易到难的练习", createText: createPracticePrompt }
  ];
})();

// 题目本：查看、分类、保存和删除截图，以及复制 AI 提示词。

const lectureCanvasNotebook = (function createNotebook() {
  "use strict";

  const PANEL_ELEMENT_ID = "lecture-canvas-notebook";
  const MAXIMUM_CATEGORY_LENGTH = 30;
  const {
    HIGHEST_Z_INDEX,
    rootElement,
    setImportantStyles,
    createElement,
    createIcon,
    createButton,
    setButtonContent,
    showMessage
  } = lectureCanvasShared;
  const { getCategoryName, formatVideoTime } = lectureCanvasExport;

  let panelElement = null;
  let headingElement = null;
  let promptElement = null;
  let filterElement = null;
  let listElement = null;

  // 题目本打开时读到的全部题目。
  let loadedProblems = [];
  // 正在查看的分类。null 表示全部，空文字表示未分类。
  let selectedCategory = null;
  // 是否是点扩展图标打开的单独页面。这时没有“关闭”按钮。
  let isStandalonePage = false;

  function isOpen() {
    return panelElement !== null;
  }

  function containsElement(element) {
    return panelElement !== null && panelElement.contains(element);
  }

  async function toggleNotebook() {
    if (panelElement !== null) {
      closeNotebook();
      return;
    }
    openPanel();
    try {
      await showProblems();
    } catch (error) {
      showMessage("读取题目失败，请刷新网页再试：" + error.message);
    }
  }

  function closeNotebook() {
    if (panelElement !== null) {
      panelElement.remove();
      panelElement = null;
      headingElement = null;
      promptElement = null;
      filterElement = null;
      listElement = null;
      loadedProblems = [];
    }
  }

  // 作为单独的页面打开，见 extension/notebook-page.js。
  function openAsPage() {
    isStandalonePage = true;
    return toggleNotebook();
  }

  // 工具栏上的“提示词”按钮：打开题目本，并直接显示提示词。
  async function openPrompts() {
    if (panelElement === null) {
      await toggleNotebook();
    }
    if (panelElement !== null && promptElement.children.length === 0) {
      showPrompt(lectureCanvasPrompts[0]);
    }
  }

  function openPanel() {
    panelElement = createElement("div", "lc-notebook");
    panelElement.id = PANEL_ELEMENT_ID;
    setImportantStyles(panelElement, {
      "position": "fixed",
      "left": "0",
      "top": "0",
      "right": "0",
      "bottom": "0",
      "overflow": "auto",
      // 滚动到底时，不带着下面的网页一起滚动。
      "overscroll-behavior": "contain",
      "z-index": HIGHEST_Z_INDEX,
      "pointer-events": "auto"
    });
    panelElement.appendChild(createHeader());

    const bodyElement = createElement("div", "lc-body");
    if (lectureCanvasStorage.isPersistent === false) {
      bodyElement.appendChild(
        createElement("div", "lc-warning", "当前环境不能长期保存，刷新网页后题目会消失。")
      );
    }
    promptElement = document.createElement("div");
    bodyElement.appendChild(promptElement);
    filterElement = createElement("div", "lc-filters");
    bodyElement.appendChild(filterElement);
    listElement = document.createElement("div");
    bodyElement.appendChild(listElement);
    panelElement.appendChild(bodyElement);
    rootElement.appendChild(panelElement);
  }

  function createHeader() {
    const headerElement = createElement("div", "lc-header");
    const contentElement = createElement("div", "lc-header-content");
    headerElement.appendChild(contentElement);
    headingElement = createElement("div", "lc-heading", "题目本");
    contentElement.appendChild(headingElement);

    contentElement.appendChild(
      createButton({
        title: "复制提示词，发给你自己的 AI",
        action: togglePrompts,
        icon: "prompt",
        label: "AI 提示词"
      })
    );
    contentElement.appendChild(
      createButton({
        title: "把正在查看的截图存到你自己的文件里",
        action: function handleSaveAll() {
          lectureCanvasExport.saveAllImages(getVisibleProblems());
        },
        icon: "save",
        label: "全部存到文件"
      })
    );
    contentElement.appendChild(
      createButton({
        title: "把正在查看的题目导出成一个网页文件",
        action: function handleExport() {
          lectureCanvasExport.exportWebPage(getVisibleProblems());
        },
        icon: "page",
        label: "导出网页"
      })
    );
    contentElement.appendChild(
      createButton({
        title: "把整个题目本存成一个备份文件，以后可以恢复",
        action: lectureCanvasExport.saveBackup,
        icon: "archive",
        label: "备份"
      })
    );
    addRestoreButton(contentElement);
    if (isStandalonePage === false) {
      contentElement.appendChild(
        createButton({
          title: "关闭题目本（Esc）",
          action: closeNotebook,
          icon: "close",
          label: "关闭"
        })
      );
    }
    return headerElement;
  }

  // 选择以前的备份文件，把里面的题目加回来。
  function addRestoreButton(contentElement) {
    const fileInputElement = document.createElement("input");
    fileInputElement.type = "file";
    fileInputElement.accept = ".json,application/json";
    setImportantStyles(fileInputElement, { "display": "none" });
    fileInputElement.addEventListener("change", async function handleFileChosen(event) {
      event.stopPropagation();
      if (fileInputElement.files.length === 0) {
        return;
      }
      const file = fileInputElement.files[0];
      // 清空选择，这样再次选择同一个文件时也会触发。
      fileInputElement.value = "";
      try {
        const result = await lectureCanvasBackup.restoreBackup(file);
        await showProblems();
        let message = "恢复了 " + result.addedCount + " 道题";
        if (result.existingCount > 0) {
          message += "，" + result.existingCount + " 道已经存在";
        }
        if (result.invalidCount > 0) {
          message += "，" + result.invalidCount + " 道内容不正确，已跳过";
        }
        showMessage(message);
      } catch (error) {
        showMessage("恢复失败：" + error.message);
      }
    });
    contentElement.appendChild(fileInputElement);
    contentElement.appendChild(
      createButton({
        title: "从备份文件恢复题目，不会改动已有的题目",
        action: function chooseBackupFile() {
          fileInputElement.click();
        },
        icon: "restore",
        label: "恢复"
      })
    );
  }

  // Esc：正在输入分类名称时取消输入，否则关闭题目本。
  function handleEscape() {
    if (panelElement.querySelector("form") !== null) {
      renderNotebook();
    } else if (isStandalonePage === false) {
      closeNotebook();
    }
  }

  // ---------- AI 提示词 ----------

  function togglePrompts() {
    if (promptElement.children.length > 0) {
      promptElement.replaceChildren();
    } else {
      showPrompt(lectureCanvasPrompts[0]);
    }
  }

  function showPrompt(selectedPrompt) {
    const boxElement = createElement("div", "lc-prompts");
    const promptListElement = createElement("div", "lc-prompt-list");
    for (const prompt of lectureCanvasPrompts) {
      const promptButtonElement = createButton({
        title: "查看提示词：" + prompt.name,
        action: function selectPrompt() {
          showPrompt(prompt);
        },
        label: prompt.name
      });
      const descriptionElement = createElement(
        "span",
        "lc-prompt-description",
        prompt.description
      );
      setImportantStyles(descriptionElement, { "pointer-events": "none" });
      promptButtonElement.appendChild(descriptionElement);
      promptButtonElement.classList.toggle("is-selected", prompt === selectedPrompt);
      promptButtonElement.setAttribute("aria-pressed", String(prompt === selectedPrompt));
      promptListElement.appendChild(promptButtonElement);
    }
    boxElement.appendChild(promptListElement);

    const editorElement = document.createElement("div");
    // 可以先修改再复制，修改的内容不会保存。
    const textElement = createElement("textarea", "lc-field lc-prompt-text");
    textElement.value = selectedPrompt.createText(listCategories());
    textElement.setAttribute("aria-label", "提示词，可以修改后再复制");
    editorElement.appendChild(textElement);

    const footerElement = createElement("div", "lc-prompt-footer");
    const copyButtonElement = createButton({
      title: "复制上面的提示词",
      action: async function copyPrompt() {
        try {
          await navigator.clipboard.writeText(textElement.value);
          showMessage("提示词已复制，可以粘贴给 AI");
        } catch (error) {
          // 浏览器不允许自动复制时，选中文字让用户自己复制。
          textElement.focus();
          textElement.select();
          showMessage("不能自动复制，文字已经选中，请手动复制");
        }
      },
      icon: "copy",
      label: "复制提示词"
    });
    copyButtonElement.classList.add("is-primary");
    footerElement.appendChild(copyButtonElement);
    footerElement.appendChild(
      createElement(
        "div",
        "lc-prompt-help",
        "粘贴到你常用的 AI，再用题目下面的“复制”把截图也发给它。插件自己不会联网。"
      )
    );
    editorElement.appendChild(footerElement);
    boxElement.appendChild(editorElement);
    promptElement.replaceChildren(boxElement);
  }

  // ---------- 显示题目 ----------

  // 可能在另一个标签页里添加或修改了题目，所以切回来时重新读取。
  document.addEventListener("visibilitychange", async function refreshWhenVisible() {
    if (document.visibilityState !== "visible" || panelElement === null) {
      return;
    }
    // 正在输入分类名称时不刷新，避免丢掉输入的文字。
    if (panelElement.querySelector("form") !== null) {
      return;
    }
    try {
      await showProblems();
    } catch (error) {
      showMessage("刷新题目失败，请刷新网页再试：" + error.message);
    }
  });

  async function showProblems() {
    const targetListElement = listElement;
    const problems = await lectureCanvasStorage.listProblems();
    // 读取期间题目本可能已经被关闭，或者关闭后又重新打开。
    if (targetListElement === null || targetListElement !== listElement) {
      return;
    }
    loadedProblems = problems;
    renderNotebook();
  }

  // 按照当前的题目和筛选条件，重新显示整个题目本。
  function renderNotebook() {
    if (panelElement === null) {
      return;
    }
    // 正在查看的分类可能已经没有题目了，这时改为显示全部。
    const visibleCategoryExists = loadedProblems.some(function hasSelectedCategory(problem) {
      return problem.category === selectedCategory;
    });
    if (visibleCategoryExists === false) {
      selectedCategory = null;
    }

    // 记住滚动位置，避免修改分类后跳回顶部。
    const scrollPosition = panelElement.scrollTop;
    renderHeading();
    renderFilters();
    listElement.replaceChildren();
    if (loadedProblems.length === 0) {
      listElement.className = "lc-empty";
      listElement.appendChild(createElement("div", "lc-empty-title", "还没有题目"));
      listElement.appendChild(
        createElement("div", "", "看视频时点工具栏上的“截图”，画面和笔迹就会存到这里。")
      );
    } else {
      listElement.className = "lc-grid";
      for (const problem of getVisibleProblems()) {
        listElement.appendChild(createProblemCard(problem));
      }
    }
    panelElement.scrollTop = scrollPosition;
  }

  // 返回符合当前筛选条件的题目。
  function getVisibleProblems() {
    return loadedProblems.filter(function isVisible(problem) {
      return selectedCategory === null || problem.category === selectedCategory;
    });
  }

  function renderHeading() {
    headingElement.textContent = "题目本";
    if (loadedProblems.length > 0) {
      headingElement.appendChild(
        createElement("span", "lc-count", loadedProblems.length + " 题")
      );
    }
  }

  // ---------- 分类 ----------

  // 分类不单独保存，而是从题目里统计出来。所以没有题目的分类会自动消失。
  function listCategories() {
    const categories = new Set();
    for (const problem of loadedProblems) {
      if (problem.category.length > 0) {
        categories.add(problem.category);
      }
    }
    return Array.from(categories).sort(function compareCategories(first, second) {
      return first.localeCompare(second, "zh-CN");
    });
  }

  function countProblemsInCategory(category) {
    return loadedProblems.filter(function isInCategory(problem) {
      return problem.category === category;
    }).length;
  }

  function renderFilters() {
    filterElement.replaceChildren();
    const categories = listCategories();
    // 还没有任何分类时，不需要筛选按钮。
    if (categories.length === 0) {
      return;
    }
    addFilterButton("全部", null, loadedProblems.length);
    for (const category of categories) {
      addFilterButton(category, category, countProblemsInCategory(category));
    }
    const uncategorizedCount = countProblemsInCategory("");
    if (uncategorizedCount > 0) {
      addFilterButton(getCategoryName(""), "", uncategorizedCount);
    }

    if (selectedCategory !== null && selectedCategory.length > 0) {
      addRenameCategoryButton(selectedCategory);
    }
  }

  function addFilterButton(name, category, problemCount) {
    const isSelected = selectedCategory === category;
    const filterButtonElement = createButton({
      title: "只看：" + name,
      action: function handleFilterClick() {
        selectedCategory = category;
        renderNotebook();
      },
      label: name + " " + problemCount
    });
    filterButtonElement.setAttribute("aria-pressed", String(isSelected));
    filterButtonElement.classList.toggle("is-selected", isSelected);
    filterElement.appendChild(filterButtonElement);
  }

  function addRenameCategoryButton(category) {
    const renameButtonElement = createButton({
      title: "给这个分类改名",
      action: function handleRenameClick() {
        renameButtonElement.remove();
        const formElement = createCategoryForm(
          category,
          function submitNewName(newName) {
            return renameCategory(category, newName);
          },
          renderNotebook
        );
        filterElement.appendChild(formElement);
        formElement.querySelector("input").focus();
      },
      icon: "edit",
      label: "改名"
    });
    filterElement.appendChild(renameButtonElement);
  }

  // 如果新名称已经存在，两个分类会合并。
  async function renameCategory(oldName, newName) {
    for (const problem of loadedProblems) {
      if (problem.category === oldName) {
        const changes = { category: newName };
        await lectureCanvasStorage.updateProblem(problem.id, changes);
        Object.assign(problem, changes);
      }
    }
    selectedCategory = newName;
    renderNotebook();
  }

  async function setProblemCategory(problem, category) {
    const changes = { category: category };
    await lectureCanvasStorage.updateProblem(problem.id, changes);
    Object.assign(problem, changes);
    renderNotebook();
  }

  // 输入分类名称的小表单。onSubmit 收到整理好的名称。
  function createCategoryForm(initialName, onSubmit, onCancel) {
    const formElement = createElement("form", "lc-form");
    const inputElement = createElement("input", "lc-field");
    inputElement.type = "text";
    inputElement.value = initialName;
    inputElement.maxLength = MAXIMUM_CATEGORY_LENGTH;
    inputElement.placeholder = "例如：导数";
    inputElement.setAttribute("aria-label", "分类名称");
    inputElement.autocomplete = "off";
    formElement.appendChild(inputElement);

    const confirmButtonElement = createButton({
      title: "保存分类名称",
      action: submitName,
      label: "确定"
    });
    confirmButtonElement.classList.add("is-primary");
    formElement.appendChild(confirmButtonElement);
    formElement.appendChild(
      createButton({ title: "不保存", action: onCancel, label: "取消" })
    );

    // 在输入框里按回车时，浏览器会发出 submit 事件。
    formElement.addEventListener("submit", function handleSubmit(event) {
      event.preventDefault();
      event.stopPropagation();
      submitName();
    });
    return formElement;

    async function submitName() {
      const name = inputElement.value.trim();
      if (name.length === 0) {
        showMessage("请输入分类名称");
        return;
      }
      try {
        await onSubmit(name);
      } catch (error) {
        showMessage("保存分类失败：" + error.message);
      }
    }
  }

  // 每道题下面的分类下拉菜单。
  function createCategoryChooser(problem) {
    const chooserElement = document.createElement("div");
    const selectElement = createElement("select", "lc-field");
    selectElement.setAttribute("aria-label", "这道题的分类");

    for (const category of [""].concat(listCategories())) {
      const optionElement = document.createElement("option");
      optionElement.value = category;
      optionElement.textContent = getCategoryName(category);
      optionElement.selected = category === problem.category;
      selectElement.appendChild(optionElement);
    }
    const newCategoryOptionElement = document.createElement("option");
    newCategoryOptionElement.textContent = "＋ 新建分类";
    selectElement.appendChild(newCategoryOptionElement);

    selectElement.addEventListener("change", async function handleCategoryChange(event) {
      event.stopPropagation();
      if (newCategoryOptionElement.selected === true) {
        const formElement = createCategoryForm(
          "",
          function submitNewCategory(name) {
            return setProblemCategory(problem, name);
          },
          renderNotebook
        );
        chooserElement.replaceChildren(formElement);
        formElement.querySelector("input").focus();
        return;
      }
      try {
        await setProblemCategory(problem, selectElement.value);
      } catch (error) {
        showMessage("保存分类失败：" + error.message);
        renderNotebook();
      }
    });
    chooserElement.appendChild(selectElement);
    return chooserElement;
  }

  // ---------- 题目卡片 ----------

  function createProblemCard(problem) {
    const cardElement = createElement("div", "lc-card");

    // 点截图可以放大，点右下角的时间可以回到视频。
    const pictureElement = createElement("div", "lc-picture");
    const imageElement = document.createElement("img");
    imageElement.src = problem.thumbnailDataUrl;
    imageElement.alt = "题目截图：" + problem.title;
    setImportantStyles(imageElement, { "pointer-events": "none" });
    const enlargement = createEnlargement(cardElement, imageElement, problem);
    const pictureButtonElement = createButton({
      title: "放大截图",
      action: enlargement.enlarge
    });
    pictureButtonElement.className = "lc-picture-button";
    pictureButtonElement.appendChild(imageElement);
    pictureElement.appendChild(pictureButtonElement);

    const linkElement = createElement("a", "lc-time");
    linkElement.href = problem.pageUrl;
    linkElement.target = "_blank";
    linkElement.rel = "noopener noreferrer";
    linkElement.title = "回到视频的这个时间";
    linkElement.appendChild(createIcon("play", 14));
    linkElement.appendChild(document.createTextNode(formatVideoTime(problem.videoTime)));
    pictureElement.appendChild(linkElement);
    cardElement.appendChild(pictureElement);

    const contentElement = createElement("div", "lc-card-content");
    const titleElement = createElement("div", "lc-title", problem.title);
    titleElement.title = problem.title;
    contentElement.appendChild(titleElement);
    contentElement.appendChild(createCategoryChooser(problem));

    const actionsElement = createElement("div", "lc-actions");
    actionsElement.appendChild(enlargement.buttonElement);
    actionsElement.appendChild(
      createButton({
        title: "复制这张截图，可以粘贴给 AI",
        action: function handleCopy() {
          lectureCanvasExport.copyImage(problem);
        },
        icon: "copy",
        label: "复制"
      })
    );
    actionsElement.appendChild(
      createButton({
        title: "把这张截图存到你自己的文件里",
        action: function handleSave() {
          lectureCanvasExport.saveImage(problem);
        },
        icon: "save",
        label: "存文件"
      })
    );
    actionsElement.appendChild(createDeleteButton(problem));
    contentElement.appendChild(actionsElement);
    cardElement.appendChild(contentElement);
    return cardElement;
  }

  // 返回放大用的函数和按钮。按钮可以在放大和缩小之间切换。
  function createEnlargement(cardElement, imageElement, problem) {
    let isEnlarged = false;

    async function enlarge() {
      if (isEnlarged === true) {
        return;
      }
      try {
        imageElement.src = await lectureCanvasStorage.loadImage(problem.id);
        isEnlarged = true;
        cardElement.classList.add("is-enlarged");
        // 放大后让图片接收长按，这样 iPad 上可以长按保存。
        setImportantStyles(imageElement, { "pointer-events": "auto" });
        setButtonContent(buttonElement, "shrink", "缩小");
      } catch (error) {
        showMessage("打开大图失败：" + error.message);
      }
    }

    function shrink() {
      isEnlarged = false;
      imageElement.src = problem.thumbnailDataUrl;
      cardElement.classList.remove("is-enlarged");
      setImportantStyles(imageElement, { "pointer-events": "none" });
      setButtonContent(buttonElement, "enlarge", "大图");
    }

    const buttonElement = createButton({
      title: "放大或缩小截图",
      action: function toggleEnlarged() {
        if (isEnlarged === true) {
          shrink();
        } else {
          enlarge();
        }
      },
      icon: "enlarge",
      label: "大图"
    });
    return { enlarge, buttonElement };
  }

  // 要点两次才会删除，避免误删。
  function createDeleteButton(problem) {
    let isWaitingForConfirmation = false;
    const deleteButtonElement = createButton({
      title: "删除这道题",
      action: async function handleDelete() {
        if (isWaitingForConfirmation === false) {
          isWaitingForConfirmation = true;
          setButtonContent(deleteButtonElement, undefined, "确认删除");
          deleteButtonElement.classList.add("is-danger");
          return;
        }
        try {
          await lectureCanvasStorage.deleteProblem(problem.id);
          loadedProblems = loadedProblems.filter(function isOtherProblem(otherProblem) {
            return otherProblem.id !== problem.id;
          });
          renderNotebook();
        } catch (error) {
          showMessage("删除失败：" + error.message);
        }
      },
      icon: "trash",
      label: "删除"
    });
    return deleteButtonElement;
  }

  return {
    toggleNotebook,
    openPrompts,
    openAsPage,
    closeNotebook,
    isOpen,
    containsElement,
    handleEscape
  };
})();

// 书写模式的幕布动画：进入时落下，退出时升起。
// 幕布只是装饰，不接收任何点击，所以动画还没结束也可以开始写字。

const lectureCanvasCurtain = (function createCurtain() {
  "use strict";

  const DROP_MILLISECONDS = 650;
  const RISE_MILLISECONDS = 380;
  const FOLDS_FADE_MILLISECONDS = 500;
  // 幕布比屏幕高一点，这样落下后轻轻回弹时，顶部不会露出空隙。
  const HIDDEN_POSITION = "translateY(-105%)";
  const SHOWN_POSITION = "translateY(0)";
  const { HIGHEST_Z_INDEX, setImportantStyles } = lectureCanvasShared;

  let isShown = false;

  // 幕布本身：停稳后只留下很淡的颜色，提醒现在是书写模式，又不影响看视频。
  const curtainElement = document.createElement("div");
  curtainElement.id = "lecture-canvas-curtain";
  setImportantStyles(curtainElement, {
    "position": "fixed",
    "left": "0",
    "right": "0",
    "top": "-5vh",
    "height": "105vh",
    "margin": "0",
    "background": "rgba(90, 130, 220, 0.08)",
    "border-bottom": "3px solid rgba(90, 130, 220, 0.55)",
    "box-sizing": "border-box",
    "z-index": HIGHEST_Z_INDEX,
    "pointer-events": "none"
  });

  // 布料的褶皱：只在落下和升起时明显，停稳后淡出。
  const foldsElement = document.createElement("div");
  setImportantStyles(foldsElement, {
    "position": "absolute",
    "left": "0",
    "right": "0",
    "top": "0",
    "bottom": "0",
    "background":
      "linear-gradient(to bottom, rgba(40, 60, 120, 0) 85%, rgba(40, 60, 120, 0.35) 100%), " +
      "repeating-linear-gradient(to right, rgba(255, 255, 255, 0.30) 0, " +
      "rgba(70, 100, 180, 0.30) 45px, rgba(255, 255, 255, 0.30) 90px)",
    "pointer-events": "none"
  });
  curtainElement.appendChild(foldsElement);

  // 位置和透明度会用动画改变，所以这里不能使用 !important，否则动画不起作用。
  curtainElement.style.transform = HIDDEN_POSITION;
  curtainElement.style.visibility = "hidden";
  foldsElement.style.opacity = "0";

  function wantsReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function stopAnimations(element) {
    for (const animation of element.getAnimations()) {
      animation.cancel();
    }
  }

  function show() {
    if (isShown === true) {
      return;
    }
    isShown = true;
    // 从当前位置开始，这样快速来回切换时不会突然跳动。
    const startPosition = window.getComputedStyle(curtainElement).transform;
    stopAnimations(curtainElement);
    stopAnimations(foldsElement);
    curtainElement.style.visibility = "visible";
    curtainElement.style.transform = SHOWN_POSITION;
    // 用户在系统里选择了“减少动态效果”时，直接显示。
    if (wantsReducedMotion() === true) {
      return;
    }

    curtainElement.animate(
      [
        { transform: startPosition, easing: "cubic-bezier(0.45, 0, 0.75, 1)" },
        { transform: SHOWN_POSITION, offset: 0.68, easing: "ease-out" },
        { transform: "translateY(-2.5%)", offset: 0.84, easing: "ease-in" },
        { transform: SHOWN_POSITION }
      ],
      { duration: DROP_MILLISECONDS }
    );
    foldsElement.animate(
      [
        { opacity: 1 },
        { opacity: 1, offset: DROP_MILLISECONDS / (DROP_MILLISECONDS + FOLDS_FADE_MILLISECONDS) },
        { opacity: 0 }
      ],
      { duration: DROP_MILLISECONDS + FOLDS_FADE_MILLISECONDS }
    );
  }

  function hide() {
    if (isShown === false) {
      return;
    }
    isShown = false;
    const startPosition = window.getComputedStyle(curtainElement).transform;
    stopAnimations(curtainElement);
    stopAnimations(foldsElement);
    curtainElement.style.transform = HIDDEN_POSITION;
    curtainElement.style.visibility = "hidden";
    if (wantsReducedMotion() === true) {
      return;
    }

    curtainElement.animate(
      [
        { transform: startPosition, visibility: "visible" },
        { transform: HIDDEN_POSITION, visibility: "visible" }
      ],
      { duration: RISE_MILLISECONDS, easing: "ease-in" }
    );
    foldsElement.animate([{ opacity: 1 }, { opacity: 1 }], { duration: RISE_MILLISECONDS });
  }

  return { element: curtainElement, show, hide };
})();

// 工具栏：按钮、粗细滑块、拖动、竖排，以及收起成小圆点。
// 这里只负责显示和操作，真正的画图在 canvas-core.js 里，外观在 styles.js 里。

const lectureCanvasToolbar = (function createToolbarModule() {
  "use strict";

  const PEN_COLORS = [
    { name: "红色", value: "#ff3b30" },
    { name: "黑色", value: "#000000" },
    { name: "蓝色", value: "#0a6cff" },
    { name: "黄色", value: "#ffd60a" }
  ];
  const SCREEN_MARGIN = 8;
  // 拖到离屏幕左右边缘这么近时变成竖排，离开得足够远时变回横排。
  // 两个距离不同，这样在边缘附近移动时不会来回跳变。
  const VERTICAL_DISTANCE = 16;
  const HORIZONTAL_DISTANCE = 120;
  // 按下后移动不超过这个距离，算作点击圆点，而不是拖动。
  const TAP_DISTANCE = 6;
  // 窗口比这个高度还矮时，竖排放不下，只用横排。
  const MINIMUM_VERTICAL_HEIGHT = 430;
  const {
    HIGHEST_Z_INDEX,
    setImportantStyles,
    createElement,
    createIcon,
    createButton,
    setButtonContent
  } = lectureCanvasShared;

  // actions 里是点击各个按钮时要执行的函数，见 canvas-core.js。
  function createToolbar(actions) {
    // 拖动过之后的位置：{ left, top }。null 表示还在默认的左下角。
    let position = null;
    // 收起时圆点的位置。展开后再收起，圆点会回到这里。
    let dotPosition = null;
    let isCollapsed = false;
    let isVertical = false;
    // 正在拖动时的信息：{ pointerId, offsetX, offsetY, startX, startY, hasMoved }
    let activeDrag = null;
    // 鼠标拖动工具栏或圆点后，浏览器还会产生一次点击，要忽略它。
    let shouldIgnoreClick = false;

    // 默认没有放在最底部，避免盖住网页内全屏时左下角的播放按钮。
    const toolbarElement = createElement("div", "lc-toolbar");
    toolbarElement.id = "lecture-canvas-toolbar";
    setImportantStyles(toolbarElement, {
      "position": "fixed",
      "left": SCREEN_MARGIN + "px",
      "bottom": "80px",
      "box-sizing": "border-box",
      "width": "max-content",
      "max-width": "calc(100vw - 16px)",
      "cursor": "default",
      "user-select": "none",
      "-webkit-user-select": "none",
      "touch-action": "manipulation",
      "z-index": HIGHEST_Z_INDEX,
      "pointer-events": "auto"
    });

    // 收起后只显示这个圆点。圆点里是当前的颜色，或者橡皮图标。
    const dotButtonElement = addButton({
      title: "点一下展开工具栏，按住可以拖动",
      action: handleDotClick,
      className: "lc-dot"
    });
    setImportantStyles(dotButtonElement, { "touch-action": "none" });

    const dragHandleElement = createElement("div", "lc-handle");
    dragHandleElement.title = "按住拖动工具栏，拖到屏幕最左或最右边会变成竖排";
    dragHandleElement.appendChild(createIcon("grip", 18));
    setImportantStyles(dragHandleElement, { "touch-action": "none" });
    toolbarElement.appendChild(dragHandleElement);

    const modeButtonElement = addButton({
      title: "开始或结束书写（Alt+W）",
      action: actions.toggleWritingMode,
      className: "lc-write"
    });

    const colorButtonElements = PEN_COLORS.map(function addColorButton(penColor) {
      const colorButtonElement = addButton({
        title: penColor.name,
        action: function handleColorClick() {
          actions.selectPen(penColor.value);
        },
        className: "lc-color"
      });
      const dotElement = createElement("span", "lc-color-dot");
      setImportantStyles(dotElement, {
        "background": penColor.value,
        "pointer-events": "none"
      });
      colorButtonElement.appendChild(dotElement);
      return colorButtonElement;
    });
    const eraserButtonElement = addButton({
      title: "橡皮擦",
      action: actions.selectEraser,
      icon: "eraser",
      label: "橡皮"
    });

    // 一个滑块同时用于笔和橡皮，调整的是当前选中的工具。
    const sizeLabelElement = createElement("label", "lc-size");
    const sizeTextElement = createElement("span", "lc-size-text");
    const sizeSliderElement = document.createElement("input");
    sizeSliderElement.type = "range";
    sizeSliderElement.step = "1";
    sizeSliderElement.addEventListener("input", function handleSizeInput(event) {
      event.stopPropagation();
      actions.previewSize(Number(sizeSliderElement.value), getSliderCenter());
    });
    sizeSliderElement.addEventListener("change", function handleSizeChange(event) {
      event.stopPropagation();
      // 松开滑块后不保留键盘焦点，避免影响网页的方向键和空格键。
      sizeSliderElement.blur();
      actions.finishSizeChange();
    });
    sizeLabelElement.appendChild(sizeTextElement);
    sizeLabelElement.appendChild(sizeSliderElement);
    toolbarElement.appendChild(sizeLabelElement);

    addDivider();
    addButton({ title: "撤销上一步（Ctrl+Z）", action: actions.undo, icon: "undo", label: "撤销" });
    addButton({
      title: "清空全部笔迹（可以撤销）",
      action: actions.clear,
      icon: "trash",
      label: "清空"
    });
    const hideButtonElement = addButton({
      title: "隐藏或显示笔迹",
      action: actions.toggleInkHidden
    });
    addDivider();
    addButton({
      title: "把视频画面和笔迹存进题目本",
      action: actions.takeScreenshot,
      icon: "camera",
      label: "截图"
    });
    addButton({
      title: "打开题目本",
      action: actions.openNotebook,
      icon: "notebook",
      label: "题目本"
    });
    addButton({
      title: "复制提示词，发给你自己的 AI",
      action: actions.openPrompts,
      icon: "prompt",
      label: "提示词"
    });
    addButton({
      title: "收起成小圆点",
      action: collapse,
      icon: "minimize",
      label: "收起"
    });

    updateClasses();
    return {
      element: toolbarElement,
      update,
      isDragHandle,
      startDrag,
      continueDrag,
      finishDrag,
      isClickAfterDrag,
      keepInsideScreen,
      getLayout,
      setLayout
    };

    function addButton(options) {
      const buttonElement = createButton(options);
      toolbarElement.appendChild(buttonElement);
      return buttonElement;
    }

    function addDivider() {
      toolbarElement.appendChild(createElement("div", "lc-divider"));
    }

    // ---------- 显示 ----------

    // state 的格式：
    // { isWritingMode, selectedColor, isEraserSelected, isInkHidden,
    //   size, minimumSize, maximumSize }
    function update(state) {
      modeButtonElement.classList.toggle("is-writing", state.isWritingMode);
      if (state.isWritingMode === true) {
        setButtonContent(modeButtonElement, "check", "完成");
      } else {
        setButtonContent(modeButtonElement, "pen", "书写");
      }

      for (let colorIndex = 0; colorIndex < PEN_COLORS.length; colorIndex += 1) {
        const isSelected =
          state.isEraserSelected === false &&
          PEN_COLORS[colorIndex].value === state.selectedColor;
        showSelected(colorButtonElements[colorIndex], isSelected);
      }
      showSelected(eraserButtonElement, state.isEraserSelected);
      updateDot(state);

      sizeSliderElement.min = String(state.minimumSize);
      sizeSliderElement.max = String(state.maximumSize);
      sizeSliderElement.value = String(state.size);
      if (state.isEraserSelected === true) {
        sizeTextElement.textContent = "橡皮大小 " + state.size;
      } else {
        sizeTextElement.textContent = "笔的粗细 " + state.size;
      }

      if (state.isInkHidden === true) {
        setButtonContent(hideButtonElement, "eye", "显示");
      } else {
        setButtonContent(hideButtonElement, "eyeOff", "隐藏");
      }
    }

    function showSelected(buttonElement, isSelected) {
      buttonElement.setAttribute("aria-pressed", String(isSelected));
      buttonElement.classList.toggle("is-selected", isSelected);
    }

    function updateDot(state) {
      dotButtonElement.classList.toggle("is-writing", state.isWritingMode);
      if (state.isEraserSelected === true) {
        setButtonContent(dotButtonElement, "eraser");
        return;
      }
      setButtonContent(dotButtonElement);
      const colorElement = createElement("span", "lc-color-dot");
      setImportantStyles(colorElement, {
        "background": state.selectedColor,
        "pointer-events": "none"
      });
      dotButtonElement.appendChild(colorElement);
    }

    // 滑块的水平中心，以及工具栏的上下边缘，用来放置大小预览。
    function getSliderCenter() {
      const sliderRectangle = sizeSliderElement.getBoundingClientRect();
      const toolbarRectangle = toolbarElement.getBoundingClientRect();
      return {
        x: sliderRectangle.left + sliderRectangle.width / 2,
        top: toolbarRectangle.top,
        bottom: toolbarRectangle.bottom
      };
    }

    // ---------- 收起成圆点 ----------

    function updateClasses() {
      toolbarElement.classList.toggle("is-collapsed", isCollapsed);
      toolbarElement.classList.toggle("is-vertical", isVertical);
    }

    function collapse() {
      const rectangle = toolbarElement.getBoundingClientRect();
      isCollapsed = true;
      updateClasses();
      if (dotPosition === null) {
        let dotLeft = rectangle.left;
        // 工具栏竖着靠在右边时，圆点也贴着右边。
        if (isVertical === true && rectangle.left > getScreenWidth() / 2) {
          dotLeft = rectangle.right - toolbarElement.offsetWidth;
        }
        moveTo(dotLeft, rectangle.top);
      } else {
        moveTo(dotPosition.left, dotPosition.top);
      }
      actions.saveLayout();
    }

    // 在圆点旁边展开。放不下时 moveTo 会把工具栏移回屏幕里。
    function expand() {
      const rectangle = toolbarElement.getBoundingClientRect();
      isCollapsed = false;
      updateClasses();
      dotPosition = { left: rectangle.left, top: rectangle.top };
      moveTo(rectangle.left, rectangle.top);
      actions.saveLayout();
    }

    // 鼠标、手指和 Pencil 点圆点时，在 finishDrag 里展开。
    // 这里处理用键盘按下圆点的情况。
    function handleDotClick() {
      if (shouldIgnoreClick === false && isCollapsed === true) {
        expand();
      }
    }

    // ---------- 拖动 ----------

    // 圆点本身也可以拖动。
    function isDragHandle(element) {
      return element === dragHandleElement || element === dotButtonElement;
    }

    function startDrag(event) {
      const rectangle = toolbarElement.getBoundingClientRect();
      activeDrag = {
        pointerId: event.pointerId,
        offsetX: event.clientX - rectangle.left,
        offsetY: event.clientY - rectangle.top,
        startX: event.clientX,
        startY: event.clientY,
        hasMoved: false
      };
    }

    // 返回这个事件是否属于正在进行的拖动。
    function continueDrag(event) {
      if (activeDrag === null || event.pointerId !== activeDrag.pointerId) {
        return false;
      }
      // 鼠标可能在浏览器窗口外面松开，回来时左键已经不是按下状态。
      const isLeftButtonDown = (event.buttons & 1) === 1;
      if (event.pointerType === "mouse" && isLeftButtonDown === false) {
        finishDrag(event);
        return true;
      }
      const distance = Math.hypot(
        event.clientX - activeDrag.startX,
        event.clientY - activeDrag.startY
      );
      if (distance > TAP_DISTANCE) {
        activeDrag.hasMoved = true;
      }
      if (activeDrag.hasMoved === true) {
        if (isCollapsed === false) {
          updateDirection(event.clientX);
        }
        moveTo(event.clientX - activeDrag.offsetX, event.clientY - activeDrag.offsetY);
      }
      return true;
    }

    // 根据拖到的位置，决定横排还是竖排。
    function updateDirection(pointerX) {
      const edgeDistance = Math.min(pointerX, getScreenWidth() - pointerX);
      let shouldBeVertical = isVertical;
      if (edgeDistance <= VERTICAL_DISTANCE && canBeVertical() === true) {
        shouldBeVertical = true;
      } else if (edgeDistance >= HORIZONTAL_DISTANCE) {
        shouldBeVertical = false;
      }
      if (shouldBeVertical === isVertical) {
        return;
      }
      isVertical = shouldBeVertical;
      updateClasses();
      // 排列变了以后，让把手仍然在手指下面。
      const toolbarRectangle = toolbarElement.getBoundingClientRect();
      const handleRectangle = dragHandleElement.getBoundingClientRect();
      activeDrag.offsetX =
        handleRectangle.left - toolbarRectangle.left + handleRectangle.width / 2;
      activeDrag.offsetY =
        handleRectangle.top - toolbarRectangle.top + handleRectangle.height / 2;
    }

    function finishDrag(event) {
      if (activeDrag === null || event.pointerId !== activeDrag.pointerId) {
        return false;
      }
      const hasMoved = activeDrag.hasMoved;
      activeDrag = null;
      if (hasMoved === true) {
        // 工具栏被移到了新位置，下次收起时圆点也留在新位置。
        dotPosition = null;
        if (isCollapsed === true) {
          // 圆点靠在左右边缘时，展开后用竖排，避免横着盖住视频。
          isVertical = isAtSideEdge() === true && canBeVertical() === true;
          updateClasses();
        }
        actions.saveLayout();
      } else if (isCollapsed === true && event.type === "pointerup") {
        expand();
      }
      shouldIgnoreClick = true;
      setTimeout(function acceptClicks() {
        shouldIgnoreClick = false;
      }, 0);
      return true;
    }

    function canBeVertical() {
      return window.innerHeight >= MINIMUM_VERTICAL_HEIGHT;
    }

    function isAtSideEdge() {
      const rectangle = toolbarElement.getBoundingClientRect();
      return (
        rectangle.left <= SCREEN_MARGIN + 1 ||
        rectangle.right >= getScreenWidth() - SCREEN_MARGIN - 1
      );
    }

    function isClickAfterDrag() {
      return shouldIgnoreClick;
    }

    // 屏幕宽度，不包括右边的滚动条。
    function getScreenWidth() {
      return document.documentElement.clientWidth;
    }

    // 移动工具栏，但不让它跑出屏幕。
    function moveTo(left, top) {
      const largestLeft = getScreenWidth() - toolbarElement.offsetWidth - SCREEN_MARGIN;
      const largestTop = window.innerHeight - toolbarElement.offsetHeight - SCREEN_MARGIN;
      position = {
        left: Math.max(Math.min(left, largestLeft), SCREEN_MARGIN),
        top: Math.max(Math.min(top, largestTop), SCREEN_MARGIN)
      };
      setImportantStyles(toolbarElement, {
        "left": position.left + "px",
        "top": position.top + "px",
        "bottom": "auto"
      });
    }

    // 窗口变小或旋转屏幕后，把工具栏移回看得见的地方。
    function keepInsideScreen() {
      if (isVertical === true && canBeVertical() === false) {
        isVertical = false;
        updateClasses();
      }
      if (position !== null) {
        moveTo(position.left, position.top);
      }
    }

    // ---------- 保存和恢复 ----------

    function getLayout() {
      return {
        position: position,
        dotPosition: dotPosition,
        isCollapsed: isCollapsed,
        isVertical: isVertical
      };
    }

    function setLayout(layout) {
      isCollapsed = layout.isCollapsed === true;
      isVertical = layout.isVertical === true;
      updateClasses();
      if (isValidPosition(layout.dotPosition) === true) {
        dotPosition = layout.dotPosition;
      }
      if (isValidPosition(layout.position) === true) {
        moveTo(layout.position.left, layout.position.top);
      }
    }

    function isValidPosition(savedPosition) {
      return (
        typeof savedPosition === "object" &&
        savedPosition !== null &&
        Number.isFinite(savedPosition.left) === true &&
        Number.isFinite(savedPosition.top) === true
      );
    }
  }

  return { PEN_COLORS, createToolbar };
})();

// lecture-canvas 画布核心。所有平台共用这一份代码。
// 不联网。每个视频的笔迹会自动保存在这台设备上，下次打开同一个视频时恢复。

(function startLectureCanvas() {
  "use strict";

  const CANVAS_ELEMENT_ID = "lecture-canvas-drawing-layer";
  const PEN_SIZE_LIMITS = { minimum: 1, maximum: 24, initial: 3 };
  const ERASER_SIZE_LIMITS = { minimum: 8, maximum: 120, initial: 28 };
  const PAGE_CHECK_MILLISECONDS = 500;
  // 停笔这么久以后保存笔迹，避免每写一笔都保存。
  const INK_SAVE_DELAY_MILLISECONDS = 800;
  // Pencil 可以点击的网页控件。最后几个是播放器底部的控制栏和进度条。
  const PAGE_CONTROL_SELECTOR = [
    "a[href]",
    "button",
    "input",
    "select",
    "textarea",
    "[contenteditable='true']",
    "[role='button']",
    "[role='link']",
    "[role='slider']",
    "[role='tab']",
    "[role^='menuitem']",
    ".ytp-chrome-bottom",
    ".ytp-popup",
    ".bpx-player-control-bottom",
    ".bpx-player-progress-wrap",
    ".video-toolbar-container"
  ].join(", ");
  const {
    HIGHEST_Z_INDEX,
    rootElement,
    setImportantStyles,
    getButtonAction,
    showMessage
  } = lectureCanvasShared;

  // 只在最外层网页运行，不在嵌入的 iframe 里运行。
  if (window.top !== window.self) {
    return;
  }

  // 防止同一个网页里启动两次。
  if (document.getElementById(CANVAS_ELEMENT_ID) !== null) {
    return;
  }

  // ---------- 状态 ----------

  // 每个视频的笔迹分开保存，换视频时自动切换，换回来还能看到。
  // 格式：{ finishedStrokes, strokesBeforeClear, isLoaded }
  // isLoaded 表示已经读取过以前保存的笔迹。没有读取成功时不保存，避免覆盖旧笔迹。
  // strokesBeforeClear 是清空之前的笔迹，用来撤销“清空”。
  const inkByVideo = new Map();
  let currentInk = createEmptyInk();
  let currentVideoKey = null;
  let currentVideo = null;
  // 等待保存的笔迹：{ videoKey, ink }。没有时是 null。
  let unsavedInk = null;
  let inkSaveTimer = null;
  // 视频画面在屏幕上的位置：{ left, top, width, height }
  let pictureArea = null;
  let isInterfaceVisible = false;

  // 每一笔的格式：{ isEraser, color, width, points: [{ x, y }, ...] }
  // 坐标和粗细都以视频画面的宽度为单位（画面左上角是 0, 0，右边是 1），
  // 所以视频移动或缩放时，笔迹会跟着一起变化。
  // 橡皮擦也是一笔，只是它会擦掉之前的内容，所以同样可以撤销。
  let activeStroke = null;
  let activePointerId = null;
  let activePointerType = null;

  // false：操作网页（默认）。true：书写模式，鼠标和手指也能写字。
  // Apple Pencil 在两种模式下都能写字。
  let isWritingMode = false;
  // 用过 Pencil 之后，选颜色不再自动进入书写模式，这样手指仍然可以操作网页。
  let hasUsedPen = false;

  let selectedColor = lectureCanvasToolbar.PEN_COLORS[0].value;
  let isEraserSelected = false;
  let penSize = PEN_SIZE_LIMITS.initial;
  let eraserSize = ERASER_SIZE_LIMITS.initial;
  let isInkHidden = false;
  let isSavingScreenshot = false;

  // 按下快捷键之后记住是哪个键，松开时也不传给网页。
  let pressedShortcutCode = null;

  // ---------- 创建网页元素 ----------

  // 不使用 innerHTML，因为 YouTube 的安全策略会阻止它。
  const canvasElement = document.createElement("canvas");
  canvasElement.id = CANVAS_ELEMENT_ID;
  setImportantStyles(canvasElement, {
    "position": "fixed",
    "left": "0",
    "top": "0",
    "margin": "0",
    "padding": "0",
    "border": "0",
    "background": "transparent",
    "z-index": HIGHEST_Z_INDEX,
    "cursor": "crosshair",
    // 书写模式下，手指在画布上移动时不滚动、不缩放网页。
    "touch-action": "none",
    // 操作网页时，画布不接收任何点击，手指和鼠标可以直接操作下面的网页。
    // 书写模式下会改成 "auto"，见 setWritingMode。
    "pointer-events": "none"
  });
  const drawingContext = canvasElement.getContext("2d");

  // 显示笔或橡皮实际大小的圆圈。
  const sizeIndicatorElement = document.createElement("div");
  setImportantStyles(sizeIndicatorElement, {
    "position": "fixed",
    "display": "none",
    "box-sizing": "border-box",
    "border": "1px solid #000000",
    "border-radius": "50%",
    // 外面再加一圈白色，这样在深色和浅色画面上都看得见。
    "box-shadow": "0 0 0 1px #ffffff",
    "z-index": HIGHEST_Z_INDEX,
    "pointer-events": "none"
  });

  const toolbar = lectureCanvasToolbar.createToolbar({
    toggleWritingMode,
    selectPen,
    selectEraser,
    previewSize,
    finishSizeChange,
    undo: undoLastStep,
    clear: clearAllStrokes,
    toggleInkHidden,
    takeScreenshot: saveScreenshot,
    openNotebook: lectureCanvasNotebook.toggleNotebook,
    openPrompts: lectureCanvasNotebook.openPrompts,
    saveLayout: saveToolbarSettings
  });

  // 幕布在画布下面，所以不会盖住笔迹。
  rootElement.appendChild(lectureCanvasCurtain.element);
  rootElement.appendChild(canvasElement);
  rootElement.appendChild(sizeIndicatorElement);
  rootElement.appendChild(toolbar.element);
  document.documentElement.appendChild(rootElement);

  // ---------- 工具 ----------

  function getSizeLimits() {
    if (isEraserSelected === true) {
      return ERASER_SIZE_LIMITS;
    }
    return PEN_SIZE_LIMITS;
  }

  function getSelectedSize() {
    if (isEraserSelected === true) {
      return eraserSize;
    }
    return penSize;
  }

  function updateToolbar() {
    const sizeLimits = getSizeLimits();
    toolbar.update({
      isWritingMode: isWritingMode,
      selectedColor: selectedColor,
      isEraserSelected: isEraserSelected,
      isInkHidden: isInkHidden,
      size: getSelectedSize(),
      minimumSize: sizeLimits.minimum,
      maximumSize: sizeLimits.maximum
    });
  }

  function setWritingMode(shouldWrite) {
    // 切换时如果有一笔还没写完，先结束它。
    finishActiveStroke();
    hideSizeIndicator();
    isWritingMode = shouldWrite;
    if (isWritingMode === true) {
      setImportantStyles(canvasElement, { "pointer-events": "auto" });
      lectureCanvasCurtain.show();
    } else {
      setImportantStyles(canvasElement, { "pointer-events": "none" });
      lectureCanvasCurtain.hide();
    }
    updateToolbar();
  }

  function toggleWritingMode() {
    setWritingMode(isWritingMode === false);
  }

  function selectPen(color) {
    selectedColor = color;
    isEraserSelected = false;
    startWritingAfterSelection();
  }

  function selectEraser() {
    isEraserSelected = true;
    startWritingAfterSelection();
  }

  // 选了颜色或橡皮，就直接可以开始写。
  function startWritingAfterSelection() {
    if (isWritingMode === false && hasUsedPen === false) {
      setWritingMode(true);
    } else {
      updateToolbar();
    }
  }

  // 拖动滑块时，在工具栏旁边显示实际大小。
  function previewSize(size, sliderPosition) {
    if (isEraserSelected === true) {
      eraserSize = size;
    } else {
      penSize = size;
    }
    updateToolbar();
    let indicatorY = sliderPosition.top - size / 2 - 12;
    // 工具栏在屏幕顶部时，上方放不下，改为显示在下方。
    if (indicatorY - size / 2 < 0) {
      indicatorY = sliderPosition.bottom + size / 2 + 12;
    }
    showSizeIndicator(sliderPosition.x, indicatorY);
  }

  function finishSizeChange() {
    hideSizeIndicator();
    saveToolbarSettings();
  }

  function showSizeIndicator(x, y) {
    const size = Math.max(getSelectedSize(), 4);
    setImportantStyles(sizeIndicatorElement, {
      "display": "block",
      "left": x - size / 2 + "px",
      "top": y - size / 2 + "px",
      "width": size + "px",
      "height": size + "px"
    });
  }

  function hideSizeIndicator() {
    setImportantStyles(sizeIndicatorElement, { "display": "none" });
  }

  function setInkHidden(shouldHide) {
    isInkHidden = shouldHide;
    // 用透明度隐藏，这样书写模式下画布仍然能接收输入。
    if (isInkHidden === true) {
      setImportantStyles(canvasElement, { "opacity": "0" });
    } else {
      setImportantStyles(canvasElement, { "opacity": "1" });
    }
    updateToolbar();
  }

  function toggleInkHidden() {
    setInkHidden(isInkHidden === false);
  }

  function undoLastStep() {
    finishActiveStroke();
    if (currentInk.finishedStrokes.length > 0) {
      currentInk.finishedStrokes.pop();
    } else if (currentInk.strokesBeforeClear.length > 0) {
      // 上一步是“清空”，恢复清空之前的笔迹。
      currentInk.finishedStrokes = currentInk.strokesBeforeClear;
      currentInk.strokesBeforeClear = [];
    }
    markInkChanged();
    redrawAllStrokes();
    setInkHidden(false);
  }

  function clearAllStrokes() {
    finishActiveStroke();
    if (currentInk.finishedStrokes.length > 0) {
      currentInk.strokesBeforeClear = currentInk.finishedStrokes;
      currentInk.finishedStrokes = [];
      markInkChanged();
    }
    redrawAllStrokes();
  }

  async function saveScreenshot() {
    // 上一张还没存完时，不重复截图。
    if (isSavingScreenshot === true) {
      return;
    }
    isSavingScreenshot = true;
    finishActiveStroke();
    followVideo();
    try {
      // 笔迹隐藏时，截图里也不包含笔迹。
      let inkCanvasElement = null;
      if (isInkHidden === false) {
        inkCanvasElement = canvasElement;
      }
      const screenshot = lectureCanvasScreenshot.captureProblem(currentVideo, inkCanvasElement);
      await lectureCanvasStorage.saveProblem(screenshot.problem, screenshot.imageDataUrl);
      const problemCount = await lectureCanvasStorage.countProblems();
      showMessage("已存进题目本（共 " + problemCount + " 题）");
    } catch (error) {
      showMessage("截图失败：" + error.message);
    } finally {
      isSavingScreenshot = false;
    }
  }

  // ---------- 保存工具栏设置 ----------

  async function saveToolbarSettings() {
    try {
      await lectureCanvasStorage.saveToolbarSettings({
        layout: toolbar.getLayout(),
        penSize: penSize,
        eraserSize: eraserSize
      });
    } catch (error) {
      showMessage("保存工具栏设置失败，请刷新网页再试：" + error.message);
    }
  }

  async function loadToolbarSettings() {
    try {
      const settings = await lectureCanvasStorage.loadToolbarSettings();
      if (settings === null) {
        return;
      }
      penSize = limitSize(settings.penSize, PEN_SIZE_LIMITS);
      eraserSize = limitSize(settings.eraserSize, ERASER_SIZE_LIMITS);
      updateToolbar();
      toolbar.setLayout(settings.layout);
    } catch (error) {
      // 读不到设置时使用默认值，不影响写字。
      console.warn("lecture-canvas 读取设置失败", error);
    }
  }

  function limitSize(size, sizeLimits) {
    if (Number.isFinite(size) === false) {
      return sizeLimits.initial;
    }
    return Math.max(sizeLimits.minimum, Math.min(sizeLimits.maximum, size));
  }

  // ---------- 跟随视频 ----------

  function createEmptyInk() {
    return { finishedStrokes: [], strokesBeforeClear: [], isLoaded: false };
  }

  // ---------- 保存笔迹 ----------

  function markInkChanged() {
    if (currentVideoKey === null) {
      return;
    }
    unsavedInk = { videoKey: currentVideoKey, ink: currentInk };
    if (inkSaveTimer !== null) {
      clearTimeout(inkSaveTimer);
    }
    inkSaveTimer = setTimeout(saveInkNow, INK_SAVE_DELAY_MILLISECONDS);
  }

  async function saveInkNow() {
    if (inkSaveTimer !== null) {
      clearTimeout(inkSaveTimer);
      inkSaveTimer = null;
    }
    // 还没读完旧笔迹时先不保存，loadSavedInk 读完后会再安排一次。
    if (unsavedInk === null || unsavedInk.ink.isLoaded === false) {
      return;
    }
    const { videoKey, ink } = unsavedInk;
    unsavedInk = null;
    try {
      await lectureCanvasStorage.saveInk(videoKey, ink.finishedStrokes);
    } catch (error) {
      showMessage("保存笔迹失败，请先截图，再刷新网页：" + error.message);
    }
  }

  async function loadSavedInk(videoKey, ink) {
    try {
      const savedStrokes = await lectureCanvasStorage.loadInk(videoKey);
      // 读取期间可能已经写了几笔，放在旧笔迹后面。
      ink.finishedStrokes = savedStrokes.concat(ink.finishedStrokes);
      ink.isLoaded = true;
    } catch (error) {
      console.warn("lecture-canvas 读取笔迹失败", error);
      return;
    }
    if (ink === currentInk) {
      redrawAllStrokes();
    }
    if (unsavedInk !== null && unsavedInk.ink === ink) {
      saveInkNow();
    }
  }

  // 定时检查现在是不是视频页、是哪个视频。
  // bilibili 和 YouTube 换视频时不会重新加载网页，所以要自己检查。
  function checkPage() {
    let videoKey = null;
    if (lectureCanvasVideo.isVideoPage() === true) {
      videoKey = lectureCanvasVideo.getVideoKey();
    }
    if (videoKey !== currentVideoKey) {
      switchInk(videoKey);
    }

    if (videoKey === null) {
      currentVideo = null;
    } else {
      currentVideo = lectureCanvasVideo.findMainVideo(currentVideo);
    }
    const shouldBeVisible = currentVideo !== null;
    if (shouldBeVisible !== isInterfaceVisible) {
      setInterfaceVisible(shouldBeVisible);
    }
    // 网站重建网页时可能移除我们的元素，这里放回去。
    placeInterface();
    followVideo();
  }

  function switchInk(videoKey) {
    finishActiveStroke();
    saveInkNow();
    currentVideoKey = videoKey;
    if (videoKey === null) {
      currentInk = createEmptyInk();
    } else {
      if (inkByVideo.has(videoKey) === false) {
        const newInk = createEmptyInk();
        inkByVideo.set(videoKey, newInk);
        loadSavedInk(videoKey, newInk);
      }
      currentInk = inkByVideo.get(videoKey);
    }
    redrawAllStrokes();
  }

  function setInterfaceVisible(shouldBeVisible) {
    isInterfaceVisible = shouldBeVisible;
    if (shouldBeVisible === true) {
      // contents 表示容器本身不影响布局，只显示里面的元素。
      setImportantStyles(rootElement, { "display": "contents" });
      toolbar.keepInsideScreen();
    } else {
      setWritingMode(false);
      lectureCanvasNotebook.closeNotebook();
      setImportantStyles(rootElement, { "display": "none" });
    }
  }

  // 播放器全屏时，浏览器只显示全屏的那个元素，所以要把界面移到它里面。
  function placeInterface() {
    let fullscreenElement = document.fullscreenElement;
    if (fullscreenElement === undefined || fullscreenElement === null) {
      // 旧版 Safari 使用带 webkit 的名称。
      fullscreenElement = document.webkitFullscreenElement;
    }
    let parentElement = document.documentElement;
    if (
      fullscreenElement !== undefined &&
      fullscreenElement !== null &&
      // video 元素里面不能显示其他元素，这种全屏没有办法支持。
      fullscreenElement.tagName !== "VIDEO"
    ) {
      parentElement = fullscreenElement;
    }
    if (rootElement.parentElement !== parentElement) {
      parentElement.appendChild(rootElement);
    }
  }

  // 视频的位置或大小变化时，重画笔迹。
  function followVideo() {
    if (currentVideo === null) {
      return;
    }
    const newArea = lectureCanvasVideo.getPictureArea(currentVideo);
    if (newArea === null) {
      return;
    }
    if (pictureArea === null || areAreasDifferent(pictureArea, newArea) === true) {
      pictureArea = newArea;
      redrawAllStrokes();
    }
  }

  function areAreasDifferent(firstArea, secondArea) {
    const SMALLEST_CHANGE = 0.1;
    return (
      Math.abs(firstArea.left - secondArea.left) > SMALLEST_CHANGE ||
      Math.abs(firstArea.top - secondArea.top) > SMALLEST_CHANGE ||
      Math.abs(firstArea.width - secondArea.width) > SMALLEST_CHANGE
    );
  }

  function runEveryFrame() {
    // 没有笔迹时不需要每一帧都计算位置，这样更省电。
    if (activeStroke !== null || currentInk.finishedStrokes.length > 0) {
      followVideo();
    }
    window.requestAnimationFrame(runEveryFrame);
  }

  // ---------- 画图 ----------

  function resizeCanvas() {
    const pixelRatio = window.devicePixelRatio;
    canvasElement.width = Math.round(window.innerWidth * pixelRatio);
    canvasElement.height = Math.round(window.innerHeight * pixelRatio);
    setImportantStyles(canvasElement, {
      "width": window.innerWidth + "px",
      "height": window.innerHeight + "px"
    });
    // 修改画布大小会清空内容，所以要重画所有笔迹。
    drawingContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    redrawAllStrokes();
    toolbar.keepInsideScreen();
  }

  function redrawAllStrokes() {
    drawingContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (pictureArea === null) {
      return;
    }
    for (const stroke of currentInk.finishedStrokes) {
      drawWholeStroke(stroke);
    }
    if (activeStroke !== null) {
      drawWholeStroke(activeStroke);
    }
  }

  // 把以视频为单位的坐标换算成屏幕坐标。
  function toScreenPoint(videoPoint) {
    return {
      x: pictureArea.left + videoPoint.x * pictureArea.width,
      y: pictureArea.top + videoPoint.y * pictureArea.width
    };
  }

  function applyStrokeStyle(stroke) {
    if (stroke.isEraser === true) {
      // 擦掉画布上已有的内容，露出下面的网页。
      drawingContext.globalCompositeOperation = "destination-out";
    } else {
      drawingContext.globalCompositeOperation = "source-over";
    }
    drawingContext.strokeStyle = stroke.color;
    drawingContext.fillStyle = stroke.color;
    drawingContext.lineWidth = stroke.width * pictureArea.width;
    drawingContext.lineCap = "round";
    drawingContext.lineJoin = "round";
  }

  function getMiddlePoint(firstPoint, secondPoint) {
    return {
      x: (firstPoint.x + secondPoint.x) / 2,
      y: (firstPoint.y + secondPoint.y) / 2
    };
  }

  // 第一个点画成圆点，这样轻点一下也能看到（例如小数点）。
  function drawStrokeStart(stroke) {
    const firstPoint = toScreenPoint(stroke.points[0]);
    drawingContext.beginPath();
    drawingContext.arc(firstPoint.x, firstPoint.y, drawingContext.lineWidth / 2, 0, Math.PI * 2);
    drawingContext.fill();
  }

  // 一次画完整笔，用于重画。每段从一个中点画到下一个中点，这样线条比较平滑。
  function drawWholeStroke(stroke) {
    const points = stroke.points;
    if (points.length === 0) {
      return;
    }
    applyStrokeStyle(stroke);
    drawStrokeStart(stroke);
    if (points.length === 1) {
      return;
    }

    let previousPoint = toScreenPoint(points[0]);
    drawingContext.beginPath();
    drawingContext.moveTo(previousPoint.x, previousPoint.y);
    for (let pointIndex = 1; pointIndex < points.length; pointIndex += 1) {
      const currentPoint = toScreenPoint(points[pointIndex]);
      const middlePoint = getMiddlePoint(previousPoint, currentPoint);
      drawingContext.quadraticCurveTo(
        previousPoint.x,
        previousPoint.y,
        middlePoint.x,
        middlePoint.y
      );
      previousPoint = currentPoint;
    }
    drawingContext.lineTo(previousPoint.x, previousPoint.y);
    drawingContext.stroke();
  }

  // 写字过程中只画新增的一小段，这样反应更快。
  function drawNewestPart(stroke) {
    const points = stroke.points;
    applyStrokeStyle(stroke);
    if (points.length === 1) {
      drawStrokeStart(stroke);
      return;
    }
    const currentPoint = toScreenPoint(points[points.length - 1]);
    const previousPoint = toScreenPoint(points[points.length - 2]);
    const endPoint = getMiddlePoint(previousPoint, currentPoint);
    let startPoint = previousPoint;
    if (points.length > 2) {
      startPoint = getMiddlePoint(toScreenPoint(points[points.length - 3]), previousPoint);
    }
    drawingContext.beginPath();
    drawingContext.moveTo(startPoint.x, startPoint.y);
    drawingContext.quadraticCurveTo(previousPoint.x, previousPoint.y, endPoint.x, endPoint.y);
    drawingContext.stroke();
  }

  // 笔画结束时，补上最后一个中点到最后一个点之间的线。
  function drawStrokeEnd(stroke) {
    const points = stroke.points;
    if (points.length < 2) {
      return;
    }
    const lastPoint = toScreenPoint(points[points.length - 1]);
    const startPoint = getMiddlePoint(toScreenPoint(points[points.length - 2]), lastPoint);
    applyStrokeStyle(stroke);
    drawingContext.beginPath();
    drawingContext.moveTo(startPoint.x, startPoint.y);
    drawingContext.lineTo(lastPoint.x, lastPoint.y);
    drawingContext.stroke();
  }

  // ---------- 一笔的开始、继续、结束 ----------

  function startStroke(event) {
    // 如果上一笔没有正常结束，先结束它。
    finishActiveStroke();
    followVideo();
    if (pictureArea === null) {
      return;
    }
    activePointerId = event.pointerId;
    activePointerType = event.pointerType;
    activeStroke = {
      isEraser: isEraserSelected,
      color: selectedColor,
      width: getSelectedSize() / pictureArea.width,
      points: []
    };
    // 笔迹隐藏时开始写字，自动重新显示，避免写了却看不见。
    if (isInkHidden === true) {
      setInkHidden(false);
    }
    addPointToActiveStroke(event);
    showSizeIndicator(event.clientX, event.clientY);
  }

  function addPointToActiveStroke(event) {
    const newPoint = {
      x: (event.clientX - pictureArea.left) / pictureArea.width,
      y: (event.clientY - pictureArea.top) / pictureArea.width
    };
    const points = activeStroke.points;
    if (points.length > 0) {
      const lastPoint = points[points.length - 1];
      if (lastPoint.x === newPoint.x && lastPoint.y === newPoint.y) {
        return;
      }
    }
    points.push(newPoint);
    drawNewestPart(activeStroke);
  }

  function continueStroke(event) {
    // 浏览器可能把多个位置合并成一个事件，取出全部位置可以让线条更准确。
    let positionEvents = [];
    if (typeof event.getCoalescedEvents === "function") {
      positionEvents = event.getCoalescedEvents();
    }
    if (positionEvents.length === 0) {
      positionEvents = [event];
    }
    for (const positionEvent of positionEvents) {
      addPointToActiveStroke(positionEvent);
    }
    showSizeIndicator(event.clientX, event.clientY);
  }

  function finishActiveStroke() {
    if (activeStroke === null) {
      return;
    }
    drawStrokeEnd(activeStroke);
    currentInk.finishedStrokes.push(activeStroke);
    markInkChanged();
    clearActiveStroke();
  }

  // 丢掉正在写的一笔，不保存。
  function discardActiveStroke() {
    clearActiveStroke();
    redrawAllStrokes();
  }

  function clearActiveStroke() {
    // 鼠标还停在画布上，圆圈继续显示；手指和 Pencil 已经离开，不再显示。
    if (activePointerType !== "mouse") {
      hideSizeIndicator();
    }
    activeStroke = null;
    activePointerId = null;
    activePointerType = null;
  }

  // ---------- 输入事件 ----------

  // 阻止网页收到这个事件，也阻止浏览器的默认动作（滚动、点击等）。
  function blockEvent(event) {
    if (event.cancelable === true) {
      event.preventDefault();
    }
    event.stopImmediatePropagation();
  }

  function isToolbarEvent(event) {
    return event.target instanceof Node && toolbar.element.contains(event.target);
  }

  function isNotebookEvent(event) {
    return event.target instanceof Node && lectureCanvasNotebook.containsElement(event.target);
  }

  // 工具栏和题目本上的操作既不画线，也不传给网页。
  function isOwnInterfaceEvent(event) {
    return isToolbarEvent(event) === true || isNotebookEvent(event) === true;
  }

  // 只有书写模式下，画布才会成为鼠标和手指事件的目标。
  function isCanvasEvent(event) {
    return event.target === canvasElement;
  }

  function handlePointerDown(event) {
    if (event.pointerType === "pen") {
      hasUsedPen = true;
    }
    // 正在写的时候，其他手指或手掌碰到屏幕都忽略。
    if (activeStroke !== null && event.pointerId !== activePointerId) {
      if (event.pointerType !== "pen") {
        blockEvent(event);
        return;
      }
      // 手掌比 Pencil 先碰到屏幕时会留下一笔，Pencil 落下后丢掉它。
      if (activePointerType === "touch") {
        discardActiveStroke();
      }
    }

    if (toolbar.isDragHandle(event.target) === true) {
      blockEvent(event);
      toolbar.startDrag(event);
      return;
    }
    if (isOwnInterfaceEvent(event) === true) {
      // 不画线，也不让网页收到；保留默认动作，这样按钮仍能产生点击。
      event.stopImmediatePropagation();
      return;
    }
    // 不是视频页时，界面是隐藏的，不处理任何输入。
    if (isInterfaceVisible === false) {
      return;
    }

    if (event.pointerType === "pen") {
      // 没有点“书写”时，Pencil 点到按钮或进度条，就交给网页处理。
      if (isPageControl(event.target) === true) {
        return;
      }
      blockEvent(event);
      startStroke(event);
      return;
    }

    if (isCanvasEvent(event) === false) {
      return;
    }
    if (event.pointerType === "mouse" && event.button !== 0) {
      // 只有鼠标左键写字，中键和右键不画线。
      event.stopImmediatePropagation();
      return;
    }
    blockEvent(event);
    startStroke(event);
  }

  function handlePointerMove(event) {
    if (toolbar.continueDrag(event) === true) {
      blockEvent(event);
      return;
    }
    if (activeStroke !== null && event.pointerId === activePointerId) {
      blockEvent(event);
      // 鼠标可能在浏览器窗口外面松开，回来时左键已经不是按下状态。
      const isLeftButtonDown = (event.buttons & 1) === 1;
      if (activePointerType === "mouse" && isLeftButtonDown === false) {
        finishActiveStroke();
        return;
      }
      continueStroke(event);
      return;
    }
    if (isCanvasEvent(event) === true) {
      blockEvent(event);
      // 还没按下时也显示圆圈，方便看清会写多粗、擦多大。
      if (event.pointerType !== "touch") {
        showSizeIndicator(event.clientX, event.clientY);
      }
      return;
    }
    // 正在拖动滑块时，圆圈由滑块控制。
    if (event.buttons === 0) {
      hideSizeIndicator();
    }
    if (isPenOnPage(event) === true && isOwnInterfaceEvent(event) === false) {
      blockEvent(event);
    }
  }

  function handlePointerEnd(event) {
    if (toolbar.finishDrag(event) === true) {
      blockEvent(event);
      return;
    }
    if (activeStroke !== null && event.pointerId === activePointerId) {
      blockEvent(event);
      finishActiveStroke();
      return;
    }
    if (isOwnInterfaceEvent(event) === true) {
      event.stopImmediatePropagation();
      return;
    }
    if (isPenOnPage(event) === true || isCanvasEvent(event) === true) {
      blockEvent(event);
    }
  }

  // 是否应该把这个 Pencil 事件当成写字，而不是操作网页。
  function isPenOnPage(event) {
    return (
      event.pointerType === "pen" &&
      isInterfaceVisible === true &&
      isPageControl(event.target) === false
    );
  }

  // 判断是不是网页上可以点击的控件。书写模式下画布盖住了网页，所以总是写字。
  function isPageControl(target) {
    if (isWritingMode === true || target instanceof Element === false) {
      return false;
    }
    const controlElement = target.closest(PAGE_CONTROL_SELECTOR);
    if (controlElement === null || isTransparent(controlElement) === true) {
      return false;
    }
    // 有些网站把整个播放器放在链接或按钮里。这么大的控件不算，否则在视频上写不了字。
    if (pictureArea === null) {
      return true;
    }
    const rectangle = controlElement.getBoundingClientRect();
    const controlSize = rectangle.width * rectangle.height;
    const pictureSize = pictureArea.width * pictureArea.height;
    return controlSize < pictureSize / 2;
  }

  // 播放器的控制栏自动隐藏后仍然在原处，只是变成透明。这时应该能在上面写字。
  function isTransparent(element) {
    let currentElement = element;
    while (currentElement !== null) {
      const style = window.getComputedStyle(currentElement);
      if (style.opacity === "0" || style.visibility === "hidden") {
        return true;
      }
      currentElement = currentElement.parentElement;
    }
    return false;
  }

  // 浏览器在 pointer 事件之后还会产生 mouse 事件，不能让网页收到，
  // 否则可能暂停视频或进入全屏。
  function handleMouseEvent(event) {
    if (isOwnInterfaceEvent(event) === true) {
      const isButton = event.target instanceof HTMLButtonElement;
      if (isToolbarEvent(event) === true && isButton === true) {
        // 阻止默认动作，避免按钮抢走键盘焦点，影响网页的空格键等快捷键。
        blockEvent(event);
      } else {
        // 保留默认动作，这样可以拖动滑块和滚动条、选择文字。
        event.stopImmediatePropagation();
      }
      return;
    }
    if (isCanvasEvent(event) === false) {
      return;
    }
    if (event.button === 0) {
      blockEvent(event);
    } else {
      event.stopImmediatePropagation();
    }
  }

  // 在题目本里滚动时，不让播放器收到滚轮，否则全屏时会改变音量。
  function handleWheel(event) {
    if (isOwnInterfaceEvent(event) === true) {
      event.stopImmediatePropagation();
    }
  }

  // Safari 用 touchType === "stylus" 表示 Apple Pencil。
  function hasStylusTouch(event) {
    for (const touch of event.changedTouches) {
      if (touch.touchType === "stylus") {
        return true;
      }
    }
    return false;
  }

  // 只处理 pointer 事件不够：Safari 仍会用 Pencil 滚动网页，
  // 所以还要取消 Pencil 产生的 touch 事件。操作网页时不影响手指。
  function handleTouchStart(event) {
    if (activeStroke !== null) {
      blockEvent(event);
      return;
    }
    handleOtherTouchEvent(event);
  }

  function handleOtherTouchEvent(event) {
    if (toolbar.isDragHandle(event.target) === true) {
      blockEvent(event);
      return;
    }
    if (isOwnInterfaceEvent(event) === true) {
      event.stopImmediatePropagation();
      return;
    }
    const isStylusOnPage =
      isInterfaceVisible === true &&
      hasStylusTouch(event) === true &&
      isPageControl(event.target) === false;
    if (isStylusOnPage === true || isCanvasEvent(event) === true) {
      blockEvent(event);
    }
  }

  function handleClick(event) {
    if (toolbar.isClickAfterDrag() === true) {
      blockEvent(event);
      return;
    }
    if (isOwnInterfaceEvent(event) === true) {
      // 保留默认动作，这样题目本里的链接可以打开。
      event.stopImmediatePropagation();
      const buttonAction = getButtonAction(event.target);
      if (buttonAction !== undefined) {
        buttonAction();
      }
      return;
    }
    // 有些浏览器在写完一笔后还会产生一次点击，这里阻止它。
    // 从画布拖到工具栏上松开（或反过来）时，点击的目标是我们的容器或它的上一级，也要阻止。
    const isDragBetweenCanvasAndToolbar =
      isWritingMode === true &&
      (event.target === rootElement || event.target === rootElement.parentElement);
    if (
      isPenOnPage(event) === true ||
      isCanvasEvent(event) === true ||
      isDragBetweenCanvasAndToolbar === true
    ) {
      blockEvent(event);
    }
  }

  // ---------- 快捷键 ----------

  function handleKeyDown(event) {
    if (isInterfaceVisible === false) {
      return;
    }
    const shortcutAction = findShortcutAction(event);
    if (shortcutAction !== null) {
      blockEvent(event);
      pressedShortcutCode = event.code;
      shortcutAction();
      return;
    }
    stopNotebookKeyEvent(event);
  }

  // 返回这个按键对应的函数。不是我们的快捷键时返回 null。
  function findShortcutAction(event) {
    // 用输入法打字时，按键属于输入法。
    if (event.isComposing === true) {
      return null;
    }

    // Alt+W：开始或结束书写。bilibili 单独按 W 是投币，所以必须同时按住 Alt。
    if (
      event.code === "KeyW" &&
      event.altKey === true &&
      event.ctrlKey === false &&
      event.shiftKey === false &&
      event.metaKey === false
    ) {
      // 一直按住时浏览器会重复发送事件，只在第一次切换。
      if (event.repeat === true) {
        return doNothing;
      }
      return toggleWritingMode;
    }

    // Esc：先关闭题目本，再结束书写。
    if (event.code === "Escape") {
      if (lectureCanvasNotebook.isOpen() === true) {
        return lectureCanvasNotebook.handleEscape;
      }
      if (isWritingMode === true) {
        return toggleWritingMode;
      }
      return null;
    }

    // Ctrl+Z（苹果电脑是 Command+Z）：撤销。在输入框里打字时不处理。
    const isUndoKey =
      event.code === "KeyZ" &&
      (event.ctrlKey === true || event.metaKey === true) &&
      event.altKey === false &&
      event.shiftKey === false;
    if (
      isUndoKey === true &&
      isWritingMode === true &&
      lectureCanvasNotebook.isOpen() === false &&
      isTextInput(event.target) === false
    ) {
      return undoLastStep;
    }
    return null;
  }

  function doNothing() {}

  function isTextInput(element) {
    return (
      element instanceof HTMLElement &&
      (element.tagName === "TEXTAREA" ||
        element.isContentEditable === true ||
        (element.tagName === "INPUT" && element.type !== "range"))
    );
  }

  function handleKeyUp(event) {
    if (pressedShortcutCode !== null && event.code === pressedShortcutCode) {
      pressedShortcutCode = null;
      blockEvent(event);
      return;
    }
    stopNotebookKeyEvent(event);
  }

  // 题目本打开时，不让网页收到按键，否则打字可能触发网页的快捷键，
  // 例如 bilibili 的 W 是投币。保留默认动作，这样仍然可以输入文字。
  function stopNotebookKeyEvent(event) {
    if (lectureCanvasNotebook.isOpen() === true) {
      event.stopImmediatePropagation();
    }
  }

  function handleWindowBlur() {
    pressedShortcutCode = null;
    finishActiveStroke();
    hideSizeIndicator();
  }

  function handleVisibilityChange() {
    // 切换标签页、刷新或关闭网页时都会触发，马上保存笔迹。
    if (document.visibilityState === "hidden") {
      finishActiveStroke();
      saveInkNow();
    }
  }

  // capture: true 表示比网页自己的代码更早收到事件。
  // passive: false 表示允许我们阻止默认动作。
  const listenerOptions = { capture: true, passive: false };
  window.addEventListener("pointerdown", handlePointerDown, listenerOptions);
  window.addEventListener("pointermove", handlePointerMove, listenerOptions);
  window.addEventListener("pointerup", handlePointerEnd, listenerOptions);
  window.addEventListener("pointercancel", handlePointerEnd, listenerOptions);
  window.addEventListener("touchstart", handleTouchStart, listenerOptions);
  window.addEventListener("touchmove", handleOtherTouchEvent, listenerOptions);
  window.addEventListener("touchend", handleOtherTouchEvent, listenerOptions);
  window.addEventListener("touchcancel", handleOtherTouchEvent, listenerOptions);
  window.addEventListener("mousedown", handleMouseEvent, listenerOptions);
  window.addEventListener("mousemove", handleMouseEvent, listenerOptions);
  window.addEventListener("mouseup", handleMouseEvent, listenerOptions);
  window.addEventListener("dblclick", handleMouseEvent, listenerOptions);
  window.addEventListener("click", handleClick, listenerOptions);
  // 滚轮不需要阻止默认动作，用 passive: true 可以让滚动更流畅。
  window.addEventListener("wheel", handleWheel, { capture: true, passive: true });
  window.addEventListener("keydown", handleKeyDown, listenerOptions);
  window.addEventListener("keypress", stopNotebookKeyEvent, listenerOptions);
  window.addEventListener("keyup", handleKeyUp, listenerOptions);
  window.addEventListener("blur", handleWindowBlur);
  document.documentElement.addEventListener("pointerleave", hideSizeIndicator);
  document.addEventListener("visibilitychange", handleVisibilityChange);
  document.addEventListener("fullscreenchange", placeInterface);
  document.addEventListener("webkitfullscreenchange", placeInterface);
  // capture: true 才能收到网页内部小区域的滚动。
  window.addEventListener("scroll", followVideo, { capture: true, passive: true });
  window.addEventListener("resize", resizeCanvas);

  resizeCanvas();
  updateToolbar();
  loadToolbarSettings();
  checkPage();
  window.setInterval(checkPage, PAGE_CHECK_MILLISECONDS);
  runEveryFrame();
})();
