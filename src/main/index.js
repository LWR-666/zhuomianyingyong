import { app, shell, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { promises as fs, existsSync, statSync } from 'fs'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'

// 应用基础信息：与 electron-builder.yml 中的 appId / productName 保持一致
const yingyongMingcheng = 'USY 项目制教学桌面工作平台'
const yingyongId = 'com.usy.projectstudio'

// 本地数据目录固定为 %APPDATA%\usy-project-studio
// 不直接用 app.getPath('userData')，这样将来即使改应用名或换打包方式，
// 历史数据也不会“换位置消失”，始终读同一份 usy-data.json
const shujuMulu = join(app.getPath('appData'), 'usy-project-studio')
const shujuWenjianLujing = join(shujuMulu, 'usy-data.json')
const beifenWenjianLujing = `${shujuWenjianLujing}.bak`

// 默认初始项目数据（首次运行没有本地文件时初始化为空列表）
const chushiXiangmuShuju = []

// 安全落盘：先写临时文件再改名替换，避免写到一半崩溃/断电把 JSON 写坏
async function xieruShujuWenjian(neirong) {
  const linshiLujing = `${shujuWenjianLujing}.tmp`
  await fs.mkdir(shujuMulu, { recursive: true })
  await fs.writeFile(linshiLujing, neirong, 'utf-8')
  // 覆盖前先把上一份有效数据留一份 .bak 备份
  if (existsSync(shujuWenjianLujing)) {
    await fs.copyFile(shujuWenjianLujing, beifenWenjianLujing).catch(() => {})
  }
  await fs.rename(linshiLujing, shujuWenjianLujing)
}

// 注册系统底层 IPC 处理函数（遵循 ltb-backend-style 规范）
function zhuceXitongIpc() {
  // 1. 调用 Windows 原生文件夹选择窗口
  ipcMain.handle('dialog:selectFolder', async () => {
    console.log('+++++++', '主进程接收到原生文件夹选择请求')
    const jieguo = await dialog.showOpenDialog({
      properties: ['openDirectory', 'createDirectory'],
      title: '选择本地实训项目所在文件夹'
    })

    if (jieguo.canceled || !jieguo.filePaths.length) {
      console.log('+++++++', '用户取消了文件夹选择')
      return ''
    }

    const xuanzhongLujing = jieguo.filePaths[0]
    console.log('+++++++', '用户选中文件夹路径：', xuanzhongLujing)
    return xuanzhongLujing
  })

  // 2. 唤起 Windows 资源管理器打开指定目录
  ipcMain.handle('shell:openFolder', async (_, mubiaoLujing) => {
    console.log('*-*-*-*', '主进程接收到唤起文件夹请求：', mubiaoLujing)
    if (!mubiaoLujing || mubiaoLujing === '待关联本地文件夹') {
      return { success: false, message: '尚未关联有效的本地项目文件夹路径！' }
    }

    try {
      // 打开前先确认目标文件夹仍然存在，给出比系统报错更友好的提示
      if (!existsSync(mubiaoLujing)) {
        return { success: false, message: '该文件夹已不存在，可能被移动或删除了' }
      }
      if (!statSync(mubiaoLujing).isDirectory()) {
        return { success: false, message: '目标路径不是文件夹' }
      }

      const cuowuXinxi = await shell.openPath(mubiaoLujing)
      if (cuowuXinxi) {
        console.log('*-*-*-*', '唤起文件夹失败：', cuowuXinxi)
        return { success: false, message: cuowuXinxi }
      }
      console.log('*-*-*-*', '已成功在 Windows 资源管理器中打开：', mubiaoLujing)
      return { success: true }
    } catch (err) {
      console.log('*-*-*-*', '打开文件夹发生异常：', err)
      return { success: false, message: err.message }
    }
  })

  // 3. 从本地磁盘读取项目与任务 JSON 数据（主文件损坏时自动回退到 .bak 备份）
  ipcMain.handle('data:load', async () => {
    console.log('-------', '主进程读取本地数据文件：', shujuWenjianLujing)

    // 依次尝试：主数据文件 → 上一次写入前的备份文件
    const houxuanLujing = [shujuWenjianLujing, beifenWenjianLujing]
    for (const lujing of houxuanLujing) {
      if (!existsSync(lujing)) {
        continue
      }
      try {
        const wenjianNgr = await fs.readFile(lujing, 'utf-8')
        const jiexiShuju = JSON.parse(wenjianNgr)
        if (!Array.isArray(jiexiShuju)) {
          console.log('-------', '数据内容不是数组，跳过该文件：', lujing)
          continue
        }
        console.log(
          '-------',
          '成功读取本地数据，项目条数：',
          jiexiShuju.length,
          '| 来源：',
          lujing
        )
        return jiexiShuju
      } catch (err) {
        console.log('-------', '该文件读取或解析失败，尝试下一个候选：', lujing, err.message)
      }
    }

    // 只有首次运行（两个文件都不存在）才创建初始数据文件；
    // 文件存在但已损坏时只提示、不覆盖，避免把还能抢救的数据直接清空
    if (!existsSync(shujuWenjianLujing) && !existsSync(beifenWenjianLujing)) {
      console.log('-------', '本地数据文件尚不存在，创建并写入初始数据')
      await xieruShujuWenjian(JSON.stringify(chushiXiangmuShuju, null, 2)).catch((err) => {
        console.log('-------', '初始化数据文件失败：', err.message)
      })
    } else {
      console.log('-------', '本地数据文件不可用，本次返回空数据（原文件保持不动）')
    }

    return chushiXiangmuShuju
  })

  // 4. 将最新项目与任务数据安全保存到本地磁盘
  ipcMain.handle('data:save', async (_, xiangmuLiebiao) => {
    console.log('=======', '主进程开始保存数据到本地文件：', shujuWenjianLujing)

    // 基础结构校验：只接受数组，避免脏数据把本地文件写坏
    if (!Array.isArray(xiangmuLiebiao)) {
      console.log('=======', '保存失败：传入的数据不是数组')
      return { success: false, message: '项目数据格式不合法（应为数组）' }
    }

    try {
      await xieruShujuWenjian(JSON.stringify(xiangmuLiebiao, null, 2))
      console.log('=======', '本地数据保存成功，项目总数：', xiangmuLiebiao.length)
      return { success: true }
    } catch (err) {
      console.log('=======', '本地数据保存失败：', err)
      return { success: false, message: err.message }
    }
  })
}

function createWindow() {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    // 桌面端细节：限制最小尺寸，避免窗口被拖得极小时布局挤成一团
    minWidth: 1024,
    minHeight: 700,
    show: false,
    // 窗口标题与任务栏名称（页面里的 <title> 会覆盖成同一个中文名）
    title: yingyongMingcheng,
    // 窗口 / 任务栏图标：所有平台都带上，不再显示 Electron 默认图标
    icon,
    // 首屏底色与界面一致，避免加载瞬间白屏闪烁
    backgroundColor: '#f5f5f5',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows（必须与 electron-builder 的 appId 一致，
  // 否则任务栏分组、桌面通知归属、快捷方式固定都会不正确）
  electronApp.setAppUserModelId(yingyongId)

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // 注册主进程与系统底层 IPC 通信处理器
  zhuceXitongIpc()

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
