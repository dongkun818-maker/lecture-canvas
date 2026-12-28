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
