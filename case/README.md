# 案卷解密 · Case Files（六案英文版 v3）

全英文视觉点选密室逃脱（锈湖 / The Room 风格）。六案：01 电台、02 热线、03 暗房、04 夜车、05 温室、06 钟楼。

## 目录

| 文件 / 目录 | 说明 |
| --- | --- |
| `index.html` | 主源文件（CSS / JS / 全部案件数据内联），直接双击即可玩 |
| `img/`、`audio/` | 原始素材：81 张场景图、10 段角色语音 |
| `build_standalone.py` | 把 `index.html` 的素材内联，生成单文件发布版 `case-escape-v3-standalone.html` |
| `build_xhs.py` | 生成小红书「小工具」包：`xhs-dist/` + `案卷解密-小红书.zip`（依赖 Pillow、ffmpeg） |
| `boot.js` | 小红书容器引导脚本（供 `build_xhs.py` 打包用，已随项目自带） |
| `_verify.js` | 结构校验：房间可达、热点越界、NPC 问答 / 用物链（`node _verify.js`） |
| `_checkinf.js` | 推理系统校验：线索、配对、房间、人物（`node _checkinf.js`） |
| `case-escape-v3-standalone.html` | 单文件发布版（在线发布 / 离线分发用） |
| `案卷解密-六案版.zip` | 离线单文件 zip |
| `案卷解密-小红书.zip` | 小红书小工具包 |

## 重建

```powershell
python build_standalone.py
python build_xhs.py          # 需要 Pillow 与 ffmpeg
node _verify.js
node _checkinf.js
```