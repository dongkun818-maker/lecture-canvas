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
