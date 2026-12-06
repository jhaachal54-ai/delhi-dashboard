// Self-contained embeddable AQI widget: other sites iframe /embed/aqi and get
// a live Delhi AQI card with a "powered by NETRA" backlink (free marketing +
// SEO backlinks). A route handler, not a page, so the site chrome/layout never
// loads inside the iframe. Usage:
//   <iframe src="https://<host>/embed/aqi" width="260" height="140"
//           style="border:0;border-radius:16px" title="Delhi AQI — NETRA"></iframe>
export const runtime = "nodejs";

const HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>Delhi AQI — NETRA</title>
<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; margin: 0; }
  body {
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    background: #10152b; color: #eef1fb;
    padding: 14px 16px; min-height: 100vh;
    display: flex; flex-direction: column; justify-content: space-between; gap: 8px;
  }
  @media (prefers-color-scheme: light) {
    body { background: #eef1f8; color: #16223f; }
    .src { color: #5a6690 !important; }
  }
  .row { display: flex; align-items: baseline; gap: 10px; }
  .num { font-size: 44px; font-weight: 800; line-height: 1; }
  .band { font-size: 14px; font-weight: 600; }
  .sub { font-size: 12px; opacity: .75; }
  .src { font-size: 11px; color: #9aa4c6; }
  a { color: #33b3a0; text-decoration: none; font-weight: 600; }
</style>
</head>
<body>
  <div>
    <div class="sub">Delhi air quality · live</div>
    <div class="row"><div class="num" id="n">—</div><div>
      <div class="band" id="b">loading…</div>
      <div class="sub" id="p"></div>
    </div></div>
  </div>
  <div class="src">powered by <a href="/aqi" target="_blank" rel="noopener">NETRA — the eye on Delhi</a></div>
<script>
  var COLORS = [[50,"#4ade80"],[100,"#eab308"],[150,"#fb923c"],[200,"#fb7185"],[300,"#c084fc"],[9999,"#f43f5e"]];
  function color(a){ for (var i=0;i<COLORS.length;i++) if (a<=COLORS[i][0]) return COLORS[i][1]; return "#97a1c0"; }
  function load(){
    fetch("/api/air").then(function(r){ return r.json(); }).then(function(env){
      var d = env && env.data;
      if (!d || d.usAqi == null) return;
      var n = document.getElementById("n");
      n.textContent = d.usAqi;
      n.style.color = color(d.usAqi);
      document.getElementById("b").textContent = d.category || "";
      document.getElementById("p").textContent = d.pm2_5 != null ? "PM2.5 " + Math.round(d.pm2_5) + " µg/m³" : "";
    }).catch(function(){});
  }
  load();
  setInterval(load, 5 * 60 * 1000);
</script>
</body>
</html>`;

export function GET() {
  return new Response(HTML, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
