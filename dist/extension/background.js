// 扩展后台。只做一件事：点浏览器右上角的扩展图标时，打开题目本页面。

chrome.action.onClicked.addListener(function openNotebookPage() {
  chrome.tabs.create({ url: chrome.runtime.getURL("notebook.html") });
});
