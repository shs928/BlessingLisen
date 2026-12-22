<div align="center">
  <img src="./design/logo.png" alt="聆记 Lisen Logo" width="128" height="128" />
  <h1>聆记 · BlessingLisen</h1>
  <p><strong>轻量、美观、隐私优先的跨平台音视频转文字、AI 字幕与智能纪要桌面工具</strong></p>
  <p>
    <a href="https://github.com/shs928/BlessingLisen/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-F43F5E.svg" alt="MIT License" /></a>
    <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS-FB7185.svg" alt="Platform" />
    <img src="https://img.shields.io/badge/Stack-Tauri%20v2%20%2B%20Rust%20%2B%20React%2019-FB923C.svg" alt="Tech Stack" />
  </p>
</div>

---

**聆记（Lisen）** 是一款基于 Tauri v2 + Rust + React 构建的本地优先桌面应用，面向个人效率、课程学习、会议记录与视频字幕制作场景。所有语音转写均在本地完成，支持 GPU/CPU 加速，体积轻巧、界面简洁，并针对中文与国内网络环境做了开箱即用优化。

## 快速安装（支持 Windows & macOS）

### 方式一：GitHub Releases 官方下载（Win / macOS 全套）
前往 [GitHub Releases v1.0.0](https://github.com/shs928/BlessingLisen/releases/tag/v1.0.0) 按系统下载（均已内置转写引擎、FFmpeg 与 `yt-dlp`）：

| 适用系统 | 安装包文件 | 说明 |
| :--- | :--- | :--- |
| **Windows 10/11（64位）** | [Lisen_1.0.0_x64-setup.exe](https://github.com/shs928/BlessingLisen/releases/download/v1.0.0/Lisen_1.0.0_x64-setup.exe) | 双击安装；如遇 SmartScreen 弹窗点「更多信息 → 仍要运行」 |
| **macOS 全系苹果 M 芯片（M1～M5/M6 等 ARM64）** | [Lisen_1.0.0_aarch64.dmg](https://github.com/shs928/BlessingLisen/releases/download/v1.0.0/Lisen_1.0.0_aarch64.dmg) | 拖入「应用程序」；首次打开若提示未签名执行 `xattr -cr /Applications/Lisen.app` |
| **macOS Intel 芯片（x86_64）** | [Lisen_1.0.0_x64.dmg](https://github.com/shs928/BlessingLisen/releases/download/v1.0.0/Lisen_1.0.0_x64.dmg) | 同上 |

### 方式二：国内高速直链（无需访问 GitHub）
- **Windows 安装包（x64，约 66 MB）**：  
  [点击直接下载 Lisen_1.0.0_x64-setup.exe](https://blessing-lisen-1300082239.cos.ap-guangzhou.myqcloud.com/releases/Lisen_1.0.0_x64-setup.exe)
- **默认语音模型（Whisper Large v3 Turbo，约 1.51 GB，首次打开软件也会自动走此国内直链高速下载）**：  
  [离线模型直链 ggml-large-v3-turbo.bin](https://blessing-lisen-1300082239.cos.ap-guangzhou.myqcloud.com/models/ggml-large-v3-turbo.bin)

> 安装后无需科学上网即可完成首次模型下载与 B站视频链接直转；如需纯离线使用，将上述 `.bin` 模型放入软件「设置 → 模型 → 模型文件夹」即可。
>
> 📖 **完整图文使用说明书（含 8 张全流程界面截图、AI 配置与 FAQ）**：请查看 [docs/USER_GUIDE.md](./docs/USER_GUIDE.md)

## 核心特性

### 1. 本地音视频出字幕 & 字幕合成
- **离线高精度转写**：支持 Whisper（Large v3 Turbo 等）、Parakeet、SenseVoice 等多类本地 GGML/GGUF 模型，支持单文件与批量文件夹队列处理。
- **AI 字幕校对**：支持自定义专有名词词表（人名、术语、品牌名），批量修正同音错别字与标点断句，并支持一键撤销还原。
- **AI 双语翻译**：内置批量字幕翻译，支持界面双语对照展示与检索，导出时可自由选择「原文 / 译文 / 双语」。
- **多格式导出 & 视频合成**：支持导出 `SRT`、`VTT`、`ASS`、`TXT`、`DOCX`、`PDF`、`HTML`、`JSON`，并内置 FFmpeg 一键将字幕**快速封装为软字幕（无损秒级）**或**烧录为硬字幕视频**。

### 2. 会议 / 课程录音 + AI 总结笔记
- **系统音频 + 麦克风混录**：支持本地会议、网课、播客实时录音并自动转写，内置多说话人分离与自定义发言人名称。
- **AI 笔记与问答**：内置「会议纪要」「课程笔记」「视频章节」「思维导图大纲」等常用模板，支持基于转写内容进行自由提问。
- **可点击时间戳 & 宽屏对照**：AI 总结中的 `[MM:SS]` / `[HH:MM:SS]` 时间戳支持点击直接跳转播放器对应位置；宽屏下支持「左侧原文 + 右侧 AI 总结」分栏视图。

### 3. B站 / YouTube 等在线链接直转
- **链接直转**：粘贴 B站、YouTube、TikTok 等主流音视频链接即可自动提取音频并转写，支持多条链接批量排队。
- **真实标题完整保留**：自动获取视频原始标题（完整支持中文与 Emoji，无 Windows 乱码问题）。
- **浏览器 Cookie 支持**：支持直接读取 Chrome / Edge / Firefox / Safari / Brave 浏览器 Cookie，轻松处理需登录或高画质音视频。

### 4. 中文体验与国内环境优化
- **全中文开箱即用**：默认简体中文界面与 Windows 简体中文安装向导，同时保留多语言切换。
- **模型下载镜像加速**：默认启用 `hf-mirror.com` 国内镜像加速，失败时自动回退官方源，支持断点续传与 SHA-256 校验。
- **国产大模型一键预设**：AI 设置页内置 **DeepSeek、通义千问（Qwen）、智谱 GLM、Kimi（Moonshot）、硅基流动、OpenRouter、OpenAI** 等 OpenAI 兼容接口预设，也支持 Ollama 本地模型。
- **纯粹本地、无打扰**：无内置遥测打点，无后台自动更新与测试版弹窗打扰。

---

## 本地开发与打包

### 环境要求
- [Node.js](https://nodejs.org/) >= 20 & [pnpm](https://pnpm.io/) >= 10
- [Rust](https://www.rust-lang.org/)（stable 工具链）
- [Python 3](https://www.python.org/) & [uv](https://docs.astral.sh/uv/)（用于辅助脚本与 i18n 检查）
- Windows：Visual Studio Build Tools（Desktop development with C++）
- macOS：Xcode Command Line Tools

### 1. 克隆仓库并安装前端依赖

```bash
git clone https://github.com/shs928/BlessingLisen.git
cd BlessingLisen/desktop
pnpm install
```

### 2. 准备本地转写引擎与 FFmpeg Sidecar

桌面端运行时需要 `vibe-server` 与 `ffmpeg` 两个平台侧车二进制文件，放置在 `desktop/src-tauri/binaries/` 目录中（按 Tauri Target Triple 命名）：

- **Windows (x64)**：
  - `desktop/src-tauri/binaries/vibe-server-x86_64-pc-windows-msvc.exe`
  - `desktop/src-tauri/binaries/ffmpeg-x86_64-pc-windows-msvc.exe`
  - `desktop/src-tauri/binaries/yt-dlp-x86_64-pc-windows-msvc.exe`（内置后无需联网访问 GitHub 下载）
- **macOS (Apple Silicon 全系 M 芯片)**：
  - `desktop/src-tauri/binaries/vibe-server-aarch64-apple-darwin`
  - `desktop/src-tauri/binaries/ffmpeg-aarch64-apple-darwin`
  - `desktop/src-tauri/binaries/yt-dlp-aarch64-apple-darwin`
- **macOS (Intel)**：
  - `desktop/src-tauri/binaries/vibe-server-x86_64-apple-darwin`
  - `desktop/src-tauri/binaries/ffmpeg-x86_64-apple-darwin`
  - `desktop/src-tauri/binaries/yt-dlp-x86_64-apple-darwin`

也可运行仓库内的脚本自动拉取对应平台的预编译引擎（版本号见 `.server-version`），或从 `server/` 目录自行从源码编译。

### 3. 启动开发环境

```bash
cd desktop
pnpm exec tauri dev
```

### 4. 构建安装包

```bash
# Windows (NSIS .exe 安装包)
cd desktop
pnpm exec tauri build --bundles nsis

# macOS (.dmg / .app)
cd desktop
pnpm exec tauri build --bundles dmg,app
```

打包产物位于仓库根目录的 `target/release/bundle/` 下：
- Windows：`target/release/bundle/nsis/Lisen_1.0.0_x64-setup.exe`
- macOS：`target/release/bundle/dmg/Lisen_1.0.0_*.dmg`

---

## 测试与代码检查

```bash
# 前端构建、单测与 Lint
cd desktop
pnpm build
pnpm test
pnpm lint

# Rust 单元测试与 Clippy
cd ..
cargo test
cargo clippy --all-targets -- -D warnings

# 多语言完整性校验
uv run scripts/check_i18n.py
```

---

## 目录结构

```text
BlessingLisen/
├── desktop/                 # Tauri v2 桌面端（React 19 + Tailwind v4 + Rust）
│   ├── src/                 # 前端界面、AI 字幕工具、导出与状态管理
│   └── src-tauri/           # Rust 后端命令、录音、yt-dlp、FFmpeg 字幕合成
├── crates/                  # 会议检测等共享 Rust Crate
├── server/                  # 本地语音推理服务（Whisper / Parakeet / Diarization）
├── i18n/desktop/            # 桌面端多语言词条（默认 zh-CN）
├── design/                  # 应用图标母版与视觉资源
└── scripts/                 # 辅助脚本（i18n 检查等）
```

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源。
项目在开源生态基础之上进行二次开发与深度定制，感谢 [whisper.cpp](https://github.com/ggml-org/whisper.cpp)、[Tauri](https://tauri.app/)、[FFmpeg](https://ffmpeg.org/)、[yt-dlp](https://github.com/yt-dlp/yt-dlp) 以及上游开源社区的贡献。

欢迎通过 [Issues](https://github.com/shs928/BlessingLisen/issues) 提交问题反馈或功能建议！
