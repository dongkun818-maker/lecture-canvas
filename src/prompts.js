// 自带的 AI 提示词。插件不会联网，也不会替你发送；
// 由用户自己复制，再粘贴到自己常用的 AI 里。

const lectureCanvasPrompts = (function createPrompts() {
  "use strict";

  const IMAGE_DESCRIPTION =
    "我会发给你网课题目的截图，图上可能有我的手写笔迹。" +
    "如果有看不清的地方，请直接告诉我，不要猜。\n\n";

  // categories 是用户已有的分类名称。
  function createClassifyPrompt(categories) {
    let categoryText = "请自己拟定简短的分类名称，例如“导数”“电磁感应”，不超过 10 个字。";
    if (categories.length > 0) {
      categoryText =
        "我已有的分类：" + categories.join("、") + "。\n" +
        "请优先使用已有的分类；都不合适时，再拟定一个不超过 10 个字的新分类。";
    }
    return (
      IMAGE_DESCRIPTION +
      "请判断每道题属于哪个知识点分类。\n" + categoryText + "\n\n" +
      "请用表格回答，包含：第几张图、分类、主要知识点、难度（简单/中等/困难）。"
    );
  }

  function createExplainPrompt() {
    return (
      IMAGE_DESCRIPTION +
      "请像老师一样讲解这道题：\n" +
      "1. 先写出题目和已知条件，让我确认你看对了。\n" +
      "2. 说明解题思路：为什么想到用这个方法。\n" +
      "3. 一步一步写出过程，不要跳步。\n" +
      "4. 最后总结用到的知识点和容易出错的地方。"
    );
  }

  function createCheckPrompt() {
    return (
      IMAGE_DESCRIPTION +
      "请检查我手写的解题过程：\n" +
      "1. 逐步检查，指出第一处出错的地方和原因。\n" +
      "2. 先给我提示，不要马上给出完整答案。\n" +
      "3. 如果我做对了，告诉我有没有更简单的方法。"
    );
  }

  function createPracticePrompt() {
    return (
      IMAGE_DESCRIPTION +
      "请根据这道题的知识点，出 3 道类似的练习题：\n" +
      "1. 难度分别是：更简单、差不多、更难。\n" +
      "2. 先只给题目，答案和过程放在最后面，方便我先自己做。\n" +
      "3. 给出答案前，请自己验算一遍。"
    );
  }

  return [
    { name: "分类整理", description: "按知识点和难度归类", createText: createClassifyPrompt },
    { name: "讲解题目", description: "一步一步讲清楚思路", createText: createExplainPrompt },
    { name: "检查我的过程", description: "找出我手写过程里的错误", createText: createCheckPrompt },
    { name: "出类似的题", description: "三道由易到难的练习", createText: createPracticePrompt }
  ];
})();
