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
