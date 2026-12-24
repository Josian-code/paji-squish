# 从一瓣橘子开始改手感

[返回游戏介绍](README.md)　·　[在线试玩](https://josian-code.github.io/paji-squish/)　·　[素材与署名](THIRD_PARTY.md)

游戏直接运行在浏览器里。[docs](docs/) 是完整的网站目录，入口为 [index.html](docs/index.html)。本地用 Node.js 20 或更高版本，在仓库根目录执行 `npm start`，打开 [本地游戏](http://127.0.0.1:4173/)。端口被占用时可以用 `PORT=4174 npm start`。改完文件刷新页面即可。

## 试一次小改动

1. 打开「收藏册 → 全部图鉴」，找到橘瓣冻。将「调手感 → 材质」切到「原配」，按开一瓣，向右推一下夹心。
2. 在 [centres.js](docs/centres.js) 的 `fillings` 对象里找到 `citrus`。这一行依次是名称、材质类型、主色、副色、副色占比和固形物参数。
3. 把这一行改成下面的示例，保存后刷新，再沿同一路径推一次。看看夹心铺开的距离、折回时的厚度和颗粒感有什么变化。

```js
citrus: ['橙肉冰沙', 'slush', 0xff8606, 0xffce33, 36, 78],
```

想还原时把名称改回「橙肉软冻」，类型改回 `'gel'`，最后一个数改回 `68`。如果选择了自定义材质，`fillingFor` 会优先读 `custom`。只改一款时保留 `base` 里的共用参数，以免影响同类夹心。网页字体经过裁剪，加入新标题后请检查每个字是否正常显示。

## 从手指到画面

| 想看什么 | 从哪里读 |
| --- | --- |
| 页面与场景 | [browser.js](docs/browser.js) 处理浏览器存档、触摸和安全区。[main.js](docs/main.js) 组织渲染、资源与输入。[detail.js](docs/scenes/detail.js) 管理游玩、图鉴和手作界面。 |
| 轻点、蓄力和撕开 | [toy.js](docs/toy.js) 更新单只捏捏的状态。[feel.js](docs/feel.js) 将手感选项和 [profiles.js](docs/profiles.js) 中的默认参数合并。 |
| 形状和夹心 | [lattice.js](docs/lattice.js) 读取模型。[molds.js](docs/molds.js) 记录填充柱与破裂分区，[inserts.js](docs/inserts.js) 记录厚度和两层的交界。[pulp.js](docs/pulp.js) 负责夹心运动。 |
| 破壳和混色 | [shellDepth.js](docs/shellDepth.js)、[moldSurface.js](docs/moldSurface.js) 和 [volumeSurface.js](docs/volumeSurface.js) 处理表面。[fragments.js](docs/fragments.js) 和 [inclusions.js](docs/inclusions.js) 处理碎屑。 |
| 动作反馈 | [sound.js](docs/sound.js) 选择和播放音效。果冻九宫格的键音和脆皮声可以分别检查。 |
| 作品和收藏 | [collection.js](docs/collection.js) 管理配方码，[likes.js](docs/likes.js) 保存喜欢的搭配，[archive.js](docs/archive.js) 统一读写存档。 |

网页存档键为 `paji-squish:archive:1`。测试空存档时可以新开一个隐私窗口，保留原来的收藏。四位码只查询当前存档中的配方。网页默认没有联网作品库。

## 用 Blender 查看模型

[模型键列表](tools/catalog.json) 与 [图鉴](docs/catalog.js) 的顺序相同。找到 `jellykey`（果冻九宫格）、`citrus`（橘瓣冻）或 `paw`（莓心猫爪）后，运行以下命令。macOS 可将 `blender` 换成 `/Applications/Blender.app/Contents/MacOS/Blender`。

```bash
blender --background --factory-startup --python-exit-code 1 \
  --python tools/import-blender.py -- jellykey --output .local/jelly.blend

blender --background --factory-startup --python-exit-code 1 \
  --python tools/import-blender.py -- paw --pose 2 --output .local/paw2.blend
```

[导入工具](tools/import-blender.py) 读取游戏里的量化网格和 PNG 贴图，重建一份可编辑的场景。默认姿态为 `0`，另一套为 `2`。输出文件必须使用新路径。打开生成的文件，切换到材质预览即可查看外壳。在大纲视图里显示名称结尾为 `filling` 的对象，再按 `Alt + Z` 开启透视，可以看到按破裂分区分组的填充柱。

仓库包含游戏运行时数据。原始雕刻工程没有随附，导入工具只负责从游戏导入 Blender。在 Blender 里编辑后，网页仍会读取仓库中的 `.bin` 和 `.png`。

### 重新生成 16 款表情糖

若只想玩游戏或查看其他模型，可以跳过这一步。[candies.py](tools/candies.py) 读取现有的分包表、分区锚点和图鉴，通过同一个轮廓函数生成两套网格、贴图及命中区域。下面的命令会更新受版本控制的资源，请先保留自己的修改。

```bash
python3 -m venv .local/venv
.local/venv/bin/python -m pip install numpy "Pillow>=9.1"
.local/venv/bin/python tools/candies.py
.local/venv/bin/python tools/web-images.py
git diff --stat -- docs
node --test tests/assets.test.mjs
```

生成范围是索引 27 到 42 的模型和贴图、`castSpans.js`、`molds.js`、`inserts.js` 和 `detail/assets/catalog.png`。[web-images.py](tools/web-images.py) 使用支持 WebP 的 Pillow 更新 `docs/web/` 中的网页贴图，含图鉴缩略图。浏览器加载 WebP 失败时会重试原 PNG。小站直接使用 PNG。不同版本的图像编码器可能产生不同的图片文件。调整款式时请保持已有编号稳定，存档和素材表都引用这些编号。

## 验证修改

```bash
node --test tests/assets.test.mjs tests/archive.test.mjs
node --test tests/controls.test.mjs
npm test
```

第一行快速检查素材、模型顺序、实录清单和存档。第二行检查九宫格声音、收藏、切换和每款的首次触碰。最后一行运行全部测试，包括边缘破壳、双指拉开、夹心覆盖和爆开后的操作。

浏览器里再做一次手动检查。以下四张图可以点开看全屏。

<p align="center">
  <a href="media/jelly.jpg"><img src="media/jelly.jpg" width="23%" alt="初始九宫格"></a>
  <a href="media/tap.jpg"><img src="media/tap.jpg" width="23%" alt="沿对角线逐格戳破"></a>
  <a href="media/pair.jpg"><img src="media/pair.jpg" width="23%" alt="双指分开"></a>
  <a href="media/swirl.jpg"><img src="media/swirl.jpg" width="23%" alt="夹心折回混色"></a>
</p>

- 轻点三个角落，检查裂口和声音是否跟随触点。长按另一格，观察下方竖线和爆开时机。
- 双指向两边拉开，松手后把夹心推回来。打开调手感，分别试捏纯脆和厚冰沙。
- 收藏一款，再做一只自己的捏捏并保存。刷新网页，检查收藏和配方能否找回。

## 发布方式

**网页**　将静态站点根目录指向 `docs/`。本仓库的 GitHub Pages 使用 `main` 分支下的 `/docs`。保留相对路径、大小写和 `.nojekyll`，使模型、音效及模块可以从子路径加载。

**抖音小站**　若已具备官方 SDK 和对应的开发工具，可在本地生成独立的工程副本。将下方路径换成你有权使用的 SDK 文件。

```bash
STATION_DIR="$(node tools/prepare-station.mjs /path/to/douyin-interact-bridge-sdk.js)" &&
  douyin-interact-bridge-cli check "$STATION_DIR"
```

[生成器](tools/prepare-station.mjs) 在 `.local/` 下新建工程，替换网页入口并使用小站的存档间隔。校验只检查本地产物，发布前还要在目标客户端验证触摸、音频、震动和存档。请将 SDK、平台账号文件和构建产物留在本地。
