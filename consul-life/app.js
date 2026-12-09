/* コンサル人生スロット — 画面 */
{
  const D = CL.D;
  const app = document.getElementById('app');
  const KEY = 'consul-life-v1';
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const man = n => Math.round(n).toLocaleString('ja-JP');
  const yen = n => { const v = Math.round(n); if (Math.abs(v) >= 10000) return (v / 10000).toFixed(1).replace(/\.0$/, '') + '億円'; return man(v) + '万円'; };
  const badge = k => `<span class="badge k-${esc(k)}">${esc(k === 'モデル' ? 'モデル上の推定' : k)}</span>`;
  const LEN = { '5': 300, '15': 900, '30': 1800, '60': 3600 };
  const LEN_L = [['5', '約5分'], ['15', '約15分'], ['30', '約30分'], ['60', '約1時間'], ['result', '結果だけ']];

  let store = { set: { sex: '', mode: 'normal', len: '5', pref: '' }, count: 0, S: null, theme: '' };
  let S = null, view = 'title', speed = 1, paused = false, timer = null, cutQ = [], popQ = [], carKey = '', logN = 14, menuOpen = false;
  let coh = null, cohRun = null, cohP = 0, funnel = null, funnelRun = 0, decKey = '', sceneKey = '', allocKey = '';

  function save() { try { store.S = S; localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { } }
  function load(data) {
    try { const raw = data && data.store ? data.store : JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw && raw.set) store = Object.assign(store, raw); } catch (e) { }
    S = store.S || null;
    if (store.theme) document.documentElement.dataset.theme = store.theme;
  }
  window.claude?.hot?.snapshot?.(() => ({ store: Object.assign({}, store, { S }) }));

  /* ============ タイトル ============ */
  function renderTitle() {
    view = 'title'; stopTimer(); document.body.classList.remove('wide');
    const st = store.set;
    const pill = (name, val, label, dis) => `<button type="button" class="pill" data-k="${name}" data-v="${esc(val)}" aria-pressed="${st[name] === val}" ${dis ? 'disabled' : ''}>${esc(label)}</button>`;
    const modeD = st.mode === 'potential' ? '生まれつきの素質（地頭・対人の力・体力）と、伸びる時期の型が伏せられた状態で始まります。素質は人生の中で少しずつ分かっていきます。素質が高くても、案件・上司・働き方しだいで開花しないことがあり、低くても積み重ねで大きく伸びることがあります。人生を終えたあとに、素質と成長をふりかえれます。' : 'モデルに合わせた、ふつうの人生です。素質は表に出さず、能力は同じ年代の中での位置として動きます。';
    const lenD = st.len === 'result' ? '決断もすべておまかせで、最後まで一気に進めます。' : '平均寿命まで生きた場合の目安です。途中で一時停止や倍速もできます。「結果だけ」は決断もおまかせで進めます。';
    const live = S && !S.dead;
    app.innerHTML = `<div class="wrap">
<header class="top"><span class="brand">コンサル人生スロット</span><nav><a href="#stats">統計と出典</a><button class="icon" id="themeBtn" aria-label="明るさを切り替える"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M9 1.5a7.5 7.5 0 0 1 0 15z" fill="currentColor"/></svg></button></nav></header>
<section class="hero band">
<p class="kick">コンサル人生シミュレーション · モデルにもとづく</p>
<h1>コンサル人生スロット</h1>
<p class="lead">どの人生も、どこかで必ずコンサルを通ります。新卒で入るのか、会社員を経て中途で入るのか、40歳を過ぎてから転身するのか。外資の戦略ファームか、地方の小さなコンサル会社か。どこまで上がり、いつ、どう離れるのか。ひとりの人生を、生まれてから最後まで確率で回します。選べるのは、そのときどきの決断だけです。</p>
<p class="count">このブラウザで始まった人生：<b>${man(store.count)}</b>人</p>
<div class="slot bornBox"><p class="bq">どこに生まれ、どの学校に受かり、どのファームに入るのか。結果は生まれてからのお楽しみです。</p>
<button class="btn pri big" id="born">生まれる</button>
<p class="bs">設定：${esc([st.sex === 'm' ? '男性' : st.sex === 'f' ? '女性' : '性別は抽選', st.mode === 'potential' ? 'ポテンシャルモード' : '通常モード', (LEN_L.find(l => l[0] === st.len) || [0, ''])[1], st.pref || '出生地は抽選'].join(' · '))}　<a href="#setup" id="toSetup">設定を変える</a></p>
</div>
</section>
${live ? `<section class="panel"><h2>続きから</h2><p>${esc(S.name.join(' '))}さん、${S.age}歳（${S.year}年）。${esc(S.pref)}生まれ。</p><div class="row"><button class="btn pri" id="resume">続きを生きる</button><button class="btn" id="discard">この人生をやめる</button></div></section>` : ''}
${S && S.dead ? `<section class="panel"><h2>前回の人生</h2><p>${esc(S.name.join(' '))}さん（${S.birthYear}–${S.birthYear + S.age}）。「${esc(S.ep)}」</p><button class="btn" id="lastRec">記録を見る</button></section>` : ''}
<section class="band" id="setup"><h2>設定</h2>
<fieldset><legend>生まれる国</legend><div class="pills"><button class="pill" aria-pressed="true" type="button">日本</button><button class="pill" type="button" disabled>アメリカ（準備中）</button><button class="pill" type="button" disabled>イギリス（準備中）</button><button class="pill" type="button" disabled>シンガポール（準備中）</button></div><p class="desc">いまは日本の人生だけを遊べます。</p></fieldset>
<fieldset><legend>性別</legend><div class="pills">${pill('sex', '', '選ばない（出生比で抽選）')}${pill('sex', 'm', '男性')}${pill('sex', 'f', '女性')}</div></fieldset>
<fieldset><legend>モード</legend><div class="pills">${pill('mode', 'normal', '通常モード')}${pill('mode', 'potential', 'ポテンシャルモード')}</div><p class="desc">${modeD}</p></fieldset>
<fieldset><legend>ひとつの人生の長さ</legend><div class="pills">${LEN_L.map(l => pill('len', l[0], l[1])).join('')}</div><p class="desc">${lenD}</p></fieldset>
<fieldset><legend><label for="pref">生まれる都道府県</label></legend><select id="pref"><option value="">選ばない（人口の概算で抽選）</option>${D.PREFS.map(p => `<option ${st.pref === p[0] ? 'selected' : ''}>${p[0]}</option>`).join('')}</select></fieldset>
<p class="desc">設定はそのままでも始められます。変えたら、上の「生まれる」を押してください。途中で閉じても、このブラウザに保存されます。</p>
<button class="btn pri big" id="born2">この設定で生まれる</button>
</section>
<section class="band" id="funnel"><h2>コンサル人生の分かれ道</h2><p class="desc">モデルで試算した割合です。どの人生も一度はファームに入ります。入り方・入った年齢・最初のファームは、生まれた人全体を分母にしています。昇進は、それぞれ前の段階を分母にした値です。</p><div class="fun" id="fun"><p class="note">試算しています…</p></div></section>
<section class="band"><h2>このゲームについて</h2><p>ひとりの人の一生を描きます。どの人生も、どこかで必ずコンサルティングファームに入ります。新卒で入る人も、回り道をして40歳を過ぎてから入る人も、数年で離れる人も、最後まで勤める人もいます。コンサルに入るまでは、人生は終わりません（ゲームの前提）。人物・会社・出来事はすべて架空です。病気や死、別れなど重い出来事も起こります。</p>
<h2 style="margin-top:18px">数字の扱い</h2><p>公表された統計（${badge('実測')}）、そこからの計算（${badge('推定')}）、データのない設定（${badge('仮定')}）を区別して表示します。数値と定義は確かめたが集計の条件が合わない値は${badge('参考値')}、確認が済んでいない値は${badge('未確認')}です。コンサル業界の昇進や離職の確率の多くは、公的な統計がないため${badge('仮定')}です。<a href="#stats">統計と出典</a></p>
<h2 style="margin-top:18px">参考にした作品</h2><p>画面の構成と遊び方は、人生を確率でたどるシミュレーションゲーム「12万分の1」を参考にしています。文章・画像・コードは独自に作っています。</p></section>
<footer class="foot2"><div class="row"><button data-m="privacy">プライバシーポリシー</button><button data-m="guide">ご利用案内</button><button data-m="tokusho">特定商取引法に基づく表記</button><button data-m="voice">ご意見・ご提案</button></div>
<p>コンサル人生スロット。人物・会社・出来事はすべて架空です。</p>
<details><summary>Ver. ${D.VER} の更新履歴</summary>${D.CHANGELOG.map(c => `<p><b>Ver. ${c.v}</b> ${c.d}</p><ul>${c.t.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`).join('')}</details></footer>
</div>`;
    app.querySelectorAll('.pill[data-k]').forEach(b => b.onclick = () => { store.set[b.dataset.k] = b.dataset.v; save(); renderTitle(); document.getElementById('setup').scrollIntoView({ block: 'start' }); });
    document.getElementById('pref').onchange = e => { store.set.pref = e.target.value; save(); };
    document.getElementById('born').onclick = () => startBirth();
    document.getElementById('born2').onclick = () => startBirth();
    document.getElementById('toSetup').onclick = e => { e.preventDefault(); document.getElementById('setup').scrollIntoView({ block: 'start', behavior: 'smooth' }); };
    document.getElementById('themeBtn').onclick = toggleTheme;
    app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => modal(b.dataset.m));
    const r = document.getElementById('resume'); if (r) r.onclick = () => { renderPlay(); };
    const d = document.getElementById('discard'); if (d) d.onclick = () => { S = null; save(); renderTitle(); };
    const lr = document.getElementById('lastRec'); if (lr) lr.onclick = () => renderResult();
    if (funnel) drawFunnel();
    else if (!funnelRun) { funnelRun = 1; CL.funnel(2400, 20261208, f => { funnel = f; if (view === 'title') drawFunnel(); }); }
  }
  function drawFunnel() {
    const el = document.getElementById('fun'); if (!el || !funnel) return;
    const f = funnel;
    const N = Math.max(1, f.ent);
    const groups = [
      ['入り方', [['新卒で入る', f.ng / N], ['中途で入る', f.mid / N]]],
      ['入った年齢', [['24歳まで', f.ages[0] / N], ['25〜29歳', f.ages[1] / N], ['30〜34歳', f.ages[2] / N], ['35〜39歳', f.ages[3] / N], ['40歳から', f.ages[4] / N]]],
      ['最初のファーム', D.CAT_ORDER.map(c => [D.CATS[c].n, (f.cats[c] || 0) / N])],
      ['どこまで上がるか（前の段階が分母・対数目盛）', [['入社 → コンサルタント', f.c1 / N, 1], ['コンサルタント → マネージャー', f.mgr / Math.max(1, f.c1), 1], ['マネージャー → パートナー', f.ptr / Math.max(1, f.mgr), 1], ['パートナー → 代表', f.top / Math.max(1, f.ptr), 1]]]
    ];
    const lg = p => p <= 0 ? 0 : Math.max(3, (Math.log10(p) + 3) / 3 * 100);
    el.innerHTML = groups.map(g => `<h3 style="font-size:16px;margin-top:8px">${esc(g[0])} ${badge('仮定')}</h3>` + g[1].map(r => `<div class="r"><span class="lab">${esc(r[0])}</span><span class="val">${(r[1] * 100).toFixed(r[1] < 0.1 ? 1 : 0)}%</span><div class="bar"><i style="width:${r[2] ? lg(r[1]) : r[1] * 100}%"></i></div></div>`).join('')).join('') + `<p class="note">${man(f.n)}人の人生を、このゲームのモデルで試算した値です${badge('モデル')}。</p>`;
  }
  function spinDemo() {
    const pool = funnel ? funnel.samples : [];
    if (!pool.length) return;
    const fin = pool[Math.floor(Math.random() * pool.length)];
    spin([pool.map(p => p.pref), pool.map(p => p.first), pool.map(p => p.top)], [fin.pref, fin.first, fin.top], 'reel');
  }
  function spin(lists, finals, idp, done) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    finals.forEach((fv, i) => {
      const reel = document.getElementById(idp + i); if (!reel) return;
      reel.classList.remove('win');
      const items = []; for (let k = 0; k < 14 + i * 5; k++) items.push(lists[i][Math.floor(Math.random() * lists[i].length)]);
      items.push(fv);
      const strip = reel.querySelector('.strip');
      strip.style.transition = 'none'; strip.style.transform = 'translateY(0)';
      strip.innerHTML = items.map(t => `<div>${esc(t)}</div>`).join('');
      const h = reel.clientHeight || 84;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        strip.style.transition = reduce ? 'none' : `transform ${1 + i * 0.45}s cubic-bezier(.15,.8,.25,1)`;
        strip.style.transform = `translateY(${-(items.length - 1) * h}px)`;
      }));
      setTimeout(() => { reel.classList.add('win'); if (i === finals.length - 1 && done) done(); }, reduce ? 0 : 1000 + i * 450);
    });
  }
  function toggleTheme() {
    const cur = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    store.theme = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = store.theme; save();
    if (view === 'play') { sceneKey = ''; upd(); }
  }
  const MODALS = {
    privacy: ['プライバシーポリシー', '<p>このゲームは、遊んだ内容をあなたのブラウザの中（localStorage）にだけ保存します。名前・人生の記録・設定を、外部のサーバーに送ることはありません。ブラウザの保存データを消すと、記録も消えます。</p>'],
    guide: ['ご利用案内', '<p>無料で遊べるシミュレーションゲームです。結果はモデル上の試算で、実在の人物・会社・進路を予測するものではありません。就職や転職の判断に使わないでください。</p><p>人物・会社・出来事はすべて架空です。ファームの名前は実在の会社をもじった架空のもので、実在の会社とは関係ありません。</p>'],
    tokusho: ['特定商取引法に基づく表記', '<p>このゲームは無料で、商品やサービスの販売を行っていません。そのため、特定商取引法に基づく表記の対象となる取引はありません。</p>'],
    voice: ['ご意見・ご提案', '<p>いまはゲームの中からご意見を送る仕組みがありません。共有されたページのコメント機能などでお知らせください。</p>']
  };
  function modal(k) {
    const m = MODALS[k]; const div = document.createElement('div');
    div.className = 'modal'; div.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-label="${esc(m[0])}"><h2>${esc(m[0])}</h2>${m[1]}<button class="btn" style="margin-top:12px">閉じる</button></div>`;
    div.onclick = e => { if (e.target === div || e.target.tagName === 'BUTTON') div.remove(); };
    document.body.appendChild(div); div.querySelector('button').focus();
  }

  /* ============ 出生届 ============ */
  function startBirth(prefOverride) {
    const st = store.set;
    const seed = (Math.random() * 4294967295) >>> 0;
    S = CL.newLife({ seed, mode: st.mode, len: st.len, sex: st.sex || undefined, pref: prefOverride || st.pref || undefined });
    S.seedBase = (Math.random() * 4294967295) >>> 0;
    coh = null; cohP = 0; if (cohRun) cohRun.stop();
    renderBirth();
  }
  function lifeSec() { return LEN[S.len] ? LEN[S.len] / ((S.sex === 'm' ? 81.09 : 87.14)) : 0; }
  function renderBirth() {
    view = 'birth'; stopTimer(); window.scrollTo(0, 0);
    const life = S.sex === 'm' ? 81.09 : 87.14;
    const metro = D.METRO.includes(S.pref);
    const sec = lifeSec();
    const pot = S.mode === 'potential';
    app.innerHTML = `<div class="wrap band">
<div class="slot" aria-label="生まれのスロット"><div class="lbls"><span>出生地</span><span>家の暮らし向き</span><span>親の仕事</span></div>
<div class="reels">${[0, 1, 2].map(i => `<div class="reel" id="breel${i}"><div class="strip"><div>？</div></div></div>`).join('')}</div>
<div class="foot"><small>人生のガチャを回しています</small><button class="lever" id="skipSpin">結果を見る</button></div></div>
<div id="birthDoc" hidden>
<article class="doc" style="margin-top:18px"><div class="hd"><span>出生届</span><span class="no">No. ${esc(S.no)}</span></div><div class="bd">
<small>名前</small><h1>${esc(S.name.join(' '))}</h1>
<p>${S.birthYear}年${S.birthMonth}月、${esc(S.pref)}で${S.sex === 'm' ? '男の子' : '女の子'}として生まれました。家の暮らし向きは5段階の${S.cls}番目です。</p>
<p class="note">${S.len === 'result' ? '「結果だけ」で進めます。決断はすべておまかせになります。' : `平均寿命まで生きると、約${LEN_L.find(l => l[0] === S.len)[1].replace('約', '')}かかります（1年 ≈ ${sec.toFixed(1)}秒）。途中で閉じても、このブラウザに保存されます。`}</p>
<dl class="facts">
<div><dt>生まれた年</dt><dd>${S.birthYear}年${S.birthMonth}月</dd></div>
<div><dt>出生地</dt><dd>${esc(S.pref)}</dd></div>
<div><dt>家の暮らし向き</dt><dd><span class="dots">${'●'.repeat(S.cls)}${'○'.repeat(5 - S.cls)}</span> 5段階中${S.cls}<small>${badge('仮定')}</small></dd></div>
<div><dt>親の仕事</dt><dd>${esc(S.parent)}</dd></div>
<div><dt>英語に触れる環境</dt><dd>${S.engEnv ? 'あり' : 'とくにない'}<small>${badge('仮定')}</small></dd></div>
<div><dt>コンサルに入る時期</dt><dd>？？？<small>新卒か、中途か。どこかで必ず入ります</small></dd></div>
<div><dt>地元のコンサルの求人</dt><dd>${metro ? '多い（都市部）' : '少ない（地方）'}<small>都市部ほどファームに近い ${badge('仮定')}</small></dd></div>
<div><dt>平均寿命（${S.sex === 'm' ? '男性' : '女性'}）</dt><dd>${life}年<small>令和5年簡易生命表 ${badge('実測')}</small></dd></div>
<div><dt>素質</dt><dd>${pot ? '？？？' : '表に出ません'}<small>${pot ? '人生の中で、少しずつ分かっていきます' : '通常モード'}</small></dd></div>
</dl>
<p class="note" style="margin-top:14px">人物・会社・出来事はすべて架空です。ファームの名前は実在の会社をもじった架空のもので、実在の会社とは関係ありません。</p>
</div></article>
<div class="row" style="margin-top:14px"><button class="btn" id="quit">やめる</button><button class="btn pri" id="go" style="flex:1">人生を始める</button></div></div></div>`;
    const show = () => { const d = document.getElementById('birthDoc'), k = document.getElementById('skipSpin'); if (d) d.hidden = false; if (k) k.hidden = true; };
    const pr = D.PREFS.map(p => p[0]);
    spin([pr, ['●○○○○', '●●○○○', '●●●○○', '●●●●○', '●●●●●'], D.PARENT.map(p => p[0])], [S.pref, '●'.repeat(S.cls) + '○'.repeat(5 - S.cls), S.parent], 'breel', show);
    document.getElementById('skipSpin').onclick = show;
    document.getElementById('quit').onclick = () => { S = store.S && !store.S.dead ? store.S : null; renderTitle(); };
    document.getElementById('go').onclick = () => {
      store.count++; save();
      if (S.len === 'result') { CL.runToEnd(S); S.pop = []; save(); startCohort(); endLife(true); return; }
      renderPlay();
    };
  }

  /* ============ プレイ ============ */
  function startCohort() {
    if (coh || cohRun) return;
    cohP = 0;
    cohRun = CL.cohort(S, 1000, p => { cohP = p; if (view === 'play') updCurve(); }, r => { coh = r; cohRun = null; if (view === 'play') updCurve(); if (view === 'result') renderResult(true); });
  }
  function msPerYear() { return lifeSec() * 1000 / speed; }
  function stopTimer() { clearTimeout(timer); timer = null; }
  function loop() {
    stopTimer();
    if (view !== 'play' || paused || cutQ.length || popQ.length || (S.dec && !S.decMin) || S.dead) return;
    timer = setTimeout(() => { CL.step(S); after(); loop(); }, msPerYear());
  }
  // 受験・就活の結果（r があるもの）はいつも出す。昇格・転職などは設定で止めないようにできる
  const wantPop = m => !!m.r || !store.popOff;
  function after() {
    if (S.cut.length) { cutQ.push(...S.cut); S.cut = []; }
    if (S.pop && S.pop.length) { popQ.push(...S.pop.filter(wantPop)); S.pop = []; }
    save(); upd();
    if (popQ.length) showPop();
    else if (cutQ.length) showCut();
    else if (S.dead) endLife();
  }
  function renderPlay() {
    view = 'play'; document.body.classList.add('wide'); window.scrollTo(0, 0);
    decKey = ''; sceneKey = ''; carKey = ''; logN = 8; menuOpen = false; popQ = [];
    const sp = [1, 2, 4, 8, 12, 16];
    app.innerHTML = `<div class="bar0"><div class="wrap" style="position:relative">
<div class="ageRow"><b id="age"></b><span id="meta"></span></div><div class="prog"><i id="progI"></i></div>
<div class="ctrl"><button class="sp" id="pause" aria-label="一時停止">❚❚</button>${sp.map(v => `<button class="sp" data-s="${v}" aria-pressed="${speed === v}">${v}×</button>`).join('')}<button class="sp" id="toDec">決断へ»</button><button class="sp" id="autoBtn">おまかせ</button><button class="sp" id="themeBtn2" aria-label="明るさを切り替える"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M9 1.5a7.5 7.5 0 0 1 0 15z" fill="currentColor"/></svg></button><button class="sp" id="stopBtn">中断</button><button class="sp" id="menuBtn" aria-label="メニュー">⋯</button></div>
<div class="sub"><span class="chip" id="badge"></span><span id="money"></span></div>
<div id="menu"></div></div></div>
<div class="wrap"><div class="cols"><main>
<div class="scene" id="scene"></div><p class="where" id="where"></p>
<div id="decBox"></div>
<section class="panel logTop"><h2>人生の経過 <small>新しい順</small></h2><ol class="log" id="log"></ol><button class="link" id="more">以前の記録をもっと見る</button></section>
<section class="panel"><div class="st4" id="st4"></div></section>
<section class="panel"><h2>この1年の時間の使い方</h2><div class="alloc" id="alloc"></div><div id="themeSel"></div></section>
<section class="panel" id="abBox"></section>
</main><aside>
<section class="idc" id="idc"></section>
<section class="panel"><h2>キャリアの年表</h2><div id="car"></div></section>
<section class="panel" id="talBox" ${S.mode === 'potential' ? '' : 'hidden'}></section>
<section class="panel"><h2>家族と暮らし</h2><div class="fam" id="fam"></div></section>
<section class="panel"><h2>人生地図 <small>1マス＝1年</small></h2><div class="lmap" id="lmap"></div><div class="mapleg"><span>0歳</span><span>濃いほど上の職位でコンサルをしていた年</span><span>99歳</span></div></section>
<section class="panel"><h2>コンサルの生存曲線 ${badge('モデル')}</h2><p class="note">同じ条件で生まれた1,000人のうち、その年齢でコンサルとして働いている割合（対数目盛）。</p><div class="fig" id="curveFig"><svg id="curve"></svg></div><p class="note" id="cohNote"></p></section>
<section class="panel" id="tblBox" hidden><h2>年度別の評価</h2><div class="tbl" id="tbl"></div></section>
</aside></div></div>`;
    app.querySelectorAll('.sp[data-s]').forEach(b => b.onclick = () => { speed = +b.dataset.s; paused = false; app.querySelectorAll('.sp[data-s]').forEach(x => x.setAttribute('aria-pressed', x === b)); updPause(); loop(); });
    document.getElementById('pause').onclick = () => { paused = !paused; updPause(); loop(); };
    document.getElementById('toDec').onclick = () => { if (S.dec && !S.decMin) return; S.decMin = 0; let n = 0; while (!S.dead && !S.dec && n++ < 120) { CL.step(S); if (S.cut.length || (S.pop && S.pop.some(wantPop))) break; } after(); loop(); };
    document.getElementById('autoBtn').onclick = () => { S.auto = S.auto ? 0 : 1; if (S.auto && S.dec) CL.resolve(S, CL.autoIndex(S, S.dec), false); after(); loop(); };
    document.getElementById('themeBtn2').onclick = toggleTheme;
    document.getElementById('stopBtn').onclick = () => { save(); renderTitle(); };
    document.getElementById('menuBtn').onclick = () => { menuOpen = !menuOpen; drawMenu(); };
    document.getElementById('more').onclick = () => { logN += 30; updLog(true); };
    const ro = new ResizeObserver(() => updCurve()); ro.observe(document.getElementById('curveFig'));
    startCohort();
    upd(); loop();
  }
  function drawMenu() {
    const m = document.getElementById('menu');
    if (!menuOpen) { m.innerHTML = ''; return; }
    m.innerHTML = `<div class="menu" role="menu"><button data-a="title">最初の画面へ（保存して中断）</button><button data-a="quit">この人生をやめる</button><button data-a="pop">昇格・転職などで画面を止める：${store.popOff ? 'オフ' : 'オン'}</button><button data-a="stats">統計と出典</button></div>`;
    m.querySelectorAll('button').forEach(b => b.onclick = () => { menuOpen = false; const a = b.dataset.a; if (a === 'pop') { store.popOff = !store.popOff; save(); return; } if (a === 'title') { save(); renderTitle(); } else if (a === 'quit') { S = null; save(); renderTitle(); } else { save(); location.hash = 'stats'; } });
  }
  function updPause() { const b = document.getElementById('pause'); if (b) { b.textContent = paused ? '▶' : '❚❚'; b.setAttribute('aria-label', paused ? '再生' : '一時停止'); } }

  function stageCtx(S) {
    const j = S.job;
    if (S.age < 6) return { scene: 'home', aff: '家族と', badge: '幼いころ' };
    if (S.age <= 18 && !j.started) return { scene: 'school', aff: S.age < 12 ? '小学校' : S.age < 15 ? (S.edu.jhs ? S.edu.jhs.n : S.edu.jhsPub || '中学校') : (S.edu.hs ? S.edu.hs.n : '高校'), badge: S.age < 12 ? '小学生' : S.age < 15 ? '中学生' : '高校生' };
    if (S.edu.path === 'uni' && !j.started) return { scene: 'campus', aff: S.edu.uni ? S.edu.uni.n + (S.edu.uni.f ? ' ' + S.edu.uni.f : '') : '大学', badge: S.edu.grad && S.age > 22 ? '大学院生' : '大学生' };
    if (S.edu.path === 'senmon' && !j.started) return { scene: 'campus', aff: '専門学校', badge: '専門学校生' };
    if (j.kind === 'consult') return { scene: S.fatigue > 70 ? 'night' : 'office', aff: j.org, badge: `${D.CATS[j.cat].sh} · ${D.RANKS[j.rank]}${S.flags.adv ? '（アドバイザー）' : ''}` };
    if (j.kind === 'retired') return { scene: 'town', aff: '引退', badge: '引退後の暮らし' };
    if (j.kind === 'none') return { scene: 'town', aff: '求職中', badge: '仕事を探している' };
    return { scene: j.kind === 'gov' || j.kind === 'self' ? 'town' : j.kind === 'founder' || j.kind === 'freelance' ? 'office' : 'client', aff: j.org, badge: `${CL.labelOf(j.kind, j.org, j.title)}${j.title && j.kind !== 'freelance' ? ' · ' + j.title : ''}` };
  }
  function upd() {
    if (view !== 'play' || !S) return;
    const c = stageCtx(S);
    const life = S.sex === 'm' ? 81 : 87;
    document.getElementById('age').textContent = `${S.age}歳`;
    document.getElementById('meta').textContent = `${S.year}年 · ${S.name.join(' ')} · 1年 ≈ ${lifeSec().toFixed(1)}秒`;
    document.getElementById('progI').style.width = Math.min(100, S.age / life * 100) + '%';
    document.getElementById('badge').innerHTML = `<i></i>${esc(c.badge)}`;
    document.getElementById('money').innerHTML = `家計 暮らし向き <b>${S.cls}/5</b> · 貯金 <b>${S.job.started ? yen(S.money.sav) : '—'}</b> · 今年の収入 <b>${S.money.inc ? yen(S.money.inc) : '—'}</b>`;
    document.getElementById('autoBtn').setAttribute('aria-pressed', !!S.auto);
    const sk = c.scene + (document.documentElement.dataset.theme || '');
    if (sk !== sceneKey) { sceneKey = sk; document.getElementById('scene').innerHTML = sceneSvg(c.scene, S); }
    const live = S.fam.spouse ? '配偶者と暮らす' : S.age < 18 || (!S.job.started && S.money.home === '実家') ? '両親と暮らす' : 'ひとりで暮らす';
    document.getElementById('where').textContent = `${S.loc} · ${c.aff} · ${live}`;
    const skill = Math.round(CL.avgAb(S));
    const st = [['健康', S.st.health], ['幸福', S.st.happy], ['実力', skill], ['関係', S.st.rel]];
    document.getElementById('st4').innerHTML = st.map(x => `<div>${x[0]}<b>${Math.round(x[1])}</b><div class="mbar"><i style="width:${Math.round(x[1])}%"></i></div></div>`).join('');
    updAlloc(); updAb(); updDec(); updLog(); updCard(c); updTal(); updFam(); updMap(); updCurve(); updTbl(); updCar();
  }
  function allocLabels() {
    if (S.job.kind === 'consult') return [['work', '稼働', '実力↑ 健康が少し↓'], ['study', '研鑽', '知識↑ 実力↓'], ['rest', '休養', '健康↑ 実力↓'], ['social', '人間関係', '関係↑ 幸福↑ 実力↓']];
    if (S.age < 18 && !S.job.started) return [['work', 'お手伝い', '家計を助ける'], ['study', '勉強', '知識↑'], ['rest', '健康', '健康↑'], ['social', '家族・友人', '関係↑ 幸福↑']];
    return [['work', '仕事', '収入を保つ'], ['study', '学び', '知識↑'], ['rest', '健康', '健康↑'], ['social', '家族・友人', '関係↑ 幸福↑']];
  }
  function updAlloc() {
    const el = document.getElementById('alloc');
    const ak = S.alloc + S.job.kind + (S.age < 18 && !S.job.started);
    if (ak === allocKey && el.childElementCount) return; allocKey = ak;
    el.innerHTML = allocLabels().map(a => `<button type="button" data-a="${a[0]}" aria-pressed="${S.alloc === a[0]}">${a[1]}<small>${a[2]}</small></button>`).join('');
    el.querySelectorAll('button').forEach(b => b.onclick = () => { S.alloc = b.dataset.a; S.userAlloc = 1; save(); updAlloc(); });
    const ts = document.getElementById('themeSel');
    if (S.job.started || S.age >= 15) {
      if (!ts.dataset.on) {
        ts.dataset.on = 1;
        ts.innerHTML = `<label for="theme" style="display:block;margin-top:12px;font-weight:700">研鑽のテーマ <small>「${S.job.kind === 'consult' ? '研鑽' : '学び'}」を選んだ年に伸びる能力</small></label><select id="theme">${Object.keys(D.THEMES).map(k => `<option value="${k}">${D.THEMES[k][0]}</option>`).join('')}</select>`;
        const sel = document.getElementById('theme'); sel.value = S.theme; sel.onchange = e => { S.theme = e.target.value; save(); };
      }
    } else { ts.innerHTML = ''; delete ts.dataset.on; }
  }
  function updAb() {
    const el = document.getElementById('abBox');
    if (S.age < 6) { el.innerHTML = `<h2>能力</h2><p class="note">小学校に上がると、能力が表に出てきます。</p>`; return; }
    const emp = S.job.started && S.job.kind !== 'retired' && S.job.kind !== 'none';
    el.innerHTML = `<h2>能力 ${badge('仮定')}</h2><div class="abs">${CL.AB.map(k => `<div class="r"><span>${D.ABN[k]}</span><div class="bar"><i style="width:${S.ab[k]}%"></i></div><span>${Math.round(S.ab[k])}</span></div>`).join('')}</div>
<div class="kv"><div>調子<b>${D.COND[S.cond]}</b></div><div>疲労<b>${Math.round(S.fatigue)}</b></div><div>自信<b>${Math.round(S.conf)}</b></div><div>${emp ? '上司の評価' : '知識'}<b>${Math.round(emp ? S.boss : S.st.know)}</b></div></div>
<p class="note">能力はすべての年代に共通の尺度で、中堅のコンサルタントでおよそ50、パートナーで70前後です。同じ値でも、ファームの分類と職位によって求められる水準が違うため、評価の出方は変わります。モデル上の値です。</p>`;
  }
  function updDec() {
    const el = document.getElementById('decBox');
    const d = S.dec;
    const k = d ? d.id + d.age + (S.decMin ? 'm' : '') : 'none';
    if (k === decKey) return; decKey = k;
    if (!d) { el.innerHTML = ''; return; }
    if (S.decMin) { el.innerHTML = `<div class="decmin"><span>保留中の決断：<b>${esc(d.title)}</b>（次の1年が過ぎるとおまかせで決まります）</span><button class="link" id="decOpen">ひらく</button></div>`; document.getElementById('decOpen').onclick = () => { S.decMin = 0; decKey = ''; updDec(); stopTimer(); }; return; }
    el.innerHTML = `<div class="dec" role="group" aria-label="${esc(d.title)}"><div class="dh"><span class="c">${esc(d.cat)}</span><span>${d.age}歳 · ${S.birthYear + d.age}年</span><button class="link" id="later">あとで決める ▾</button></div><div class="db"><h3>${esc(d.title)}</h3><p>${esc(d.body)}</p>
${d.opts.map((o, i) => `<button class="opt" data-i="${i}"><span class="n">${i + 1}</span><b>${esc(o.t)}</b>${o.s ? `<small>${esc(o.s)}</small>` : ''}</button>`).join('')}
<div style="text-align:center;margin-top:12px"><button class="btn" id="decAuto">これからの決断をおまかせにする</button></div></div></div>`;
    el.querySelectorAll('.opt').forEach(b => b.onclick = () => choose(+b.dataset.i));
    document.getElementById('later').onclick = () => { S.decMin = 1; decKey = ''; save(); updDec(); loop(); };
    document.getElementById('decAuto').onclick = () => { S.auto = 1; choose(CL.autoIndex(S, S.dec)); };
    if (!matchMedia('(max-width:600px)').matches) el.scrollIntoView({ block: 'nearest' });
  }
  function choose(i) { if (!S.dec) return; CL.resolve(S, i, false); decKey = ''; after(); loop(); }
  let logLen = -1;
  function updLog(force) {
    if (!force && S.log.length === logLen) return; logLen = S.log.length;
    const items = S.log.slice(-logN).reverse();
    document.getElementById('log').innerHTML = items.map((l, i) => `<li class="${l.b ? 'big' : ''}${l.a === S.age && i < 6 ? ' now' : ''}"><span>${l.a}歳</span>${esc(l.t)}</li>`).join('');
    document.getElementById('more').hidden = S.log.length <= logN;
  }
  function updCard(c) {
    const j = S.job, cons = j.kind === 'consult';
    const hd = cons ? `社員証 · ${D.CATS[j.cat].sh}` : j.started && j.kind !== 'retired' && j.kind !== 'none' ? '社員証' : S.edu.path === 'uni' && S.age >= 18 ? '学生証' : '身分証 · JP';
    const mm = String(S.birthMonth).padStart(2, '0');
    const mrz1 = `CL<JPN${S.birthYear}${mm}<${S.sex.toUpperCase()}${cons ? 'C' + j.rank : 'X0'}<${S.name[0].length}${S.name[1].length}`.padEnd(32, '<');
    const mrz2 = `R${S.maxStage}<${S.age}<<${(S.no.slice(-6))}<${Math.round(CL.avgAb(S))}`.padEnd(32, '<');
    document.getElementById('idc').innerHTML = `<div class="hd"><span>${esc(hd)}</span><span class="no">${S.birthYear}</span></div><div class="bd"><div class="face">${faceSvg(S)}</div><div><h3>${esc(S.name.join(' '))}</h3>
<dl><dt>所属</dt><dd>${esc(cons ? j.org : c.aff)}</dd><dt>職位</dt><dd>${esc(cons ? D.RANKS[j.rank] : j.title || '—')}</dd><dt>専門</dt><dd>${esc(S.flags.spec || (S.theme !== 'all' ? D.THEMES[S.theme][0] : '—'))}</dd><dt>入り方</dt><dd>${esc(S.cons.entry || '—')}</dd><dt>出身</dt><dd>${esc(S.pref)}</dd><dt>最高到達</dt><dd>${esc(D.STAGE_SHORT[S.maxStage])}</dd></dl></div></div>
<div class="mrz">${esc(mrz1)}<br>${esc(mrz2)}</div>`;
  }
  function stars(n) { return '★'.repeat(n) + '☆'.repeat(10 - n); }
  function updTal() {
    const el = document.getElementById('talBox'); if (S.mode !== 'potential') return;
    const r = (cond, v) => cond ? v : '？';
    el.innerHTML = `<h2>わかってきた素質</h2><div class="tal"><div>地頭<b>${r(S.age >= 15, stars(S.tal.brain))}</b></div><div>対人の力<b>${r(S.age >= 22, stars(S.tal.social))}</b></div><div>体力<b>${r(S.age >= 30, stars(S.tal.body))}</b></div><div>伸び方の型<b>${r(S.age >= 35, D.GROWTH[S.growth][0])}</b></div></div><p class="note">素質は15歳・22歳・30歳・35歳の節目で、少しずつ分かっていきます。</p>`;
  }
  function updFam() {
    const F = S.fam;
    const p = (l, o) => `<div>${l}<small>${o.alive ? o.age + '歳' : '故人'}</small></div>`;
    document.getElementById('fam').innerHTML = p('父', F.father) + p('母', F.mother) + `<div>配偶者<small>${F.spouse ? esc(F.spouse.n) + 'さん · ' + esc(F.spouse.job) : '—'}</small></div><div>子ども<small>${F.kids.length ? F.kids.map(k => esc(k.n) + ' ' + k.age + '歳').join('、') : '—'}</small></div><div>孫<small>${F.gk ? F.gk + '人' : '—'}</small></div><div>仕事<small>${esc(CL.jobLabel(S) || (S.age < 18 ? '—' : '—'))}</small></div>`;
  }
  function mapHtml(S, live) {
    let h = '';
    for (let a = 0; a < 100; a++) {
      const v = S.map[a];
      if (a > S.age) { h += `<i class="${S.dead ? 'd' : 'f'}" title="${a}歳"></i>`; continue; }
      const st = v || 0;
      const bg = st >= 2 ? `background:color-mix(in srgb,var(--acc) ${25 + (st - 2) * 15}%,var(--panel2))` : '';
      h += `<i class="${live && a === S.age ? 'now' : ''}" style="${bg}" title="${a}歳${st >= 2 ? ' · ' + D.STAGE_SHORT[st] : ''}"></i>`;
    }
    return h;
  }
  function updMap() { document.getElementById('lmap').innerHTML = mapHtml(S, true); }
  function updTbl() {
    const b = document.getElementById('tblBox');
    if (!S.table.length) { b.hidden = true; return; }
    b.hidden = false;
    document.getElementById('tbl').innerHTML = tableHtml(S.table.slice(-6).reverse(), true);
  }
  function tableHtml(rows, mini) {
    if (mini) return `<table><thead><tr><th class="n">年齢</th><th>職位</th><th class="n">評価</th><th class="n">年収</th></tr></thead><tbody>${rows.map(r => `<tr><td class="n">${r.a}</td><td>${esc(r.t)}<br><small>${esc(r.p)}</small></td><td class="n"><b>${r.e}</b></td><td class="n">${man(r.i)}万</td></tr>`).join('')}</tbody></table>`;
    return `<table><thead><tr><th class="n">年齢</th><th>職位</th><th>案件</th><th class="n">稼働</th><th class="n">評価</th><th class="n">年収</th></tr></thead><tbody>${rows.map(r => `<tr><td class="n">${r.a}</td><td>${esc(r.t)}</td><td>${esc(r.p)}</td><td class="n">${r.u}%</td><td class="n"><b>${r.e}</b></td><td class="n">${man(r.i)}万</td></tr>`).join('')}</tbody></table>`;
  }
  function updCurve() {
    const svg = document.getElementById('curve'); if (!svg || !S) return;
    const note = document.getElementById('cohNote');
    const W = svg.clientWidth, H = svg.clientHeight; if (!W || !H) return;
    const m = { l: 40, r: 10, t: 10, b: 22 };
    const x = a => m.l + a / 100 * (W - m.l - m.r);
    const y = f => m.t + (-Math.log10(Math.max(f, 1e-4)) / 4) * (H - m.t - m.b);
    let g = '';
    [1, 0.1, 0.01, 0.001, 0.0001].forEach(f => { g += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(f)}" y2="${y(f)}" stroke="var(--line)"/><text x="${m.l - 6}" y="${y(f) + 4}" text-anchor="end">${f >= 0.01 ? f * 100 + '%' : (f * 100).toFixed(f >= 0.001 ? 1 : 2) + '%'}</text>`; });
    [0, 20, 40, 60, 80, 100].forEach(a => { if (W < 360 && (a === 20 || a === 60)) return; g += `<text x="${x(a)}" y="${H - 6}" text-anchor="middle">${a}歳</text>`; });
    if (coh) {
      let d = '';
      for (let a = 0; a <= 100; a++) { const f = coh.inCons[a] / coh.n; if (f <= 0) { d += ''; continue; } d += `${d && coh.inCons[a - 1] ? 'L' : 'M'}${x(a).toFixed(1)},${y(f).toFixed(1)}`; }
      g += `<path d="${d}" fill="none" stroke="var(--acc)" stroke-width="2.5"/>`;
      const f = coh.inCons[S.age] / coh.n;
      g += `<line x1="${x(S.age)}" x2="${x(S.age)}" y1="${m.t}" y2="${H - m.b}" stroke="var(--ink)" stroke-dasharray="3 3"/>`;
      if (f > 0) g += `<circle cx="${x(S.age)}" cy="${y(f)}" r="4" fill="var(--ink)"/>`;
      { const ag = coh.ages.slice().sort((p, q) => p - q); note.textContent = `${S.age}歳では約${(f * 100).toFixed(f < 0.01 ? 2 : 1)}%（同じ条件の${man(coh.n)}人の試行）。全員がどこかでコンサルを経由し、入った年齢の真ん中は${ag[ag.length >> 1]}歳でした。`; }
    } else note.textContent = `同じ条件の試行を計算しています…${Math.round(cohP * 100)}%`;
    svg.innerHTML = g;
  }

  /* ============ 絵 ============ */
  function sr(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }
  function sceneSvg(kind, S) {
    const R = sr(S.r ^ 0 || 7);
    const night = kind === 'night';
    let far = '';
    for (let i = 0; i < 14; i++) { const w = 22 + R() * 30, h = 30 + R() * 60, xx = i * 30 - 10 + R() * 10; far += `<rect x="${xx.toFixed(0)}" y="${(125 - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="var(--far)"/>`; }
    let mid = '', fg = '';
    const tree = (tx, s) => `<rect x="${tx - 2}" y="${140 - 18 * s}" width="4" height="${18 * s}" fill="var(--near)"/><circle cx="${tx}" cy="${136 - 22 * s}" r="${12 * s}" fill="color-mix(in srgb,#4f7a3a 70%,var(--near))"/><circle cx="${tx + 6 * s}" cy="${132 - 26 * s}" r="${8 * s}" fill="color-mix(in srgb,#5f8d46 70%,var(--near))"/>`;
    if (kind === 'home') {
      fg = `<rect x="150" y="92" width="100" height="50" fill="var(--panel)" stroke="var(--near)"/><polygon points="140,94 200,58 260,94" fill="var(--acc)"/><rect x="190" y="112" width="20" height="30" fill="var(--near)"/><rect x="160" y="104" width="20" height="16" fill="var(--win)" stroke="var(--near)"/><rect x="220" y="104" width="20" height="16" fill="var(--win)" stroke="var(--near)"/>${tree(110, 1.2)}${tree(300, 1)}<circle cx="270" cy="138" r="5" fill="var(--acc2)"/>`;
    } else if (kind === 'school') {
      fg = `<rect x="90" y="78" width="220" height="64" fill="var(--panel)" stroke="var(--near)"/><rect x="180" y="58" width="40" height="22" fill="var(--panel)" stroke="var(--near)"/><circle cx="200" cy="69" r="8" fill="var(--panel2)" stroke="var(--near)"/><line x1="200" y1="69" x2="200" y2="64" stroke="var(--ink)"/>${Array.from({ length: 8 }, (_, i) => `<rect x="${100 + i * 26}" y="88" width="16" height="14" fill="var(--win)" stroke="var(--near)"/><rect x="${100 + i * 26}" y="112" width="16" height="14" fill="var(--win)" stroke="var(--near)"/>`).join('')}<line x1="340" y1="142" x2="340" y2="70" stroke="var(--near)" stroke-width="2"/><rect x="340" y="70" width="22" height="14" fill="var(--acc)"/>${tree(60, 1.1)}`;
    } else if (kind === 'campus') {
      fg = `<polygon points="120,72 200,46 280,72" fill="var(--panel)" stroke="var(--near)"/><rect x="120" y="72" width="160" height="70" fill="var(--panel)" stroke="var(--near)"/>${Array.from({ length: 6 }, (_, i) => `<rect x="${132 + i * 26}" y="78" width="8" height="60" fill="var(--panel2)" stroke="var(--near)"/>`).join('')}<rect x="186" y="110" width="28" height="32" fill="var(--near)"/>${tree(80, 1.3)}${tree(330, 1.2)}<rect x="100" y="140" width="200" height="4" fill="var(--mid)"/>`;
    } else if (kind === 'office' || kind === 'night') {
      const tw = [[70, 40, 96], [150, 56, 118], [236, 48, 104], [310, 44, 84]];
      fg = tw.map(([tx, w, h], k) => { let wins = ''; for (let yy = 140 - h + 8; yy < 134; yy += 10) for (let xx = tx + 5; xx < tx + w - 6; xx += 9) { const lit = night ? R() < 0.55 : R() < 0.25; wins += `<rect x="${xx}" y="${yy}" width="5" height="5" fill="${lit ? 'var(--win)' : 'color-mix(in srgb,var(--near) 60%,var(--mid))'}"/>`; } return `<rect x="${tx}" y="${140 - h}" width="${w}" height="${h}" fill="${k === 1 ? 'var(--near)' : 'var(--mid)'}"/>` + wins; }).join('') + `<rect x="${150 + 26}" y="${140 - 118 - 10}" width="4" height="10" fill="var(--acc)"/>`;
    } else if (kind === 'client') {
      fg = `<rect x="70" y="96" width="150" height="46" fill="var(--panel)" stroke="var(--near)"/><polygon points="70,96 95,80 120,96 145,80 170,96 195,80 220,96" fill="var(--mid)"/><rect x="190" y="50" width="12" height="46" fill="var(--near)"/><rect x="250" y="70" width="80" height="72" fill="var(--mid)"/>${Array.from({ length: 12 }, (_, i) => `<rect x="${258 + (i % 4) * 18}" y="${78 + Math.floor(i / 4) * 18}" width="10" height="10" fill="var(--win)"/>`).join('')}<circle cx="200" cy="42" r="8" fill="var(--far)"/><circle cx="210" cy="32" r="10" fill="var(--far)"/>`;
    } else {
      fg = Array.from({ length: 4 }, (_, i) => { const hx = 50 + i * 80; return `<rect x="${hx}" y="104" width="54" height="38" fill="var(--panel)" stroke="var(--near)"/><polygon points="${hx - 6},106 ${hx + 27},84 ${hx + 60},106" fill="${i % 2 ? 'var(--acc)' : 'var(--mid)'}"/><rect x="${hx + 20}" y="120" width="12" height="22" fill="var(--near)"/>`; }).join('') + tree(370, 1.1) + `<rect x="300" y="134" width="30" height="4" fill="var(--near)"/>`;
    }
    const sky = night ? ['#141826', '#2a2f45'] : ['var(--sky1)', 'var(--sky2)'];
    return `<svg viewBox="0 0 400 170" preserveAspectRatio="xMidYMax slice" role="img" aria-label="人生の情景"><defs><linearGradient id="skyg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="400" height="170" fill="url(#skyg)"/><circle cx="330" cy="38" r="16" fill="${night ? '#e9e4d0' : 'var(--sun)'}" opacity=".9"/>${far}${mid}<rect y="140" width="400" height="30" fill="var(--ground)"/>${fg}</svg>`;
  }
  function faceSvg(S) {
    const a = S.age, hair = a > 65 ? '#bdb6ad' : a > 50 ? '#6b6560' : '#2b2622';
    const skin = '#e8c6a8';
    const sz = a < 6 ? 0.7 : a < 15 ? 0.85 : 1;
    const suit = S.job.kind === 'consult' || S.job.kind === 'corp' || S.job.kind === 'pe';
    return `<svg viewBox="0 0 72 88" width="72" height="88"><rect width="72" height="88" fill="var(--panel2)"/><g transform="translate(36 ${a < 6 ? 58 : 50}) scale(${sz})"><path d="M-28 40 Q-26 14 0 12 Q26 14 28 40 Z" fill="${suit ? '#2d3340' : 'var(--acc2)'}"/>${suit ? '<path d="M-5 13 L0 30 L5 13 Z" fill="#fff"/><path d="M-1.5 16 L0 30 L1.5 16 Z" fill="var(--acc)"/>' : ''}<circle cx="0" cy="-8" r="16" fill="${skin}"/><path d="M-16 -10 Q-14 -28 0 -26 Q16 -28 16 -10 Q${S.sex === 'f' ? '18 6 12 10' : '12 -18 0 -18'} Q${S.sex === 'f' ? '-12 10 -18 6' : '-12 -18 -16 -10'} Z" fill="${hair}"/><circle cx="-5.5" cy="-7" r="1.6" fill="#2b2622"/><circle cx="5.5" cy="-7" r="1.6" fill="#2b2622"/><path d="M-4 1 Q0 4 4 1" stroke="#9a5b45" stroke-width="1.4" fill="none"/></g></svg>`;
  }

  /* ============ 演出と終わり ============ */
  /* ---------- キャリア ---------- */
  const KIND = { job: ['就職', 'b'], in: ['コンサル入社', 'c'], fmove: ['ファーム移籍', 'c'], out: ['退社', 'n'], move: ['転職', 'b'], up: ['昇格', 'up'], down: ['降格', 'dn'], pip: ['PIP', 'dn'], ok: ['PIP解除', 'up'], ret: ['引退', 'n'], jhs: ['中学受験', 'x'], hs: ['高校受験', 'x'], uni: ['大学受験', 'x'], hunt: ['就職活動', 'x'], tenshoku: ['転職活動', 'x'] };
  const JOBK = ['hunt', 'tenshoku'];
  function xres(m) { const job = JOBK.includes(m.k); return `<ul class="xres">${m.r.map(x => `<li class="${x.ok ? 'ok' : 'ng'}"><b>${x.ok ? (job ? '内定' : '合格') : (job ? '不採用' : '不合格')}</b><span>${esc(x.n)}</span><small>${esc(x.w || '')}${x.d ? ` · 偏差値${x.d}` : ''}</small></li>`).join('')}</ul>`; }
  const ktag = k => { const v = KIND[k] || [k, 'n']; return `<span class="ktag kt-${v[1]}">${v[0]}</span>`; };
  function ft(m) { return m.f && m.t ? `<span>${esc(m.f)}</span><i>→</i><b>${esc(m.t)}</b>` : m.t ? `<b>${esc(m.t)}</b>` : m.f ? `<span>${esc(m.f)}</span>` : ''; }
  function timeline(S, compact) {
    const car = S.car || [], segs = [];
    car.forEach(m => { if (m.seg) { if (segs.length) segs[segs.length - 1].to = m.a; segs.push({ k: m.seg, from: m.a, o: m.o }); } });
    if (!segs.length) return '<p class="note">まだ働き始めていません。</p>';
    segs[segs.length - 1].to = S.age + (S.dead ? 0 : 1);
    const a0 = Math.min(18, segs[0].from), a1 = Math.max(S.dead ? S.age : 70, S.age + 1);
    const x = a => Math.max(0, Math.min(100, (a - a0) / (a1 - a0) * 100));
    const w = 100 / (a1 - a0);
    const ticks = []; for (let a = Math.ceil(a0 / 10) * 10; a <= a1; a += 10) ticks.push(a);
    const mk = car.filter(m => ['up', 'down', 'pip', 'ok'].includes(m.k)).map(m => `<b class="mk mk-${m.k === 'up' || m.k === 'ok' ? 'up' : 'dn'}" style="left:${x(m.a) + w / 2}%">${m.k === 'up' ? '▲' : m.k === 'ok' ? '△' : m.k === 'pip' ? '●' : '▼'}</b>`).join('');
    return `<div class="ctl" role="img" aria-label="${esc(segs.map(s => `${s.from}〜${s.to}歳 ${s.o || ''}`).join('、'))}"><div class="ctl-mk">${mk}</div><div class="ctl-bar">${segs.map(s => `<i class="sg sg-${s.k}" style="left:${x(s.from)}%;width:${x(s.to) - x(s.from)}%"></i>`).join('')}</div><div class="ctl-ax">${ticks.map(a => `<span style="left:${x(a)}%">${a}</span>`).join('')}</div></div>${compact ? '' : '<div class="ctl-lg"><span><i class="sg-c"></i>コンサル</span><span><i class="sg-b"></i>事業会社・ファンドなど</span><span><i class="sg-o"></i>独立・その他</span><span><b class="mk-up">▲</b>昇格</span><span><b class="mk-dn">▼</b>降格</span><span><b class="mk-dn">●</b>PIP</span></div>'}`;
  }
  function careerSum(S) {
    const c = S.cons, f0 = c.firms[0], fl = c.firms[c.firms.length - 1];
    const f = (k, v, s) => `<div><dt>${k}</dt><dd>${v}${s ? `<small>${s}</small>` : ''}</dd></div>`;
    const inNow = S.job.kind === 'consult';
    return `<dl class="cfacts">
${f('コンサル入社', c.entry ? `${c.startAge}歳・${esc(c.entry)}` : 'まだ', c.entry ? `${esc(f0.org)}（${esc(D.CATS[f0.cat].sh)}）` : 'どこかで必ず入ります')}
${f('コンサル退社', !c.entry ? '—' : inNow ? '在籍中' : c.endAge ? `${c.endAge}歳` : '—', c.entry ? (inNow ? `${esc(S.job.org)}・通算${c.years}年` : `${esc(c.lastFirm || fl.org)}・通算${c.years}年`) : '')}
${f('コンサルの最高職位', c.maxRank >= 0 ? esc(D.RANKS[c.maxRank]) + (S.flags.top ? '（代表）' : '') : '—', c.firms.length > 1 ? `在籍${c.firms.length}社` : '')}
${f('事業会社の最高職位', S.biz ? esc(S.biz.t) : '—', S.biz ? `${esc(S.biz.o)}・${S.biz.a}歳` : '')}
</dl>`;
  }
  function carList(car) { return `<ol class="clist">${car.map(m => `<li><span class="a">${m.a}歳</span>${ktag(m.k)}<b>${esc(m.h)}</b>${ft(m) ? `<small>${ft(m)}</small>` : ''}</li>`).join('')}</ol>`; }
  function updCar() {
    const el = document.getElementById('car'); if (!el) return;
    const k = (S.car || []).length + ':' + S.age; if (k === carKey) return; carKey = k;
    const car = (S.car || []).slice(-6).reverse();
    el.innerHTML = careerSum(S) + timeline(S, false) + (car.length ? `<h3 class="note" style="margin:12px 0 0">最近の転機</h3>${carList(car)}` : '');
  }
  function showPop() {
    stopTimer();
    const items = popQ.splice(0);
    const el = document.createElement('div'); el.className = 'popm'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '人生の転機');
    el.innerHTML = `<div class="pcard"><p class="ph">${items[0].a}歳 · 人生の転機</p>${items.map(m => `<div class="pi">${ktag(m.k)}<h3>${esc(m.h)}</h3>${m.r ? xres(m) : ''}${ft(m) ? `<p class="ft">${ft(m)}</p>` : ''}${m.o ? `<p class="po">${esc(m.o)}</p>` : ''}${m.s ? `<p class="ps">${esc(m.s)}</p>` : ''}</div>`).join('')}
${items.some(m => !m.r) || S.cons.entry ? `<div class="pmini">${careerSum(S)}${timeline(S, true)}</div>` : ''}
<div class="row">${items.some(m => !m.r) ? '<button class="btn" id="popOff">昇格・転職などは止めない</button>' : ''}<button class="btn pri" id="popGo">続ける</button></div>${items.some(m => !m.r) ? '<p class="note" style="margin:8px 0 0">受験と就職活動・転職活動の結果は、いつも表示します。</p>' : ''}</div>`;
    document.body.appendChild(el);
    const go = () => { el.remove(); document.removeEventListener('keydown', kd, true); if (cutQ.length) showCut(); else if (S.dead) endLife(); else loop(); };
    const kd = e => { if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); go(); } };
    document.addEventListener('keydown', kd, true);
    el.querySelector('#popGo').onclick = go;
    const po = el.querySelector('#popOff'); if (po) po.onclick = () => { store.popOff = true; save(); go(); };
    el.querySelector('#popGo').focus();
  }
  function showCut() {
    stopTimer();
    if (!cutQ.length) { if (S.dead) endLife(); else loop(); return; }
    const c = cutQ.shift();
    let el = document.querySelector('.cut');
    if (!el) { el = document.createElement('div'); el.className = 'cut'; el.setAttribute('role', 'dialog'); document.body.appendChild(el); }
    el.innerHTML = `<button class="skip">とばす</button><div class="in"><p class="a">${c.a}歳</p><p class="t">${esc(c.t)}</p><p class="s">${esc(c.s)}</p><p class="h">画面を押すと次へ進みます</p></div>`;
    el.querySelector('.skip').onclick = e => { e.stopPropagation(); cutQ = []; el.remove(); if (S.dead) endLife(); else loop(); };
    el.onclick = () => { if (cutQ.length) showCut(); else { el.remove(); if (S.dead) endLife(); else loop(); } };
    el.querySelector('.skip').focus();
  }
  function lastCut() { return { a: S.age, t: `${S.age}歳、最後の一年`, s: S.af || '' }; }
  let ended = '';
  function endLife(fromResultMode) {
    stopTimer();
    if (ended === S.no) { return; }
    ended = S.no;
    cutQ = [lastCut()];
    showCutThen(() => epitaph());
  }
  function showCutThen(fn) {
    const c = cutQ.shift(); cutQ = [];
    const el = document.createElement('div'); el.className = 'cut'; el.setAttribute('role', 'dialog');
    el.innerHTML = `<button class="skip">とばす</button><div class="in"><p class="a">${c.a}歳</p><p class="t">${esc(c.t)}</p><p class="s">${esc(c.s)}</p><p class="h">画面を押すと次へ進みます</p></div>`;
    const go = () => { el.remove(); fn(); };
    el.onclick = go; el.querySelector('.skip').onclick = e => { e.stopPropagation(); go(); };
    document.body.appendChild(el); el.querySelector('.skip').focus();
  }
  function reachLine(S) {
    return `${S.cons.startAge}歳で${S.cons.entry === '新卒' ? '新卒として' : '中途で'}ファームに入り、いちばん遠くまで行ったコンサルの道は「${D.STAGES[S.maxStage]}」。`;
  }
  function epitaph() {
    const days = Math.round(S.age * 365.25 / 10) * 10;
    const kind = S.cons.years >= 15 ? 'コンサルとともにあった' : 'コンサルを通り抜けた';
    const el = document.createElement('div'); el.className = 'cut'; el.style.cursor = 'default';
    el.innerHTML = `<button class="skip">閉じる</button><div class="in"><p class="t">${esc(S.name.join(' '))}</p><p class="a">${S.birthYear} – ${S.birthYear + S.age}</p><p class="s" style="font-size:17px;margin-top:18px">${esc(S.pref)}に生まれ、${S.age}年、日数にしておよそ${man(days)}日を生きました。</p><p class="s" style="font-size:17px">${esc(reachLine(S))}</p><p class="s" style="font-size:17px">一度きりの、${kind}人生でした。</p><button class="btn pri" id="toRec" style="margin-top:24px">記録を見る</button></div>`;
    document.body.appendChild(el);
    const go = () => { el.remove(); renderResult(); };
    el.querySelector('.skip').onclick = go; el.querySelector('#toRec').onclick = go; el.querySelector('#toRec').focus();
  }

  /* ============ 結果 ============ */
  function summary(S) {
    const t = [];
    t.push(`${S.pref}で生まれました。`);
    if (S.edu.uni) t.push(`${S.edu.uni.n}${S.edu.uni.f ? ' ' + S.edu.uni.f : ''}${S.edu.grad ? 'から大学院に進み、修了' : 'を卒業'}しました。`);
    else if (S.edu.final) t.push(`最終学歴は${S.edu.final}です。`);
    if (S.cons.entry) {
      const f0 = S.cons.firms[0];
      t.push(`${S.cons.startAge}歳で${f0.org}（${D.CATS[f0.cat].n}）に${S.cons.entry}で入り、${D.RANKS[Math.max(0, S.cons.maxRank)]}まで進みました。`);
      if (S.cons.firms.length > 1) t.push(`在籍したファームは${S.cons.firms.length}社です。`);
      if (S.cons.endAge) t.push(`${S.cons.endAge}歳でコンサルを離れました。`);
    }
    const lj = CL.jobLabel(S); if (lj && lj !== 'コンサルタント') t.push(`最後は${lj}として働きました。`);
    if (S.fam.spouse || S.fam.divorced) t.push(S.fam.kids.length ? `結婚し、${S.fam.kids.length}人の子どもを育てました。` : '結婚しました。');
    t.push(`最期は${S.death.loc}で暮らしていました。${S.age}歳のとき、${S.death.cause}で亡くなりました。`);
    return t.join('');
  }
  function talentReview(S) {
    const want = (S.tal.brain + S.tal.social) / 2;
    const bloom = Math.min(100, Math.round(CL.avgAb(S) / (20 + want * 6.5) * 100));
    const g = D.GROWTH[S.growth];
    const lines = [`素質は地頭☆${S.tal.brain}・対人の力☆${S.tal.social}・体力☆${S.tal.body}、伸び方は「${g[0]}」（${g[1]}）でした。`];
    lines.push(bloom >= 85 ? `素質は十分に開き、開花は${bloom}%まで進みました。` : bloom >= 55 ? `開花は${bloom}%まで進みました。` : `素質に比べて、開花は${bloom}%にとどまりました。`);
    if (S.growth === 'stall') lines.push(S.flags.unlock ? '足踏み型でしたが、転職や留学、修羅場が壁を越えるきっかけになりました。' : '足踏み型で、壁を越えるきっかけがないまま終わりました。');
    if (S.growth === 'late' && S.cons.endAge && S.cons.endAge < 32) lines.push('晩成型でしたが、伸びる前にコンサルを離れました。');
    if (want >= 7 && !S.cons.years) lines.push('素質の大きさに比べて、ファームの選考に挑む機会が少ないまま終わりました。');
    return lines.map(l => `<p>${esc(l)}</p>`).join('');
  }
  function renderResult(keepScroll) {
    view = 'result'; stopTimer(); document.body.classList.remove('wide');
    document.querySelectorAll('.cut').forEach(e => e.remove());
    if (!keepScroll) window.scrollTo(0, 0);
    if (!coh) startCohort();
    const c = S.cons;
    const firms = c.firms.map(f => `${f.org}（${D.CATS[f.cat].sh}）`).join('、');
    const big = S.log.filter(l => l.b && l.a > 0);
    const pickBig = [];
    const step = Math.max(1, Math.ceil(big.length / 6));
    for (let i = 0; i < big.length && pickBig.length < 6; i += step) pickBig.push(big[i]);
    const kid = S.fam.kids.filter(k => k.path).map(k => `${k.n}：${k.path}`).join('、');
    const postC = c.endAge ? (S.post.filter(p => p.from >= c.endAge).map(p => CL.labelOf(p.k, p.org, p.t)).filter((v, i, a) => a.indexOf(v) === i).join(' → ') || '引退') : c.entry ? '最後までコンサル' : '—';
    const reachP = coh ? coh.dist.slice(S.maxStage).reduce((a, b) => a + b, 0) / coh.n : null;
    const yrs = {}; S.map.forEach(v => { if (v >= 2) yrs[v] = (yrs[v] || 0) + 1; });
    const fact = (k, v, s) => `<div><dt>${k}</dt><dd>${v}${s ? `<small>${s}</small>` : ''}</dd></div>`;
    app.innerHTML = `<div class="wrap band">
<button class="btn" id="home">← 最初の画面へ</button>
<article class="doc rec" style="margin-top:14px"><div class="hd"><span>生涯記録 · JP</span><span class="no">No. ${esc(S.no)}</span></div><div class="bd">
<p>${esc(S.pref)} · ${S.sex === 'm' ? '男性' : '女性'}</p><h1>${esc(S.name.join(' '))}</h1><p class="mono">${S.birthYear} – ${S.birthYear + S.age} · ${S.age}歳没</p>
<p class="summary">${esc(summary(S))}</p>
<p class="cause">死因 <b>${esc(S.death.cause)}</b><br><small>死因はモデル上の設定で、統計の値ではありません。</small></p>
<dl class="facts res3">
${fact('最高到達段階', esc(D.STAGES[S.maxStage]))}
${fact('コンサル在籍年数', c.years ? `${c.years}年` : '—', c.years ? `${c.startAge}〜${c.endAge || S.age}歳` : '')}
${fact('コンサルの最高職位', c.maxRank >= 0 ? esc(D.RANKS[c.maxRank]) + (S.flags.top ? '（代表）' : '') : '—')}
${fact('事業会社の最高職位', S.biz ? esc(S.biz.t) : '—', S.biz ? esc(S.biz.o) : '')}
${fact('入り方', esc(c.entry || '—'))}
${fact('在籍したファーム', esc(firms || '—'))}
${fact('最後の仕事', esc(CL.jobLabel(S) || '—'))}
${fact('最終学歴', esc(S.edu.final), S.edu.uni ? esc(S.edu.uni.n + (S.edu.uni.f ? ' ' + S.edu.uni.f : '')) + (S.edu.uni.dv ? `・偏差値${S.edu.uni.dv}` : '') : '')}
${fact('出身中学', esc(S.edu.jhs ? S.edu.jhs.n : S.edu.jhsPub || '—'), S.edu.jhs ? `中学受験で合格${S.edu.jhs.d ? `・偏差値${S.edu.jhs.d}` : ''}` : '')}
${fact('出身高校', S.edu.hs ? esc(S.edu.hs.n) : '—', S.edu.hs ? [S.edu.hs.d ? `偏差値${S.edu.hs.d}` : '', S.edu.hs.band === -1 ? '内部進学' : S.edu.hs.band != null ? D.HS_BAND[S.edu.hs.band] : ''].filter(Boolean).join('・') : '')}
${fact('最後の住まい', esc(S.money.home === '実家' ? '実家' : S.money.home))}
${fact('生涯年収', yen(S.money.life))}
${fact('最高年収', S.money.maxInc ? yen(S.money.maxInc) : '—')}
${fact('家族', esc([(S.fam.spouse || S.fam.divorced) ? '結婚' : '独身', S.fam.kids.length ? `子ども${S.fam.kids.length}人` : '', S.fam.gk ? '孫' : ''].filter(Boolean).join('・')), S.fam.spouse ? '配偶者：' + esc(S.fam.spouse.job) : '')}
${fact('子の進路', esc(kid || '—'))}
${fact('いちばん幸せだった年', S.happyMax.a + '歳')}
${fact('残したお金', yen(Math.max(0, S.money.sav)))}
${fact('代表的な案件', c.best ? esc(c.best.p) : '—', c.best ? c.best.a + '歳' : '')}
${fact('受けた表彰', c.awards.length ? esc(c.awards.join('、')) : '—')}
${fact('コンサル後の歩み', esc(postC))}
</dl></div></article>
<div class="stick"><button class="btn" id="shareBtn">共有する</button><button class="btn pri" id="again1">もう一度生まれる</button></div>
<button class="btn" id="replay" style="margin-top:14px">最期の場面をもう一度見る</button>
<section class="panel"><h2>キャリアの年表</h2>${careerSum(S)}${timeline(S, false)}${(S.car || []).length ? carList(S.car) : ''}</section>
${(S.exams || []).length ? `<details class="panel"><summary>受験と就職活動の記録</summary>${S.exams.map(m => `<h3 class="xh">${m.a}歳 ${ktag(m.k)} ${esc(m.h)}</h3>${xres(m)}`).join('')}</details>` : ''}
<section class="panel"><div class="ep"><h2>「${esc(S.ep)}」</h2><p>${esc(S.af)}</p></div>
<h3 style="margin-top:16px">この段階まで届く頻度 ${badge('モデル')}</h3><p>${reachP == null ? `同じ条件の試行を計算しています…${Math.round(cohP * 100)}%` : `同じ条件で生まれた${man(coh.n)}人のうち、「${esc(D.STAGES[S.maxStage])}」以上に届いたのは<b>${(reachP * 100).toFixed(reachP < 0.01 ? 2 : 1)}%</b>でした。`}</p>
<h3 style="margin-top:16px">この人生の重大な出来事</h3><ol class="big5">${pickBig.map(l => `<li><span>${l.a}歳</span>${esc(l.t)}</li>`).join('')}</ol></section>
<details class="panel"><summary>どこまで届いたか ${badge('モデル')}</summary>${coh ? `<p class="note">同じ条件で生まれた${man(coh.n)}人が、最後にたどり着いた段階の割合です。</p><div class="dist">${D.STAGES.map((n, i) => { if (i < 2) return ''; const p = coh.dist[i] / coh.n; return `<div class="r ${i === S.maxStage ? 'me' : ''}"><span>${esc(D.STAGE_SHORT[i])}${i === S.maxStage ? '（この人生）' : ''}</span><div class="bar"><i style="width:${p > 0 ? Math.max(1, p * 100) : 0}%"></i></div><b>${(p * 100).toFixed(p < 0.01 ? 2 : 1)}%</b></div>`; }).join('')}</div>` : '<p class="note">計算しています…</p>'}</details>
<details class="panel"><summary>たどった段階の割合</summary>${Object.keys(yrs).length ? `<p class="note">この人生で、それぞれの職位でコンサルをしていた年数です。</p><div class="dist">${Object.keys(yrs).map(k => `<div class="r"><span>${esc(D.STAGE_SHORT[k])}</span><div class="bar"><i style="width:${yrs[k] / S.age * 100}%"></i></div><b>${yrs[k]}年</b></div>`).join('')}</div>` : '<p>コンサルとして働いた年はありませんでした。</p>'}</details>
<details class="panel"><summary>人生地図 1マス＝1年</summary><div class="lmap">${mapHtml(S, false)}</div><div class="mapleg"><span>0歳</span><span>濃いほど上の職位</span><span>99歳</span></div></details>
${S.table.length ? `<details class="panel"><summary>年度別の評価</summary><div class="tbl">${tableHtml(S.table)}</div></details>` : ''}
${S.mode === 'potential' ? `<details class="panel" open><summary>素質と成長のふりかえり</summary>${talentReview(S)}</details>` : ''}
<details class="panel"><summary>選んだ決断</summary>${S.choices.length ? `<ol class="big5">${S.choices.map(c => `<li><span>${c.a}歳</span>${esc(c.t)}：${esc(c.c)}</li>`).join('')}</ol>` : '<p>決断はありませんでした。</p>'}</details>
<details class="panel"><summary>人生の記録すべて 生まれた日から順に</summary><ol class="log">${S.log.map(l => `<li class="${l.b ? 'big' : ''}"><span>${l.a}歳</span>${esc(l.t)}</li>`).join('')}</ol></details>
<section class="panel" id="sharePanel" hidden><h2>この人生を共有する</h2><p class="share" id="shareText"></p><div class="row"><button class="btn pri" id="copy">文章をコピー</button><span class="note" id="copied" role="status"></span></div></section>
<section class="panel"><h2>もう一度</h2><div class="row"><button class="btn pri" id="again2">もう一度生まれる</button><button class="btn" id="samePref">また${esc(S.pref)}に生まれる</button><button class="btn" id="share2">この人生を共有する</button></div></section>
<p class="note" style="margin-top:18px">画面の構成と遊び方は「12万分の1」を参考にしています。文章・画像・コードは独自のものです。人物・会社・出来事はすべて架空です。</p></div>`;
    document.getElementById('home').onclick = () => renderTitle();
    document.getElementById('again1').onclick = document.getElementById('again2').onclick = () => startBirth();
    document.getElementById('samePref').onclick = () => startBirth(S.pref);
    document.getElementById('replay').onclick = () => { cutQ = [lastCut()]; showCutThen(() => { }); };
    const shareText = `「${S.ep}」\n${S.name.join(' ')}（${S.birthYear}–${S.birthYear + S.age}、${S.pref}生まれ）\n${c.startAge}歳でコンサルに${c.entry}入社／最高職位：${D.RANKS[Math.max(0, c.maxRank)]}${c.years ? `／在籍${c.years}年` : ''}${S.biz ? `／事業会社では${S.biz.t}` : ''}\n${S.af}\n— コンサル人生スロット（人物・出来事は架空）`;
    const openShare = () => { const p = document.getElementById('sharePanel'); p.hidden = false; document.getElementById('shareText').textContent = shareText; p.scrollIntoView({ block: 'center' }); };
    document.getElementById('shareBtn').onclick = openShare; document.getElementById('share2').onclick = openShare;
    document.getElementById('copy').onclick = () => { const st = document.getElementById('copied'); try { navigator.clipboard.writeText(shareText).then(() => { st.textContent = 'コピーしました'; }, () => { st.textContent = 'コピーできませんでした。文章を選んでコピーしてください'; }); } catch (e) { st.textContent = 'コピーできませんでした。文章を選んでコピーしてください'; } };
  }

  /* ============ 統計と出典 ============ */
  function renderStats() {
    view = 'stats'; stopTimer(); document.body.classList.remove('wide'); window.scrollTo(0, 0);
    app.innerHTML = `<div class="wrap band"><a href="#" id="back" class="btn" style="display:inline-flex;align-items:center;text-decoration:none">← 戻る</a>
<h1 style="font-size:clamp(30px,6vw,42px);margin-top:18px">統計と出典</h1>
<p>このゲームが使う数字の一覧です。コンサル業界の昇進・離職・年収は、公的な統計で確かめられる値がほとんどないため、多くがゲーム上の設定です。設定した値も、ここで隠さず示します。</p>
<div class="legend">${badge('実測')}<span>公表された統計そのもの</span>${badge('推定')}<span>統計からの計算</span>${badge('仮定')}<span>データのないゲーム上の設定</span>${badge('参考値')}<span>数値は確かめたが条件が合わない値</span>${badge('未確認')}<span>確かめていない値。事実として扱わない</span></div>
<h2 style="margin-top:22px">パラメータ</h2>
<div class="tbl"><table class="stack"><thead><tr><th>内容</th><th>値</th><th>種類</th><th>出典</th><th>使い道</th></tr></thead><tbody>${D.PARAMS.map(p => `<tr><td data-l="内容">${esc(p.n)}</td><td data-l="値">${esc(p.v)}</td><td data-l="種類">${badge(p.k)}</td><td data-l="出典">${esc(p.o)}</td><td data-l="使い道">${esc(p.u)}</td></tr>`).join('')}</tbody></table></div>
<h2 style="margin-top:22px">ファームの分類 ${badge('仮定')}</h2>
<p class="note">会社名はすべて架空です。年収の倍率・働く時間・成長の速さは、分類ごとの印象をもとにしたゲーム上の設定です。</p>
<div class="tbl"><table class="stack"><thead><tr><th>分類</th><th class="n">年収の倍率</th><th class="n">働く時間</th><th>Up or Out</th><th class="n">新卒の目安</th><th>架空の会社名</th></tr></thead><tbody>${D.CAT_ORDER.map(k => { const c = D.CATS[k]; return `<tr><td data-l="分類">${esc(c.n)}</td><td data-l="年収の倍率" class="n">×${c.pay}</td><td data-l="働く時間" class="n">×${c.hours}</td><td data-l="Up or Out">${c.strict ? 'あり' : 'なし（改善計画）'}</td><td data-l="新卒の目安" class="n">${c.thr}</td><td data-l="架空の会社名">${esc(c.firms.join('、'))}</td></tr>`; }).join('')}</tbody></table></div>
<h2 style="margin-top:22px">職位と年収の基準 ${badge('仮定')}</h2>
<div class="tbl"><table><thead><tr><th>職位</th><th class="n">基準の年収</th><th class="n">求められる能力</th></tr></thead><tbody>${D.RANKS.map((r, i) => `<tr><td>${r}</td><td class="n">${man(D.PAY[i])}万円</td><td class="n">${35 + i * 10}</td></tr>`).join('')}</tbody></table></div>
<h2 style="margin-top:22px">実在のデータについて</h2>
<p>大学は個別の名前ではなく、難易度の段階（最難関・難関・上位・地方国公立・中堅私立・その他）で扱います。高校も「地域の進学校」などの呼び方だけです。実在の学校名・会社名・人物は使っていません。</p>
<p class="note">タイトルの元にした「12万分の1」は高校の硬式野球部員数を分母にしていますが、このゲームでは国内のコンサル従事者数を公的な統計で確かめられていないため、分母にしていません${badge('未確認')}。</p></div>`;
    document.getElementById('back').onclick = e => { e.preventDefault(); history.replaceState(null, '', location.pathname + location.search); route(); };
  }

  /* ============ 起動 ============ */
  function route() {
    if (location.hash === '#stats') return renderStats();
    if (view === 'stats' || view === 'title' || !S) { if (S && !S.dead && view === 'play') return renderPlay(); return renderTitle(); }
  }
  window.addEventListener('hashchange', () => { if (location.hash === '#stats') renderStats(); else if (view === 'stats') renderTitle(); });
  document.addEventListener('keydown', e => {
    if (view !== 'play' || e.target.tagName === 'SELECT' || e.metaKey || e.ctrlKey || document.querySelector('.popm')) return;
    if (S.dec && !S.decMin && /^[1-4]$/.test(e.key) && +e.key <= S.dec.opts.length) { e.preventDefault(); choose(+e.key - 1); }
    else if (e.key === ' ' && !document.querySelector('.cut') && e.target.tagName !== 'BUTTON') { e.preventDefault(); paused = !paused; updPause(); loop(); }
  });
  function start(data) { load(data); route(); }
  window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
