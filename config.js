/* ===================================================================
   プロフィールページ(sorapiyo.f5.si)の設定ファイル
   ★マークの行だけ、自分の値に書き換えてください。
   ここには「公開してOKな値」だけ書きます（パスワードやシークレットは書かない）。
   =================================================================== */
var SITE_CONFIG = {

  // ---- bot認証（Cloudflare Turnstile）-------------------------------
  turnstile: {
    siteKey: "0x4AAAAAAFgrWVzr5n9niR7_",        // ★Turnstileの「サイトキー」を入れる。空のままだとbot認証なし
    ttlMinutes: 60      //   一度通ってから、また確認するまでの時間（分）
  },

  // ---- 一言・サイト設定を読み込む先 ---------------------------------
  hitokoto: {
    api: "https://hitokoto.n4v7h5dv5g.workers.dev/",            // ★WorkerのURLを入れる（例 "https://hitokoto.xxxx.workers.dev"）
                        //   空だと、一言は hitokoto.json、他の内容はHTMLに書いてある初期のものを表示
    file: "hitokoto.json",
    fallback: "えらー"   // 一言が読めなかったときに出す文
  }
};

