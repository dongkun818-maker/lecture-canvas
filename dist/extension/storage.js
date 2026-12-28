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
