# 练习与入门观察

## 先教后练

解释和完整示范占主要篇幅。想知道学员能否迁移，优先用一个换条件的任务。要辨认差异可用选择题，要看推理就给开放题。短答疑可直接结束。

初学精讲与文档深读的讲授、探索、作答可按 70/20/10 估时，参考范围分别为 65–80%、15–25%、5–15%。普通课通常 1–3 题，长篇末尾可集中 3–8 道选做自测。预测、诊断、复习、资源任务和书面练习各计一次。题面、选项与解析超过核心文字量的 25% 时检查重复和实际用时。备考等例外写明学习需要与时间。

出完题先遮住答案独立求解。每一步回指题前讲解、完整示范或可靠先修。换一项条件再核对，检查前后题、图和选项会否提前给出结论。开放题给可接受的不同理由。反馈讲清具体哪一步、影响与下次做法。

## 入门观察

仅在回答会改变教学起点时安排短诊断，允许跳过。已知回答直接复用。记录诊断目的、当时可见信息、原始回答、依据、暂定起点和待核项。内部摘要放 ENTRY-ASSESSMENT.md，网页用 `practice/entry-assessment.html`。

计划中 `formal` 是正式作答。只有可跳过的 `diagnostic` 或 `exploration` 配 `required:false` 可探索未知前提，给支架并记录其用途。带做属于讲授。每个 `data-quiz` 和 `data-exercise="open"` 用唯一 id 映射计划。

## 题干与弹窗

课堂和作业弹窗都显示完整对象、数据、图表、条件和问题。用 `data-homework-question` 标记题干，外部题干用 `aria-describedby` 指向本页稳定 id。简短的标题用 `data-homework-title`。输入标签说明填写内容，正式题与选填预测都可以返回课堂。

```html
<section id="apply" class="exercise-card" data-difficulty="medium" data-exercise="open">
  <header>
    <h3>练习 2 · 迁移任务</h3>
  </header>
  <p data-homework-question>题目正文……</p>
  <div data-homework-response>
  <label for="lesson-0001-exercise-02">你的回答</label>
  <textarea id="lesson-0001-exercise-02" data-save-key="lesson-0001-exercise-02" rows="2" placeholder="写下推理、计算过程或作品说明。"></textarea>
  <details data-homework-feedback>
    <summary>查看提示</summary>
    <p>指出下一步可观察、可计算或可尝试的线索。</p>
  </details>
  <details data-homework-feedback>
    <summary>查看答案与解析</summary>
    <p>答案……</p>
    <p><strong>为什么：</strong>……</p>
    <p><strong>对照思路：</strong>……</p>
  </details>
  </div>
</section>
```

[单选模板](./templates/quiz.html)在整个测验容器上放唯一 `data-save-key`，每项用稳定且不同的 `value`。开放回答使用具名 label 和原始保存键。作业脚本负责移动输入框，静态页面保留题面和独立核对方式。

每道题的提示、解析各有自己的 `details data-homework-feedback`，默认合上。依赖脚本的按钮标 `data-homework-js-only`。逐题检查错答、反馈、改答和恢复。关闭脚本后仍能主动核对，打印时保留题面、选项和手写空间。旧页更新时保留保存键，解析由作者补齐。

### 修订题目

同一题沿用稳定的作答键。运行时在移动输入控件前读取题干、选项和标签，识别题面变化。图中条件、外部资料或题意变了但文字沿用时，在题组或字段上更新 `data-question-version="2"`。仅调整布局时保持版本。不同题使用不同作答键。
