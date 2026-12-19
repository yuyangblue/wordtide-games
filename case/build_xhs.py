# -*- coding: utf-8 -*-
"""把 case-escape-v3 打成小红书「小工具」可用的包（对标 v1.0.x 的 dist 契约）
契约（来自 case-files/_tool/build.mjs 的自检）：
  - index.html 里不能有内联 <script>、不能有行内事件
  - 脚本全部外链；图片/音频以 base64 挂在 window.IMGS / window.AUDIO
  - 容器内核旧（Chrome 61 级）：CSS 的 inset / gap / aspect-ratio / clamp 要降级
产物：xhs-dist/ + 案卷解密-小红书.zip
"""
import io, os, re, base64, shutil, subprocess, tempfile, zipfile
from PIL import Image

ROOT = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(ROOT, "xhs-dist")
work = tempfile.TemporaryDirectory(prefix="case-escape-xhs-")
TMP = work.name
BOOT = os.path.join(ROOT, "boot.js")
ZIP = os.path.join(ROOT, "案卷解密-小红书.zip")

MAXW = 1200          # 长边宽度上限
Q = 68               # jpeg 质量
ACHUNK = 700 * 1024  # 单个 js 分片上限（字符）

html = io.open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()

# ---------- 1. 切出 CSS / JS ----------
m = re.search(r"<style>(.*?)</style>", html, re.S)
css = m.group(1)
s0 = html.index("<script>")
s1 = html.index("</script>", s0)
js = html[s0 + len("<script>"):s1]
shell = html[:s0] + "__SCRIPTS__" + html[s1 + len("</script>"):]

# ---------- 2. CSS 降级 ----------
def expand_inset(text):
    def rep(mm):
        v = mm.group(1).strip().split()
        if len(v) == 1: t = r = b = l = v[0]
        elif len(v) == 2: t, b = v[0], v[0]; r, l = v[1], v[1]
        elif len(v) == 3: t, r, b, l = v[0], v[1], v[2], v[1]
        else: t, r, b, l = v[0], v[1], v[2], v[3]
        return "top:%s;right:%s;bottom:%s;left:%s;" % (t, r, b, l)
    return re.sub(r"\binset\s*:\s*([^;}]+)(?:;|(?=}))", rep, text)

def scan_rules(text):
    """返回 [(at_prefix, selector, body)]，支持 @media 嵌套"""
    rules, stack, buf, i = [], [], "", 0
    while i < len(text):
        c = text[i]
        if c == "{":
            prelude = buf.strip()
            buf = ""
            if prelude.startswith("@"):
                stack.append(prelude)
            else:
                # 找配对的 }
                j, depth = i + 1, 1
                while j < len(text) and depth:
                    if text[j] == "{": depth += 1
                    elif text[j] == "}": depth -= 1
                    j += 1
                body = text[i + 1:j - 1]
                at = " ".join(s for s in stack if s.startswith("@"))
                rules.append((at, prelude, body))
                i = j
                continue
        elif c == "}":
            if stack: stack.pop()
            buf = ""
        else:
            buf += c
        i += 1
    return rules

def gap_fallback(text):
    rules = scan_rules(text)
    # 选择器 → display 类型（有些规则只写 gap，display 在另一条规则里）
    disp = {}
    for at, sel, body in rules:
        d = re.search(r"display\s*:\s*(flex|inline-flex|grid)\b", body)
        if d:
            for one in [s.strip() for s in sel.split(",") if s.strip()]:
                disp.setdefault(one, d.group(1))
    out = []
    for at, sel, body in rules:
        g = re.search(r"(?<![\w-])gap\s*:\s*([^;]+);", body)
        if not g: continue
        flat = sel.replace("\n", " ")
        if any(x in flat for x in ("::", ":hover", ":focus")): continue
        if "flex-wrap:wrap" in body.replace(" ", ""): continue
        sels = [s.strip() for s in flat.split(",") if s.strip()]
        kind = None
        own = re.search(r"display\s*:\s*(flex|inline-flex|grid)\b", body)
        if own: kind = own.group(1)
        else:
            for one in sels:
                if one in disp: kind = disp[one]; break
        if kind not in ("flex", "inline-flex", "grid"): continue
        vals = g.group(1).split()
        row = vals[0]
        col = vals[1] if len(vals) > 1 else vals[0]
        coldir = "flex-direction:column" in body.replace(" ", "")
        for one in sels:
            if one.startswith("@"): continue
            if coldir: out.append("%s>*+*{margin-top:%s}" % (one, row))
            else: out.append("%s>*+*{margin-left:%s}" % (one, col))
    return "@supports not (gap:1px){\n" + "\n".join(out) + "\n}\n"

css = expand_inset(css)
css = re.sub(r"aspect-ratio\s*:\s*3\s*/\s*4;", "height:229px;aspect-ratio:3/4;", css)
css = re.sub(r"height:clamp\(", "height:180px;height:clamp(", css)
css = css + "\n/* —— 旧内核降级 —— */\n" + gap_fallback(css)

# ---------- 3. JS 改造 ----------
js = re.sub(r'"img/([A-Za-z0-9_.\-]+\.jpg)"', lambda mm: 'IMG("%s")' % mm.group(1), js)
js = js.replace('onclick="location.reload()"', 'data-reload="1"')
PRELUD = (
    '/* 小红书容器：图片走 window.IMGS（base64），回落到相对路径 */\n'
    'function IMG(n){return (window.IMGS&&window.IMGS[n])||("img/"+n);}\n'
    'document.addEventListener("click",function(e){var t=e.target;while(t&&t!==document){'
    'if(t.getAttribute&&t.getAttribute("data-reload")){location.reload();return;}t=t.parentNode;}},true);\n'
)
js = PRELUD + js

# ---------- 4. 资源：压一遍再 base64 ----------
os.makedirs(os.path.join(TMP, "img")); os.makedirs(os.path.join(TMP, "audio"))

imgs = sorted(f for f in os.listdir(os.path.join(ROOT, "img")) if f.lower().endswith(".jpg"))
for f in imgs:
    im = Image.open(os.path.join(ROOT, "img", f)).convert("RGB")
    if im.width > MAXW:
        im = im.resize((MAXW, round(im.height * MAXW / im.width)), Image.LANCZOS)
    im.save(os.path.join(TMP, "img", f), "JPEG", quality=Q, optimize=True, progressive=True)

auds = sorted(f for f in os.listdir(os.path.join(ROOT, "audio")) if f.lower().endswith(".mp3"))
for f in auds:
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", os.path.join(ROOT, "audio", f),
                    "-ac", "1", "-ar", "24000", "-b:a", "40k", os.path.join(TMP, "audio", f)], check=True)

def chunks(entries, var, fname, prefix):
    out, cur, size = [], [], 0
    for name, b64 in entries:
        line = '%s[%s]="%s";\n' % (var, '"' + name + '"', b64)
        if size + len(line) > ACHUNK and cur:
            out.append(cur); cur = []; size = 0
        cur.append(line); size += len(line)
    if cur: out.append(cur)
    names = []
    for k, part in enumerate(out, 1):
        nm = "%s%d.js" % (prefix, k)
        with io.open(os.path.join(DIST, nm), "w", encoding="utf-8", newline="\n") as fh:
            fh.write("%s=%s||{};\n" % (var, var))
            fh.write("".join(part))
        names.append(nm)
    return names

os.makedirs(DIST, exist_ok=True)

img_entries = [("data:image/jpeg;base64," + base64.b64encode(open(os.path.join(TMP, "img", f), "rb").read()).decode(), f) for f in imgs]
img_entries = [(f, uri) for uri, f in img_entries]
aud_entries = [(f, base64.b64encode(open(os.path.join(TMP, "audio", f), "rb").read()).decode()) for f in auds]
img_files = chunks(img_entries, "window.IMGS", None, "img")
aud_files = chunks(aud_entries, "window.AUDIO", None, "audio")

# ---------- 5. 写文件 ----------
tags = ['<script src="./boot.js"></script>']
tags += ['<script src="./%s"></script>' % f for f in img_files + aud_files]
tags += ['<script src="./app.js"></script>']
shell = shell.replace("__SCRIPTS__", "\n".join(tags))
shell = shell.replace("<style>" + css[:0], "<style>")  # no-op 占位
# 用降级后的 CSS 替换原样式
shell = shell.replace(re.search(r"<style>.*?</style>", shell, re.S).group(0), "<style>" + css + "</style>")

io.open(os.path.join(DIST, "index.html"), "w", encoding="utf-8", newline="\n").write(shell)
io.open(os.path.join(DIST, "app.js"), "w", encoding="utf-8", newline="\n").write(js)
shutil.copyfile(BOOT, os.path.join(DIST, "boot.js"))

# ---------- 6. 自检 ----------
bad_inline = re.search(r"<script(?![^>]*\bsrc=)[^>]*>", shell)
bad_on = re.search(r"\son\w+\s*=", shell)
total = 0
for f in os.listdir(DIST):
    total += os.path.getsize(os.path.join(DIST, f))
print("产物 %.2f MB · 图 %d 张(%d 片) · 音 %d 条(%d 片)" % (total / 1048576, len(imgs), len(img_files), len(auds), len(aud_files)))
print("内联 script:", "有（禁止）" if bad_inline else "无")
print("行内事件:", ("有：" + bad_on.group(0)) if bad_on else "无")
print("index %d B · app %d B" % (os.path.getsize(os.path.join(DIST, "index.html")), os.path.getsize(os.path.join(DIST, "app.js"))))
print("gap 降级规则:", css.count("@supports not (gap:1px)"), "段 · 规则条数", len(re.findall(r"\*\+\*\{margin", css)))

# ---------- 7. 打包 ----------
names = ["index.html", "boot.js"] + img_files + aud_files + ["app.js"]
with zipfile.ZipFile(ZIP + ".tmp", "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for n in names:
        z.write(os.path.join(DIST, n), n)
os.replace(ZIP + ".tmp", ZIP)
work.cleanup()
print("zip", os.path.getsize(ZIP), "字节", ZIP)
