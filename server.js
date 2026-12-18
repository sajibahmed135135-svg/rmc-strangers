const http = require("http");
const { WebSocketServer } = require("ws");

const PAGE = `<!doctype html><html lang="bn"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex"><meta name="theme-color" content="#000000">
<title>RMC Strangers</title>
<style>
*{box-sizing:border-box}html,body{height:100%;margin:0}
body{background:#000;color:#eee;font-family:system-ui,"Noto Sans Bengali",sans-serif;display:flex;flex-direction:column}
.screen{display:none;flex:1;flex-direction:column;min-height:0}.screen.on{display:flex}
#gate{padding:24px;justify-content:center;max-width:480px;margin:auto;gap:14px}
h1{margin:0;font-size:28px}.sub{color:#999;font-size:14px}
.rules{background:#111;border:1px solid #222;border-radius:12px;padding:14px;font-size:14px;line-height:1.6}
.rules p{margin:6px 0}label{display:flex;gap:8px;font-size:14px;align-items:center}
button{background:#e11d48;color:#fff;border:0;border-radius:10px;padding:12px 16px;font-size:15px;cursor:pointer}
button.g{background:#222}button:disabled{opacity:.4}
#top{display:flex;justify-content:space-between;align-items:center;padding:12px 14px;padding-top:max(12px,env(safe-area-inset-top));border-bottom:1px solid #222}
#msgs{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:8px}
.m{max-width:78%;padding:9px 12px;border-radius:14px;font-size:15px;word-break:break-word;white-space:pre-wrap}
.me{align-self:flex-end;background:#e11d48}.st{align-self:flex-start;background:#222}
.sys{align-self:center;color:#888;font-size:13px;text-align:center}
#bar{display:flex;gap:8px;padding:10px;padding-bottom:max(10px,env(safe-area-inset-bottom));border-top:1px solid #222}
#in{flex:1;background:#111;border:1px solid #333;color:#fff;border-radius:10px;padding:12px;font-size:16px}
#ty{height:18px;padding:0 14px;color:#888;font-size:12px}
</style></head><body>
<div id="gate" class="screen on">
 <h1>RMC Strangers</h1>
 <div class="sub">রাজশাহী মেডিকেল কলেজের শিক্ষার্থীদের জন্য অ্যানোনিমাস চ্যাট<br>চ্যাট শেষ হলে মেসেজ চিরতরে মুছে যাবে</div>
 <div class="rules"><b>কমিউনিটি নিয়ম</b>
  <p>১. কাউকে হয়রানি, গালিগালাজ, হুমকি বা অশালীন আচরণ করা যাবে না।</p>
  <p>২. ব্যক্তিগত তথ্য (নাম, ফোন, আইডি, ঠিকানা) শেয়ার করবেন না। কোনো লিংক পাঠানো নিষেধ।</p>
  <p>৩. শুধুমাত্র ১৮+ বয়সীরা চ্যাট করতে পারবেন।</p>
  <p>৪. রিপোর্ট জমা পড়লে ২৪ ঘণ্টার জন্য ব্যান হতে পারে। চ্যাট কোথাও সেভ হয় না।</p></div>
 <input id="code" type="password" placeholder="অ্যাক্সেস কোড" style="display:none;background:#111;border:1px solid #333;color:#fff;border-radius:10px;padding:12px;font-size:16px">
 <label><input type="checkbox" id="ok"> নিয়মগুলো মেনে চলবো • আমার বয়স ১৮+</label>
 <button id="start" disabled>Start Chatting</button>
 <div class="sub" id="onl">0 Online</div>
</div>
<div id="chat" class="screen">
 <div id="top"><b>RMC Strangers</b><span class="sub" id="onl2"></span>
  <span><button class="g" id="rep">Report</button> <button id="next">Next</button></span></div>
 <div id="msgs"></div><div id="ty"></div>
 <div id="bar"><input id="in" maxlength="500" placeholder="মেসেজ লিখুন..." autocomplete="off"><button id="send">Send</button></div>
</div>
<script>
const $=id=>document.getElementById(id);let ws,paired=false,tt;
$("ok").onchange=()=>$("start").disabled=!$("ok").checked;
function add(t,c){const d=document.createElement("div");d.className="m "+c;d.textContent=t;$("msgs").appendChild(d);$("msgs").scrollTop=1e9}
function connect(){ws=new WebSocket((location.protocol=="https:"?"wss://":"ws://")+location.host);
 ws.onmessage=e=>{const m=JSON.parse(e.data);
  if(m.t=="cfg")$("code").style.display=m.c?"block":"none";
  if(m.t=="authok"){if($("code").value)localStorage.setItem("rc",$("code").value);$("gate").classList.remove("on");$("chat").classList.add("on");find()}
  if(m.t=="authfail")alert("ভুল কোড। RMC-র গ্রুপ থেকে সঠিক কোড নিন।");
  if(m.t=="online"){$("onl").textContent=m.n+" Online";$("onl2").textContent=m.n+" Online"}
  if(m.t=="wait"){paired=false;add("অপরিচিত কাউকে খোঁজা হচ্ছে...","sys")}
  if(m.t=="paired"){paired=true;add("একজন অপরিচিতের সাথে কানেক্ট হয়েছে। হাই বলুন!","sys")}
  if(m.t=="msg")add(m.x,"st");
  if(m.t=="typing"){$("ty").textContent="লিখছে...";clearTimeout(tt);tt=setTimeout(()=>$("ty").textContent="",1500)}
  if(m.t=="left"){paired=false;$("ty").textContent="";add("অপরিচিত ব্যক্তি চ্যাট ছেড়ে চলে গেছে।","sys")}
  if(m.t=="warn")add(m.x,"sys");
  if(m.t=="banned"){document.body.innerHTML='<div style="margin:auto;text-align:center;padding:24px"><h2>অ্যাক্সেস সাময়িকভাবে বন্ধ</h2><p>কমিউনিটি নিয়ম লঙ্ঘনের কারণে আপনাকে ২৪ ঘণ্টার জন্য ব্যান করা হয়েছে।</p></div>'}
 };ws.onopen=()=>{if($("chat").classList.contains("on"))auth()};ws.onclose=()=>setTimeout(connect,2000)}
connect();
$("code").value=localStorage.getItem("rc")||"";
function auth(){ws.send(JSON.stringify({t:"auth",code:$("code").value}))}
function find(){$("msgs").innerHTML="";ws.send(JSON.stringify({t:"find"}))}
$("start").onclick=auth;
$("next").onclick=find;
$("rep").onclick=()=>{if(paired&&confirm("এই ব্যক্তিকে রিপোর্ট করবেন?")){ws.send(JSON.stringify({t:"report"}));add("রিপোর্ট জমা হয়েছে।","sys");find()}};
function send(){const v=$("in").value.trim();if(!v||!paired)return;ws.send(JSON.stringify({t:"msg",x:v}));add(v,"me");$("in").value=""}
$("send").onclick=send;$("in").onkeydown=e=>{if(e.key=="Enter")send();else if(paired)ws.send(JSON.stringify({t:"typing"}))};
</script></body></html>`;

const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  const html = b => { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(b); };
  if (u.pathname.startsWith("/admin")) {
    if (!ADMIN || u.searchParams.get("key") !== ADMIN) { res.writeHead(404); return res.end("Not found"); }
    const k = encodeURIComponent(ADMIN);
    if (u.pathname === "/admin/ban") {
      const id = +u.searchParams.get("id");
      wss.clients.forEach(c => { if (c.id === id) { bans.set(c.ip, Date.now() + BAN_MS); send(c, { t: "banned" }); c.close(); } });
    }
    if (u.pathname === "/admin/unban") bans.delete(u.searchParams.get("ip"));
    let rows = "", bl = "";
    wss.clients.forEach(c => { rows += `<p>#${c.id} ${c.partner ? "↔ #" + c.partner.id : "(একা)"} রিপোর্ট: ${reports.get(c.ip) || 0} <a href="/admin/ban?key=${k}&id=${c.id}" style="color:#f88">Ban</a></p>`; });
    bans.forEach((t, ip) => { if (t > Date.now()) bl += `<p>${ip} <a href="/admin/unban?key=${k}&ip=${encodeURIComponent(ip)}" style="color:#8f8">Unban</a></p>`; });
    return html(`<meta name=viewport content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;padding:16px;background:#111;color:#eee"><h3>Online: ${wss.clients.size}</h3>${rows}<h3>Banned</h3>${bl || "নেই"}<p><a href="/admin?key=${k}" style="color:#8cf">Refresh</a></p>`);
  }
  html(PAGE);
});
const wss = new WebSocketServer({ server, maxPayload: 2048 });

let waiting = null;
const bans = new Map();    // ip -> unban timestamp
const reports = new Map(); // ip -> count
const BAN_MS = 24 * 3600 * 1000, REPORTS_TO_BAN = 3;
const BAD = /(https?:\/\/|www\.|\.com|\.net|\.bd|t\.me|fb\.com|(\+?88)?01[3-9]\d{8})/i;

const ACCESS = process.env.ACCESS_CODE || "";
const ADMIN = process.env.ADMIN_KEY || "";
let seq = 0;
const WORDS = ["fuck", "bitch", "madarchod", "magi", "khanki", "chudi", "chuda", "bokachoda", "haramjada", "মাদারচোদ", "খানকি", "মাগি", "চুদি", "বোকাচোদা", "হারামজাদা"]
  .concat((process.env.BAD_WORDS || "").split(",").map(w => w.trim().toLowerCase()).filter(Boolean));
const BADW = new RegExp(WORDS.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "i");

const send = (ws, o) => ws.readyState === 1 && ws.send(JSON.stringify(o));
const online = () => wss.clients.size;
const broadcast = () => wss.clients.forEach(c => send(c, { t: "online", n: online() }));

function unpair(ws, notify = true) {
  if (waiting === ws) waiting = null;
  const p = ws.partner;
  ws.partner = null;
  if (p) { p.partner = null; if (notify) send(p, { t: "left" }); }
}
function find(ws) {
  unpair(ws);
  if (waiting && waiting !== ws && waiting.readyState === 1) {
    const w = waiting; waiting = null;
    ws.partner = w; w.partner = ws;
    send(ws, { t: "paired" }); send(w, { t: "paired" });
  } else { waiting = ws; send(ws, { t: "wait" }); }
}

wss.on("connection", (ws, req) => {
  ws.ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
  ws.last = 0;
  const until = bans.get(ws.ip);
  if (until && until > Date.now()) { send(ws, { t: "banned" }); return ws.close(); }
  ws.id = ++seq; ws.authed = false; ws.fails = 0;
  send(ws, { t: "cfg", c: !!ACCESS });
  broadcast();

  ws.on("message", raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.t === "auth") {
      if (!ACCESS || m.code === ACCESS) { ws.authed = true; return send(ws, { t: "authok" }); }
      if (++ws.fails >= 5) { bans.set(ws.ip, Date.now() + 600000); send(ws, { t: "banned" }); return ws.close(); }
      return send(ws, { t: "authfail" });
    }
    if (!ws.authed) return;
    if (m.t === "find") return find(ws);
    if (!ws.partner) return;
    if (m.t === "typing") return send(ws.partner, { t: "typing" });
    if (m.t === "msg" && typeof m.x === "string") {
      const now = Date.now();
      if (now - ws.last < 400) return;
      ws.last = now;
      const x = m.x.slice(0, 500);
      if (BAD.test(x) || BADW.test(x.toLowerCase())) return send(ws, { t: "warn", x: "লিংক, ফোন নম্বর ও গালিগালাজ পাঠানো নিষেধ।" });
      send(ws.partner, { t: "msg", x });
    }
    if (m.t === "report") {
      const p = ws.partner, n = (reports.get(p.ip) || 0) + 1;
      reports.set(p.ip, n);
      if (n >= REPORTS_TO_BAN) { bans.set(p.ip, Date.now() + BAN_MS); reports.delete(p.ip); send(p, { t: "banned" }); p.close(); }
    }
  });
  ws.on("close", () => { unpair(ws); broadcast(); });
});

server.listen(process.env.PORT || 3000, () => console.log("RMC Strangers running"));
