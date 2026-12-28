// 单独的题目本页面，点扩展图标时打开。内容和视频页里的题目本一样。

(function startNotebookPage() {
  "use strict";

  const { rootElement, setImportantStyles, getButtonAction } = lectureCanvasShared;

  // 在视频页里，点击和按键由 canvas-core.js 处理；这个页面里没有它，所以在这里处理。
  document.addEventListener("click", function handleClick(event) {
    const buttonAction = getButtonAction(event.target);
    if (buttonAction !== undefined) {
      buttonAction();
    }
  });
  document.addEventListener("keydown", function handleKeyDown(event) {
    if (event.code === "Escape" && event.isComposing === false) {
      lectureCanvasNotebook.handleEscape();
    }
  });

  setImportantStyles(rootElement, { "display": "contents" });
  document.body.appendChild(rootElement);
  lectureCanvasNotebook.openAsPage();
})();
