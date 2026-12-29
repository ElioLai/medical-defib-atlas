# Defib Atlas · 防除颤试验原理

**[打开防除颤互动培训](https://eliolai.github.io/medical-defib-atlas/)** · 无需登录或安装软件

选择图 9、10 或 11，点击 **播放**。选择 **三项连播** 即可依次观看三个试验。要查看监护仪上方的线束，选择 **贴箔与选点**，拖动画面旋转台架。

## 示波器与集成工装

三项试验默认用示波器讲解。[图 9 共模](https://eliolai.github.io/medical-defib-atlas/?fig=9#playback)和[图 10 差模](https://eliolai.github.io/medical-defib-atlas/?fig=10#playback)观察测量网络输出的 Y₁−Y₂ 峰值。示意包络采用独立的教学峰值。下方的 100 Ω 参考波形描述脉冲源，不能代替检测网络的读数。

1. 打开[图 11 示波器积分回放](https://eliolai.github.io/medical-defib-atlas/?fig=11#playback)，选择 **E₁ 接入**。专用高压隔离前端采集无感 100 Ω 两端电压，示波器对功率 u²(t) / 100 Ω 积分。
2. 点 **电压峰值处**，再点 **完整脉冲**。拖动积分终点，比较电压、瞬时功率和累积能量。切到负极性，观察功率方向。回放用模型计算，手填能量不会生成波形。
3. 选 **E₂ 移去**，设备支路退出，负载保留。每个极性分别比较 E₁ ≥ 0.90 × E₂。
4. 打开[集成工装](https://eliolai.github.io/medical-defib-atlas/?fig=11&method=integrated)，点 **机内充电**，在 **工装面板** 和 **机内剖视** 之间切换。高压电源、限流充电支路、储能电容、放电通道、无感负载和计量电路都在同一机箱内。
5. 点 **移除设备**，观察 E₁ 保持。点 **机内再充**，再看电容电压（kV）。在[工装回放](https://eliolai.github.io/medical-defib-atlas/?fig=11&method=integrated#playback)选 **E₂ 移去**，点 **回放机内充放电**，观察第二次充电、触发和能量读数（J）。课程自动切换显示，实际触发、调读方式请查对应说明书。两种测量方法的判据相同。

高压采集只作原理演示。普通示波器探头和地夹不得直连高压端。实际试验须依据受控方法核实适用的仪器配置、量程、保护措施与校准范围。

离线使用时，先[下载项目 ZIP](https://github.com/ElioLai/medical-defib-atlas/archive/refs/heads/main.zip)，解压后双击 `index.html`。脚本、样式和 Three.js 均随仓库提供。推荐使用支持 WebGL 的 Chrome 或 Edge。

## 监护仪专标与原始记录

- [心电监护](https://eliolai.github.io/medical-defib-atlas/particular/index.html#227)和[心电图机](https://eliolai.github.io/medical-defib-atlas/particular/index.html#225/dm)可切换共模、差模与能量减少。差模配置按导联组合选择 P₁，联动显示 P₂、导联设置与重复条件。
- [有创血压](https://eliolai.github.io/medical-defib-atlas/particular/index.html#234)可调整初始输出、恢复时间、相对输出和保持时间。进入[防护与隔膜](https://eliolai.github.io/medical-defib-atlas/particular/index.html#234/barrier)可切换传感器结构，练习峰值判读和隔膜检查。
- [多参数监护](https://eliolai.github.io/medical-defib-atlas/particular/index.html#249)可选择组合模块，另有动态心电、无创血压和脉搏血氧的适用性练习。新版另含 11 道随堂题。
- [原始记录练习](https://eliolai.github.io/medical-defib-atlas/particular/index.html#records)可填写危险电能、恢复时间和能量减少三张表。在心电或有创压演练中打开记录页，可将适用的模拟值带入当前表单。测点、极性、文件声明与模拟读数分别保留，支持 mV / V 与 J / mJ 换算及当前表 CSV 下载。示例是虚构的教学数据，不可用作检测记录。请勿输入患者或客户信息。
- 练习按现行 GB／YY 条文编写。选择「版本与依据」查看国际标准目录、修订件和可对照的印刷页码。仅有目录信息的国际版不参与数值判断。适用版本需按目标市场、预期用途及注册要求另行确认。

本页和专标页面都能通过解压后的仓库目录使用。新版不需要安装依赖或打包。三维页面展示教学仪表，接线逻辑突出主要连接关系。详细电路与规格以受控标准图为准。公开网页不收集填写内容，关闭或刷新页面会清除记录。

## 课堂演示

**三项连播** 用接近三分钟演示每张图当前选定的一组条件，每组均有两种极性。若要覆盖一个案例的其余组合，打开 **工况清单**，从选中组顺序演示。连播不会自动写入成绩或试验数据。

| 试验 | 操作练习 | 观察要点 |
| --- | --- | --- |
| 图 9 · 共模 | 点击监护仪上面的接触箔和下面的金属箔，再点左下 PE 触刀 | 两张箔单独引出。同一功能桥接，PE 接通和断开分组，外部 FE 移除。 |
| 图 10 · 差模 | 点选 LA，切到“患者连接”。切换 ECG 与 IBP 共用案例 | 只有 LA 接到激励端，其余同一应用部分的连接接地。 |
| 图 9、10 · 判读 | 把两个极性的 Y1−Y2 峰值分别调至 1.00 V、1.01 V。打开“演示报警恢复案例” | 先逐个看峰值，再核查基本安全与基本性能。比较音频暂停和预期信号缺失。 |
| 图 11 · 能量减少 | 在 0 Ω 与 5 kΩ 设备等效支路之间切换。暂停在“移除设备”，然后播放至“比较能量” | 同一极性下先接设备测 E1，再移除设备并重新充放测 E2。两次保留无感 100 Ω，分别比较 E1 ≥ 0.90 E2。 |

- 拖动旋转，滚轮或双指缩放。键盘聚焦画面后，可用方向键、加减号和 Home。手动调整镜头后，勾选“镜头跟随”继续自动运镜。
- 点击箔片、选测端子、PE 触刀或导联改变工况。可切换同步接线图，点选一个观察点。没有 WebGL 时自动使用接线图。
- 进度条可拖动，两种极性和各步骤都可跳转。打开全屏后可切换试验项目，按 Esc 返回。
- “判读并记录”会把本组两种极性的示例结果写入本页。刷新前可导出 CSV。勾选清单仅记录核查进度。切换工况会沿用示例参数并清空核查勾选。
- 打开“条款与图解”复核元件、观察点和工程文章的计算差异，完成 18 道随堂练习。公开源码仅列标准印刷页码及出处，不附标准全文或文章插图。

## 使用边界

台架以非永久安装的Ⅰ类网电源监护仪为例。电路板、仪表面板、可拔插端及引线颜色均为教学表达，布置和动画时间不构成试验要求。未模拟高压安全防护、校准、全部设备内部电路或真实报警信号。禁止依据本演示搭建或操作高压设施。具体产品需结合适用标准版本、专用标准、随附文件及受控试验程序评价。

图 9、10 的观察点耦合、Y1−Y2 和恢复结果需要独立评估。图 11 可选理想纯电阻分流模型或手填示例值。两种方式都只用于练习。查看 [图号与程序核对表](VERIFICATION.md) 了解假设、模型、已覆盖的条件及复测方法。

依据 [IEC 60601-1 Ed. 3.2](https://webstore.iec.ch/en/publication/67497) 第 8.5.5 条、图 9～11、表 5 与附录 A。报警补充练习参考 YY 9706.108-2021 第 6 章，另列 [IEC 60601-1-8 含 2020 修订的版本信息](https://webstore.iec.ch/en/publication/67388)。工程示例参考 [MEDTEQ 的防除颤设计与试验文章](https://www.medteq.net/article/iec-60601-1-defibrillator-protection-design-test)。

## 许可

[MIT + Commons Clause 1.0](LICENSE)。允许个人和企业内部使用、修改及分享，可集成到价值主要来自其他独立功能的商业产品中。禁止直接转售或换名出售，也不得对价值全部或主要来自本软件功能的产品或服务收费。分发时保留版权及完整许可声明。

第三方资产保留原许可。

- [Medical Alarm Atlas](https://github.com/ElioLai/medical-alarm-atlas) 的模型工具、仪表面板与基础样式见 [许可](Alarm-Atlas.LICENSE.txt)。
- [Medical EMC Atlas](https://github.com/ElioLai/medical-emc-atlas/tree/949a87e29259a1c9e5bf2ca5e97e0b5057fcabd5) 的实验室资产见 [MIT 许可](vendor/emc-atlas.LICENSE.txt)。
- Three.js 见 [MIT 许可](vendor/three.LICENSE.txt)。
