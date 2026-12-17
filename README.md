# USY Project Studio · USY 项目制教学桌面工作平台

> 基于 **Electron + React + Ant Design** 的桌面端实训项目管理应用，用于管理教学实训项目、任务清单与完成进度，数据全部保存在本机，离线可用。

## 功能特性

- **工作台首页**：实训项目总数、任务总数、已完成任务、整体完成率，以及「实训项目推进进度看板」。
- **项目管理**：新建 / 编辑 / 删除实训项目，支持调用 Windows 原生文件夹选择窗口关联本地项目目录，并可一键在资源管理器中打开该目录。
- **任务管理**：待办任务清单的添加、勾选完成、删除，支持按 Enter 快速添加。
- **本地数据持久化**：数据保存在 `%APPDATA%\usy-project-studio\usy-data.json`；采用「先写临时文件再改名」的原子写入，覆盖前自动留存 `.bak` 备份，主文件损坏时自动回退备份，读不到时保持原文件不动。
- **桌面端细节**：自定义窗口/任务栏图标、窗口最小尺寸限制、`AppUserModelId` 与打包配置一致（任务栏分组与快捷方式正确）、外部链接交由默认浏览器打开。

## 技术栈

| 分类 | 选型 |
| --- | --- |
| 桌面框架 | Electron 44 |
| 构建工具 | electron-vite 6 + Vite 8 |
| 界面 | React 19 + Ant Design 6 + @ant-design/icons |
| 打包 | electron-builder 26（NSIS / dmg / AppImage·snap·deb） |
| 代码规范 | ESLint 9 + Prettier 3 |

## 目录结构

```
.
├── build/                     # 打包资源：icon.ico / icon.icns / icon.png、entitlements.mac.plist
├── resources/                 # 运行时资源（asarUnpack 解包），应用窗口图标 icon.png
├── src
│   ├── main/index.js          # 主进程：窗口创建、原生对话框、资源管理器唤起、数据读写 IPC
│   ├── preload/index.js       # 预加载脚本：contextBridge 暴露 window.api
│   └── renderer/              # 渲染进程（React）
│       └── src
│           ├── App.jsx        # 页面切换 + 数据加载/持久化
│           ├── components/Sidebar.jsx
│           └── pages/         # Dashboard 工作台 / Projects 项目管理 / Tasks 任务管理
├── electron-builder.yml       # 打包配置
├── electron.vite.config.mjs
└── package.json
```

## 开发与运行

```bash
# 安装依赖
npm install

# 开发模式（热更新）
npm run dev

# 代码检查 / 格式化
npm run lint
npm run format
```

## 打包 Windows 应用

```bash
# 1) 绿色免安装版（--dir）
npm run build:unpack
# 产物：dist/win-unpacked/usy-project-studio.exe，双击即可运行

# 2) NSIS 安装包
npm run build:win
# 产物：dist/usy-project-studio-1.0.0-setup.exe
```

安装包特性（见 `electron-builder.yml` 的 `nsis` 段）：非一键安装、允许自选安装目录、创建桌面快捷方式、安装/卸载程序图标统一使用 `build/icon.ico`。

其他平台：

```bash
npm run build:mac     # dmg
npm run build:linux   # AppImage / snap / deb
```

## 打包配置要点（electron-builder.yml）

| 配置 | 值 | 说明 |
| --- | --- | --- |
| `appId` | `com.usy.projectstudio` | 与主进程 `setAppUserModelId` 保持一致 |
| `productName` | `USY Project Studio` | 安装后显示的名称 |
| `win.executableName` | `usy-project-studio` | 可执行文件名 |
| `files` | 排除 `src`、配置类文件、`.env`、锁文件 | 只把 `out/` 产物打进包 |
| `asarUnpack` | `resources/**` | 资源解包，供窗口图标读取 |
| `npmRebuild` | `false` | 无需原生模块重编译 |
| `electronDownload.mirror` | `https://npmmirror.com/mirrors/electron/` | 国内镜像加速 Electron 下载 |

**替换 logo**：Windows 用 `build/icon.ico`，macOS 用 `build/icon.icns`，Linux 用 `build/icon.png`；侧边栏图标为 `src/renderer/src/assets/pic2.png`，窗口图标为 `resources/icon.png`。替换后重新执行打包命令即可。

## 数据文件

- 路径：`%APPDATA%\usy-project-studio\usy-data.json`
- 备份：同目录下的 `usy-data.json.bak`（每次写入前的上一份有效数据）
- 该目录固定不随应用改名或打包方式变化，升级后历史数据不会“换位置消失”。

## 版本库说明

`node_modules/`、`out/`、`dist/` 已在 `.gitignore` 中排除，不纳入版本管理：

- `out/`、`dist/` 是构建产物，可由 `npm run build:win` 随时重新生成；
- 安装包体积约 130 MB，超过 GitHub 单文件 100 MB 的限制，无法直接推送。

克隆仓库后按上面的「安装依赖 → 打包」步骤即可在本机产出同样的绿色版与安装包。

## License

MIT
