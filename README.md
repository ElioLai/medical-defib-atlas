# Defib Atlas · 防除颤试验原理

基于 IEC 60601-1 第 3.2 版（2020-08）8.5.5 的中文互动实验室。下载仓库 ZIP 并解压，使用 Chrome 或 Edge 打开 [index.html](index.html)。无需安装依赖，所有仿真在浏览器本地运行。

## 五分钟演示

1. 共模试验中将示例峰值从 1.00 V 调至 1.01 V，比较判断，再讨论恢复检查。
2. 差模试验中选择 LA，观察 RA、LL 的状态。拖动旋转台架，切换原理图核对连接。
3. 能量减少试验中切换 0 Ω 和 5 kΩ 等效设备支路，观察两条曲线与能量比。也可手动输入 E1 和 E2。
4. 在随堂练习中完成六道题。演示记录可以导出为 CSV，刷新后清空。

仅供教学。示意台架省略部分连接和高压防护设施。源波形采用简化 RLC 计算，Y1–Y2 和恢复情况由学员设定。不得用作实测数据、操作规程或合规结论。

参考 [IEC 60601-1](https://webstore.iec.ch/en/publication/67497) 和 [MEDTEQ 工程文章](https://www.medteq.net/article/iec-60601-1-defibrillator-protection-design-test)。不包含标准全文或文章原图。

## 许可

[MIT + Commons Clause 1.0](LICENSE)。允许个人和企业内部使用、修改及分享，可集成到价值主要来自其他独立功能的商业产品中。禁止直接转售或换名出售，也不得对价值全部或主要来自本软件功能的产品或服务收费。分发时保留版权及完整许可声明。

第三方资产保留原许可。

- [Medical Alarm Atlas](https://github.com/ElioLai/medical-alarm-atlas) 的模型工具与基础样式见 [许可](Alarm-Atlas.LICENSE.txt)。
- [Medical EMC Atlas](https://github.com/ElioLai/medical-emc-atlas/tree/949a87e29259a1c9e5bf2ca5e97e0b5057fcabd5) 的实验室资产见 [MIT 许可](vendor/emc-atlas.LICENSE.txt)。
- Three.js 见 [MIT 许可](vendor/three.LICENSE.txt)。
