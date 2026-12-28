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
