# 素材与署名

[MIT 许可](LICENSE)适用于本仓库内 Josian 创作的代码、模型、贴图、图文和音效。下面列出的第三方作品保留各自的许可。分发包含这些文件的版本时，请保留相应的版权、许可和来源说明。

| 内容 | 位置 | 作者与许可 |
| --- | --- | --- |
| Three.js r160 | [three.module.js](docs/vendor/three/build/three.module.js) | Three.js Authors，[MIT](docs/licenses/three.txt) |
| Noto Sans SC 字体子集 | [NotoSansSC-Subset.ttf](docs/fonts/NotoSansSC-Subset.ttf) | Adobe 等，按 [SIL Open Font License 1.1](docs/fonts/OFL-NotoSansSC.txt) 分发。为游戏界面裁剪字形并固定字重，子集内部命名为 PajiUI。 |
| 包装声音 | `docs/assets/audio/bag*.mp3` | soerena 的 Plastic Bag，源录音由作者贡献给公有领域。游戏中做了截取、均衡和混音，[来源与说明](docs/licenses/packaging.txt)。 |
| 表情糖的部分实录回应 | 各资源目录中的 `line*.mp3` | 署名和文件对应关系见[实录清单](docs/licenses/field-recordings.txt)，原录音为 CC0 1.0，游戏版做了剪辑与混音。实际启用的片段见[编号表](docs/recorded.js)。 |

## 公开版的取舍

- 公开版表情糖使用[参数化造型脚本](tools/candies.py)生成网格、表情、命中范围和内部填充。模型键保持稳定，便于沿用手感和交互参数。
- 仓库只分发运行所需的模型数据与公开版资源。原始 Blender 工程、制作参考视频、旧表情图、个人录音和原始工程压缩包没有随仓库发布。
- 浏览器入口使用[独立适配代码](docs/browser.js)。可选的小站工程生成器会读取开发者本地提供的 SDK，构建目录位于已忽略的 `.local/` 内。
- [播放量截图](media/douyin-plays.png)由作者提供，仅用于展示抖音小站的作品数据。平台界面、商标、账户及第三方 SDK 均不在本仓库的 MIT 许可范围内。
