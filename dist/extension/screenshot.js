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
