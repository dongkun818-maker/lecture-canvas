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
