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
