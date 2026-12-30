# Defib Atlas 离线构建与验收

## 重建分发包

在 Windows 的项目根目录双击 **一键打包.cmd**。脚本优先使用项目的 `.venv\Scripts\python.exe`，否则使用系统 Python。成功后，`离线分发` 中只有以下三个文件。

| 文件 | 交付对象 |
| --- | --- |
| Defib-Atlas.exe | Windows 用户。单文件免安装，使用 WebView2 打开独立窗口 |
| Defib-Atlas.html | 可用浏览器直接打开的完整课程 |
| Defib-Atlas-HTML.zip | 包含上面的 HTML 与中英文 README.txt，便于转发 |

构建机需要 Windows、Python 3.10 或更新版本，以及含 C# 编译器的 .NET Framework 4.6.2 或更新版本。建议使用 Python 3.11 以上。课程本身无需 Python。请先关闭正在运行的分发程序，将自己导出的表格放在其他目录。若发现分发目录中混有其他文件，构建会保留现场并提示处理。

在本项目已经缓存 SDK 的电脑上，以下命令全程不需要网络。

```powershell
.\一键打包.cmd --offline
python -B -X utf8 tools\verify_portable.py --chrome
```

也可以使用 `.\一键打包.cmd --offline --verify` 一次重建并执行默认验证。只有生成 HTML 的需求时，使用 `python -B standalone.py`，输出在 `dist\Defib-Atlas.html`。这与三个分发文件共用同一个网页构建器。

## 新的构建机

首次执行 `python -B tools\build_portable.py` 可由构建机从 NuGet 下载一次固定版本的 Microsoft.Web.WebView2 SDK。脚本仅接受已核对 SHA-256 的包。该依赖保存在项目的 `.portable-cache` 中。也可用 Alarm Atlas 的同版本缓存或其他已取得的原始包初始化离线构建机。

```powershell
python -B tools\build_portable.py --offline --sdk-package 'Microsoft.Web.WebView2.1.0.4402.50.nupkg'
```

参数可指定包的完整路径。更新 SDK 时需同时核对包版本、校验值、.NET 目标、架构目录和许可声明。接收方只需一份交付文件，不需要这个 SDK 缓存。

## 课程维护

- 通标入口为 `index.html`，专标入口为 `particular/index.html`。业务逻辑、Three.js、台架模型、图标、交互与记录渲染均来自原项目。当前课程语言为中文，保留原有英文术语。ZIP 内含中英文使用说明。
- `portable_page.py` 校验两个入口的脚本和样式顺序，每个公共库仅嵌入一次。当前页面按需载入对应的业务脚本。视图切换仍在同一个文件中完成。在线页面继续使用原有清单和图标，离线文件无需请求清单或安装服务工作线程。
- `desktop/desktop.js` 和 `desktop/desktop.css` 提供离线菜单、页面切换和本机保存。`desktop/lab-session.js` 与 `desktop/special-session.js` 读取并校验两部分课程的状态。更新字段选项、课程标识或练习结构时，请同时更新恢复与测试逻辑。
- 版本取构建日期。发版前修改 `desktop/changes.json` 中的更新说明。说明同时出现在 EXE 和 HTML。网页与 ZIP 可直接比较，EXE 由系统编译器生成，验证时逐项检查其嵌入资源。
- 新增静态脚本或样式时，在 `portable_page.py` 的清单中明确列出。替换图标或第三方资产时，先核对来源、许可与内容，再更新批准列表中的校验值。未列入清单的文件不会因放在同一目录而被收集。切勿把私人资料、未经授权图片、真实表格内容或文档编码放入脚本。
- Windows 宿主改编自 Medical Alarm Atlas，保留 [Alarm Atlas 许可](../Alarm-Atlas.LICENSE.txt)。WebView2 SDK 自带许可及 NOTICE 随 EXE 嵌入。浏览器版保留本项目、Three.js、EMC Atlas 和 Alarm Atlas 的声明。

## 数据边界

EXE 用 WebView2 在进程内响应 `defib-atlas.invalid` 这个本地保留域名的文档请求。没有本地 HTTP 服务器或监听端口。课程运行不使用数据库、外部接口或实验仪器。内嵌运行库加载器支持 x86、x64 和 ARM64，实际需要电脑上已有可用的 WebView2 Runtime。程序不会自行下载运行时。缺少 WebView2 时，可用浏览器打开 HTML。

程序数据放在当前用户的 `%LOCALAPPDATA%\Defib Atlas` 目录。原生加载器首次运行时会释放到该目录，无需向 EXE 所在目录写入文件。HTML 使用对应路径下的浏览器本机存储。离线版只保存本课程的进度、设置和模拟记录。系统阻止本机存储时会提示先导出，仍可使用课程。公共电脑使用后请在离线菜单清除进度。此操作保留已导出的 CSV 文件及其他应用的数据。

**另存单文件网页** 使用构建时的完整课件内容。核对副本时直接比较字节。CSV 为用户主动导出的独立文件，含手填内容，不放进分发包。构建目录与 SDK 缓存均由 Git 忽略。若更新涉及新的外部资料，应对其单独进行版权和隐私复核。

## 自动验收

验收机需安装 PowerShell 7、Python 的 `playwright` 和 `pywin32`、Edge 及 WebView2。加 `--chrome` 时还需 Chrome。验证器使用随机临时目录，桌面测试会短暂出现独立程序和另存窗口。测试专用的调试连接只指向新建的临时 WebView2 配置，不连接日常浏览器。

```powershell
python -B tools\verify_portable.py --files-only
python -B tools\verify_portable.py --only chrome
python -B tools\verify_portable.py --only msedge
python -B tools\verify_portable.py --only desktop
```

- 文件检查会重新生成课件，对照 ZIP 的全部条目、实际 EXE 的资源表、运行库、图标、版权声明和 Git 忽略状态。
- 浏览器验证从 ZIP 提取并改名网页。断网后从新配置启动，关闭并重新启动两次，核对通标、七类专标、两套答题状态、记录草稿及 CSV、单文件分享和清除进度。再用另一份干净配置禁用 WebGL，验证副本的接线图与空白进度。
- 桌面验证将 EXE 单独复制到带中文、空格和井号的目录。仅对该次进程限制名称解析、启用临时本机测试端点并隔离配置。验证三次启动、两类 CSV 和 Windows 原生另存对话框，不改变系统网络设置。最后单独模拟 WebView2 不可用，验证程序显示浏览器打开提示，选择“否”后正常退出且不写出网页。
- 以上是教学软件的功能验证。示意读数均为模拟值，不能用作实际检验结论。
