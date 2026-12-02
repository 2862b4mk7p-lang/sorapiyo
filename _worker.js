// Pages の「_worker.js」: 管理ページから公開したページを  ドメイン/名前  で表示する。
//   例  sorapiyo.f5.si/my-page  pages.sorapiyo.f5.si/my-page  pages.tnct.f5.si/my-page
// それ以外のアクセスは、いつもどおり静的ファイル（index.html など）をそのまま返す。
//
// 【必要な設定】このPagesプロジェクトの「Settings」→「Bindings」（または Functions）で、
//   KV namespace を変数名 HITOKOTO で紐づける（Workerと同じKVを選ぶ）。紐づけたあと、もう一度デプロイする。

// サイトで使っている名前は、ページ名にできない（worker.js の RESERVED と同じ内容にしておく）
const RESERVED = new Set(["rule", "admin", "api", "auth", "content", "pages", "config", "app", "style", "loader", "gate", "icon", "index", "hitokoto", "noscript", "rules", "favicon", "robots", "sitemap", "assets", "static", "login", "logout", "www", "404"]);

// 公開ページに付けるセキュリティ設定。
// ・外部への通信（fetch等）は禁止  ・フォーム送信は禁止  ・他サイトの枠の中に入れられない
// ・使えるスクリプトの読み込み元は、よく使われるCDNだけ
const PAGE_CSP = [
  "default-src 'none'",
  "script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net https://cdn.tailwindcss.com https://unpkg.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com https://cdn.jsdelivr.net",
  "font-src https://fonts.gstatic.com https://cdnjs.cloudflare.com https://cdn.jsdelivr.net data:",
  "img-src https: data: blob:",
  "media-src https: data: blob:",
  "connect-src 'self'",
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");

// ★このプロジェクトに「Custom domains」でつないだドメインを、下の2つに書く。
//   MAIN_HOSTS      … プロフィールサイトも表示するドメイン（ページも置ける）
//   PAGES_ONLY_HOSTS … 公開ページ専用のドメイン（ページ以外は「見つかりません」を返す）
// ※ 管理ページで選べるドメイン（Workerの PAGE_HOSTS / worker.js の DEFAULT_HOSTS）と同じにしておく
const MAIN_HOSTS = ["sorapiyo.f5.si"];
const PAGES_ONLY_HOSTS = ["pages.sorapiyo.f5.si", "pages.tnct.f5.si"];

const NOT_FOUND = "<!DOCTYPE html><html lang=ja><head><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><meta name=robots content=noindex><title>404</title><style>body{font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;color:#38566b;background:#f4fbfe}h1{font-size:3rem;margin:0}</style></head><body><div style='text-align:center'><h1>404</h1><p>ページが見つかりませんでした</p></div></body></html>";

function htmlResponse(request, html, extra) {
  return new Response(request.method === "HEAD" ? null : html, {
    headers: Object.assign({
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": PAGE_CSP,
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
      "Cache-Control": "public, max-age=60",
    }, extra || {}),
  });
}

export default {
  async fetch(request, env) {
    if ((request.method === "GET" || request.method === "HEAD") && env.HITOKOTO) {
      const u = new URL(request.url);
      const host = u.hostname.toLowerCase();

      // 管理ページの「プレビュー」（10分で消える。検索には出さない）
      const pv = u.pathname.match(/^\/__preview\/([A-Za-z0-9_-]{16,64})\/?$/);
      if (pv) {
        const html = await env.HITOKOTO.get("preview:" + pv[1]);
        if (html !== null) return htmlResponse(request, html, { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" });
      }

      // 公開したページ  ドメイン/名前
      const m = u.pathname.match(/^\/([a-z0-9][a-z0-9-]{1,29})\/?$/);
      if (m && !RESERVED.has(m[1])) {
        let html = await env.HITOKOTO.get("page:" + host + "/" + m[1]);
        if (html === null && host === MAIN_HOSTS[0]) html = await env.HITOKOTO.get("page:" + m[1]);   // 古い形式
        if (html !== null) return htmlResponse(request, html);
      }

      // ページ専用ドメインでは、ページ以外は見せない
      if (PAGES_ONLY_HOSTS.includes(host)) {
        return new Response(request.method === "HEAD" ? null : NOT_FOUND, { status: 404, headers: { "Content-Type": "text/html; charset=utf-8", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex" } });
      }
    }
    return env.ASSETS.fetch(request);
  },
};
