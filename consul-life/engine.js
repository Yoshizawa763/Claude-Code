/* コンサル人生スロット — シミュレーションの本体。画面に依存しない。 */
(function () {
  const CL = window.CL = window.CL || {};
  const D = CL.D;
  const AB = ['logic', 'analysis', 'docs', 'present', 'facil', 'industry', 'english'];
  const ST = ['health', 'happy', 'rel', 'know'];
  CL.AB = AB;

  /* ---------- 乱数 ---------- */
  function rng(S) {
    let t = (S.r = (S.r + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const chance = (S, p) => rng(S) < p;
  const pick = (S, a) => a[Math.floor(rng(S) * a.length)];
  function wpick(S, items, wf) {
    let tot = 0;
    const ws = items.map(x => { const w = Math.max(0, wf(x)); tot += w; return w; });
    if (tot <= 0) return null;
    let r = rng(S) * tot;
    for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r < 0) return items[i]; }
    return items[items.length - 1];
  }
  function norm(S) { let u = 0; while (u === 0) u = rng(S); const v = rng(S); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const sig = x => 1 / (1 + Math.exp(-x));
  const man = n => Math.round(n).toLocaleString('ja-JP');
  Object.assign(CL, { rng, chance, pick, wpick, norm, clamp, sig, man });

  /* ---------- 小道具 ---------- */
  function L(S, t, big) { if (S.q || !t) return; S.log.push({ a: S.age, y: S.year, t, b: big ? 1 : 0 }); }
  function ch(S, k, d) {
    if (ST.includes(k)) S.st[k] = clamp(S.st[k] + d, 0, 100);
    else if (AB.includes(k)) S.ab[k] = clamp(S.ab[k] + d, 0, 100);
    else if (k === 'skill') AB.forEach(a => { S.ab[a] = clamp(S.ab[a] + d / 2, 0, 100); });
    else if (k === 'money') S.money.sav += d;
    else S[k] = clamp((S[k] || 0) + d, 0, 100);
  }
  function cut(S, t, sub) { if (!S.q) S.cut.push({ a: S.age, t, s: sub || '' }); }
  // キャリアの転機。k: job 就職 / in 入社 / move 転職 / fmove ファーム移籍 / out 退社 / up 昇格 / down 降格 / pip PIP / ok PIP解除 / ret 引退
  const BIZ = ['corp', 'gov', 'pe', 'startup', 'founder'];
  function bizLv(kind, rank) { return kind === 'pe' ? rank + 2 : kind === 'founder' ? 5 : rank; }
  function bizMax(S) {
    const j = S.job; if (!BIZ.includes(j.kind)) return;
    const lv = bizLv(j.kind, j.rank || 0);
    if (!S.biz || lv > S.biz.lv) S.biz = { lv, t: j.title, o: j.org, a: S.age };
  }
  function mile(S, k, h, x) {
    if (S.q) return;
    x = x || {};
    const m = { a: S.age, k, h, f: x.f || '', t: x.t || '', o: x.o || '', s: x.s || '', c: x.c || '' };
    if (x.seg) m.seg = x.seg;
    S.car = S.car || []; S.car.push(m);
    S.pop = S.pop || []; S.pop.push(m);
  }
  const segOf = S => S.job.kind === 'consult' ? 'c' : BIZ.includes(S.job.kind) ? 'b' : S.job.kind === 'retired' ? 'r' : S.job.kind === 'none' ? 'n' : 'o';
  CL.mile = mile; CL.bizMax = bizMax;
  const avgAb = S => AB.reduce((s, k) => s + S.ab[k], 0) / AB.length;
  const consulting = S => S.job.kind === 'consult';
  const firstName = S => S.name[1];
  const talOf = (S, k) => (k === 'present' || k === 'facil') ? S.tal.social : k === 'industry' ? (S.tal.brain + S.tal.social) / 2 : S.tal.brain;
  Object.assign(CL, { L, ch, cut, avgAb, consulting, segOf });

  /* ---------- 生まれる ---------- */
  CL.newLife = function (o) {
    o = o || {};
    const S = { v: 1, r: (o.seed >>> 0) || 1, q: o.quiet ? 1 : 0, mode: o.mode || 'normal', len: o.len || '5' };
    rng(S); rng(S);
    const base = o.cohortOf;
    const now = o.now || new Date();
    S.birthYear = now.getFullYear();
    S.birthMonth = base ? base.birthMonth : 1 + Math.floor(rng(S) * 12);
    S.sex = base ? base.sex : (o.sex || (chance(S, 105 / 205) ? 'm' : 'f'));
    S.pref = base ? base.pref : (o.pref || wpick(S, D.PREFS, p => p[1])[0]);
    S.loc = S.pref;
    S.cls = base ? base.cls : wpick(S, [1, 2, 3, 4, 5], c => D.CLS_W[c - 1]);
    S.parent = base ? base.parent : wpick(S, D.PARENT, p => p[1])[0];
    S.engEnv = base ? base.engEnv : chance(S, S.cls >= 4 ? 0.15 : 0.04);
    S.name = [pick(S, D.SEI), pick(S, S.sex === 'm' ? D.MEI_M : D.MEI_F)];
    S.no = 'JP-' + S.birthYear + '-' + String(Math.floor(rng(S) * 900000) + 100000);
    const star = () => clamp(Math.round(5.5 + norm(S) * 1.8), 1, 10);
    S.tal = { brain: star(), social: star(), body: star() };
    S.growth = wpick(S, ['early', 'std', 'late', 'burst', 'stall'], g => ({ early: 20, std: 35, late: 15, burst: 15, stall: 15 })[g]);
    S.burstAt = 20 + Math.floor(rng(S) * 20);
    S.entryBy = 25 + Math.floor(rng(S) * 18); // この年齢までに必ずコンサルに入る（仮定）
    S.age = 0; S.year = S.birthYear;
    S.st = { health: clamp(Math.round(55 + (S.tal.body - 5.5) * 3 + norm(S) * 5), 25, 80), happy: 60, rel: 55, know: 0 };
    S.ab = {}; AB.forEach(k => { S.ab[k] = 0; });
    if (S.engEnv) S.ab.english = 8;
    S.cond = 2; S.fatigue = 10; S.conf = 50; S.boss = 50;
    S.alloc = 'study'; S.theme = 'all';
    S.edu = { hs: null, uni: null, grad: false, path: null, priv: false, cert: 0, final: '中学校卒業' };
    S.job = { kind: 'none', org: '', title: '', rank: 0, ry: 0, inc: 0 };
    S.cons = { years: 0, firms: [], maxRank: -1, entry: null, startAge: null, endAge: null, awards: [], best: null, maxInc: 0 };
    S.post = [];
    S.money = { sav: 0, life: 0, home: '実家', maxInc: 0 };
    const fa = 28 + Math.floor(rng(S) * 10), ma = 27 + Math.floor(rng(S) * 9);
    S.fam = { father: { age: fa, alive: 1 }, mother: { age: ma, alive: 1 }, spouse: null, kids: [], gk: 0, divorced: 0 };
    S.aspire = 0; S.stage = 0; S.maxStage = 0; S.map = [];
    S.happyMax = { v: 0, a: 0 };
    S.flags = {}; S.seen = {}; S.pend = []; S.log = []; S.cut = []; S.car = []; S.pop = []; S.biz = null; S.dec = null; S.decMin = 0;
    S.table = []; S.choices = [];
    S.dead = 0; S.death = null; S.lostYears = 0;
    S.auto = o.auto ? 1 : 0;
    const p = { '会社員': '会社員の家庭です。', '公務員': '親は公務員です。', '自営業': '家は自営業を営んでいます。', '会社経営': '親は小さな会社を経営しています。', '医師・弁護士などの専門職': '親は専門職として働いています。', 'コンサルタント': '親はコンサルタントとして働いています。', 'パート・契約社員': '親はパートや契約社員として働いています。' }[S.parent];
    L(S, `${S.birthYear}年${S.birthMonth}月、${S.pref}で${S.sex === 'm' ? '男の子' : '女の子'}が生まれました。名前は${S.name[1]}。${p}`, 1);
    S.map[0] = 0;
    return S;
  };

  /* ---------- 成長 ---------- */
  function gro(S) {
    const a = S.age;
    let g = 1;
    switch (S.growth) {
      case 'early': g = a < 16 ? 1.45 : a < 26 ? 1.1 : 0.6; break;
      case 'late': g = a < 22 ? 0.7 : a < 30 ? 1 : a < 46 ? 1.4 : 1; break;
      case 'burst': g = (a >= S.burstAt && a < S.burstAt + 4) ? 2.2 : 0.85; break;
      case 'stall': g = a < 25 ? 1 : (S.flags.unlock ? 1.2 : 0.35); break;
      default: g = 1;
    }
    if (a > 55) g *= 0.45;
    if (a > 68) g = 0;
    return g;
  }
  function growAb(S, base, focus) {
    const pot = S.mode === 'potential';
    AB.forEach(k => {
      const t = talOf(S, k);
      const tf = pot ? (0.35 + t * 0.13) : (0.7 + t * 0.06);
      const w = focus[k] != null ? focus[k] : 0.3;
      const room = Math.max(0, 1 - S.ab[k] / 105);
      const d = base * w * tf * gro(S) * (0.6 + rng(S) * 0.8) * room;
      S.ab[k] = clamp(S.ab[k] + d, 0, 100);
    });
  }
  function themeFocus(S, f) {
    const th = D.THEMES[S.theme];
    if (S.alloc === 'study' && th && th[1]) f[th[1]] = (f[th[1]] || 0.3) + 1.2;
    if (S.alloc === 'study' && S.theme === 'docs') f.present = (f.present || 0.3) + 0.6;
    if (S.alloc === 'study' && S.theme === 'all') AB.forEach(k => { f[k] = (f[k] || 0.3) + 0.35; });
    return f;
  }

  /* ---------- 1年進める ---------- */
  CL.step = function (S) {
    if (S.dead) return;
    if (S.dec) { CL.resolve(S, autoIndex(S, S.dec), true); }
    S.age++; S.year++;
    S.fam.father.age++; S.fam.mother.age++;
    S.fam.kids.forEach(k => { k.age++; });
    const a = S.age;

    // 時間の使い方
    if (S.q) S.alloc = a < 18 || !S.job.started ? wpick(S, ['study', 'social', 'rest', 'work'], x => ({ study: 50, social: 25, rest: 20, work: 5 })[x]) : wpick(S, ['work', 'study', 'rest', 'social'], x => ({ work: 45, study: 25, rest: 15, social: 15 })[x]);
    const al = S.alloc;
    if (al === 'study') ch(S, 'know', a < 23 ? 3 : 1.5);
    if (al === 'rest') { ch(S, 'health', 4); S.fatigue = clamp(S.fatigue - 18, 0, 100); ch(S, 'happy', 1); }
    if (al === 'social') { ch(S, 'rel', 4); ch(S, 'happy', 3); }
    if (al === 'work' && a >= 18) { ch(S, 'health', -1); }

    // 年ごとの変化
    S.cond = clamp(Math.round(2 + (S.st.health - 55) / 30 + (S.st.happy - 55) / 40 + norm(S) * 0.8), 0, 4);
    if (a > 40) ch(S, 'health', a > 75 ? -1.6 : a > 60 ? -1 : -0.5);
    if (S.fatigue > 70) { ch(S, 'health', -3); ch(S, 'happy', -2); }
    ch(S, 'happy', (58 - S.st.happy) * 0.08);
    ch(S, 'rel', (52 - S.st.rel) * 0.05);

    // 段階ごと
    if (a <= 5) { L(S, pick(S, D.FLAVOR.baby)); growAb(S, 0.6, themeFocus(S, {})); }
    else if (a <= 18) school(S);
    else if (S.edu.path === 'uni' && !S.job.started) uni(S);
    else work(S);

    if (S.job.kind && !['retired', 'none'].includes(S.job.kind)) S.lastJob = { k: S.job.kind, org: S.job.org, t: S.job.title };
    if (!S.cons.entry && S.job.started && !S.dec && S.age >= S.entryBy) S.dec = mkDyn(S, 'turn', { cats: CL.turnCats(S) });
    family(S);
    money(S);
    pending(S);
    if (!S.dec) maybeEvent(S);
    if (!S.q && a % 7 === 3 && chance(S, 0.5)) L(S, pick(S, D.TRIVIA));

    // 記録
    const stg = consulting(S) ? stageOfRank(S) : 0;
    S.map[a] = stg;
    if (S.st.happy > S.happyMax.v) S.happyMax = { v: S.st.happy, a };
    if (S.dec && S.auto) CL.resolve(S, autoIndex(S, S.dec), false);
    deathCheck(S);
  };

  function stageOfRank(S) {
    if (!consulting(S)) return 0;
    if (S.flags.top) return 7;
    return [2, 3, 3, 4, 5, 6][S.job.rank];
  }
  function setStage(S, s) { if (s > S.maxStage) S.maxStage = s; }

  /* ---------- 学校 ---------- */
  function school(S) {
    const a = S.age;
    const f = themeFocus(S, { logic: 0.5, analysis: 0.4, docs: 0.3, present: 0.3, facil: 0.3, industry: 0.05, english: 0.3 });
    if (S.alloc === 'study') { f.logic += 0.6; f.analysis += 0.4; f.english += 0.4; }
    if (S.alloc === 'social') { f.facil += 0.5; f.present += 0.4; }
    growAb(S, a < 12 ? 1.2 : 1.8, f);
    if (a === 6) L(S, '小学校に入学しました。', 1);
    else if (a === 12) {
      if (S.edu.priv && S.edu.jhs) L(S, `${S.edu.jhs.n}に入学しました。`, 1);
      else { S.edu.jhsPub = D.pubJhs(S.loc, rf(S)); L(S, `${S.edu.jhsPub}に入学しました。`, 1); }
    } else if (a === 15) {
      const dev = clamp(Math.round(50 + (S.st.know - 35) * 0.35 + (S.tal.brain - 5.5) * 3 + (S.cls - 3) * 2 + (S.edu.priv ? 3 : 0) + norm(S) * 6), 35, 76);
      S.edu.final = '中学校卒業';
      if (S.edu.priv && S.edu.jhs) {
        S.edu.hs = { dev: Math.max(dev, [68, 63, 58, 53][S.edu.jhs.lv]), n: S.edu.jhs.hs, band: -1, d: S.edu.jhs.d ? Math.min(78, S.edu.jhs.d + 5) : null };
        L(S, `${S.edu.jhs.hs}に内部進学しました。`, 1);
      } else hsExam(S, dev);
    } else if (a === 18) {
      if (!S.edu.path) S.edu.path = autoPath(S);
      S.edu.final = '高校卒業';
      if (S.edu.path === 'uni') {
        const sc = S.edu.hs.dev + (S.st.know - 50) * 0.15 + (S.tal.brain - 5.5) * 1.2 + norm(S) * 3.5;
        const t = sc >= 70 ? 0 : sc >= 65 ? 1 : sc >= 59 ? 2 : sc >= 54 ? 3 : sc >= 47 ? 4 : 5;
        uniExam(S, t);
      } else if (S.edu.path === 'senmon') {
        L(S, '専門学校に進みました。', 1);
      } else {
        L(S, '高校を卒業し、働き始めることにしました。', 1);
        startOtherJob(S, 'hs');
      }
    } else if (a % 2 === 0 || chance(S, 0.4)) L(S, pick(S, a < 12 ? D.FLAVOR.kid : D.FLAVOR.teen));
  }
  /* ---------- 受験と就活 ---------- */
  const rf = S => () => rng(S);
  function exam(S, k, h, r, s) {
    if (S.q) return;
    const e = { a: S.age, k, h, r, s: s || '' };
    S.exams = S.exams || []; S.exams.push(e);
    S.pop = S.pop || []; S.pop.push(e);
  }
  CL.exam = exam;
  CL.jhsExam = function (S) {
    const L0 = (D.JHS[D.REG[S.loc]] || D.JHS.kt).filter(x => x[2] === 'c' || x[2] === S.sex);
    const k = S.tal.brain + (S.st.know - 40) / 10 + (S.cls - 3) * 0.4 + norm(S) * 0.8;
    const lv = k >= 8.5 ? 0 : k >= 7 ? 1 : k >= 5.5 ? 2 : 3;
    const near = v => { for (let d = 0; d < 4; d++) { for (const w of [v + d, v - d]) { const a = L0.filter(x => x[3] === w); if (a.length) return a; } } return L0; };
    const plan = [];
    if (lv > 0) plan.push([lv - 1, 0.28, '第一志望（挑戦）']);
    plan.push([lv, 0.55, lv > 0 ? '第二志望' : '第一志望'], [lv, 0.55, '併願'], [Math.min(3, lv + 1), 0.88, 'おさえ']);
    const used = [], res = []; let got = null;
    plan.forEach(p => {
      const c = near(p[0]).filter(x => !used.includes(x)); if (!c.length) return;
      const x = pick(S, c); used.push(x);
      const ok = chance(S, p[1]); res.push({ n: x[0], ok, w: p[2], d: x[4] });
      if (ok && (!got || x[3] < got[3])) got = x;
    });
    if (got) { S.edu.priv = true; S.edu.jhs = { n: got[0], hs: Array.isArray(got[1]) ? got[1][S.sex === 'm' ? 0 : 1] : got[1], lv: got[3], d: got[4] }; }
    exam(S, 'jhs', got ? `${got[0]}に合格` : '中学受験はすべて不合格', res, got ? '' : '地元の公立中学校に進みます。');
    return got ? got[0] : null;
  };
  function hsExam(S, dev) {
    const r = rf(S), b = D.hsBand(dev), reach = b > 0 && chance(S, 0.6), tb = reach ? b - 1 : b;
    const pub = D.hsName(S.loc, tb, S.sex, r), pubOk = chance(S, reach ? 0.42 : 0.85);
    const pv = D.privHs(S.loc, r), pvOk = chance(S, 0.95);
    const pubD = D.hsDev(S.loc, tb, pub), pvD = clamp(Math.round(dev - 4 + (rng(S) - 0.5) * 4), 38, 66);
    const res = [{ n: pub, ok: pubOk, w: reach ? '第一志望（公立・挑戦）' : '第一志望（公立）', d: pubD }, { n: pv, ok: pvOk, w: '併願（私立）', d: pvD }];
    let n, band = b, d2 = dev, sd;
    if (pubOk) { n = pub; band = tb; sd = pubD; if (reach) d2 = dev + 3; }
    else if (pvOk) { n = pv; sd = pvD; }
    else { band = Math.min(4, b + 1); n = D.hsName(S.loc, band, S.sex, r); sd = D.hsDev(S.loc, band, n); res.push({ n, ok: true, w: '二次募集', d: sd }); d2 = dev - 2; }
    S.edu.hs = { dev: d2, n, band, d: sd };
    L(S, `${n}（偏差値${sd}）に入学しました。`, 1);
    exam(S, 'hs', `${n}に進学`, res);
  }
  function pickUni(S, t, used) {
    const L0 = D.UNIS[t].filter(u => !used.includes(u[0]));
    return wpick(S, L0, u => u[1] === S.loc ? (t === 3 ? 30 : 5) : D.REG[u[1]] === D.REG[S.loc] ? (t === 3 ? 6 : 3) : ['東京都', '大阪府', '京都府'].includes(u[1]) ? 1.5 : t === 3 ? 0.12 : 0.6);
  }
  function uniExam(S, t) {
    const plan = [];
    if (t > 0) plan.push([t - 1, t === 1 ? 0.08 : 0.2, '挑戦']);
    plan.push([t, 0.55, '本命'], [t, 0.55, '本命']);
    if (t < 5) plan.push([t + 1, 0.9, 'すべり止め']);
    if (!S.edu.kei) S.edu.kei = chance(S, 0.62) ? 'bun' : 'ri';
    const used = [], res = []; let got = null;
    const app = (tt, w) => { const u = pickUni(S, tt, used); used.push(u[0]); const fd = D.uniFac(u[0], S.edu.kei, tt, rf(S)); return { u, f: fd[0], dv: fd[1], tt, w }; };
    plan.forEach(p => { const x = app(p[0], p[2]); const ok = chance(S, p[1]); res.push({ n: `${x.u[0]} ${x.f}`, ok, w: x.w, d: x.dv }); if (ok && (!got || x.dv > got.dv || (x.dv === got.dv && x.tt < got.t))) got = { t: x.tt, n: x.u[0], pref: x.u[1], f: x.f, dv: x.dv }; });
    if (!got) { const x = app(Math.min(5, t + 1), '後期日程'); res.push({ n: `${x.u[0]} ${x.f}`, ok: true, w: x.w, d: x.dv }); got = { t: x.tt, n: x.u[0], pref: x.u[1], f: x.f, dv: x.dv }; }
    S.edu.uni = { t: got.t, t0: t, n: got.n, f: got.f, dv: got.dv, pref: got.pref, g: D.TIERS[got.t].d };
    L(S, `${got.n} ${got.f}（偏差値${got.dv}）に進学しました。`, 1);
    exam(S, 'uni', `${got.n} ${got.f}に進学`, res);
    if (got.pref !== S.loc) { S.loc = got.pref; S.money.home = '賃貸'; L(S, `進学をきっかけに、${S.loc}で一人暮らしを始めました。`); }
    else if (chance(S, 0.5)) S.money.home = '賃貸';
  }
  const corpS = S => D.corpS(S.loc, rf(S));
  CL.corpS = corpS;
  function bizHunt(S, from) {
    const t = S.edu.uni ? S.edu.uni.t : 6, uniF = from === 'uni';
    const pL = uniF ? [0.82, 0.72, 0.58, 0.45, 0.3, 0.18][t] : 0.22;
    const res = []; let gov = null, big = null, small = null;
    if (chance(S, uniF ? 0.3 : 0.2)) { const o = chance(S, 0.4) ? `${S.loc}庁` : D.cityHall(S.loc); const ok = chance(S, uniF ? 0.55 : 0.4); res.push({ n: o, ok, w: '公務員試験' }); if (ok) gov = o; }
    const nb = uniF ? 3 : 1, pe = 1 - Math.pow(1 - pL, 1 / nb), seen = [];
    for (let i = 0; i < nb; i++) { const o = pick(S, D.CORP_L.filter(x => !seen.includes(x))); seen.push(o); const ok = chance(S, pe); res.push({ n: o, ok, w: '大手' }); if (ok && !big) big = o; }
    for (let i = 0; i < 2; i++) { let o = corpS(S); if (seen.includes(o)) o = corpS(S); if (seen.includes(o)) continue; seen.push(o); const ok = chance(S, 0.75); res.push({ n: o, ok, w: '地元' }); if (ok && !small) small = o; }
    let choice;
    if (gov && (!big || chance(S, 0.5))) choice = { kind: 'gov', org: gov };
    else if (big) choice = { kind: 'corp', org: big, big: 1 };
    else if (small) choice = { kind: 'corp', org: small, big: 0 };
    else { const o = corpS(S); res.push({ n: o, ok: true, w: '追加募集' }); choice = { kind: 'corp', org: o, big: 0 }; }
    return { res, choice };
  }
  function autoPath(S) {
    const dev = S.edu.hs ? S.edu.hs.dev : 50;
    const pU = clamp(sig((dev - 42) / 5) * (0.62 + S.cls * 0.08), 0.05, 0.97);
    if (chance(S, pU)) return 'uni';
    return chance(S, 0.45) ? 'senmon' : 'work';
  }

  /* ---------- 大学 ---------- */
  function uni(S) {
    const a = S.age;
    const t = S.edu.uni.t;
    const f = themeFocus(S, { logic: 0.8, analysis: 0.7, docs: 0.6, present: 0.5, facil: 0.5, industry: 0.2, english: 0.4 });
    growAb(S, 2.4 + (5 - t) * 0.15, f);
    const endAge = S.edu.grad ? 24 : 22;
    if (!S.aspire && a < endAge) {
      const pa = [0.45, 0.35, 0.25, 0.18, 0.12, 0.08][t] * (S.parent === 'コンサルタント' ? 2 : 1) * (S.flags.intern ? 2 : 1);
      if (chance(S, pa)) { S.aspire = 1; S.flags.aspU = 1; setStage(S, 1); L(S, 'コンサルタントという仕事に興味を持ち、就職先として考え始めました。'); }
    }
    if (a < endAge) { if (chance(S, 0.6)) L(S, pick(S, D.FLAVOR.uni)); return; }
    // 卒業と就職
    S.edu.final = S.edu.grad ? '大学院修了' : '大学卒業';
    L(S, S.edu.grad ? '大学院を修了しました。' : '大学を卒業しました。', 1);
    const hunt = bizHunt(S, 'uni');
    let g = { res: [], offers: [] };
    if (S.aspire) g = newGradOffers(S);
    S.job.started = 1;
    const all = g.res.map(x => ({ n: x.o, ok: x.ok, w: `コンサル・${D.CATS[x.c].sh}` })).concat(hunt.res);
    const nOk = all.filter(x => x.ok).length;
    exam(S, 'hunt', `内定${nOk}社・不採用${all.length - nOk}社`, all, g.offers.length ? 'コンサルの内定があります。どこに入るかを決めます。' : '');
    if (g.offers.length) { S.dec = mkDyn(S, 'offer', { offers: g.offers, biz: hunt.choice }); return; }
    if (S.aspire) L(S, 'コンサルティングファームの選考は、どこも通りませんでした。', 1);
    startOtherJob(S, 'uni', hunt.choice);
  }
  function newGradOffers(S) {
    const sc = S.ab.logic * 0.35 + S.ab.analysis * 0.25 + S.ab.present * 0.2 + S.ab.english * 0.1 + S.ab.docs * 0.1 + (S.flags.intern ? 4 : 0) + (S.flags.caseprep || 0);
    const t = S.edu.uni.t;
    const res = [], offers = [];
    D.CAT_ORDER.forEach(c => {
      const C = D.CATS[c];
      let p = Math.min(0.95, sig((sc - C.thr) / 4) * C.tm[t] * 1.5);
      if (c === 'loc' && D.METRO.includes(S.loc)) p *= 0.4;
      if (p < 0.03 && !(C.pres >= 4 && chance(S, 0.35))) return;
      const o = pick(S, C.firms), ok = chance(S, p);
      res.push({ c, o, ok });
      if (ok && offers.length < 3) offers.push({ c, o });
    });
    return { res, offers };
  }
  CL.newGradScore = S => S.ab.logic * 0.35 + S.ab.analysis * 0.25 + S.ab.present * 0.2 + S.ab.english * 0.1 + S.ab.docs * 0.1;

  /* ---------- 仕事 ---------- */
  function startOtherJob(S, from, choice) {
    if (!choice) {
      const first = !S.post.length, h = bizHunt(S, from === 'senmon' ? 'hs' : from);
      choice = h.choice;
      const nOk = h.res.filter(x => x.ok).length;
      exam(S, first ? 'hunt' : 'tenshoku', `${first ? '' : '再就職 '}内定${nOk}社・不採用${h.res.length - nOk}社`, h.res);
    }
    const kind = choice.kind, big = !!choice.big;
    S.job = { kind, org: choice.org, rank: 0, ry: 0, inc: 0, big: big ? 1 : 0, started: 1, title: '' };
    S.job.title = kind === 'gov' ? D.GOV_RANKS[0] : D.CORP_RANKS[0];
    S.job.from = S.age;
    S.post.push({ k: kind, org: S.job.org, t: S.job.title, from: S.age });
    if (!S.userAlloc && S.alloc === 'study') S.alloc = 'work';
    if (S.money.home === '実家' && chance(S, 0.5)) S.money.home = '賃貸';
    L(S, `${S.job.org}で働き始めました。`, 1);
    bizMax(S);
    const first = S.post.length === 1;
    mile(S, first ? 'job' : 'move', first ? `${S.job.org}に就職` : `${S.job.org}に再就職`, { t: S.job.title, o: S.job.org, s: first ? (kind === 'gov' ? '公務員として、社会人の一歩目を踏み出しました。' : '事業会社で、社会人の一歩目を踏み出しました。') : '', seg: 'b' });
  }

  function work(S) {
    const a = S.age;
    if (S.edu.path === 'senmon' && !S.job.started && a >= 20) { S.edu.final = '専門学校卒業'; startOtherJob(S, 'senmon'); return; }
    const k = S.job.kind;
    if (k === 'consult') return consultYear(S);
    if (k === 'retired' || k === 'none') {
      S.job.inc = k === 'retired' ? pension(S) : 0;
      if (k === 'none' && a < 60) {
        if (chance(S, 0.5)) { startOtherJob(S, S.edu.uni ? 'uni' : 'hs'); }
        else L(S, '仕事を探しています。');
      } else if (chance(S, 0.35)) L(S, pick(S, D.FLAVOR.old));
      if (k === 'retired') growAb(S, 0.3, {});
      return;
    }
    otherYear(S);
  }
  function pension(S) { return Math.round(150 + Math.min(S.money.life, 40000) / 400); }

  /* ---------- コンサルの1年 ---------- */
  function consultYear(S) {
    const C = D.CATS[S.job.cat];
    const r = S.job.rank;
    S.cons.years++; S.job.ry++;
    const util = clamp(0.78 + (S.alloc === 'work' ? 0.12 : 0) - (S.alloc === 'rest' ? 0.18 : 0) + norm(S) * 0.07, 0.4, 1);
    S.fatigue = clamp(S.fatigue + C.hours * util * 30 - (S.alloc === 'rest' ? 24 : 9) - (S.st.health > 60 ? 4 : 0), 0, 100);
    const f = r <= 2 ? { analysis: 1, docs: 1, logic: 0.9, present: 0.4, facil: 0.3, industry: 0.4, english: 0.3 }
      : r <= 4 ? { facil: 1, present: 1, industry: 0.8, logic: 0.5, analysis: 0.3, docs: 0.3, english: 0.3 }
        : { industry: 1, present: 1, facil: 0.6, logic: 0.4, analysis: 0.15, docs: 0.1, english: 0.3 };
    themeFocus(S, f);
    growAb(S, C.grow * (0.6 + util * 0.6) * (S.alloc === 'work' ? 1.15 : S.alloc === 'study' ? 1.05 : 0.8), f);
    if (S.alloc === 'study' && S.theme === 'cert') { S.edu.cert++; if (S.edu.cert === 3) { L(S, '中小企業診断士の試験に合格しました。', 1); ch(S, 'conf', 6); } }
    const w = r <= 2 ? { analysis: 0.3, docs: 0.25, logic: 0.3, present: 0.15 } : r <= 4 ? { facil: 0.3, present: 0.25, industry: 0.25, logic: 0.2 } : { industry: 0.35, present: 0.3, facil: 0.15, logic: 0.2 };
    let perf = 0; Object.keys(w).forEach(k => { perf += S.ab[k] * w[k]; });
    perf += (S.cond - 2) * 4 + (S.boss - 50) * 0.08 + (S.st.rel - 50) * (r >= 3 ? 0.12 : 0.05) + norm(S) * 6 + (S.alloc === 'work' ? 3 : 0) - (S.fatigue > 80 ? 6 : 0);
    const exp = 35 + r * 10;
    const diff = perf - exp;
    const ev = diff >= 11 ? 4 : diff >= 4 ? 3 : diff >= -4 ? 2 : diff >= -11 ? 1 : 0;
    S.boss = clamp(S.boss + (ev - 2) * 6, 0, 100);
    S.conf = clamp(S.conf + (ev - 2) * 5, 0, 100);
    const ind = S.flags.spec || pick(S, D.INDS);
    const th = pick(S, C.th);
    const proj = th.startsWith(ind) ? th : `${ind}の${th}`;
    const ok = chance(S, sig(diff / 6 + 0.4));
    S.cons.proj = (S.cons.proj || 0) + 1;
    if (ok) {
      L(S, `${proj}の案件を担当しました。提案はクライアントに採用されました。`);
      if (!S.cons.best || diff > S.cons.best.d) S.cons.best = { p: proj, d: diff, a: S.age };
    } else {
      L(S, `${proj}の案件は炎上しました。${r >= 3 ? '責任者として、クライアントに頭を下げに行きました。' : '連日の修正で、チームは疲れ切りました。'}`);
      ch(S, 'happy', -3);
    }
    if (ev === 4 && ok && chance(S, 0.35)) { S.cons.awards.push(`${S.age}歳 社内アワード`); L(S, 'その年の社内アワードに選ばれました。', 1); ch(S, 'happy', 4); }
    const inc = Math.round(D.PAY[r] * C.pay * (1 + (ev - 2) * 0.06) * (r === 5 ? 1 + Math.max(0, diff) * 0.03 : 1) * (S.flags.adv ? 0.5 : 1));
    S.job.inc = inc;
    if (inc > S.cons.maxInc) S.cons.maxInc = inc;
    S.table.push({ a: S.age, y: S.year, org: S.job.org, t: D.RANKS[r], p: proj, u: Math.round(util * 100), e: D.EVALS[ev], i: inc });
    S.evs = (S.evs || []).concat(ev).slice(-3);
    if (chance(S, 0.45)) L(S, pick(S, D.FLAVOR.cons));

    // 昇進
    const minY = [2, 2, 2, 3, 3];
    if (r < 5 && S.job.ry >= minY[r] && !S.flags.adv) {
      const p = [0.05, 0.25, 0.6, 0.85, 0.95][ev] * (r >= 2 ? 0.7 : 1) * (r >= 3 ? 0.75 : 1);
      if (r === 4) { if (ev >= 2 && chance(S, p) && !S.dec) { S.dec = mkDyn(S, 'partner', {}); } }
      else if (chance(S, p)) promote(S);
    }
    // 代表
    if (r === 5 && !S.flags.top && S.age >= 48 && S.age <= 62 && C.size === '大手' && chance(S, 0.035 * (ev >= 3 ? 2 : 1))) {
      S.flags.top = 1; setStage(S, 7); L(S, `${S.job.org}の日本代表に選ばれました。`, 1); cut(S, `${S.job.org}の日本代表に選ばれました。`, '就任のあいさつで、新人だった頃の話をしました。');
    }
    if (S.dec) return;
    if (S.age >= 70) { leaveConsult(S, `${S.job.org}を退職しました。`); retireNow(S); return; }
    if (S.age >= (r === 5 ? 63 : 60) && !S.flags.retAsk) { S.flags.retAsk = 1; S.dec = mkDyn(S, 'retire', { cons: 1 }); return; }
    // Up or Out / 改善計画
    const maxY = [3, 3, 4, 4, 5];
    if (C.strict && r < 5 && S.job.ry > maxY[r]) { S.dec = mkDyn(S, 'upout', {}); return; }
    // PIP（改善計画）と降格
    if (S.cons.pip) {
      if (ev >= 2 || (ev === 1 && chance(S, 0.5))) { S.cons.pip = 0; mile(S, 'ok', 'PIPを抜けました', { t: D.RANKS[r], o: S.job.org, s: '改善計画の期間を終え、通常の評価に戻りました。' }); L(S, '改善計画（PIP）の対象から外れました。', 1); }
      else { S.cons.pip = 0; S.dec = mkDyn(S, 'upout', { pip: 1 }); return; }
    } else if (ev === 0 && r >= 1 && !S.flags.adv && (S.evs.slice(-2, -1)[0] <= 1 || chance(S, 0.2)) && chance(S, 0.17)) {
      S.cons.pip = 1; S.cons.pips = (S.cons.pips || 0) + 1;
      L(S, '評価が最低となり、改善計画（PIP）の対象になりました。', 1); ch(S, 'happy', -6); ch(S, 'conf', -8);
      mile(S, 'pip', 'PIP（改善計画）の対象に', { t: D.RANKS[r], o: S.job.org, s: '「半年で改善が見えなければ、次の道を考えてほしい」と告げられました。' });
      return;
    }
    if (!C.strict && r >= 3 && r <= 4 && S.job.ry >= 2 && S.evs.length >= 2 && S.evs.slice(-2).every(e => e <= 1) && chance(S, 0.35)) { demote(S, 'ふたつ続けて評価が振るわず、職位がひとつ下がりました。'); return; }
    // 燃え尽き
    if (S.fatigue >= 85 && S.st.health < 55 && chance(S, 0.5)) { S.dec = mkDyn(S, 'burnout', {}); return; }
    // 辞めたくなる夜
    if (r <= 3 && chance(S, 0.24 + (S.fatigue > 70 ? 0.08 : 0) + (S.st.happy < 45 ? 0.05 : 0) + (S.evs.slice(-1)[0] <= 1 ? 0.05 : 0))) { S.dec = mkDyn(S, 'quit', {}); return; }
    // 誘い
    const pOff = 0.05 + r * 0.025 + C.pres * 0.012;
    if (S.age < 58 && chance(S, pOff)) {
      const opts = ['corp'];
      if (C.pres >= 3 && r >= 1 && r <= 4) opts.push('pe');
      if (S.age < 50) opts.push('startup');
      if (C.pres <= 4) opts.push('firm');
      const to = pick(S, opts);
      let cat = null;
      if (to === 'firm') { const ups = D.CAT_ORDER.filter(c => D.CATS[c].pres > C.pres); cat = ups.length ? pick(S, ups) : null; if (!cat) return; }
      S.dec = mkDyn(S, 'headhunt', { to, cat });
    }
  }
  function promote(S) {
    S.job.rank++; S.job.ry = 0;
    const r = S.job.rank;
    if (r > S.cons.maxRank) S.cons.maxRank = r;
    S.job.title = D.RANKS[r];
    setStage(S, stageOfRank(S));
    L(S, `${D.RANKS[r]}に昇進しました。`, r >= 3);
    mile(S, 'up', `${D.RANKS[r]}に昇格`, { f: D.RANKS[r - 1], t: D.RANKS[r], o: S.job.org, c: 'コンサル', s: r === 3 ? 'はじめて、自分の名前でプロジェクトの計画書を出しました。' : r === 5 ? '名刺の肩書きが変わった日、母に電話をしました。' : '' });
    ch(S, 'happy', 4); ch(S, 'conf', 8);
  }
  CL.promote = promote;
  function demote(S, why) {
    const r = S.job.rank; if (r <= 0) return;
    S.job.rank--; S.job.ry = 0; S.job.title = D.RANKS[S.job.rank];
    L(S, `${D.RANKS[S.job.rank]}に降格しました。`, 1); ch(S, 'happy', -6); ch(S, 'conf', -8);
    S.cons.downs = (S.cons.downs || 0) + 1;
    mile(S, 'down', `${D.RANKS[S.job.rank]}に降格`, { f: D.RANKS[r], t: D.RANKS[S.job.rank], o: S.job.org, c: 'コンサル', s: why || '' });
  }
  CL.demote = demote;

  function joinConsult(S, cat, entry, rank, forced) {
    const C = D.CATS[cat];
    const pj = !['none', 'retired', 'consult'].includes(S.job.kind) ? S.job : S.lastJob && S.lastJob.k !== 'consult' ? { kind: S.lastJob.k, org: S.lastJob.org, title: S.lastJob.t } : null;
    const prev = pj ? `${pj.org}（${pj.title}）` : '';
    const org = forced || pick(S, C.firms.filter(f => !S.cons.firms.some(x => x.org === f)).concat(C.firms).slice(0, C.firms.length));
    if (!S.userAlloc && S.alloc === 'study') S.alloc = 'work';
    S.job = { kind: 'consult', cat, org, rank: rank || 0, ry: 0, inc: 0, started: 1, title: D.RANKS[rank || 0], from: S.age };
    if (!S.cons.entry) { S.cons.entry = entry; S.cons.startAge = S.age; }
    const moved = S.cons.firms.length > 0 && S.cons.endAge === S.age && S.cons.lastFirm;
    S.cons.firms.push({ org, cat, from: S.age, rank: rank || 0 });
    if (S.cons.endAge) S.cons.endAge = null;
    if ((rank || 0) > S.cons.maxRank) S.cons.maxRank = rank || 0;
    S.aspire = 1; setStage(S, 1); setStage(S, stageOfRank(S));
    S.flags.unlock = 1;
    if (C.size !== '中小' && !['東京都', '神奈川県', '埼玉県', '千葉県', '大阪府'].includes(S.loc)) { S.loc = '東京都'; L(S, '入社に合わせて、東京に引っ越しました。'); }
    if (S.money.home === '実家') S.money.home = '賃貸';
    S.fatigue = Math.max(S.fatigue, 25);
    const msg = `${org}（${C.n}）に${entry}で入社しました。職位は${D.RANKS[rank || 0]}です。`;
    L(S, msg, 1);
    if (moved) mile(S, 'fmove', `${C.sh}の${org}へ移籍`, { f: S.cons.lastFirm, t: D.RANKS[rank || 0], o: `${org}（${C.n}）`, c: 'コンサル', s: 'ファームを移り、また一から信頼を積み直します。', seg: 'c' });
    else mile(S, 'in', S.cons.firms.length > 1 ? `${C.sh}の${org}に出戻り入社` : `${C.sh}の${org}に${entry}入社`, { f: entry === '新卒' ? '大学' : prev, t: D.RANKS[rank || 0], o: `${org}（${C.n}）`, c: 'コンサル', s: entry === '新卒' ? '配属初日、机の上には分厚い業界レポートが積まれていました。' : '前の会社の名刺入れを、引き出しの奥にしまいました。', seg: 'c' });
  }
  function leaveConsult(S, why) {
    S.cons.endAge = S.age;
    S.cons.lastFirm = S.job.org;
    S.cons.pip = 0;
    L(S, why, 1);
    mile(S, 'out', `${S.job.org}を退社`, { f: S.job.title, o: S.job.org, c: 'コンサル', s: `在籍${Math.max(1, S.age - (S.job.from || S.age))}年。コンサル在籍は通算${S.cons.years}年になりました。`, seg: 'n' });
  }
  CL.joinConsult = joinConsult; CL.leaveConsult = leaveConsult;
  CL.startOtherJob = startOtherJob;

  function setJob(S, kind, org, title, extra) {
    const pk = S.job.kind, po = S.job.org, pt = S.job.title;
    S.job = Object.assign({ kind, org, title, rank: 0, ry: 0, inc: 0, started: 1, from: S.age }, extra || {});
    if (kind !== 'consult' && kind !== 'retired' && kind !== 'none') S.post.push({ k: kind, org, t: title, from: S.age });
    bizMax(S);
    if (kind === 'retired') mile(S, 'ret', '仕事を引退', { f: pt, o: po, s: '長く続けた仕事に区切りをつけました。', seg: 'r' });
    else if (kind !== 'none' && kind !== 'consult') mile(S, 'move', kind === 'freelance' ? (title === '顧問' ? '独立して顧問に' : '独立してフリーランスに') : kind === 'founder' ? 'コンサルファームを創業' : kind === 'prof' ? '大学教員に転身' : kind === 'pol' ? '市議会議員に転身' : `${org}に転職`, { f: pk === 'none' || !po ? '' : `${po}（${pt}）`, t: title, o: org, c: BIZ.includes(kind) ? '事業会社' : '', seg: segOf(S) });

  }
  CL.setJob = setJob;

  /* ---------- コンサル以外の1年 ---------- */
  function otherYear(S) {
    const j = S.job, a = S.age;
    j.ry++;
    const f = themeFocus(S, { industry: 0.8, facil: 0.5, docs: 0.5, present: 0.4, logic: 0.3, analysis: 0.3, english: 0.15 });
    const base = { corp: 1.7, gov: 1.3, pe: 3.2, startup: 2.8, founder: 2.4, freelance: 2.0, prof: 1.8, pol: 1.5, self: 1.2 }[j.kind] || 1.2;
    growAb(S, base * (S.alloc === 'work' ? 1.15 : 1), f);
    S.fatigue = clamp(S.fatigue + (j.kind === 'pe' || j.kind === 'startup' ? 22 : 12) * (S.alloc === 'work' ? 1.2 : 1) - (S.alloc === 'rest' ? 22 : 12), 0, 100);
    const sk = avgAb(S);
    if (j.kind === 'corp' || j.kind === 'gov') {
      const ranks = j.kind === 'gov' ? D.GOV_RANKS : D.CORP_RANKS;
      const need = [27, 31, 36, 42, 50][j.rank];
      if (j.rank < 5 && a >= 26 + j.rank * 5 && j.ry >= 3 && chance(S, sig((sk - (need || 99) * 0.75) / 5) * 0.45 * (j.rank >= 3 ? 0.55 : 1) * (j.rank === 4 ? 0.3 : 1))) {
        j.rank++; j.ry = 0; j.title = ranks[j.rank]; L(S, `${j.title}に昇進しました。`, j.rank >= 3); ch(S, 'happy', 3);
        bizMax(S); mile(S, 'up', `${j.title}に昇格`, { f: ranks[j.rank - 1], t: j.title, o: j.org, c: j.kind === 'gov' ? '役所' : '事業会社' });
      }
      if (j.kind === 'corp' && !j.yt && j.rank >= 3 && j.rank <= 4 && a >= 55 && a <= 57 && chance(S, j.big ? 0.6 : 0.3)) {
        j.yt = 1; const old = j.title; j.title = `担当${old.replace('経営企画', '')}（役職定年）`;
        L(S, `役職定年で、${old}の役職を外れました。`, 1); ch(S, 'happy', -4);
        mile(S, 'down', '役職定年で役職を外れる', { f: old, t: j.title, o: j.org, c: '事業会社', s: '部下はいなくなり、年収も2割ほど下がりました。' });
      }
      if (!j.yt && j.kind === 'corp' && j.rank >= 2 && a < 55 && sk < 28 + j.rank * 4 && chance(S, 0.03)) {
        const old = j.title; j.rank--; j.ry = 0; j.title = ranks[j.rank]; L(S, `${j.title}に降格しました。`, 1); ch(S, 'happy', -6);
        mile(S, 'down', `${j.title}に降格`, { f: old, t: j.title, o: j.org, c: '事業会社', s: '組織の再編で、ポストがなくなりました。' });
      }
      const curve = Math.min(1, (a - 18) / 32);
      j.inc = Math.round((j.kind === 'gov' ? 320 + 380 * curve : j.big ? 380 + 520 * curve : 290 + 260 * curve) * (1 + j.rank * 0.09) * (S.alloc === 'work' ? 1.04 : 1) * (j.yt ? 0.8 : 1));
      if (chance(S, 0.35)) L(S, pick(S, D.FLAVOR.corp));
      // 中途でコンサルへ
      if (a >= 24 && a <= 42 && !S.dec) {
        const tm = S.edu.uni ? [2.2, 1.8, 1.3, 1, 0.7, 0.45][S.edu.uni.t] : 0.3;
        const p = 0.03 * tm * (S.aspire ? 2.5 : 1) * (S.cons.years ? 1.5 : 1) * clamp(1 + (sk - 40) / 25, 0.3, 2.5);
        if (chance(S, p)) S.dec = mkDyn(S, 'mid', {});
      }
      if (a >= 60 && !S.dec && !S.flags.retAsk) { S.flags.retAsk = 1; S.dec = mkDyn(S, 'retire', {}); }
      if (a >= 65 && S.flags.rehire && chance(S, 0.5)) { setJob(S, 'retired', '', '引退'); S.job.inc = pension(S); L(S, '仕事を退き、年金の暮らしに入りました。', 1); }
      return;
    }
    if (j.kind === 'pe') {
      const need = [40, 52, 62];
      if (j.rank < 3 && j.ry >= 3 && chance(S, sig((sk - need[j.rank]) / 5) * 0.6)) { j.rank++; j.ry = 0; j.title = D.PE_RANKS[j.rank]; L(S, `ファンドで${j.title}に昇進しました。`, 1); bizMax(S); mile(S, 'up', `${j.title}に昇格`, { f: D.PE_RANKS[j.rank - 1], t: j.title, o: j.org, c: '投資ファンド' }); }
      j.inc = [1500, 2300, 3500, 6000][j.rank];
      if (chance(S, 0.5)) L(S, pick(S, ['投資先の工場を視察し、経営陣と夜まで議論しました。', '投資の判断で、委員会の前夜は眠れませんでした。', '投資先の売却がまとまり、チームで小さく乾杯しました。']));
      if (j.ry > 4 && j.rank < 2 && chance(S, 0.18)) { setJob(S, 'corp', '投資先の会社', 'CFO', { rank: 4, big: 1 }); L(S, '投資先の会社に、CFOとして移りました。', 1); }
      if (a >= 63 && chance(S, 0.3)) retireNow(S);
      return;
    }
    if (j.kind === 'startup') {
      j.inc = 900;
      if (chance(S, Math.max(0.004, 0.015 + (sk - 50) * 0.001))) { const gain = Math.round(3000 + rng(S) * 40000); S.money.sav += gain; S.flags.ipo = 1; L(S, `会社が株式を上場しました。持ち株の価値は約${man(gain)}万円になりました。`, 1); cut(S, '会社が上場しました。', '鐘を鳴らした手が、少し震えていました。'); setJob(S, 'corp', j.org, '取締役', { rank: 5, big: 1 }); return; }
      if (chance(S, 0.11)) { L(S, `${j.org}は資金が尽き、解散しました。`, 1); ch(S, 'happy', -8); mile(S, 'out', `${j.org}が解散`, { f: j.title, o: j.org, s: '資金が尽き、会社がなくなりました。', seg: 'n' }); S.job = { kind: 'none', org: '', title: '', rank: 0, ry: 0, inc: 0, started: 1 }; return; }
      if (chance(S, 0.5)) L(S, pick(S, ['資金調達のピッチで、30社に断られました。', '最初の大口顧客が決まり、オフィスで歓声が上がりました。', '採用面接を一日に8件こなしました。']));
      return;
    }
    if (j.kind === 'founder') {
      j.size = j.size || 1;
      const g = (sk - 52) / 18 + norm(S) * 0.5;
      j.size = Math.max(1, Math.round(j.size * (1 + clamp(g, -0.4, 0.6))));
      j.inc = Math.round(600 + j.size * 90 + g * 200);
      if (j.size >= 30 && !S.flags.fgrow) { S.flags.fgrow = 1; L(S, `自分で立ち上げたファームが、${j.size}人の規模になりました。`, 1); }
      if (g < -0.6 && chance(S, 0.25)) { L(S, '大口の顧客を失い、ファームを畳みました。', 1); ch(S, 'happy', -10); mile(S, 'move', '自分のファームを畳み、フリーランスへ', { f: '代表', t: '独立コンサルタント', o: 'フリーランス', s: '大口の顧客を失いました。', seg: 'o' }); S.job = { kind: 'freelance', org: 'フリーランス', title: '独立コンサルタント', rank: 0, ry: 0, inc: 0, started: 1 }; return; }
      if (a >= 68 && chance(S, 0.3)) retireNow(S);
      return;
    }
    if (j.kind === 'freelance') {
      j.inc = Math.round(clamp(400 + (sk - 35) * 30 + norm(S) * 250, 150, 3000));
      if (chance(S, 0.3)) L(S, pick(S, ['案件が途切れ、3か月ほど収入がありませんでした。', '昔の上司から、案件の紹介が届きました。', '地方の企業の顧問を、月に2回引き受けました。']));
      if (a >= 70 && chance(S, 0.35)) retireNow(S);
      return;
    }
    if (j.kind === 'prof') { j.inc = 950; if (chance(S, 0.3)) L(S, pick(S, ['ゼミの学生が、コンサルティングファームに内定しました。', '経営戦略の講義の資料を、毎年少しずつ作り直しました。'])); if (a >= 70) retireNow(S); return; }
    if (j.kind === 'pol') {
      j.inc = 1100;
      if ((a - j.from) % 4 === 0) { if (chance(S, 0.55 + (S.st.rel - 50) * 0.01)) L(S, '選挙で再選されました。', 1); else { L(S, '選挙で議席を失いました。', 1); setJob(S, 'freelance', 'フリーランス', '独立コンサルタント'); } }
      return;
    }
    j.inc = Math.round(300 + rng(S) * 400);
    if (a >= 70 && chance(S, 0.3)) retireNow(S);
  }
  function retireNow(S) { setJob(S, 'retired', '', '引退'); S.job.inc = pension(S); L(S, '仕事を退きました。', 1); }
  CL.retireNow = retireNow;

  /* ---------- 家族 ---------- */
  function family(S) {
    const a = S.age, F = S.fam;
    ['father', 'mother'].forEach(k => {
      const p = F[k];
      if (!p.alive) return;
      const h = hazard(k === 'father' ? 'm' : 'f', p.age, 55);
      if (chance(S, h)) { p.alive = 0; L(S, `${k === 'father' ? '父' : '母'}が${p.age}歳で亡くなりました。`, 1); ch(S, 'happy', -10); }
    });
    if (!F.spouse && a >= 23 && a <= 48) {
      const p = 0.04 + (S.st.rel - 50) * 0.0015 + (S.st.happy - 55) * 0.001 - (S.fatigue > 70 ? 0.025 : 0) - (a > 38 ? 0.025 : 0);
      if (chance(S, Math.max(0.01, p))) {
        const nm = S.sex === 'm' ? pick(S, D.MEI_F) : pick(S, D.MEI_M);
        F.spouse = { n: nm, job: pick(S, D.SPOUSE_JOBS) };
        L(S, `${nm}さんと結婚しました。`, 1); ch(S, 'happy', 10);
        cut(S, `${nm}さんと結婚しました。`, '式の前の晩、スピーチの原稿を何度も直しました。');
        if (S.money.home === '実家') S.money.home = '賃貸';
      }
    }
    if (F.spouse && a <= 46 && F.kids.length < 3) {
      const p = F.kids.length === 0 ? 0.2 : F.kids.length === 1 ? 0.16 : 0.05;
      if (chance(S, p)) {
        const sx = chance(S, 0.512) ? 'm' : 'f';
        const nm = pick(S, sx === 'm' ? D.MEI_M : D.MEI_F);
        F.kids.push({ n: nm, sx, age: 0, path: '' });
        L(S, `${sx === 'm' ? '男の子' : '女の子'}が生まれました。名前は${nm}。`, 1); ch(S, 'happy', 8);
      }
    }
    if (F.spouse && S.fatigue > 80 && chance(S, 0.015)) { L(S, `${F.spouse.n}さんと離婚しました。`, 1); F.spouse = null; F.divorced = 1; ch(S, 'happy', -12); }
    F.kids.forEach(k => {
      if (k.age === 22 && !k.path) {
        const pc = 0.03 + (S.cons.years ? 0.07 : 0) + (S.flags.kidOk ? 0.08 : 0);
        k.path = chance(S, pc) ? 'コンサルティングファームに入社' : chance(S, 0.55) ? '大学を出て会社員に' : chance(S, 0.5) ? '公務員に' : '自分の道へ';
        L(S, `${k.n}が${k.path === '自分の道へ' ? '自分で選んだ道に進みました' : k.path + 'なりました'}。`.replace('入社なりました', '入社しました'));
      }
      if (k.age === 31 && chance(S, 0.6)) { F.gk += 1 + (chance(S, 0.4) ? 1 : 0); L(S, `${k.n}に子どもが生まれ、孫ができました。`, 1); ch(S, 'happy', 6); }
    });
  }

  /* ---------- お金 ---------- */
  function money(S) {
    const inc = S.job.kind === 'none' ? 0 : (S.job.inc || 0);
    const kids = S.fam.kids.filter(k => k.age < 23).length;
    const adult = S.age >= 18 && S.job.started;
    if (adult) {
      const live = 150 + inc * 0.5 + kids * 70 + (S.fam.spouse ? 60 : 0);
      S.money.sav = Math.round(S.money.sav + inc - live);
      S.money.life += inc;
      if (inc > S.money.maxInc) S.money.maxInc = inc;
    }
    S.money.inc = adult ? inc : 0;
  }

  /* ---------- 死亡 ---------- */
  function hazard(sex, age, health) {
    const lnA = sex === 'm' ? -11.14 : -11.84;
    const h = Math.exp(lnA + 0.1 * age) * Math.exp((55 - health) / 45) + 0.00025;
    return 1 - Math.exp(-h);
  }
  CL.hazard = hazard;
  function deathCheck(S) {
    const a = S.age;
    if (!S.cons.entry) return; // コンサルに入るまでは人生は終わらない（ゲームの前提）
    let q = hazard(S.sex, a, S.st.health) * (S.flags.checkup === 2 ? 1.25 : 1) * (S.fatigue > 85 && a < 60 ? 1.4 : 1);
    if (a >= 110) q = 1;
    if (!chance(S, q)) return;
    const W = a < 40 ? [['事故', 40], ['がん', 30], ['心臓の病気', 15], ['脳の病気', 10], ['その他の病気', 5]]
      : a < 75 ? [['がん', 45], ['心臓の病気', 20], ['脳の病気', 12], ['肺炎', 5], ['事故', 5], ['その他の病気', 13]]
        : [['がん', 25], ['心臓の病気', 20], ['老衰', 20], ['肺炎', 12], ['脳の病気', 10], ['その他の病気', 13]];
    const cause = wpick(S, W, x => x[1])[0];
    S.dead = 1; S.death = { a, cause, loc: S.loc };
    if (S.dec) { S.dec = null; }
    L(S, `${a}歳のとき、${cause}で亡くなりました。`, 1);
    finalize(S);
  }

  /* ---------- 決断 ---------- */
  CL.DEC = {};
  function mkDec(S, id, data) {
    const E = CL.DEC[id];
    const opts = E.opts(S, data || {});
    return { id, cat: E.cat || '小さな選択', title: typeof E.title === 'function' ? E.title(S, data || {}) : E.title, body: E.body(S, data || {}), opts: opts.map(o => ({ t: o.t, s: o.s || '', a: o.a == null ? 1 : o.a })), data: data || {}, age: S.age };
  }
  function mkDyn(S, id, data) { return mkDec(S, id, data); }
  CL.mkDec = mkDec;
  function autoIndex(S, d) { const idx = d.opts.map((o, i) => i); return wpick(S, idx, i => d.opts[i].a); }
  CL.autoIndex = autoIndex;
  CL.resolve = function (S, i, lazy) {
    const d = S.dec;
    if (!d) return;
    S.dec = null; S.decMin = 0;
    const E = CL.DEC[d.id];
    S.seen[d.id] = S.age;
    const txt = E.go(S, i, d.data);
    S.choices.push({ a: d.age, t: d.title, c: d.opts[i].t });
    const pre = lazy ? '決めきれないまま、流れに任せました。' : '';
    if (txt) L(S, pre + txt, d.cat === '大きな選択');
    if (E.later && E.later(S, i, d.data, true)) S.pend.push({ a: S.age + (E.laterY || 2), id: d.id, i, data: d.data });
  };
  function pending(S) {
    const due = S.pend.filter(p => p.a === S.age);
    S.pend = S.pend.filter(p => p.a !== S.age);
    due.forEach(p => { const t = CL.DEC[p.id].later(S, p.i, p.data, false); if (t) L(S, t); });
  }
  function maybeEvent(S) {
    const ids = Object.keys(CL.DEC).filter(id => CL.DEC[id].when);
    const ok = ids.filter(id => { const E = CL.DEC[id]; if (E.once !== false && S.seen[id] != null) return false; if (E.once === false && S.seen[id] != null && S.age - S.seen[id] < (E.cool || 5)) return false; try { return E.when(S); } catch (e) { return false; } });
    if (!ok.length) return;
    const must = ok.filter(id => CL.DEC[id].must);
    let id = must.length ? must[0] : null;
    if (!id && chance(S, 0.42)) id = wpick(S, ok.filter(x => !CL.DEC[x].must), x => CL.DEC[x].w || 1);
    if (id) S.dec = mkDec(S, id, {});
  }

  /* ---------- 終わり ---------- */
  function finalize(S) {
    const c = S.cons, mr = c.maxRank;
    let ep, af;
    if (S.flags.top) { ep = 'ファームの頂点に立った人'; af = '最後まで、クライアントの隣に席があった。'; }
    else if (mr === 5 && c.firms.some(f => f.cat === 'gai')) { ep = '外資戦略のパートナーになった人'; af = '深夜の会議室の明かりを、ときどき懐かしく思い出した。'; }
    else if (mr === 5) { ep = 'パートナーまで上り詰めた人'; af = '肩書きより、育てた後輩の数を誇りにしていた。'; }
    else if (S.flags.ipo) { ep = 'スタートアップを上場させた人'; af = '鐘の音は、あの日のまま耳に残っていた。'; }
    else if (S.flags.fgrow) { ep = '自分のファームを興した人'; af = '看板の文字は、最初に自分で書いたものだった。'; }
    else if (S.post.some(p => p.k === 'pe')) { ep = 'コンサルから投資の世界に移った人'; af = '数字の向こうにいる人の顔を、忘れなかった。'; }
    else if (mr >= 3) { ep = 'マネージャーとして案件を率いた人'; af = 'ホワイトボードの前に立つと、今でも背筋が伸びた。'; }
    else if (c.startAge >= 36) { ep = '回り道の末にコンサルになった人'; af = '遠回りした年月が、提案書に深みを与えた。'; }
    else if (c.entry === '新卒' && c.firms.length === 1 && (!c.endAge || c.endAge >= 58)) { ep = 'コンサル一筋で生きた人'; af = '同じビルの同じ窓から、季節が何十回も変わるのを見た。'; }
    else if (S.flags.localHelp) { ep = '町の会社の相談役になった人'; af = '商店街の誰もが、困ったときに名前を挙げた。'; }
    else if (c.years < 3) { ep = 'コンサルを駆け抜けた人'; af = '短い在籍でも、考え方は一生残った。'; }
    else { ep = 'コンサルで鍛えられた人'; af = '「結論から話す」癖は、家族に笑われ続けた。'; }
    S.ep = ep; S.af = af;
  }
  function jobLabel(S) {
    const j = S.job;
    if (j.kind === 'retired' || j.kind === 'none') { const l = S.lastJob; return l ? labelOf(l.k, l.org, l.t) : ''; }
    if (j.kind === 'consult') return 'コンサルタント';
    return labelOf(j.kind, j.org, j.title);
  }
  function labelOf(k, org, t) {
    return { corp: '会社員', gov: '公務員', pe: '投資ファンドの' + (t || '社員'), startup: 'スタートアップの' + (t || '社員'), founder: 'コンサルファームの経営者', freelance: t === '顧問' ? '顧問' : '独立コンサルタント', prof: '大学教員', pol: '政治家', self: '自営業', consult: 'コンサルタント' }[k] || '';
  }
  CL.jobLabel = jobLabel;

  /* ---------- まとめて進める ---------- */
  CL.runToEnd = function (S) { S.auto = 1; let n = 0; while (!S.dead && n++ < 130) CL.step(S); return S; };

  /* ---------- 同じ条件の試行 ---------- */
  CL.cohort = function (S0, n, onProg, onDone) {
    const res = { n: 0, dist: new Array(8).fill(0), inCons: new Array(111).fill(0), alive: new Array(111).fill(0), ever: 0, years: 0, ages: [] };
    let i = 0, stop = false;
    function chunk() {
      if (stop) return;
      const end = Math.min(n, i + 40);
      for (; i < end; i++) {
        const s = CL.newLife({ seed: (S0.seedBase ^ Math.imul(i + 1, 2654435761)) >>> 0, cohortOf: S0, mode: S0.mode, quiet: 1, auto: 1 });
        CL.runToEnd(s);
        res.n++; res.dist[s.maxStage]++;
        if (s.cons.years) { res.ever++; res.years += s.cons.years; }
        if (s.cons.startAge != null) res.ages.push(s.cons.startAge);
        for (let a = 0; a <= s.age && a < 111; a++) { res.alive[a]++; if (s.map[a] >= 2) res.inCons[a]++; }
      }
      onProg && onProg(i / n, res);
      if (i < n) setTimeout(chunk, 0); else onDone && onDone(res);
    }
    setTimeout(chunk, 0);
    return { stop: () => { stop = true; } };
  };
  CL.funnel = function (n, seed, done) {
    const f = { n, uni: 0, asp: 0, ng: 0, workers: 0, mid: 0, ent: 0, c1: 0, mgr: 0, ptr: 0, top: 0, samples: [], ages: [0, 0, 0, 0, 0], cats: {} };
    let i = 0;
    function chunk() {
    const end = Math.min(n, i + 120);
    for (; i < end; i++) {
      const s = CL.newLife({ seed: (seed ^ Math.imul(i + 7, 2246822519)) >>> 0, quiet: 1, auto: 1 });
      CL.runToEnd(s);
      if (s.edu.uni) { f.uni++; if (s.flags.aspU) f.asp++; }
      if (s.cons.entry === '新卒') f.ng++;
      if (s.cons.entry !== '新卒' && s.edu.uni) f.workers++;
      if (s.cons.entry === '中途') f.mid++;
      if (s.cons.entry) { f.ent++; const sa = s.cons.startAge; f.ages[sa < 25 ? 0 : sa < 30 ? 1 : sa < 35 ? 2 : sa < 40 ? 3 : 4]++; const fc = s.cons.firms[0].cat; f.cats[fc] = (f.cats[fc] || 0) + 1; }
      if (s.cons.maxRank >= 1) f.c1++;
      if (s.cons.maxRank >= 3) f.mgr++;
      if (s.cons.maxRank >= 5) f.ptr++;
      if (s.flags.top) f.top++;
      if (f.samples.length < 60) f.samples.push({ pref: s.pref, first: s.cons.firms[0] ? `${D.CATS[s.cons.firms[0].cat].sh}・${s.cons.startAge}歳` : '—', top: D.STAGE_SHORT[s.maxStage] });
    }
    if (i < n) setTimeout(chunk, 0); else done(f);
    }
    setTimeout(chunk, 0);
  };

  CL.reachText = S => D.STAGES[S.maxStage];
  CL.labelOf = labelOf;
})();
