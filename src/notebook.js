// 题目本：查看、分类、保存和删除截图，以及复制 AI 提示词。

const lectureCanvasNotebook = (function createNotebook() {
  "use strict";

  const PANEL_ELEMENT_ID = "lecture-canvas-notebook";
  const MAXIMUM_CATEGORY_LENGTH = 30;
  const {
    HIGHEST_Z_INDEX,
    rootElement,
    setImportantStyles,
    createElement,
    createIcon,
    createButton,
    setButtonContent,
    showMessage
  } = lectureCanvasShared;
  const { getCategoryName, formatVideoTime } = lectureCanvasExport;

  let panelElement = null;
  let headingElement = null;
  let promptElement = null;
  let filterElement = null;
  let listElement = null;

  // 题目本打开时读到的全部题目。
  let loadedProblems = [];
  // 正在查看的分类。null 表示全部，空文字表示未分类。
  let selectedCategory = null;
  // 是否是点扩展图标打开的单独页面。这时没有“关闭”按钮。
  let isStandalonePage = false;

  function isOpen() {
    return panelElement !== null;
  }

  function containsElement(element) {
    return panelElement !== null && panelElement.contains(element);
  }

  async function toggleNotebook() {
    if (panelElement !== null) {
      closeNotebook();
      return;
    }
    openPanel();
    try {
      await showProblems();
    } catch (error) {
      showMessage("读取题目失败，请刷新网页再试：" + error.message);
    }
  }

  function closeNotebook() {
    if (panelElement !== null) {
      panelElement.remove();
      panelElement = null;
      headingElement = null;
      promptElement = null;
      filterElement = null;
      listElement = null;
      loadedProblems = [];
    }
  }

  // 作为单独的页面打开，见 extension/notebook-page.js。
  function openAsPage() {
    isStandalonePage = true;
    return toggleNotebook();
  }

  // 工具栏上的“提示词”按钮：打开题目本，并直接显示提示词。
  async function openPrompts() {
    if (panelElement === null) {
      await toggleNotebook();
    }
    if (panelElement !== null && promptElement.children.length === 0) {
      showPrompt(lectureCanvasPrompts[0]);
    }
  }

  function openPanel() {
    panelElement = createElement("div", "lc-notebook");
    panelElement.id = PANEL_ELEMENT_ID;
    setImportantStyles(panelElement, {
      "position": "fixed",
      "left": "0",
      "top": "0",
      "right": "0",
      "bottom": "0",
      "overflow": "auto",
      // 滚动到底时，不带着下面的网页一起滚动。
      "overscroll-behavior": "contain",
      "z-index": HIGHEST_Z_INDEX,
      "pointer-events": "auto"
    });
    panelElement.appendChild(createHeader());

    const bodyElement = createElement("div", "lc-body");
    if (lectureCanvasStorage.isPersistent === false) {
      bodyElement.appendChild(
        createElement("div", "lc-warning", "当前环境不能长期保存，刷新网页后题目会消失。")
      );
    }
    promptElement = document.createElement("div");
    bodyElement.appendChild(promptElement);
    filterElement = createElement("div", "lc-filters");
    bodyElement.appendChild(filterElement);
    listElement = document.createElement("div");
    bodyElement.appendChild(listElement);
    panelElement.appendChild(bodyElement);
    rootElement.appendChild(panelElement);
  }

  function createHeader() {
    const headerElement = createElement("div", "lc-header");
    const contentElement = createElement("div", "lc-header-content");
    headerElement.appendChild(contentElement);
    headingElement = createElement("div", "lc-heading", "题目本");
    contentElement.appendChild(headingElement);

    contentElement.appendChild(
      createButton({
        title: "复制提示词，发给你自己的 AI",
        action: togglePrompts,
        icon: "prompt",
        label: "AI 提示词"
      })
    );
    contentElement.appendChild(
      createButton({
        title: "把正在查看的截图存到你自己的文件里",
        action: function handleSaveAll() {
          lectureCanvasExport.saveAllImages(getVisibleProblems());
        },
        icon: "save",
        label: "全部存到文件"
      })
    );
    contentElement.appendChild(
      createButton({
        title: "把正在查看的题目导出成一个网页文件",
        action: function handleExport() {
          lectureCanvasExport.exportWebPage(getVisibleProblems());
        },
        icon: "page",
        label: "导出网页"
      })
    );
    contentElement.appendChild(
      createButton({
        title: "把整个题目本存成一个备份文件，以后可以恢复",
        action: lectureCanvasExport.saveBackup,
        icon: "archive",
        label: "备份"
      })
    );
    addRestoreButton(contentElement);
    if (isStandalonePage === false) {
      contentElement.appendChild(
        createButton({
          title: "关闭题目本（Esc）",
          action: closeNotebook,
          icon: "close",
          label: "关闭"
        })
      );
    }
    return headerElement;
  }

  // 选择以前的备份文件，把里面的题目加回来。
  function addRestoreButton(contentElement) {
    const fileInputElement = document.createElement("input");
    fileInputElement.type = "file";
    fileInputElement.accept = ".json,application/json";
    setImportantStyles(fileInputElement, { "display": "none" });
    fileInputElement.addEventListener("change", async function handleFileChosen(event) {
      event.stopPropagation();
      if (fileInputElement.files.length === 0) {
        return;
      }
      const file = fileInputElement.files[0];
      // 清空选择，这样再次选择同一个文件时也会触发。
      fileInputElement.value = "";
      try {
        const result = await lectureCanvasBackup.restoreBackup(file);
        await showProblems();
        let message = "恢复了 " + result.addedCount + " 道题";
        if (result.existingCount > 0) {
          message += "，" + result.existingCount + " 道已经存在";
        }
        if (result.invalidCount > 0) {
          message += "，" + result.invalidCount + " 道内容不正确，已跳过";
        }
        showMessage(message);
      } catch (error) {
        showMessage("恢复失败：" + error.message);
      }
    });
    contentElement.appendChild(fileInputElement);
    contentElement.appendChild(
      createButton({
        title: "从备份文件恢复题目，不会改动已有的题目",
        action: function chooseBackupFile() {
          fileInputElement.click();
        },
        icon: "restore",
        label: "恢复"
      })
    );
  }

  // Esc：正在输入分类名称时取消输入，否则关闭题目本。
  function handleEscape() {
    if (panelElement.querySelector("form") !== null) {
      renderNotebook();
    } else if (isStandalonePage === false) {
      closeNotebook();
    }
  }

  // ---------- AI 提示词 ----------

  function togglePrompts() {
    if (promptElement.children.length > 0) {
      promptElement.replaceChildren();
    } else {
      showPrompt(lectureCanvasPrompts[0]);
    }
  }

  function showPrompt(selectedPrompt) {
    const boxElement = createElement("div", "lc-prompts");
    const promptListElement = createElement("div", "lc-prompt-list");
    for (const prompt of lectureCanvasPrompts) {
      const promptButtonElement = createButton({
        title: "查看提示词：" + prompt.name,
        action: function selectPrompt() {
          showPrompt(prompt);
        },
        label: prompt.name
      });
      const descriptionElement = createElement(
        "span",
        "lc-prompt-description",
        prompt.description
      );
      setImportantStyles(descriptionElement, { "pointer-events": "none" });
      promptButtonElement.appendChild(descriptionElement);
      promptButtonElement.classList.toggle("is-selected", prompt === selectedPrompt);
      promptButtonElement.setAttribute("aria-pressed", String(prompt === selectedPrompt));
      promptListElement.appendChild(promptButtonElement);
    }
    boxElement.appendChild(promptListElement);

    const editorElement = document.createElement("div");
    // 可以先修改再复制，修改的内容不会保存。
    const textElement = createElement("textarea", "lc-field lc-prompt-text");
    textElement.value = selectedPrompt.createText(listCategories());
    textElement.setAttribute("aria-label", "提示词，可以修改后再复制");
    editorElement.appendChild(textElement);

    const footerElement = createElement("div", "lc-prompt-footer");
    const copyButtonElement = createButton({
      title: "复制上面的提示词",
      action: async function copyPrompt() {
        try {
          await navigator.clipboard.writeText(textElement.value);
          showMessage("提示词已复制，可以粘贴给 AI");
        } catch (error) {
          // 浏览器不允许自动复制时，选中文字让用户自己复制。
          textElement.focus();
          textElement.select();
          showMessage("不能自动复制，文字已经选中，请手动复制");
        }
      },
      icon: "copy",
      label: "复制提示词"
    });
    copyButtonElement.classList.add("is-primary");
    footerElement.appendChild(copyButtonElement);
    footerElement.appendChild(
      createElement(
        "div",
        "lc-prompt-help",
        "粘贴到你常用的 AI，再用题目下面的“复制”把截图也发给它。插件自己不会联网。"
      )
    );
    editorElement.appendChild(footerElement);
    boxElement.appendChild(editorElement);
    promptElement.replaceChildren(boxElement);
  }

  // ---------- 显示题目 ----------

  // 可能在另一个标签页里添加或修改了题目，所以切回来时重新读取。
  document.addEventListener("visibilitychange", async function refreshWhenVisible() {
    if (document.visibilityState !== "visible" || panelElement === null) {
      return;
    }
    // 正在输入分类名称时不刷新，避免丢掉输入的文字。
    if (panelElement.querySelector("form") !== null) {
      return;
    }
    try {
      await showProblems();
    } catch (error) {
      showMessage("刷新题目失败，请刷新网页再试：" + error.message);
    }
  });

  async function showProblems() {
    const targetListElement = listElement;
    const problems = await lectureCanvasStorage.listProblems();
    // 读取期间题目本可能已经被关闭，或者关闭后又重新打开。
    if (targetListElement === null || targetListElement !== listElement) {
      return;
    }
    loadedProblems = problems;
    renderNotebook();
  }

  // 按照当前的题目和筛选条件，重新显示整个题目本。
  function renderNotebook() {
    if (panelElement === null) {
      return;
    }
    // 正在查看的分类可能已经没有题目了，这时改为显示全部。
    const visibleCategoryExists = loadedProblems.some(function hasSelectedCategory(problem) {
      return problem.category === selectedCategory;
    });
    if (visibleCategoryExists === false) {
      selectedCategory = null;
    }

    // 记住滚动位置，避免修改分类后跳回顶部。
    const scrollPosition = panelElement.scrollTop;
    renderHeading();
    renderFilters();
    listElement.replaceChildren();
    if (loadedProblems.length === 0) {
      listElement.className = "lc-empty";
      listElement.appendChild(createElement("div", "lc-empty-title", "还没有题目"));
      listElement.appendChild(
        createElement("div", "", "看视频时点工具栏上的“截图”，画面和笔迹就会存到这里。")
      );
    } else {
      listElement.className = "lc-grid";
      for (const problem of getVisibleProblems()) {
        listElement.appendChild(createProblemCard(problem));
      }
    }
    panelElement.scrollTop = scrollPosition;
  }

  // 返回符合当前筛选条件的题目。
  function getVisibleProblems() {
    return loadedProblems.filter(function isVisible(problem) {
      return selectedCategory === null || problem.category === selectedCategory;
    });
  }

  function renderHeading() {
    headingElement.textContent = "题目本";
    if (loadedProblems.length > 0) {
      headingElement.appendChild(
        createElement("span", "lc-count", loadedProblems.length + " 题")
      );
    }
  }

  // ---------- 分类 ----------

  // 分类不单独保存，而是从题目里统计出来。所以没有题目的分类会自动消失。
  function listCategories() {
    const categories = new Set();
    for (const problem of loadedProblems) {
      if (problem.category.length > 0) {
        categories.add(problem.category);
      }
    }
    return Array.from(categories).sort(function compareCategories(first, second) {
      return first.localeCompare(second, "zh-CN");
    });
  }

  function countProblemsInCategory(category) {
    return loadedProblems.filter(function isInCategory(problem) {
      return problem.category === category;
    }).length;
  }

  function renderFilters() {
    filterElement.replaceChildren();
    const categories = listCategories();
    // 还没有任何分类时，不需要筛选按钮。
    if (categories.length === 0) {
      return;
    }
    addFilterButton("全部", null, loadedProblems.length);
    for (const category of categories) {
      addFilterButton(category, category, countProblemsInCategory(category));
    }
    const uncategorizedCount = countProblemsInCategory("");
    if (uncategorizedCount > 0) {
      addFilterButton(getCategoryName(""), "", uncategorizedCount);
    }

    if (selectedCategory !== null && selectedCategory.length > 0) {
      addRenameCategoryButton(selectedCategory);
    }
  }

  function addFilterButton(name, category, problemCount) {
    const isSelected = selectedCategory === category;
    const filterButtonElement = createButton({
      title: "只看：" + name,
      action: function handleFilterClick() {
        selectedCategory = category;
        renderNotebook();
      },
      label: name + " " + problemCount
    });
    filterButtonElement.setAttribute("aria-pressed", String(isSelected));
    filterButtonElement.classList.toggle("is-selected", isSelected);
    filterElement.appendChild(filterButtonElement);
  }

  function addRenameCategoryButton(category) {
    const renameButtonElement = createButton({
      title: "给这个分类改名",
      action: function handleRenameClick() {
        renameButtonElement.remove();
        const formElement = createCategoryForm(
          category,
          function submitNewName(newName) {
            return renameCategory(category, newName);
          },
          renderNotebook
        );
        filterElement.appendChild(formElement);
        formElement.querySelector("input").focus();
      },
      icon: "edit",
      label: "改名"
    });
    filterElement.appendChild(renameButtonElement);
  }

  // 如果新名称已经存在，两个分类会合并。
  async function renameCategory(oldName, newName) {
    for (const problem of loadedProblems) {
      if (problem.category === oldName) {
        const changes = { category: newName };
        await lectureCanvasStorage.updateProblem(problem.id, changes);
        Object.assign(problem, changes);
      }
    }
    selectedCategory = newName;
    renderNotebook();
  }

  async function setProblemCategory(problem, category) {
    const changes = { category: category };
    await lectureCanvasStorage.updateProblem(problem.id, changes);
    Object.assign(problem, changes);
    renderNotebook();
  }

  // 输入分类名称的小表单。onSubmit 收到整理好的名称。
  function createCategoryForm(initialName, onSubmit, onCancel) {
    const formElement = createElement("form", "lc-form");
    const inputElement = createElement("input", "lc-field");
    inputElement.type = "text";
    inputElement.value = initialName;
    inputElement.maxLength = MAXIMUM_CATEGORY_LENGTH;
    inputElement.placeholder = "例如：导数";
    inputElement.setAttribute("aria-label", "分类名称");
    inputElement.autocomplete = "off";
    formElement.appendChild(inputElement);

    const confirmButtonElement = createButton({
      title: "保存分类名称",
      action: submitName,
      label: "确定"
    });
    confirmButtonElement.classList.add("is-primary");
    formElement.appendChild(confirmButtonElement);
    formElement.appendChild(
      createButton({ title: "不保存", action: onCancel, label: "取消" })
    );

    // 在输入框里按回车时，浏览器会发出 submit 事件。
    formElement.addEventListener("submit", function handleSubmit(event) {
      event.preventDefault();
      event.stopPropagation();
      submitName();
    });
    return formElement;

    async function submitName() {
      const name = inputElement.value.trim();
      if (name.length === 0) {
        showMessage("请输入分类名称");
        return;
      }
      try {
        await onSubmit(name);
      } catch (error) {
        showMessage("保存分类失败：" + error.message);
      }
    }
  }

  // 每道题下面的分类下拉菜单。
  function createCategoryChooser(problem) {
    const chooserElement = document.createElement("div");
    const selectElement = createElement("select", "lc-field");
    selectElement.setAttribute("aria-label", "这道题的分类");

    for (const category of [""].concat(listCategories())) {
      const optionElement = document.createElement("option");
      optionElement.value = category;
      optionElement.textContent = getCategoryName(category);
      optionElement.selected = category === problem.category;
      selectElement.appendChild(optionElement);
    }
    const newCategoryOptionElement = document.createElement("option");
    newCategoryOptionElement.textContent = "＋ 新建分类";
    selectElement.appendChild(newCategoryOptionElement);

    selectElement.addEventListener("change", async function handleCategoryChange(event) {
      event.stopPropagation();
      if (newCategoryOptionElement.selected === true) {
        const formElement = createCategoryForm(
          "",
          function submitNewCategory(name) {
            return setProblemCategory(problem, name);
          },
          renderNotebook
        );
        chooserElement.replaceChildren(formElement);
        formElement.querySelector("input").focus();
        return;
      }
      try {
        await setProblemCategory(problem, selectElement.value);
      } catch (error) {
        showMessage("保存分类失败：" + error.message);
        renderNotebook();
      }
    });
    chooserElement.appendChild(selectElement);
    return chooserElement;
  }

  // ---------- 题目卡片 ----------

  function createProblemCard(problem) {
    const cardElement = createElement("div", "lc-card");

    // 点截图可以放大，点右下角的时间可以回到视频。
    const pictureElement = createElement("div", "lc-picture");
    const imageElement = document.createElement("img");
    imageElement.src = problem.thumbnailDataUrl;
    imageElement.alt = "题目截图：" + problem.title;
    setImportantStyles(imageElement, { "pointer-events": "none" });
    const enlargement = createEnlargement(cardElement, imageElement, problem);
    const pictureButtonElement = createButton({
      title: "放大截图",
      action: enlargement.enlarge
    });
    pictureButtonElement.className = "lc-picture-button";
    pictureButtonElement.appendChild(imageElement);
    pictureElement.appendChild(pictureButtonElement);

    const linkElement = createElement("a", "lc-time");
    linkElement.href = problem.pageUrl;
    linkElement.target = "_blank";
    linkElement.rel = "noopener noreferrer";
    linkElement.title = "回到视频的这个时间";
    linkElement.appendChild(createIcon("play", 14));
    linkElement.appendChild(document.createTextNode(formatVideoTime(problem.videoTime)));
    pictureElement.appendChild(linkElement);
    cardElement.appendChild(pictureElement);

    const contentElement = createElement("div", "lc-card-content");
    const titleElement = createElement("div", "lc-title", problem.title);
    titleElement.title = problem.title;
    contentElement.appendChild(titleElement);
    contentElement.appendChild(createCategoryChooser(problem));

    const actionsElement = createElement("div", "lc-actions");
    actionsElement.appendChild(enlargement.buttonElement);
    actionsElement.appendChild(
      createButton({
        title: "复制这张截图，可以粘贴给 AI",
        action: function handleCopy() {
          lectureCanvasExport.copyImage(problem);
        },
        icon: "copy",
        label: "复制"
      })
    );
    actionsElement.appendChild(
      createButton({
        title: "把这张截图存到你自己的文件里",
        action: function handleSave() {
          lectureCanvasExport.saveImage(problem);
        },
        icon: "save",
        label: "存文件"
      })
    );
    actionsElement.appendChild(createDeleteButton(problem));
    contentElement.appendChild(actionsElement);
    cardElement.appendChild(contentElement);
    return cardElement;
  }

  // 返回放大用的函数和按钮。按钮可以在放大和缩小之间切换。
  function createEnlargement(cardElement, imageElement, problem) {
    let isEnlarged = false;

    async function enlarge() {
      if (isEnlarged === true) {
        return;
      }
      try {
        imageElement.src = await lectureCanvasStorage.loadImage(problem.id);
        isEnlarged = true;
        cardElement.classList.add("is-enlarged");
        // 放大后让图片接收长按，这样 iPad 上可以长按保存。
        setImportantStyles(imageElement, { "pointer-events": "auto" });
        setButtonContent(buttonElement, "shrink", "缩小");
      } catch (error) {
        showMessage("打开大图失败：" + error.message);
      }
    }

    function shrink() {
      isEnlarged = false;
      imageElement.src = problem.thumbnailDataUrl;
      cardElement.classList.remove("is-enlarged");
      setImportantStyles(imageElement, { "pointer-events": "none" });
      setButtonContent(buttonElement, "enlarge", "大图");
    }

    const buttonElement = createButton({
      title: "放大或缩小截图",
      action: function toggleEnlarged() {
        if (isEnlarged === true) {
          shrink();
        } else {
          enlarge();
        }
      },
      icon: "enlarge",
      label: "大图"
    });
    return { enlarge, buttonElement };
  }

  // 要点两次才会删除，避免误删。
  function createDeleteButton(problem) {
    let isWaitingForConfirmation = false;
    const deleteButtonElement = createButton({
      title: "删除这道题",
      action: async function handleDelete() {
        if (isWaitingForConfirmation === false) {
          isWaitingForConfirmation = true;
          setButtonContent(deleteButtonElement, undefined, "确认删除");
          deleteButtonElement.classList.add("is-danger");
          return;
        }
        try {
          await lectureCanvasStorage.deleteProblem(problem.id);
          loadedProblems = loadedProblems.filter(function isOtherProblem(otherProblem) {
            return otherProblem.id !== problem.id;
          });
          renderNotebook();
        } catch (error) {
          showMessage("删除失败：" + error.message);
        }
      },
      icon: "trash",
      label: "删除"
    });
    return deleteButtonElement;
  }

  return {
    toggleNotebook,
    openPrompts,
    openAsPage,
    closeNotebook,
    isOpen,
    containsElement,
    handleEscape
  };
})();
