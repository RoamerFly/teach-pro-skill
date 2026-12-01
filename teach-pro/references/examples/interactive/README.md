# 交互教学示例

四种知识采用不同表达：[统计参数实验](./statistics.html)、[梯度下降](./gradient.html)、[二分步进](./binary.html)、[阅读与证据](./reading.html)。片段通过同一课程模板生成；保留预测、示范、公式、条件、正式作答与疑难。

```sh
python teach-pro/scripts/build_interactive_example.py <新的课程目录>
python teach-pro/scripts/check_course.py <新的课程目录> --json
```

命令从仓库根目录执行；安装包内运行时去掉 `teach-pro/` 前缀。打开生成的index.html，或进入输出目录启动课程服务。示例为确定性合成夹具，构建时不调用模型。正式教学的目标和支持程度仍由宿主Agent按实际作答动态选择。

原统计学最小与自适应构建器同样加入参数实验。后者继续保留正式课、补充课及两组模拟作答的不同后续安排。
