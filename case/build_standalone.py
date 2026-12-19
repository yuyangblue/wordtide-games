# -*- coding: utf-8 -*-
"""把 index.html 里引用的 img/*.jpg、audio/*.mp3 全部内联成 data URI，
输出可直接上传/发布的单文件 case-escape-v3-standalone.html。
改完 index.html 后跑一次：python build_standalone.py
"""
import io, os, re, base64, json

SRC = "index.html"
OUT = "case-escape-v3-standalone.html"


def datauri(path):
    ext = os.path.splitext(path)[1].lower()
    if ext in (".jpg", ".jpeg"):
        mime = "image/jpeg"
    elif ext == ".mp3":
        mime = "audio/mpeg"
    elif ext == ".png":
        mime = "image/png"
    else:
        mime = "application/octet-stream"
    b = base64.b64encode(open(path, "rb").read()).decode()
    return "data:%s;base64,%s" % (mime, b)


def main():
    s = io.open(SRC, encoding="utf-8").read()
    # 运行时拼出来的音频路径：voice("id") / voice:"id" -> 注入 AUDIO_DATA 映射
    vids = sorted(set(re.findall(r'voice:\s*"([A-Za-z0-9_\-]+)"', s) +
                      re.findall(r'voice\(\s*"([A-Za-z0-9_\-]+)"', s)))
    images = sorted(set(re.findall(r'"(img/[\w.-]+\.jpg)"', s)))
    image_map = {os.path.basename(path): datauri(path) for path in images}
    voices = {v: datauri("audio/%s.mp3" % v) for v in vids}
    # Use a shared table so close-ups reused by inventory and rooms are embedded once.
    s = re.sub(r'"img/([\w.-]+\.jpg)"', lambda m: 'INLINE_IMAGES[' + json.dumps(m[1]) + ']', s)
    s = s.replace('gameAudio("audio/"+id+".mp3")', 'gameAudio(INLINE_VOICES[id])')
    s = s.replace('"audio/hiss.mp3"', json.dumps(datauri("audio/hiss.mp3")))
    s = s.replace("<script>", "<script>\nvar INLINE_IMAGES=" + json.dumps(image_map) +
                  ";\nvar INLINE_VOICES=" + json.dumps(voices) + ";\n", 1)
    if '"img/' in s or '"audio/' in s:
        raise SystemExit("unresolved media path in standalone output")
    io.open(OUT, "w", encoding="utf-8", newline="").write(s)
    print("inlined %d files (%d voices) -> %s (%.2f MB)" % (
        len(images) + len(vids) + 1, len(vids), OUT, os.path.getsize(OUT) / 1048576.0))


if __name__ == "__main__":
    main()
