export function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const ESTILO = `
@page{size:A4;margin:18mm}
*{box-sizing:border-box}
body{font-family:Helvetica,Arial,sans-serif;color:#17191D;margin:0;line-height:1.5;font-size:13px}
.cab{background:#08090B;color:#F4F5F7;padding:22px 26px;border-radius:12px;display:flex;justify-content:space-between;align-items:center;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.logo{font-size:30px;font-weight:800;letter-spacing:.12em}
.logo span{color:#BDA77A}
.sub{font-size:11px;letter-spacing:.3em;color:#C4C8CE}
h1{font-size:20px;letter-spacing:.08em;margin:26px 0 6px}
h2{font-size:13px;letter-spacing:.16em;text-transform:uppercase;margin:20px 0 6px;border-bottom:1px solid #C4C8CE;padding-bottom:4px}
.aviso{border:1px solid #BDA77A;background:#faf6ec;padding:10px 12px;border-radius:8px;margin:12px 0;font-size:12px}
table{width:100%;border-collapse:collapse}
td{padding:5px 0;vertical-align:top;border-bottom:1px solid #eee}
td:first-child{width:38%;color:#858A93}
ul{margin:4px 0 0 18px;padding:0}
.pie{margin-top:28px;font-size:11px;color:#858A93;border-top:1px solid #C4C8CE;padding-top:8px}
.firmas{display:flex;gap:40px;margin-top:50px}
.firmas div{flex:1;border-top:1px solid #17191D;padding-top:6px;font-size:12px}
`;

export function abrirImpresion(titulo: string, cuerpo: string): boolean {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.write(
    `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)}</title><style>${ESTILO}</style></head><body>` +
      `<div class="cab"><div><div class="logo">JP <span>WISLEYS</span></div><div class="sub">DJ &amp; PRODUCER</div></div><div class="sub">BOGOTÁ, COLOMBIA</div></div>` +
      cuerpo +
      `<div class="pie">JP WISLEYS · DJ &amp; Producer · Bogotá, Colombia · jpwisleys@gmail.com · +57 350 225 0669</div>` +
      `<script>window.onload=function(){setTimeout(function(){window.print()},300)}</script></body></html>`,
  );
  w.document.close();
  return true;
}
