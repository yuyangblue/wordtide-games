/* ===========================================================
   词潮 · 云端存档
   - 登录：邮箱验证码（Email OTP，新老用户同一个流程，不需要密码）
   - 数据：saves 表，一人一行，RLS 只允许本人读写
   - 离线优先：没登录、没网、SDK 没加载，游戏照常跑，只是不同步
   =========================================================== */

(function () {
  "use strict";

  /* 这两个值来自开通云服务时返回的 publicConfig，是设计上允许放在前端的公开配置：
     publishableKey 本身不带权限，服务端还会校验 Origin */
  var CFG = {
    endpoint: "https://word-tide-67823.app.workbuddy.host",
    oauthRelayBaseUrl: "https://www.workbuddy.cn/v2/as/genie-baas/oauth",
    publishableKey: "wbpk_Twd9Jvq7kL4PChLNEkp6nb_kTCqE0TSjcgoj6GMb4KYQxwjBAlmO60x"
  };

  var TABLE = "saves";
  var PUSH_DELAY = 1500;

  var client = null;
  var session = null;
  var status = "idle";       // idle | anon | busy | ok | error | off
  var message = "";          // 状态行文案（busy/error 时优先显示）
  var notice = "";           // 未登录时的额外提示（比如「验证码已发送」）
  var lastSync = 0;

  /* 验证码挑战：发送和校验必须分开调用，这里保存发送结果 */
  var pending = null;        // { email, verificationId, isExistingUser }

  var hooks = { getStore: null, onRemote: null, onState: null };
  var pendingRemote = null;
  var hasPending = false;
  var pushTimer = null;
  var pushing = false;
  var again = false;

  /* ---------------- 状态广播 ---------------- */

  function state() {
    return {
      status: status,
      message: message,
      notice: notice,
      lastSync: lastSync,
      user: session && session.user ? session.user : null,
      available: !!client,
      sentTo: pending ? pending.addr : ""
    };
  }

  function emit() {
    if (typeof hooks.onState === "function") {
      try { hooks.onState(state()); } catch (e) {}
    }
  }

  function setStatus(s, msg) {
    status = s;
    message = msg || "";
    emit();
  }

  function fail(msg) {
    setStatus("anon", "");
    return { ok: false, error: msg };
  }

  /* ---------------- 初始化 ---------------- */

  function initClient() {
    var api = window.WorkBuddyCloud;
    if (!api || typeof api.createWorkBuddyCloud !== "function") {
      setStatus("off", "云端组件没加载出来，进度只存在本机");
      return false;
    }
    try {
      client = api.createWorkBuddyCloud({
        endpoint: CFG.endpoint,
        oauthRelayBaseUrl: CFG.oauthRelayBaseUrl,
        publishableKey: CFG.publishableKey
      });
    } catch (e) {
      client = null;
      setStatus("off", "云端初始化失败，进度只存在本机");
      return false;
    }
    return true;
  }

  /* ---------------- 数据读写 ---------------- */

  async function readRemote() {
    var res = await client.database
      .from(TABLE)
      .select("payload, updated_at")
      .maybeSingle();
    if (res.error) throw res.error;
    return res.data && res.data.payload ? res.data.payload : null;
  }

  function displayName() {
    if (!session || !session.user) return null;
    var u = session.user;
    return u.name || u.email || u.phone || u.phoneNumber || null;
  }

  async function writeRemote(payload) {
    var found = await client.database.from(TABLE).select("id").maybeSingle();
    if (found.error) throw found.error;

    var name = displayName();
    var stamp = new Date().toISOString();

    if (found.data && found.data.id) {
      var upd = await client.database
        .from(TABLE)
        .update({ payload: payload, updated_at: stamp, owner_name: name })
        .eq("id", found.data.id)
        .select("id");
      if (upd.error) throw upd.error;
      if (!upd.data || !upd.data.length) throw new Error("云端拒绝写入");
    } else {
      var ins = await client.database
        .from(TABLE)
        .insert({ payload: payload, owner_name: name })
        .select("id");
      if (ins.error) throw ins.error;
    }
  }

  /* ---------------- 同步 ---------------- */

  function deliver(payload) {
    if (typeof hooks.onRemote === "function") {
      hooks.onRemote(payload);
    } else {
      pendingRemote = payload;
      hasPending = true;
    }
  }

  function fuel() {
    return typeof hooks.getStore === "function" ? hooks.getStore() : null;
  }

  async function pushNow() {
    if (!client || !session) return;
    var payload = fuel();
    if (!payload) return;

    if (pushing) { again = true; return; }
    pushing = true;
    setStatus("busy", "同步中…");
    try {
      await writeRemote(payload);
      lastSync = Date.now();
      setStatus("ok", "");
    } catch (e) {
      setStatus("error", e && e.message ? e.message : "同步失败，稍后重试");
    } finally {
      pushing = false;
      if (again) { again = false; pushSoon(); }
    }
  }

  function pushSoon() {
    if (!client || !session) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(pushNow, PUSH_DELAY);
  }

  async function pullNow() {
    if (!client || !session) return false;
    setStatus("busy", "拉取云端进度…");
    try {
      var remote = await readRemote();
      if (remote) {
        deliver(remote);
        setStatus("ok", "");
      } else {
        /* 云端还没有存档：把这台设备的进度作为初始存档上传 */
        deliver(null);
        await pushNow();
      }
      lastSync = Date.now();
      return true;
    } catch (e) {
      setStatus("error", e && e.message ? e.message : "读取云端进度失败");
      return false;
    }
  }

  /* ---------------- 验证码登录：邮箱 / 手机号两种通道 ---------------- */

  function validEmail(s) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
  }

  /* 手机号统一成 +86 开头，服务端按 E.164 收 */
  function normalizePhone(raw) {
    var s = String(raw || "").trim();
    if (!s) return "";
    if (s.charAt(0) === "+") return "+" + s.slice(1).replace(/\D/g, "");
    var d = s.replace(/\D/g, "");
    if (d.length === 11 && d.charAt(0) === "1") return "+86" + d;
    if (d.length === 13 && d.slice(0, 2) === "86") return "+" + d;
    return d ? "+" + d : "";
  }

  function normalize(kind, value) {
    return kind === "phone" ? normalizePhone(value) : String(value || "").trim().toLowerCase();
  }

  async function sendCode(kind, value) {
    if (!client) return { ok: false, error: "云端组件没加载出来，刷新一下再试" };
    kind = kind === "phone" ? "phone" : "email";
    var addr = normalize(kind, value);

    if (kind === "email" && !validEmail(addr)) return fail("邮箱格式不对");
    if (kind === "phone" && !/^\+\d{8,15}$/.test(addr)) return fail("手机号不对，填 11 位就行");

    notice = "";
    setStatus("busy", "正在发送验证码…");
    var sent;
    try {
      var payload = kind === "phone" ? { phone: addr } : { email: addr };
      sent = await client.auth.sendOtp(payload);
    } catch (e) {
      return fail("验证码发不出去，检查下网络");
    }
    if (sent && sent.error) {
      return fail(sent.error.message || "验证码发不出去，稍后再试");
    }
    var d = sent && sent.data ? sent.data : null;
    if (!d || !d.verificationId) return fail("验证码发不出去，稍后再试");

    pending = {
      kind: kind,
      addr: addr,
      verificationId: d.verificationId,
      isExistingUser: !!d.isExistingUser
    };
    notice = "验证码已发到 " + addr + "，10 分钟内有效";
    setStatus("anon", "");
    return { ok: true };
  }

  async function loginWithCode(kind, value, code) {
    if (!client) return { ok: false, error: "云端组件没加载出来，刷新一下再试" };
    kind = kind === "phone" ? "phone" : "email";
    var addr = normalize(kind, value);
    var token = String(code || "").replace(/\s+/g, "");

    if (!pending || pending.kind !== kind || pending.addr !== addr) {
      return { ok: false, error: "先点「获取验证码」" };
    }
    if (!token) return { ok: false, error: "填一下收到的验证码" };

    setStatus("busy", "正在登录…");
    var done;
    try {
      var payload = {
        verificationId: pending.verificationId,
        isExistingUser: pending.isExistingUser,
        token: token
      };
      if (kind === "phone") payload.phone = pending.addr;
      else payload.email = pending.addr;
      done = await client.auth.verifyOtp(payload);
    } catch (e) {
      return fail("登录失败，重试一次");
    }
    if (done && done.error) {
      var msg = done.error.message || "验证码不对，或者已经过期";
      /* 验证码错了不清挑战：允许用同一个验证码请求重试，不再发送新码 */
      setStatus("anon", "");
      return { ok: false, error: msg };
    }

    pending = null;
    notice = "";
    session = done && done.data ? done.data : null;
    if (!session) return fail("登录没完成，再试一次");

    emit();
    await pullNow();
    return { ok: true };
  }

  async function signOut() {
    if (!client) return;
    clearTimeout(pushTimer);
    try { await client.auth.signOut(); } catch (e) {}
    session = null;
    pending = null;
    lastSync = 0;
    notice = "";
    setStatus("anon", "已退出，进度仍保存在这台设备");
  }

  /* ---------------- 启动 ---------------- */

  async function boot() {
    if (!initClient()) return;

    var got = null;
    try {
      got = await client.auth.getSession();
    } catch (e) {}
    session = got && got.data ? got.data : null;

    if (!session) {
      setStatus("anon", "");
      return;
    }

    await pullNow();
  }

  /* ---------------- 对外接口 ---------------- */

  window.WordTideCloud = {
    boot: boot,
    bind: function (obj) {
      hooks.getStore = obj.getStore || hooks.getStore;
      hooks.onRemote = obj.onRemote || hooks.onRemote;
      hooks.onState = obj.onState || hooks.onState;
      if (hasPending && hooks.onRemote) {
        var p = pendingRemote;
        hasPending = false;
        pendingRemote = null;
        hooks.onRemote(p);
      }
      emit();
    },
    state: state,
    sendCode: sendCode,
    loginWithCode: loginWithCode,
    signOut: signOut,
    syncNow: async function () {
      if (!client || !session) return;
      var ok = await pullNow();
      if (ok) await pushNow();
    },
    pushSoon: pushSoon
  };
})();
