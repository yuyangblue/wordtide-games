# CIRCUIT // 1024

旋转电路单元，让电力从电源走完整条线路、点亮全部端点。纯前端单文件游戏，可离线玩，也支持安装为 PWA。

## 玩法

点格子顺时针转 90°，把管子接成一条从电源到端点的通路。盘面上有多个端点时，必须**全部点亮**才算通关。

| 操作 | 说明 |
| --- | --- |
| 点击格子 | 顺时针旋转 90° |
| Shift / 右键 / 长按 | 逆时针旋转 90° |
| U | 撤销 |
| R | 重置本关 |
| H | 分级提示（先指方向，最后才替你摆正） |

## 内容

主线 43 关，分五章：

| 章 | 名称 | 关卡 | 新机制 |
| --- | --- | --- | --- |
| I | 通断 CONDUCT | 01–06、03B | 纯线路、多端点入门 |
| II | 约束 CONSTRAINT | 07–12、10B | 锁定格、同轴齿轮、双电源分区 |
| III | 元件 COMPONENTS | 13–18、16B | 闸刀、二极管、跨接孔 |
| IV | 逻辑 LOGIC | 21–29、19、20 | 与门、或门、异或、门后加闸 |
| V | 多端 MULTI | 30–40 | 一源多端、串联分叉、三/四源网段 |

每章开头有一块教学板（LAB-1 / LAB-L / LAB-D / LAB-G 系列 / LAB-M），先把新机制在小盘上摸熟再进正式关。另有三套画风、每日挑战、FREE RUN 随机盘与文本存档。

## 本地运行

直接双击 `index.html` 就能玩（`file://` 下 PWA 部分自动跳过）。

要测离线缓存与安装，用任意静态服务器指向 `site/`：

```bash
cd site
python -m http.server 8000
```

然后打开 `http://localhost:8000/`。

## 目录

| 路径 | 内容 |
| --- | --- |
| `index.html` | 主源码，HTML / CSS / JS / 关卡数据全在这一个文件 |
| `site/` | 部署目录：入口、`sw.js`、`manifest.webmanifest`、图标 |
| `assets/icons/` | 应用图标 |
| `tests/` | 自动化验收脚本（puppeteer-core + 本机 Chrome） |
| `shots/`、`backups/`、`dist/` | 本地临时产物（不入库） |

改关卡：`index.html` 里 `var LEVELS` 是关卡列表与顺序，`var CHAPTERS` 是章节分组，`var GATE_TPL` 是门关模板，`buildMultiLab()` 是第五章教学板。

## 测试

需要 Node 22、`puppeteer-core`（`NODE_PATH` 指向全局 node_modules）与本机 Chrome。

```bash
node tests/syntax_check.js        # 抽出 3 段内联脚本逐个 node --check
node tests/gsolve_check.js        # ?gsolve=1 自动解关冒烟（端口 7354）
node tests/test_release110.js     # 47 项完整回归，默认跑 site/ 目录
node tests/test_release110_live.js
```

各关专项脚本：`multi112_play.js`、`multi113_play.js`、`multi114_play.js`、`adv115_check.js`、`adv115_nextid.js`、`c5_116_check.js`、`labm117_play.js`、`labm117_after.js`。截图默认写到系统临时目录 `c1024-shots/`。

## 版本

当前源码为 1.1.7 系列（五章、43 关、多端点全铺开）。线上入口：`https://yuyangblue.github.io/wordtide-games/circuit-1024/`。