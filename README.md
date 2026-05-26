# Top Hover Sticky Note

Top Hover Sticky Note 是一个面向 Windows 11 的桌面便签程序。它常驻在系统托盘中，当鼠标指针移动到屏幕顶部边缘时自动弹出，方便用户快速记录临时想法、待办事项、截图和图片素材。便签采用暗色界面，支持自动本地保存，也支持将便签导出为文件并再次打开恢复。

## 项目用途

这个程序适合以下场景：

- 临时记录灵感、待办、命令、网址或会议要点。
- 快速粘贴截图、剪贴板图片或参考图。
- 在不打开大型笔记软件的情况下，随手调出一个轻量便签。
- 将便签内容导出为本地文件，便于备份、迁移或保存多个便签版本。

它的核心目标是“随叫随到”：鼠标移到屏幕顶部就出现，鼠标离开便签区域后自动收起，不打断当前工作流。

## 功能介绍

- 顶部触发弹出：鼠标移动到当前屏幕顶部边缘时，便签窗口自动显示。
- 自动隐藏：鼠标离开便签区域后，程序会自动保存当前内容并隐藏窗口。
- 暗色界面：整体采用暗色设计，适合长时间使用和夜间环境。
- 自动保存：输入文字、粘贴图片、删除内容后都会自动保存到本地。
- 图片粘贴：支持直接使用 `Ctrl+V` 粘贴截图或图片。
- 图片删除：点击图片后可以按 `Delete` / `Backspace` 删除，也可以点击图片右上角的“删除”按钮。
- 图文分离：图片以独立块显示，不会和文字重叠。
- 文件导出：点击“导出”可以保存为 `.sticky-note.json` 便签文件。
- 文件打开：点击“打开”可以读取之前导出的便签文件，并恢复到当前便签中。
- 系统托盘：右下角托盘图标可用于显示、隐藏或退出程序。
- Windows 打包：支持打包为 `dist/win-unpacked` 目录下的 Windows 桌面程序。

## 实现逻辑

程序基于 Electron 实现，分为主进程、预加载脚本和渲染页面三部分。

### 主进程

主进程文件位于 `src/main.js`，负责桌面窗口和系统能力：

- 创建无边框、置顶、透明背景的便签窗口。
- 使用 `screen.getCursorScreenPoint()` 定时获取鼠标位置。
- 当鼠标到达屏幕顶部触发区域时调用 `showNote()` 显示便签。
- 当便签已经显示，并且鼠标离开窗口区域时，通知渲染进程保存内容，然后隐藏窗口。
- 创建系统托盘图标和托盘菜单。
- 使用 Electron 的 `dialog` API 实现便签文件的打开和导出。
- 使用 `app.getPath('userData')` 定位本地自动保存目录。

### 渲染页面

渲染页面由以下文件组成：

- `src/index.html`：便签页面结构。
- `src/styles.css`：暗色界面、编辑器、图片块、按钮和滚动条样式。
- `src/renderer.js`：编辑器交互逻辑。

渲染层主要负责：

- 使用 `contenteditable` 区域实现便签编辑。
- 监听输入、粘贴、删除等操作，并触发自动保存。
- 将粘贴进来的图片转换为 Base64 Data URL，并插入为独立图片块。
- 给图片块添加选中状态和删除按钮。
- 通过预加载脚本调用主进程暴露的保存、导出、打开和隐藏接口。

### 进程通信

`src/preload.js` 使用 Electron 的 `contextBridge` 暴露安全 API：

- `load()`：加载本地自动保存内容。
- `save(note)`：保存当前便签内容。
- `exportFile(note)`：导出便签到指定文件。
- `importFile()`：打开便签文件并读取内容。
- `hide()`：隐藏便签窗口。
- `onFocusEditor(callback)`：窗口显示后聚焦编辑器。
- `onSaveNow(callback)`：窗口隐藏前立即保存。

这样可以保持 `contextIsolation: true`，避免在渲染页面中直接暴露 Node.js 能力。

## 技术栈

- Electron：桌面应用框架，用于创建窗口、托盘、文件对话框和跨进程通信。
- Node.js：运行 Electron 主进程和项目脚本。
- HTML：构建便签页面结构。
- CSS：实现暗色主题、布局、图片块和交互样式。
- JavaScript：实现鼠标触发、自动保存、图片粘贴、文件导入导出等逻辑。
- electron-builder：将项目打包为 Windows 桌面程序。

## 目录结构

```text
sample1/
├─ assets/
│  ├─ icon.ico          # Windows 应用图标
│  ├─ tray.png          # 系统托盘图标
│  └─ tray.svg          # 图标源文件
├─ dist/
│  └─ win-unpacked/     # 打包后的 Windows 程序目录
├─ src/
│  ├─ index.html        # 便签窗口页面
│  ├─ main.js           # Electron 主进程
│  ├─ preload.js        # 安全桥接 API
│  ├─ renderer.js       # 页面交互逻辑
│  └─ styles.css        # 页面样式
├─ package.json         # 项目配置和脚本
├─ package-lock.json    # 依赖锁定文件
└─ README.md            # 项目说明
```

## 安装依赖

在 Windows 11 PowerShell 中进入项目目录：

```powershell
cd D:\program_project\work_codex_project\sample1
```

安装依赖：

```powershell
npm.cmd install
```

如果直接使用 `npm install` 遇到 PowerShell 执行策略问题，可以继续使用 `npm.cmd install`。

## 运行项目

源码开发运行：

```powershell
npm.cmd start
```

运行后程序会常驻系统托盘。把鼠标移动到屏幕顶部边缘，便签会自动弹出。

## 打包项目

打包 Windows 文件夹版程序：

```powershell
npm.cmd run package
```

打包成功后，程序会生成在：

```text
dist/win-unpacked/
```

运行以下文件即可启动：

```text
dist/win-unpacked/Top Hover Sticky Note.exe
```

当前项目使用 `electron-builder --win dir`，生成的是文件夹版 Windows 程序。这样可以避免首次打包时下载 NSIS 便携打包工具失败的问题，更适合在网络受限环境下使用。

## 使用方法

1. 启动程序。
2. 将鼠标移动到屏幕顶部边缘，便签会自动弹出。
3. 在便签中输入文字，内容会自动保存。
4. 使用 `Ctrl+V` 可以粘贴截图或图片。
5. 点击图片后，按 `Delete` / `Backspace` 可以删除图片。
6. 点击图片右上角“删除”按钮，也可以删除图片。
7. 点击“导出”可以将当前便签保存为 `.sticky-note.json` 文件。
8. 点击“打开”可以读取之前导出的便签文件。
9. 鼠标离开便签区域后，便签会自动保存并隐藏。
10. 右下角系统托盘菜单可以显示、隐藏或退出程序。

## 数据保存

程序有两种保存方式。

自动保存：

- 程序会自动将当前便签保存到 Electron 的用户数据目录。
- 文件名为 `note.json`。
- 该文件用于下次启动时自动恢复最近一次内容。

手动导出：

- 点击“导出”可以选择保存位置。
- 导出的文件建议使用 `.sticky-note.json` 后缀。
- 之后点击“打开”选择该文件，即可恢复便签内容。

便签内容以 JSON 格式保存，其中包含 HTML 内容和更新时间。粘贴的图片会以 Base64 Data URL 的形式保存在文件中，因此导出的文件本身就包含图片数据。

## 注意事项

- 如果粘贴很多大图，自动保存文件或导出的 `.sticky-note.json` 文件会变大。
- 如果使用多显示器，便签会根据鼠标所在屏幕居中显示在该屏幕顶部。
- 程序默认无任务栏按钮，主要通过屏幕顶部触发和系统托盘控制。
- 按 `Esc` 或点击“隐藏”可以手动收起便签。

