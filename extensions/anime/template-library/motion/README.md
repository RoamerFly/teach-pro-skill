# 可控动效

先确定学习者要看清的变化。用下表找相邻的思路，或查[动效能力索引](capabilities.md)自行组合 API。静态比较用图或表。

| 观察任务 | 可运行源码 | 试一试 |
| --- | --- | --- |
| 同一物体两点的轨迹 | [滚动与摆线](local-roll/component.js) | 拖到半圈，比较轮心和轮缘。一个角度驱动整幅图。 |
| 一个量随时间分段变化 | [行程与停留](local-trip/component.js) | 在图上定位停车区间，看时间继续走而里程保持不变。 |
| 拖动变形与不变量 | [平行四边形](local-shear/component.js) | 拖动上边，对比斜边和高。 |
| 同步读数与衰减 | [阻尼振动](local-damping/component.js) | 停在第 1 秒对照两条曲线。 |
| 多对象与先后顺序 | [并行与转发](local-relay/component.js) | 比较第 2 秒的收件数。 |
| 布局变化与身份跟踪 | [稳定排序](local-stable/component.js) | 观察两个相同数字所带的名字。 |
| 文字结构与语义 | [限定词位置](local-phrase/component.js) | 移动 only，核对意思。 |

复制所需的 local- 目录到作者材料的 components 下，在正文放 `<!-- component: local-roll wheel -->` 或 `<!-- component: local-trip train -->`。也可按基础包中的组件契约独立设计。在 component.json 顶层声明 `"motion":"anime"` 即可使用本地 Anime.js 5.1.0，构建时按页加载 UMD，直接读 `window.anime`。

- 连续变化可用 `anime.animate(state, {x: [0, 1], ease: 'linear', autoplay: false, onUpdate: draw})`，分段则用 `anime.createTimeline({autoplay: false})`。时间单位为毫秒。用真实输入算结果，画面只呈现此刻的值。
- 在组件根内取元素。先画可读的静态图，运行时再启用控制。滑块拖动先暂停，键盘也能定位，暂停时保留当前解释。减少动态效果时用停点切换。避免每帧播报或记录学习成绩。
- 用 `c.cleanup` 释放动画，切到后台暂停。在转折和交叉处暂停核对文字与图形，换成双行标签再试。复核多实例、打印和关闭脚本后的结论。直接打开课程 HTML 即可观察。

[上游源码](https://github.com/juliangarnier/anime/tree/271ec6787976305647d63cb4d406a8b3ca4fe447) · [MIT 许可证](../../assets/vendor/anime/anime.LICENSE)
