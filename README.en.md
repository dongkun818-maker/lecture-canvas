# lecture-canvas

[中文](README.md)

A transparent canvas over online lecture videos. Work through problems right on the page while the video keeps playing. Works on bilibili and YouTube.

Free and open source (MIT). It makes no network requests and collects no data. The interface is in Chinese only.

> This is an early release and has had little testing on real devices. Please read [Testing status](#testing-status) and [Known issues](#known-issues) first.

## Features

- **Writing**: four colors, adjustable pen and eraser size, undo, clear, hide.
- **Ink follows the video** when you scroll, resize or use in-page fullscreen.
- **Ink is saved automatically** for each video and comes back when you reload or reopen that video.
- **Apple Pencil** writes while your fingers can still pause, seek and scroll.
- **Mouse and finger** writing with a toggle button (书写 to start, 完成 to finish).
- **Screenshots and notebook**: save the video frame with your ink, sort by category, enlarge, save as files, back up and restore.
- **AI prompts**: four built-in prompts (in Chinese) to copy into an AI of your choice. The tool itself does not connect to any AI.
- **Toolbar**: drag it anywhere. It turns vertical at the left and right edges and can shrink to a small dot.

## Platform support

| Platform | Status |
|---|---|
| Desktop Chrome / Edge | Supported, as an extension |
| iPad Safari | Supported through the Userscripts app, iPadOS 15.1 or later. **Not yet tested on a real device** |
| iPad Edge | Not supported. We found no official way to install your own extension |
| iPad Chrome | Not supported. It cannot install extensions |

## Installation

### Desktop Chrome / Edge

1. On this page choose **Code → Download ZIP** and unzip it.
2. Open `chrome://extensions` (or `edge://extensions`) and turn on Developer mode.
3. Click **Load unpacked** and select the `dist/extension` folder.
4. Open a bilibili or YouTube video page. The toolbar appears at the bottom left.

Keep the folder where it is. The extension stops working if you move or delete it.

### iPad Safari

1. Install [Userscripts](https://apps.apple.com/app/userscripts/id1463298887) from the App Store and open it once.
2. Turn on Userscripts in the Safari extension settings and allow it on bilibili and YouTube.
3. Save [`dist/lecture-canvas.user.js`](dist/lecture-canvas.user.js) into the Userscripts scripts folder.
4. Open a video page, tap the Userscripts icon once, then reload the page.

## How to use

### Writing

1. Open a video and click 书写 (Write) on the toolbar, or just pick a color. A curtain drops and you can write.
2. Drag the slider to change the pen size. With 橡皮 (Eraser) selected, it changes the eraser size.
3. Click 完成 (Done) to go back to using the page.

With Apple Pencil you can write on the video without pressing 书写. In that state the Pencil can also tap buttons and the progress bar. After you press 书写, the Pencil writes everywhere.

### Moving and shrinking the toolbar

- Drag the six small dots at one end of the toolbar. At the far left or right edge it turns vertical.
- 收起 (Collapse) shrinks it to a dot. Click the dot to expand it, or hold and drag it.

### Notebook

Click 截图 (Screenshot) to save the frame and your ink to the notebook. There are two ways to open it:

- On a video page, click 题目本 (Notebook) on the toolbar.
- On desktop, click the lecture-canvas icon at the top right of the browser at any time. It may be inside the puzzle-piece menu.

In the notebook you can sort problems with the drop-down menu, click a screenshot to enlarge it, or click its time to return to the video. 存文件 and 全部存到文件 save ordinary image files. 备份 (Back up) saves the whole notebook as one file, and 恢复 (Restore) adds problems back from it without changing existing ones.

### Using an AI

1. Click 提示词 (Prompts), choose a purpose, click 复制提示词 (Copy prompt) and paste it into your AI.
2. Click 复制 (Copy) under a problem and paste the screenshot too.

## Shortcuts

| Keys | Action |
|---|---|
| Alt+W | Start or stop writing |
| Ctrl+Z (Command+Z on Mac) | Undo, only while writing |
| Esc | Close the notebook, or stop writing |

On bilibili, pressing W alone gives coins to the video, so take care not to miss the Alt key.

## Privacy and permissions

- The code contains no networking and collects no data.
- It runs only on bilibili and YouTube pages.
- The `storage` and `unlimitedStorage` permissions are used only to keep your problems, ink and toolbar settings on your device.
- Saved content is not encrypted. Anyone who can use your computer account may be able to read it.
- Screenshots may contain copyrighted course material. Please keep them for your own study.

**Removing the extension deletes the notebook and ink.** This is how browsers work. Use 备份 (Back up) first. A backup contains the notebook but not the ink.

## Testing status

| Item | Status |
|---|---|
| Writing, eraser, screenshots, in-page fullscreen, switching videos | Tested on real bilibili or YouTube pages in an embedded Chromium browser |
| Saving ink, toolbar, notebook, backup, shortcuts | Tested on local test pages |
| Finger, Apple Pencil, iPad sharing | Simulated events only, **not tested on a real device** |
| The player's own fullscreen | Simulated only, **not tested in real fullscreen** |

## Known issues

- If an iPad switches to the system video player in fullscreen, the canvas cannot appear. Use in-page fullscreen instead.
- While writing, the wheel scrolls the whole page, not separate areas such as comment boxes.
- Ink scrolled off the screen is not included in screenshots. Sharpness depends on the playback quality.
- During YouTube ads, ink may be misplaced and screenshots are disabled.
- Screenshots of DRM-protected videos may be black.
- If you write on the same video in two tabs, only the ink saved last is kept.

## Development

Plain JavaScript with no third-party libraries. `src` holds the source shared by both platforms, `extension` holds files used only by the desktop extension, and `dist` holds the generated files to install.

After making changes, rebuild `dist` on Windows:

```powershell
powershell -ExecutionPolicy Bypass -File build.ps1
```

`test/local-test.html` is a local test page. Open it through a local web server.

Please do not upload course videos, screenshots of problems or secrets when you open issues or send code.

## Author and AI assistance

Author: [dongkun818-maker](https://github.com/dongkun818-maker)

The code and documentation were written with the help of AI (Claude). The author set the requirements and did testing. There has been no independent security review.

## License

[MIT](LICENSE). This project is not affiliated with bilibili or YouTube.
