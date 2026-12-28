// 找到网页里的主视频，算出它的位置，并判断现在看的是哪个视频。

const lectureCanvasVideo = (function createVideoTools() {
  "use strict";

  const MINIMUM_VIDEO_WIDTH = 200;
  const MINIMUM_VIDEO_HEIGHT = 100;

  // 首页等页面也有自动播放的小预览，所以要用网址判断是不是视频页。
  function isVideoPage() {
    const hostname = window.location.hostname;
    const path = window.location.pathname;
    if (hostname.endsWith("youtube.com") === true) {
      return (
        path === "/watch" ||
        path.startsWith("/live/") === true ||
        path.startsWith("/shorts/") === true
      );
    }
    if (hostname === "live.bilibili.com") {
      return /^\/(blanc\/)?\d+/.test(path);
    }
    if (hostname.endsWith("bilibili.com") === true) {
      return /\/(video|bangumi\/play|cheese\/play|list|medialist\/play|festival)\//.test(path);
    }
    // 其他网址只可能是本地测试页。
    return true;
  }

  // 返回代表当前视频的文字。同一个视频总是得到同样的文字，
  // 即使网站修改了网址里的语言或跟踪参数。
  function getVideoKey() {
    const parameters = new URLSearchParams(window.location.search);
    const youtubeVideoId = parameters.get("v");
    if (youtubeVideoId !== null) {
      return "v:" + youtubeVideoId;
    }

    // bilibili 的一个视频可能有很多集，用参数 p 区分，没有写时是第 1 集。
    let partNumber = parameters.get("p");
    if (partNumber === null) {
      partNumber = "1";
    }
    const pathMatch = window.location.pathname.match(/BV[0-9A-Za-z]+|av\d+|ep\d+|ss\d+/);
    if (pathMatch !== null) {
      return pathMatch[0] + ":" + partNumber;
    }
    const listVideoId = parameters.get("bvid");
    if (listVideoId !== null) {
      return listVideoId + ":" + partNumber;
    }
    return window.location.hostname + window.location.pathname + ":" + partNumber;
  }

  // 优先继续使用原来的视频，这样滚动到看不见视频时也不会换成别的视频。
  function findMainVideo(previousVideo) {
    if (
      previousVideo !== null &&
      previousVideo.isConnected === true &&
      isLargeEnough(previousVideo) === true
    ) {
      return previousVideo;
    }
    let mainVideo = null;
    let largestArea = 0;
    for (const videoElement of document.querySelectorAll("video")) {
      if (videoElement.videoWidth > 0 && isLargeEnough(videoElement) === true) {
        const rectangle = videoElement.getBoundingClientRect();
        const area = rectangle.width * rectangle.height;
        if (area > largestArea) {
          largestArea = area;
          mainVideo = videoElement;
        }
      }
    }
    return mainVideo;
  }

  function isLargeEnough(videoElement) {
    const rectangle = videoElement.getBoundingClientRect();
    return rectangle.width >= MINIMUM_VIDEO_WIDTH && rectangle.height >= MINIMUM_VIDEO_HEIGHT;
  }

  // 视频元素里可能有黑边。这里算出真正的画面在屏幕上的位置，
  // 这样笔迹和画面才能对齐。视频还没有画面时返回 null。
  function getPictureArea(videoElement) {
    const rectangle = videoElement.getBoundingClientRect();
    if (videoElement.videoWidth === 0 || rectangle.width === 0 || rectangle.height === 0) {
      return null;
    }
    const objectFit = window.getComputedStyle(videoElement).objectFit;
    if (objectFit === "fill") {
      return {
        left: rectangle.left,
        top: rectangle.top,
        width: rectangle.width,
        height: rectangle.height
      };
    }

    const horizontalScale = rectangle.width / videoElement.videoWidth;
    const verticalScale = rectangle.height / videoElement.videoHeight;
    let pictureScale = Math.min(horizontalScale, verticalScale);
    if (objectFit === "cover") {
      pictureScale = Math.max(horizontalScale, verticalScale);
    }
    const pictureWidth = videoElement.videoWidth * pictureScale;
    const pictureHeight = videoElement.videoHeight * pictureScale;
    return {
      left: rectangle.left + (rectangle.width - pictureWidth) / 2,
      top: rectangle.top + (rectangle.height - pictureHeight) / 2,
      width: pictureWidth,
      height: pictureHeight
    };
  }

  function isShowingAd() {
    return document.querySelector("#movie_player.ad-showing") !== null;
  }

  return { isVideoPage, getVideoKey, findMainVideo, getPictureArea, isShowingAd };
})();
