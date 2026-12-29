/** The Japanese, Korean and Chinese pages' one stylesheet, on the site's own look: white paper, one ink, one blue to click, green for money. */
export const ASIA_CSS = `
:root{--ink:#0f121a;--mu:#525865;--line:#e3e6ec;--rz:#f4f5f8;--br:#2457e0;--ok:#147638}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:#fff;color:var(--ink);font:16px/1.65 system-ui,-apple-system,"Hiragino Sans","Noto Sans JP","Yu Gothic UI",Meiryo,sans-serif;line-break:strict}
:lang(ko) body,body:lang(ko){font-family:system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif;word-break:keep-all}
:lang(zh) body,body:lang(zh){font-family:system-ui,-apple-system,"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif}
a{color:inherit}a:focus-visible{outline:3px solid var(--br);outline-offset:3px;border-radius:6px}
.w{max-width:1160px;margin:0 auto;padding:0 16px}
header{border-bottom:1px solid var(--line)}
.hd{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 20px;padding-block:10px}
.logo{display:flex;align-items:center;gap:8px;text-decoration:none;font-size:18px;min-height:44px}.logo b{color:var(--br);letter-spacing:-.02em}.logo span{color:var(--mu);font-size:13px}
.lg{display:flex;gap:4px;font-size:14px;margin-left:-8px}.lg a{padding:10px 8px;text-decoration:none;color:var(--mu);white-space:nowrap}.lg a:hover{color:var(--ink);text-decoration:underline}.lg [aria-current]{color:var(--ink);font-weight:700}
main{padding-block:20px 56px}
h1{font-size:clamp(26px,5vw,42px);line-height:1.2;letter-spacing:-.02em;margin:12px 0 10px;text-wrap:balance}
h2{font-size:clamp(20px,3vw,26px);line-height:1.3;letter-spacing:-.01em;margin:0 0 14px}h2 a{text-decoration:none}h2 a:hover{text-decoration:underline}
section{margin-top:44px}
.lead{max-width:46em;margin:0 0 20px;color:var(--ink)}
.mu,.cd{color:var(--mu);font-size:13px}.note{color:var(--mu);font-size:13px;max-width:52em;margin:14px 0 0}
.bc{font-size:13px;color:var(--mu)}.bc a{text-decoration:none;padding:6px 0;display:inline-block}.bc a:hover{text-decoration:underline}.bc i{margin:0 8px;font-style:normal;color:#a3a8b3}
.gr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 12px}
.t{display:flex;flex-direction:column;text-decoration:none;min-width:0}.t:hover .nm{text-decoration:underline}
.pl{background:var(--rz);border-radius:12px;aspect-ratio:1;position:relative;overflow:hidden;margin-bottom:10px}.pl img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;padding:11%;mix-blend-mode:multiply}
.tc{display:flex;flex-direction:column;min-width:0}
.by{display:grid;gap:6px;margin:8px 0 0;font-size:13px}.by small{color:var(--mu);font-size:12px}.by a{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0 8px;min-height:40px;border:1px solid var(--line);border-radius:8px;padding:6px 10px;text-decoration:none;font-weight:650;color:var(--br)}.by a:hover{border-color:var(--br)}.by span{color:var(--ink);font-variant-numeric:tabular-nums}
.en td>a{text-decoration:none}.en td>a:hover{text-decoration:underline}.en .g{white-space:nowrap}.en .btn+.btn{margin-left:8px}
@media(max-width:639px){.en .btn{display:block;text-align:center;padding:10px 12px}.en .btn+.btn{margin:6px 0 0}}
.nm{font-weight:650;font-size:15px;line-height:1.4;overflow-wrap:anywhere}
.pr{font-size:18px;font-variant-numeric:tabular-nums;line-height:1.4}.pr small{color:var(--mu);font-size:12px;margin-right:6px}
.ch{display:flex;flex-wrap:wrap;gap:8px;margin:0}.ch a{border:1px solid var(--line);border-radius:8px;padding:9px 12px;text-decoration:none;font-size:14px}.ch a:hover{border-color:var(--ink)}.ch small{color:var(--mu);margin-left:6px}
.pd{display:grid;gap:20px;margin-top:8px}.pd>div{min-width:0}.ph{background:var(--rz);border-radius:14px;height:200px;display:flex;justify-content:center;order:2}.ph img{height:100%;width:auto;max-width:100%;object-fit:contain;padding:16px;mix-blend-mode:multiply}
.gh{margin:26px 0 6px;font-size:18px}
table{width:100%;border-collapse:collapse}th{font-size:12px;font-weight:600;color:var(--mu);text-align:left;padding:8px 0;border-bottom:1px solid var(--line)}
td{padding:12px 0;border-bottom:1px solid var(--line);vertical-align:middle}td small{display:block;color:var(--mu);font-size:12.5px;line-height:1.5}td em{font-style:normal;color:var(--ink)}
.p{text-align:right;white-space:nowrap;padding-inline:10px;font-variant-numeric:tabular-nums}td.p b{font-size:18px}.g{width:1%;text-align:right}
.best,.mk{display:block;font-size:12px;line-height:1.4}.best{color:var(--ok);font-weight:700}.mk{color:var(--mu)}
.btn{display:inline-block;background:var(--br);color:#fff;text-decoration:none;font-weight:650;font-size:14px;border-radius:8px;padding:10px 14px;white-space:nowrap}.btn:hover{background:#1a44b8}.btn.q{background:var(--rz);color:var(--ink)}
.off td b{color:var(--mu);font-weight:500}.ad{font-style:normal;border:1px solid var(--line);border-radius:4px;padding:0 4px;font-size:11px}
dl{margin:0;border-top:1px solid var(--line);max-width:640px}dl div{display:flex;gap:16px;border-bottom:1px solid var(--line);padding:10px 0}dt{color:var(--mu);width:8.5em;flex:none}dd{margin:0;overflow-wrap:anywhere}
.ww{display:block;margin-top:36px;background:var(--rz);border-radius:12px;padding:16px 18px;text-decoration:none}.ww b{display:block;color:var(--br)}.ww span{color:var(--mu);font-size:14px}.ww:hover b{text-decoration:underline}
.all{color:var(--br);font-weight:650;display:inline-block;padding:10px 0}
.qa{max-width:46em}.qa h3{font-size:16px;margin:18px 0 2px}.qa p{margin:0;color:var(--mu)}
footer{border-top:1px solid var(--line);color:var(--mu);font-size:13px;padding:24px 0 40px}footer p{margin:0 0 8px;max-width:60em}
@media(min-width:640px){.gr{grid-template-columns:repeat(3,minmax(0,1fr));gap:32px 20px}}
@media(min-width:900px){.w{padding:0 24px}.gr{grid-template-columns:repeat(5,minmax(0,1fr))}.pd{grid-template-columns:minmax(0,1fr) 340px;gap:48px;align-items:start}.ph{height:340px}}
`.replace(/\n/g, "");
