/* Shared look for every page except My collection (which has its own copy in index.html): colours, header, ☰ menu, notice bar, footer.
   Built pages load chrome.css (made from this part by firebase/build-pages.mjs) + pages.css; the Admin page loads chrome.css only. */
*,*::before,*::after{box-sizing:border-box}
:root{
  --bg:#0a1120; --panel:#0f192d; --panel-2:#131f37; --line:#1e2b47; --line-2:#2a3a5c;
  --fg:#e5ebf6; --muted:#8693ae; --faint:#5b6886; --accent:#1fb3e5; --accent-ink:#04121b; --coral:#ff6b57;
  color-scheme:dark;
}
@media (prefers-color-scheme: light){:root:not([data-theme="dark"]):not([data-theme="mid"]){
  --bg:#eef2f8; --panel:#ffffff; --panel-2:#f5f8fc; --line:#dbe2ee; --line-2:#c6d0e1;
  --fg:#0f1a2e; --muted:#56637d; --faint:#8592ab; --accent:#0a86b8; --accent-ink:#ffffff; --coral:#e8513d; color-scheme:light}}
:root[data-theme="mid"]{--bg:#1f2838; --panel:#273244; --panel-2:#2d394d; --line:#38465e; --line-2:#475771; --fg:#edf1f7; --muted:#aab5c8; --faint:#8190a8; --accent:#2bbdeb; --accent-ink:#04121b}
:root[data-theme="light"]{--bg:#eef2f8; --panel:#ffffff; --panel-2:#f5f8fc; --line:#dbe2ee; --line-2:#c6d0e1; --fg:#0f1a2e; --muted:#56637d; --faint:#8592ab; --accent:#0a86b8; --accent-ink:#ffffff; --coral:#e8513d; color-scheme:light}
html{padding-top:env(safe-area-inset-top,0px)}
body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.5 "Roboto",system-ui,-apple-system,"Segoe UI",sans-serif}
a{color:var(--accent)}
.muted{color:var(--muted)}
.wrap{padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));max-width:1320px;margin:0 auto}
/* Jumps to a heading (theme page chips, #minifigures, #brands) stop below the sticky header */
html{scroll-padding-top:88px}
@media (max-width:640px){html{scroll-padding-top:130px}}
/* /sets: room for the sticky A–Z bar too */
.has-az{scroll-padding-top:136px}@media (max-width:640px){.has-az{scroll-padding-top:130px}}
.top{position:sticky;top:env(safe-area-inset-top,0px);z-index:5;background:var(--panel);border-bottom:1px solid var(--line)}
.top .wrap{display:flex;align-items:center;gap:16px;padding-block:12px;flex-wrap:wrap}
button,input,select{font:inherit;color:inherit}
.brand{display:flex;align-items:center;gap:10px;min-width:0}
.brandmark{flex:none;display:block;width:46px;height:46px;border-radius:50%;overflow:hidden}
.brandmark svg{width:100%;height:100%;display:block}
.brandmark .ring,.brandmark .bc{transition:stroke .2s,stroke-opacity .2s,fill .2s}
.brandmark:hover .ring{stroke:#7fdcff;stroke-opacity:1}.brandmark:hover .bc{fill:#7fdcff}
.bname{font-weight:700;font-size:20px;margin:0;letter-spacing:-.01em;display:flex;align-items:center;gap:8px;line-height:1.45}
.bname a{color:var(--fg);text-decoration:none}
.brand .tagline{margin:1px 0 0;font-size:10.5px;line-height:1.45;letter-spacing:.09em;text-transform:uppercase;color:var(--muted)}
.beta{display:inline-flex;align-items:center;line-height:1;font-size:10px;font-weight:500;letter-spacing:.16em;padding:5px 6px 4px 8px;border-radius:5px;background:color-mix(in srgb,var(--coral) 18%,transparent);color:var(--coral)}
.search{flex:1 1 260px;max-width:460px;margin:0 auto;position:relative;display:block}
.search input{width:100%;background:var(--bg);border:1px solid var(--line-2);border-radius:8px;padding:9px 12px 9px 34px;font-size:14px}
.search svg{position:absolute;left:11px;top:50%;transform:translateY(-50%);color:var(--faint)}
.sugg{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:60;background:var(--panel);border:1px solid var(--line-2);border-radius:10px;box-shadow:0 12px 30px rgba(0,0,0,.35);padding:4px;margin:0;list-style:none;max-height:min(70vh,420px);overflow:auto;text-align:left}
.sugg li{display:flex;align-items:center;gap:10px;padding:6px 8px;border-radius:7px;cursor:pointer;min-height:40px}
.sugg li[aria-selected=true],.sugg li:hover{background:var(--panel-2)}
.sugg img,.sugg .sg-ic{width:40px;height:30px;object-fit:contain;flex:none;border-radius:4px;background:#fff}
.sugg .sg-ic{display:grid;place-items:center;background:var(--line);color:var(--faint);font-size:11px;font-weight:700}
.sugg .sg-t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text)}
.sugg .sg-t mark{background:none;color:inherit;font-weight:700}
.sugg .sg-m{color:var(--faint);font-size:12px;white-space:nowrap}
.top-actions{display:flex;gap:8px;align-items:center}
.icon-btn{width:34px;height:34px;display:grid;place-items:center;border-radius:8px;border:1px solid var(--line-2);background:var(--panel-2);cursor:pointer;color:var(--muted);text-decoration:none}
.icon-btn:hover{color:var(--fg);border-color:var(--accent)}
.top .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--line-2);text-decoration:none;font-weight:500;white-space:nowrap;cursor:pointer}
.top .btn.acct{height:34px;padding:0 12px;font-size:13px;border-radius:7px;background:color-mix(in srgb,var(--accent) 12%,var(--panel));border-color:color-mix(in srgb,var(--accent) 45%,var(--line));color:var(--fg)}
.top .btn.acct:hover{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 20%,var(--panel));color:var(--fg)}
.acct .short{display:none}
.acct.in .full{display:none}.acct.in .short{display:inline}
.top .btn.acct.in{padding:0;width:34px;border-radius:50%;font-weight:600;color:var(--accent)}
.cur{width:auto;padding:7px 26px 7px 11px;border-radius:8px;border:1px solid var(--line-2);font-family:"Roboto Mono",ui-monospace,monospace;font-size:12.5px;height:34px;appearance:none;-webkit-appearance:none;background:var(--bg) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238693ae' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 9px center/12px}
.hmenu{position:relative}
.hmenu summary{list-style:none}.hmenu summary::-webkit-details-marker{display:none}
.hmenu summary:hover,.hmenu[open] summary{border-color:var(--accent);color:var(--accent)}
.hmenu nav{position:absolute;right:0;top:calc(100% + 8px);z-index:30;min-width:210px;display:flex;flex-direction:column;padding:6px;border:1px solid var(--line-2);border-radius:12px;background:var(--panel);box-shadow:0 12px 32px rgb(0 0 0/.25)}
.hmenu nav a{padding:10px 12px;border-radius:8px;color:var(--fg);text-decoration:none;font-weight:500;font-size:14px}
.hmenu nav a:hover{background:var(--panel-2);color:var(--accent)}
.hmenu nav a.hm-admin,.hmenu nav a.hm-admin:hover{color:var(--accent)}
/* ☰ menu: an icon on each link, and Sign in as a button at the top when signed out */
.hmenu nav a{display:flex;align-items:center;gap:10px}
.hmenu nav a>svg{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;color:var(--muted);transition:color .15s}
.hmenu nav a:hover>svg{color:var(--accent)}
.hmenu nav a.hm-signin{justify-content:center;margin:2px 0 4px;background:var(--accent);color:var(--accent-ink)}
.hmenu nav a.hm-signin>svg,.hmenu nav a.hm-signin:hover>svg{color:var(--accent-ink)}
.hmenu nav a.hm-signin:hover{background:var(--accent);color:var(--accent-ink);filter:brightness(1.08)}
.hmenu nav a.hm-signin[hidden]{display:none}
/* ☰ menu: Settings (currency) across the full width */
.hmenu .hm-set{grid-column:1/-1}
.hmenu .hm-cur{display:flex;align-items:center;gap:10px;padding:4px 8px 4px 12px;font-size:14px;font-weight:500;color:var(--fg);cursor:pointer}
.hmenu .hm-cur>svg{width:16px;height:16px;flex:none;fill:none;stroke:var(--muted);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.hmenu .hm-cur .cur{margin-left:auto;height:32px}
.hmenu nav hr{border:0;border-top:1px solid var(--line);margin:6px 4px}
/* ☰ menu blocks: a small label over each group of links */
.hmenu nav{min-width:220px;max-height:calc(100vh - 72px);overflow-y:auto}
@media (min-width:700px){.hmenu nav{display:grid;grid-template-columns:repeat(2,minmax(200px,1fr));column-gap:6px}.hmenu nav>a{grid-column:1/-1}} /* wide screens: blocks two by two, so the menu fits without scrolling */
.hmenu .hm-b{display:flex;flex-direction:column;margin-top:6px;padding:2px 0 4px;border-radius:9px;background:var(--bg)}
.hmenu .hm-b a{padding:7px 12px}
.hmenu .hm-h{margin:0;padding:7px 12px 1px;font-size:11px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
.hmenu nav [hidden]{display:none}
.hmenu .unew{margin-left:6px;font-size:11px;font-weight:600;color:#fff;background:var(--coral);border-radius:999px;padding:1px 6px}
.hmenu .mnew{display:inline-block;margin-left:7px;padding:1px 5px;border-radius:5px;border:1px solid var(--coral);font-size:9.5px;font-weight:600;letter-spacing:.1em;line-height:1.3;color:var(--coral);background:color-mix(in srgb,var(--coral) 15%,transparent);vertical-align:1px}
@media (max-width:640px){
  .search{order:3;flex-basis:100%;max-width:none}.top-actions{margin-left:auto}
  .brand .tagline{display:none}.hmenu summary{width:32px;height:32px}
  .acct .full{display:none}.acct .short{display:inline}.top .btn.acct.in{padding:0;width:34px;border-radius:50%;font-weight:600}
  .top .wrap{column-gap:8px}.brand{flex:0 1 auto;gap:8px}.bname{font-size:18px;gap:6px;white-space:nowrap}.brand .beta{font-size:9px;padding:4px 5px 3px 6px}.brandmark{width:32px;height:32px}
  .top-actions{gap:6px;flex:none}.top-actions .icon-btn,.top .btn.acct.in{width:32px;height:32px}.top .btn.acct{height:32px;padding:0 10px}.top-actions .cur{height:32px;padding:5px 22px 5px 9px;background-position:right 7px center;font-size:12px}
}
/* Phones: the My collection icon only once signed in (the round account button leaves room); signed out, Sign in already goes to My collection */
@media (max-width:640px){.top-actions:has(.acct:not(.in)) #collBtn{display:none}}
@media (max-width:420px){.brand .beta{display:none}}
@media (max-width:380px){.top .wrap{column-gap:6px}.brand{gap:6px}.top-actions{gap:5px}.top .btn.acct{padding:0 8px}.top-actions .cur{background-image:none;padding:5px 7px;text-align:center}}
@media (max-width:340px){.bname{font-size:16px}.brandmark{width:28px;height:28px}}
.muted{color:var(--muted)}
/* The footer's full-width band and line reach past the page edges: never let that scroll sideways */
html{overflow-x:hidden}@supports (overflow:clip){html{overflow-x:clip}}
.foot-site{margin-top:40px;border-top:1px solid var(--line);padding-block:20px 28px;display:flex;flex-direction:column;gap:10px;font-size:13px;color:var(--muted)}
.foot-site{position:relative;border-top:0!important;background:var(--panel);box-shadow:0 0 0 100vmax var(--panel);clip-path:inset(-1px -100vmax -100vmax)}
.foot-site::before{content:"";position:absolute;top:-1px;left:calc(50% - 50vw);width:100vw;border-top:1px solid var(--line)}
.foot-row{display:flex;justify-content:space-between;align-items:center;gap:12px 24px;flex-wrap:wrap}
.foot-brand b{color:var(--fg);font-weight:700}
.foot-links{display:flex;gap:8px 20px;flex-wrap:wrap;align-items:center}
.foot-aob{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.foot-aob .foot-label{margin-right:4px}
.foot-aob .pipe{color:var(--muted);font-size:18px;padding:0 8px}
.foot-site a.soc{width:32px;height:32px;display:grid;place-items:center;border-radius:8px;border:1px solid var(--line-2);background:var(--panel-2);color:var(--muted)}
.foot-site a.soc:hover{color:var(--accent);border-color:var(--accent);text-decoration:none}
.foot-label{color:var(--fg);font-weight:500}
.foot-site a{color:var(--accent);text-decoration:none}
.foot-site a:hover{text-decoration:underline;text-underline-offset:3px}
.foot-src{margin:12px 0 4px;display:flex;gap:6px 18px;flex-wrap:wrap;font-size:12.5px;padding-top:22px;border-top:1px solid var(--line)}
.foot-src span:empty{display:none}
.fine{margin:0;font-size:11.5px;color:var(--faint);max-width:none}
.notice{display:flex;align-items:center;gap:10px;margin-top:16px;padding:7px 40px 7px 10px;border-radius:10px;border:1px solid color-mix(in srgb,var(--accent) 45%,var(--line));background:color-mix(in srgb,var(--accent) 12%,var(--panel));position:relative}
.notice[hidden]{display:none}
.notice .ni{flex:0 0 auto;width:20px;height:20px;border-radius:50%;background:var(--accent);color:var(--accent-ink);display:grid;place-items:center;font-weight:700;font-size:12px}
.notice b{font-weight:500}
.notice p{margin:0;color:var(--muted);font-size:13.5px;line-height:1.4;max-width:none}
.notice .x{position:absolute;top:50%;right:7px;transform:translateY(-50%);width:26px;height:26px;border-radius:6px}
.notice .x svg{width:10.5px;height:10.5px}
:root[data-theme="light"] .notice b{color:var(--accent)}
@media (prefers-color-scheme: light){:root:not([data-theme="dark"]):not([data-theme="mid"]) .notice{background:color-mix(in srgb,var(--accent) 18%,#fff);border-color:var(--accent)}:root:not([data-theme="dark"]):not([data-theme="mid"]) .notice b{color:var(--accent)}}
@media (max-width:640px){.notice .nmore{display:none}.notice{padding:9px 38px 9px 10px;gap:8px}.notice p{font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}}
.notice + .crumbs{margin-top:16px}
/* ===== page content (set, theme, brand, home, About…) ===== */
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--line-2);background:var(--panel-2);color:var(--fg);border-radius:8px;padding:9px 16px;font:inherit;font-weight:500;text-decoration:none;white-space:nowrap}
.btn:hover{border-color:var(--accent);color:var(--accent)}
.btn.primary{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.btn.primary:hover{filter:brightness(1.08);color:var(--accent-ink)}
.crumbs{margin:18px 0 16px;font-size:13px;color:var(--muted)}.crumbs a{color:var(--muted);text-decoration:none}.crumbs a:hover{color:var(--accent)}.crumbs .sep{margin:0 6px;color:var(--faint)}
h1{margin:0 0 4px;font-size:30px;font-weight:500;line-height:1.2}
h2{margin:34px 0 12px;font-size:19px;font-weight:500}
.sub{margin:0 0 20px;color:var(--muted)}
.pill{display:inline-block;padding:1px 9px;border-radius:999px;font-size:12.5px;font-weight:500;background:var(--panel-2);border:1px solid var(--line-2);color:var(--muted)}
.pill.soon{color:var(--coral);border-color:var(--coral)}
.setgrid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:28px;align-items:stretch}
.side{display:flex;flex-direction:column}
.pic{background:#fff;border-radius:12px;padding:18px;display:flex;align-items:center;justify-content:center;min-height:260px}
.pic img{max-width:100%;max-height:420px;object-fit:contain}
.track{display:flex;flex-direction:column;gap:6px;padding:18px;border:1px solid var(--accent);border-radius:12px;background:var(--panel)}
.track.wide{margin-bottom:8px}
.row{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.links{margin-top:auto;padding-top:18px;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.links .btn{width:100%}
.pricebox{margin:20px 0 0;padding:16px 18px;border:1px solid var(--line);border-radius:12px;background:var(--panel);display:flex;flex-direction:column;gap:10px}
.pricebox .phead{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 12px}
.pricebox .syncbtn{padding:5px 12px;font-size:13px;margin-left:auto}.pricebox .syncbtn:disabled{opacity:.6;cursor:wait}.pricebox .syncmsg{margin:8px 0 0}.pricebox .syncmsg.err{color:var(--coral)}
.pricebox .cur-note{font-size:12px}
.pvals{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px}
.pv{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border-radius:10px;background:var(--panel-2);border:1px solid var(--line)}
.pv .pk{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.pv .pn{font-size:22px;font-weight:600;font-variant-numeric:tabular-nums}
.facts{display:grid;grid-template-columns:auto 1fr;gap:8px 18px;margin:20px 0 0;padding:18px;border:1px solid var(--line);border-radius:12px;background:var(--panel)}
.facts dt{color:var(--muted)}.facts dd{margin:0}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}
.card{display:flex;gap:12px;align-items:center;padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:var(--fg);text-decoration:none}
.card:hover{border-color:var(--accent)}
.card img,.noimg{width:72px;height:54px;object-fit:contain;background:#fff;border-radius:6px;flex:none}
.noimg{display:block;background:var(--panel-2)}.noimg.big{width:100%;height:260px}
.cb{display:flex;flex-direction:column;min-width:0}
.cn{font-weight:500;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.cm{color:var(--muted);font-size:13px;font-family:"Roboto Mono",ui-monospace,monospace}
.figs{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px}
.fig{display:flex;flex-direction:column;gap:4px;padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--panel);font-size:13.5px}
.fig img{width:100%;height:160px;object-fit:contain;background:#fff;border-radius:6px}
.fig{position:relative}.fq{position:absolute;top:14px;right:14px;z-index:1;padding:2px 8px;border-radius:999px;background:var(--accent);color:var(--accent-ink);font-weight:700;font-size:13px;line-height:1.4;font-family:"Roboto Mono",ui-monospace,monospace}
/* minifigure values on set pages */
/* two equal columns, label above the price, so every card lines up whatever the price length */
.fv{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:auto;padding-top:8px;border-top:1px solid var(--line);font-size:12.5px;min-height:44px;align-items:start}
.fvi{display:flex;flex-direction:column;gap:1px;min-width:0}.fvi i{font-style:normal;color:var(--muted);font-size:11.5px}.fvi b{font-weight:600;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fv[data-none] .fvi{display:none}.fv[data-none]::before{content:'No price yet';color:var(--muted);grid-column:1/-1;align-self:center}
.figtotal{margin:-4px 0 14px}.figtotal .ftl{margin:0 0 2px;font-size:15px}.figtotal .fine{margin:0}
.yrf{display:flex;align-items:center;gap:8px;margin:0 0 4px;font-size:13.5px;color:var(--muted)}
.yrsel{font:inherit;font-size:13.5px;color:var(--fg);background:var(--panel,transparent);border:1px solid var(--line-2);border-radius:999px;padding:5px 30px 5px 12px;cursor:pointer;appearance:none;-webkit-appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238592ab' stroke-width='2.6' stroke-linecap='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 11px center}
.yrsel:hover,.yrsel.on{border-color:var(--accent)}.yrsel.on{color:var(--accent);font-weight:500}
.cards[hidden],.card[hidden],h2[hidden],.jump a[hidden],#yrRange[hidden]{display:none!important}
.jump{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 0}
.jump a{padding:5px 11px;border:1px solid var(--line-2);border-radius:999px;text-decoration:none;font-size:13.5px;color:var(--fg)}.jump a:hover{border-color:var(--accent)}
.tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}
.tile{display:flex;flex-direction:column;padding:12px 14px;border:1px solid var(--line);border-radius:10px;background:var(--panel);text-decoration:none;color:var(--fg)}.tile:hover{border-color:var(--accent)}
@media (max-width:760px){
  .setgrid{grid-template-columns:1fr}
  .pic{min-height:200px}
  h1{font-size:24px}
}
/* home page */
.hero{margin:28px 0 8px;padding:28px;border:1px solid var(--line);border-radius:16px;background:var(--panel)}
.hero h1{font-size:32px;margin:0 0 8px}
.lead{margin:0;color:var(--muted);max-width:720px;font-size:16px}
.hero .lead{max-width:none}
.hsec{margin-top:30px}
.hhead{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}.hhead h2{margin:0}
.hhead > a{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;font-size:13.5px;font-weight:500;text-decoration:none;color:var(--fg);padding:7px 13px;border:1px solid var(--line-2);border-radius:8px;background:var(--panel)}
.hhead > a:hover{border-color:var(--accent);color:var(--accent)}
.tcards{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}
.tcard{display:flex;gap:12px;align-items:center;padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--panel)}
.tcard.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 8%,var(--panel))}
.tpic img,.tpic .noimg{width:96px;height:72px;object-fit:contain;background:#fff;border-radius:6px;display:block}
.tcard .cn{color:var(--fg);text-decoration:none}.tcard .cn:hover{color:var(--accent)}
.tick{display:inline-flex;align-items:center;gap:7px;margin-top:6px;font-size:13.5px;cursor:pointer;color:var(--muted)}
.tick input{width:18px;height:18px;accent-color:var(--accent);margin:0}
.tcard.on .tick{color:var(--accent);font-weight:500}
.ttiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.ttile{display:flex;flex-direction:column;gap:2px;padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:var(--fg);text-decoration:none}
.ttile:hover{border-color:var(--accent)}
.ttile img{width:100%;height:80px;object-fit:contain;background:#fff;border-radius:6px;margin-bottom:6px}
/* Home: every brand on one row, smaller tiles (scrolls sideways on narrow screens) */
.brandrow{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px;overflow-x:auto;scrollbar-width:thin}
.brandrow .ttile{padding:8px;min-width:104px}
.brandrow .ttile img{height:52px;margin-bottom:4px}
.brandrow .cn{font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.brandrow .cm{font-size:12px}
.tickbar{position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:20;display:flex;align-items:center;gap:14px;padding:10px 12px 10px 18px;border:1px solid var(--accent);border-radius:12px;background:var(--panel);box-shadow:0 10px 30px rgb(0 0 0/.3);width:max-content;max-width:calc(100vw - 24px)}
.tickbar[hidden]{display:none}
@media (max-width:640px){.hero{padding:20px}.hero h1{font-size:24px}.tickbar{gap:10px;font-size:13.5px}}
/* About and Privacy */
.prose{display:flex;flex-direction:column;gap:16px;margin-top:16px}
.box{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:22px 24px}
.box > :first-child{margin-top:0}.box > :last-child{margin-bottom:0}
.prose p,.prose ul{max-width:none}
.prose p,.prose li{color:var(--muted);line-height:1.65}
.prose li{margin:6px 0}
.prose b{color:var(--fg);font-weight:500}
.prose h2{margin:0 0 8px}
.prose .lead{font-size:17px}
.prose .date{font-size:13px}
.choice{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px}
.choice button{font:inherit;font-size:14px;cursor:pointer;border-radius:7px;padding:6px 12px;border:1px solid var(--line-2);background:var(--panel);color:var(--fg)}
.choice button[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.choice span{font-size:13px;color:var(--muted)}
@media (max-width:640px){.box{padding:18px 16px}}
.linkbtn{all:unset;cursor:pointer;color:var(--accent);text-decoration:underline;text-underline-offset:3px}
.linkbtn:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.dlg{border:1px solid var(--line-2);border-radius:14px;background:var(--bg);color:var(--fg);padding:0;width:min(1040px,94vw);max-height:88vh}
.dlg::backdrop{background:rgb(4 10 20/.6)}
.dhead{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;background:var(--panel);border-bottom:1px solid var(--line)}
.dhead h2{margin:0;font-size:18px}
.dlg .figs{padding:20px}
@media (max-width:640px){.dlg{width:100vw;max-width:100vw;max-height:92vh;margin:auto 0 0;border-radius:14px 14px 0 0}.figs{grid-template-columns:repeat(2,1fr)}.fig img{height:130px}}
.rel h2{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}.rel .v{font-family:"Roboto Mono",ui-monospace,monospace;font-size:13px;color:var(--accent)}.rel .d{font-size:13px;color:var(--faint);font-weight:400}
.fig{font:inherit;color:inherit;text-align:left;cursor:zoom-in}.fig:hover{border-color:var(--accent)}
.picbtn{all:unset;cursor:zoom-in;display:flex;align-items:center;justify-content:center;width:100%}
.picbtn img{max-width:100%;max-height:420px;object-fit:contain}
.zoomdlg{width:min(900px,94vw)}
.zoomdlg .dhead b{display:block;font-size:16px}.zoomdlg .dhead .cm{display:block;margin-top:2px}
.zoombody{background:#fff;display:flex;align-items:center;justify-content:center;padding:24px;min-height:300px}
.zoombody img{max-width:100%;max-height:72vh;object-fit:contain}
@media (max-width:640px){.zoomdlg{width:100vw}}
@media (max-width:640px){.hhead{flex-wrap:wrap;row-gap:8px}.hhead > a{white-space:normal}}
.kv{display:grid;grid-template-columns:auto 1fr;gap:8px 18px;margin:8px 0 0}.kv dt{color:var(--muted)}.kv dd{margin:0}
.prose ol{color:var(--muted)}.prose ol li{margin:6px 0}
/* Delete your account: light red box with a red border */
.box.danger{--red:#d93036;background:color-mix(in srgb,var(--red) 7%,var(--panel));border-color:var(--red)}
:root[data-theme="dark"] .box.danger,:root[data-theme="mid"] .box.danger{--red:#ff5c62;background:color-mix(in srgb,var(--red) 12%,var(--panel))}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .box.danger{--red:#ff5c62;background:color-mix(in srgb,var(--red) 12%,var(--panel))}}
.box.danger h2{color:var(--red)}
.btn.warn{color:#fff;background:var(--red,#d93036);border-color:var(--red,#d93036)}.btn.warn:hover{filter:brightness(1.08);color:#fff}
/* The confirm step slides down inside the box (grid rows 0fr → 1fr), no jump to another page */
.box.danger .btn[hidden]{display:none}
.delmore{display:grid;grid-template-rows:0fr;transition:grid-template-rows .28s ease}
.delmore.open{grid-template-rows:1fr}
.delmore > div{overflow:hidden;min-height:0}
.delmore .delin{border-top:1px solid color-mix(in srgb,var(--red) 35%,transparent);margin-top:14px;padding-top:14px}
.delmore .delin p{margin:0 0 10px}
.keepbox{display:flex;gap:8px;align-items:center;color:var(--muted);margin:0 0 14px;cursor:pointer}
.keepbox input{width:16px;height:16px;margin:0;flex:none;accent-color:var(--accent)}
.delmsg{margin:10px 0 0;font-weight:600}.delmsg:empty{display:none}
@media (prefers-reduced-motion: reduce){.delmore{transition:none}}
/* Totals tiles (My account), like the Admin page's cards */
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:12px 0 16px;max-width:none}
.stat{background:var(--panel-2);border:1px solid var(--line);border-radius:12px;padding:12px 14px}
.stat .k{font-size:12px;color:var(--muted)}
.stat .v{font-size:26px;font-weight:500;line-height:1.2;margin-top:2px;font-variant-numeric:tabular-nums}
@media (max-width:520px){.stats{grid-template-columns:1fr 1fr;gap:8px}.stat .v{font-size:22px}}
.lostbox{display:flex;align-items:center;gap:32px}
.lost{width:220px;flex:none}
@media (max-width:640px){.lostbox{flex-direction:column;align-items:flex-start;gap:16px}.lost{width:170px}}
.az{position:sticky;top:72px;z-index:3;display:flex;flex-wrap:wrap;gap:4px;margin:0 0 6px;padding:8px 0;background:var(--bg)}
.az a,.az span{min-width:30px;height:30px;display:grid;place-items:center;border-radius:7px;font-size:13.5px;font-weight:500}
.az a{border:1px solid var(--line-2);background:var(--panel);color:var(--fg);text-decoration:none}.az a:hover{border-color:var(--accent);color:var(--accent)}
.az span{color:var(--faint);opacity:.55}
.azh{margin:22px 0 10px;font-size:16px;font-weight:600;color:var(--accent)}
@media (max-width:640px){.az{position:static;gap:3px}.az a,.az span{min-width:26px;height:28px;font-size:12.5px}}
@media (max-width:640px){.tiles{grid-template-columns:1fr 1fr;gap:8px}.tile{padding:10px 12px}}
/* Blog: weekly updates and news: one post per weekly update */
.posts{display:flex;flex-direction:column;gap:20px;margin-top:20px}
.post{display:grid;grid-template-columns:minmax(0,360px) minmax(0,1fr);gap:24px;align-items:stretch;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:20px}
.post-pic{display:grid;place-items:center;aspect-ratio:4/3;background:#fff;border-radius:10px;overflow:hidden}
.post-pic img{width:100%;height:100%;object-fit:contain}
.post-body{display:flex;flex-direction:column;gap:10px;min-width:0}
.post-pic{align-self:start}
.post-date{margin:0;font-size:12.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.post h2{margin:0;font-size:22px;line-height:1.25;font-weight:600}
.post h2 a{color:var(--fg);text-decoration:none}.post h2 a:hover{color:var(--accent)}
.post-intro,.post-lede{margin:0;color:var(--muted);line-height:1.55;max-width:90ch}
.post-lede{margin:0 0 20px;font-size:16px}
.post-thumbs{display:flex;flex-wrap:wrap;gap:8px}
.post-thumbs a{width:64px;height:48px;display:grid;place-items:center;background:#fff;border-radius:7px;overflow:hidden;border:1px solid var(--line)}
.post-thumbs img{width:100%;height:100%;object-fit:contain}
.post-pic .noimg,.post-thumbs .noimg{width:100%;height:100%;border-radius:0}
.post-more{font-weight:500;margin-top:auto;align-self:flex-end;padding-top:6px}
/* Link arrows (14 Nov): thin line arrow that slides a little on hover; on blog cards it sits in a thin ring that fills aqua on hover */
.arr{width:15px;height:15px;flex:none;transition:transform .18s ease}
a:hover > .arr{transform:translateX(3px)}
.arr-ring{width:24px;height:24px;margin:-4px -8px -4px 2px;border:1.5px solid currentColor;border-radius:50%;display:inline-grid;place-items:center;flex:none;transition:background .18s ease,border-color .18s ease,color .18s ease}
.arr-ring svg{width:13px;height:13px}
a:hover > .arr-ring{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
@media (prefers-reduced-motion:reduce){.arr,.arr-ring{transition:none}a:hover > .arr{transform:none}}
.post.nopic{grid-template-columns:1fr}
.post-kicker{color:var(--coral)}
/* Tags: on each post, on the post pages and as a bar at the top of /blog and the tag pages */
.post-tags,.tagbar{display:flex;flex-wrap:wrap;gap:6px;margin:0}
.tagbar{margin:16px 0 0}
.post-page .post-tags{margin-top:18px}
.tag{display:inline-flex;align-items:center;gap:5px;font-size:12.5px;line-height:1;padding:6px 10px;border-radius:999px;border:1px solid color-mix(in srgb,var(--accent) 30%,var(--line-2));background:color-mix(in srgb,var(--accent) 14%,var(--panel-2));color:var(--fg);text-decoration:none;white-space:nowrap}
a.tag:hover{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 22%,var(--panel-2));color:var(--fg)}
.tag span{color:var(--muted);font-size:11.5px}
.tag.on{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}.tag.on span{color:inherit;opacity:.8}
.tag.more{color:var(--muted)}
.article{max-width:68ch;margin:0 0 8px;min-width:0}.article p{margin:0 0 14px;line-height:1.65}
.post-src{margin-top:18px}
.post-page{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:24px 28px;margin-top:16px}
.post-page .hsec:last-child{margin-bottom:0}
@media (max-width:640px){.post-page{padding:16px}}
.article-pic{width:100%;aspect-ratio:4/3;background:#fff;border-radius:12px;overflow:hidden;margin:0;align-self:start;display:grid;place-items:center}.article-pic img{width:100%;height:100%;object-fit:contain}
.post-date+.post-lede{margin-top:10px}
/* Article page: picture on the left, text on the right; stacked on phones */
.article-row{display:grid;grid-template-columns:minmax(0,360px) minmax(0,1fr);gap:28px;align-items:start;margin-bottom:8px}
.article-row .article{margin:0}.article-row .article p:first-child{margin-top:0}
.article-row:not(:has(.article-pic,.slides)){grid-template-columns:1fr}
/* Article slideshow: every set's picture, one at a time */
.slides{position:relative;min-width:0}
.slides-track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scroll-behavior:smooth;border-radius:12px;background:#fff;border:1px solid var(--line);scrollbar-width:none;outline:none}
.slides-track::-webkit-scrollbar{display:none}
.slide{flex:0 0 100%;margin:0;aspect-ratio:4/3;scroll-snap-align:start;display:grid;place-items:center}
.slide img{width:100%;height:100%;object-fit:contain}
.slides-btn{position:absolute;top:calc(50% - 22px);transform:translateY(-50%);width:36px;height:36px;border-radius:50%;border:1px solid var(--line-2);background:color-mix(in srgb,var(--panel) 88%,transparent);color:var(--fg);font-size:22px;line-height:1;cursor:pointer;display:grid;place-items:center;padding:0 0 3px}
.slides-btn:hover{border-color:var(--accent);color:var(--accent)}
.slides-btn.prev{left:10px}.slides-btn.next{right:10px}
.slides-btn[disabled]{opacity:0;pointer-events:none}
.slides-cap{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:10px 2px 0;font-size:13.5px;color:var(--muted)}
.slides-name{min-width:0}
.slides-dots{display:flex;gap:6px;flex:none}
.slides-dots button{width:8px;height:8px;border-radius:50%;border:0;padding:0;background:var(--line-2);cursor:pointer}
.slides-dots button[aria-current="true"]{background:var(--accent)}
.slides.one .slides-btn,.slides.one .slides-dots{display:none}
@media (max-width:760px){.article-row{grid-template-columns:1fr;gap:18px}}
@media (max-width:640px){.post{grid-template-columns:1fr;gap:14px;padding:14px}.post h2{font-size:19px}}
.authdlg{width:min(440px,94vw)}
.authbody{padding:18px 20px 20px;background:var(--panel)}
.authbody p{margin:0 0 12px;color:var(--muted);font-size:14px}.authbody p b{color:var(--fg);font-weight:500}
.authbody label{display:block;font-size:13px;color:var(--muted);margin-bottom:4px}
.authbody .inp{width:100%;background:var(--bg);border:1px solid var(--line-2);border-radius:8px;padding:10px 12px;font-size:15px;margin-bottom:10px}
.authbody .btn{width:100%}
.authbody .or{display:flex;align-items:center;gap:10px;margin:14px 0;color:var(--faint);font-size:12px}.authbody .or::before,.authbody .or::after{content:"";flex:1;border-top:1px solid var(--line)}
.authbody .fine{font-size:12px;margin-top:12px}.authbody .err{color:var(--coral)}
.authdlg [hidden]{display:none!important}
.noimg{background:#f3f5f9 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 120'%3E%3Cg fill='%23c9d2e0'%3E%3Crect x='48' y='44' width='64' height='30' rx='5'/%3E%3Crect x='58' y='37' width='14' height='9' rx='3'/%3E%3Crect x='88' y='37' width='14' height='9' rx='3'/%3E%3C/g%3E%3C/svg%3E") center/contain no-repeat}
img.nopic{object-fit:contain;background:#f3f5f9}
/* On special (deals): /deals, the On special boxes on Home and the Blog, the line in a set page's Value box */
.pricebox .sale{margin:0;padding:9px 12px;border-radius:9px;font-size:14px;background:color-mix(in srgb,var(--coral) 12%,var(--panel));border:1px solid color-mix(in srgb,var(--coral) 35%,var(--line))}
.pricebox .sale b{color:var(--coral)}
.pricebox .sale a{white-space:nowrap}
.dtag{display:inline-block;font-size:11px;font-weight:600;letter-spacing:.06em;padding:2px 7px;border-radius:5px;color:var(--beta-ink,var(--coral));background:color-mix(in srgb,var(--beta-fill,var(--coral)) var(--beta-tint,15%),transparent)}
.dprice{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 8px;margin-top:4px;font-variant-numeric:tabular-nums}
.dprice b{font-size:17px}
.dprice s{color:var(--faint);font-size:13px}
.dprice .dtag{align-self:center}
.tcard .dwhere{display:block;font-size:12.5px;color:var(--muted);margin-top:2px}
.deals{display:flex;flex-direction:column;gap:14px;margin-top:18px}
.deal{padding:16px 18px;border:1px solid var(--line);border-radius:12px;background:var(--panel)}
.deal .dealhead{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 14px;margin-bottom:10px}
.deal h2{font-size:18px;margin:0}
.deal .dkick{font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--coral);margin:0 0 3px}
.deal .dwhen{font-size:13px;color:var(--muted)}
.deal .tcards{margin-bottom:10px}
.deal .dnote{margin:0 0 10px;color:var(--muted);font-size:14px}
.deal .dpost{margin:4px 0 12px;max-width:80ch;line-height:1.55}.deal .dpost p{margin:0 0 8px}
.post-more-text{color:var(--muted)}
.deal .row{display:flex;gap:8px;flex-wrap:wrap}
@media (max-width:640px){.deal{padding:14px}.deal h2{font-size:16px}}

/* Deal posts in the /blog feed (pages.js dealPosts): a % OFF badge on the picture, a plain store chip, ended ones faded */
.dealpost .post-pic{position:relative}
.post-off{position:absolute;top:10px;left:10px;font-size:12px;background:color-mix(in srgb,var(--coral) 92%,#000);color:#fff}
.tag.plain{background:transparent;border-style:dashed;cursor:default}
.post-ended{color:var(--coral);font-weight:500}
.dealpost.over .post-pic img{opacity:.6;filter:grayscale(.5)}
.deal{scroll-margin-top:80px}
/* About page (its own layout: no automatic boxes) */
.about{margin-top:8px}
.ab-hero{position:relative;overflow:hidden;margin-top:12px;background:linear-gradient(135deg,color-mix(in srgb,var(--accent) 12%,var(--panel)),var(--panel) 60%)}
.ab-hero::after{content:"";position:absolute;top:0;right:0;bottom:0;width:52%;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='34' height='34' viewBox='0 0 34 34'%3E%3Ccircle cx='17' cy='17' r='10' fill='none' stroke='%236b7888' stroke-width='1.6'/%3E%3Cpath d='M11.5 14.5a6.5 6.5 0 0 1 5-4.4' fill='none' stroke='%236b7888' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E") repeat right 6px top 6px/34px 34px;opacity:.55;-webkit-mask:radial-gradient(ellipse 85% 120% at 100% 0,#000 15%,rgba(0,0,0,.35) 45%,transparent 75%);mask:radial-gradient(ellipse 85% 120% at 100% 0,#000 15%,rgba(0,0,0,.35) 45%,transparent 75%);pointer-events:none}
.ab-hero > *{position:relative;z-index:1}
.ab-hero h1{margin:0 0 10px}
.ab-hero .lead{max-width:calc(100% - 200px);font-size:17px;line-height:1.6}
.about .hl,.ab-hero .hl{display:flex;flex-wrap:wrap;gap:8px;list-style:none;padding:0;margin:16px 0 18px}
.about .hl li,.ab-hero .hl li{margin:0;padding:5px 12px 5px 28px;border:1px solid var(--line-2);border-radius:999px;background:var(--panel-2);color:var(--fg);font-size:13.5px;position:relative}
.about .hl li::before,.ab-hero .hl li::before{content:"";position:absolute;left:11px;top:50%;width:8px;height:8px;margin-top:-4px;border-radius:2px;background:var(--accent)}
.ab-cta{margin:0;display:flex;flex-wrap:wrap;gap:8px}
.ab-h{margin:36px 0 14px;font-size:21px}
.feats{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}
.feat{--c:var(--accent);padding:18px;border:1px solid var(--line);border-radius:12px;background:var(--panel);transition:border-color .15s,transform .15s}
.feats .feat:hover{border-color:var(--c);transform:translateY(-2px)}
.feat.f-r{--c:#e3483a}.feat.f-y{--c:#e8b416}.feat.f-g{--c:#2fb36b}
.feat .fi{display:grid;place-items:center;width:40px;height:40px;border-radius:10px;margin:4px 0 12px;color:var(--c);background:color-mix(in srgb,var(--c) 16%,transparent);position:relative}
.feat .fi::after{content:"";position:absolute;top:-5px;left:9px;width:22px;height:5px;border-radius:3px 3px 0 0;background:color-mix(in srgb,var(--c) 16%,transparent)}
.feat svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.feat h3{margin:0 0 4px;font-size:15.5px;font-weight:500;color:var(--fg)}
.feat p{margin:0;font-size:14px;line-height:1.55;color:var(--muted)}
.ab-free{display:flex;align-items:center;justify-content:space-between;gap:20px;margin:28px 0 12px;padding:22px 24px;border-radius:14px;border:1px solid color-mix(in srgb,var(--accent) 40%,var(--line));background:color-mix(in srgb,var(--accent) 9%,var(--panel))}
.ab-free h2{margin:0 0 6px}.ab-free p{margin:0;color:var(--muted);max-width:760px;line-height:1.6}
.ab-free .btn{flex:none}
.ab-two{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.ab-src{margin:22px 0 8px;font-size:13px;line-height:1.6;color:var(--faint)}
.ab-src b{color:var(--muted);font-weight:500}
.steps{list-style:none;padding:0;margin:0;grid-template-columns:repeat(4,minmax(0,1fr))}
@media (max-width:1000px){.steps{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:520px){.steps{grid-template-columns:1fr}}
.steps .fi b{font-size:18px;font-weight:700;line-height:1}
.ab-free b{color:var(--fg);font-weight:500}
.home-hero .lead{max-width:calc(100% - 200px)}
.feats.four{grid-template-columns:repeat(4,minmax(0,1fr))}
a.feat{display:block;text-decoration:none;color:inherit}
@media (max-width:1000px){.feats.four{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:520px){.feats.four{grid-template-columns:1fr}}
.slim-hero{padding:18px 24px;margin:10px 0 16px}
.slim-hero h1{font-size:28px;margin:0 0 4px}
.slim-hero .lead{font-size:15.5px;margin:0}
.slim-hero .hl{margin:12px 0 0}
@media (max-width:900px){.ab-hero::after{display:none}.ab-hero .lead{max-width:none}}
@media (max-width:640px){.ab-free{flex-direction:column;align-items:flex-start;padding:18px 16px}.ab-two{grid-template-columns:1fr}.ab-hero::after{opacity:.5}}
