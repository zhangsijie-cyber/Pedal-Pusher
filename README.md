# Guitar FX Visual Lab

一个基于浏览器的吉他效果器可视化小应用。  
你可以拖拽效果器链路、调节参数、查看输入/输出波形与频谱、导入/导出音色数据，并导出处理后的音频。

## 功能亮点

- 可视化 Pedalboard：支持效果器拖拽排序、启用/旁路、删除与新增
- 多种效果器模块：`Clean Boost`、`EQ`、`Compressor`、`Overdrive`、`Distortion`、`Chorus`、`Delay`、`Reverb`、`Tremolo`、`Wah`、`Phaser`、`Flanger`
- 音色预设：内置多种风格预设，可快速试听
- 音色数据管理：生成/下载/导入 JSON，并支持音色名称
- 音源管理：支持替换外部音源（`WAV/MP3/M4A/OGG`）、一键清除并恢复内置 riff
- 音频导出：离线渲染并下载处理后 WAV
- 可视化分析：输入/输出波形、频谱、叠加对比、输出电平与 Clip Guard 提示
- 中英界面切换：支持页面阅读内容一键中英文切换

## 项目结构

- `index.html`：页面结构与主要 UI
- `style.css`：样式、布局、卡片与可视化外观
- `app.js`：音频处理逻辑、效果器实现、交互与状态管理
- `demo-guitar.wav`（可选）：默认 demo 音源（同级目录）

## 本地运行

推荐使用本地静态服务器运行（避免 `file://` 下浏览器读取限制）：

```bash
# Python 3
python -m http.server 8080
```

然后访问：

- [http://localhost:8080](http://localhost:8080)

> 如果未放置 `demo-guitar.wav`，程序会自动回退到内置合成 riff。

## 上传音源限制

- 支持格式：`WAV` / `MP3` / `M4A` / `OGG`
- 默认大小限制：25MB

## 发布到 GitHub Pages

1. 初始化并提交代码

```bash
git init
git add .
git commit -m "Initial commit: guitar fx visual lab"
```

2. 在 GitHub 创建新仓库（不要勾选初始化 README）
3. 推送代码

```bash
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```

4. 打开仓库 `Settings` -> `Pages`
   - Source: `Deploy from a branch`
   - Branch: `main` / `/ (root)`
5. 保存后等待部署完成，访问：
   - `https://<your-username>.github.io/<repo-name>/`

## 备注

- 该项目使用 Web Audio API，需在现代浏览器中运行。
- 首次播放前，浏览器可能要求用户进行一次点击交互以激活音频上下文（属于正常行为）。
