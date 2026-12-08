/* コンサル人生スロット — 決断の場面。opts の a は「おまかせ」のときの重み。 */
(function () {
  const CL = window.CL, D = CL.D;
  const { ch, chance, pick, clamp, sig, avgAb, man } = CL;
  const E = CL.DEC;
  const C = S => D.CATS[S.job.cat];
  const cons = S => S.job.kind === 'consult';
  const uniOn = S => S.edu.uni && !S.job.started;

  /* ===== 子ども・学生 ===== */
  E.narai = {
    when: S => S.age >= 7 && S.age <= 9, w: 3, title: '習い事を決める日',
    body: S => '週に一度、何か習い事をさせようと家族が話しています。近所の英会話教室とサッカーのクラブが、どちらも体験会を開いています。',
    opts: () => [{ t: '英会話教室に通う', s: '英語に慣れるが、外で遊ぶ時間は減る', a: 2 }, { t: 'サッカーのクラブに入る', s: '体と友だちは増えるが、勉強の時間は減る', a: 2 }, { t: '今は何も習わない', s: '自由な時間は残るが、きっかけも逃す', a: 1 }],
    go: (S, i) => [() => { ch(S, 'english', 6); ch(S, 'happy', -1); return '英会話教室に通い始めました。最初の日、自己紹介で名前だけ言えました。'; }, () => { ch(S, 'health', 6); ch(S, 'rel', 5); return 'サッカーのクラブに入りました。ポジションより先に、友だちが決まりました。'; }, () => { ch(S, 'happy', 3); return '習い事はせず、放課後は公園で過ごしました。'; }][i]()
  };
  E.juken = {
    when: S => S.age === 11 && S.cls >= 3, w: 4, title: '中学受験',
    body: S => '塾の先生から、私立中学の受験を勧められました。合格すれば進学の道は広がりますが、残りの小学生の時間は塾で埋まります。',
    opts: S => [{ t: '受験に挑む', s: '学力は伸びるが、費用は約200万円', a: S.cls >= 4 ? 3 : 1 }, { t: '地元の公立中学に進む', s: 'お金はかからないが、競争は少ない', a: 2 }, { t: '親とよく話し合う', s: '答えは家族で出す', a: 1 }],
    go: (S, i) => {
      if (i === 0) { S.money.sav -= 200; ch(S, 'know', 8); ch(S, 'happy', -4); const n = CL.jhsExam(S); return n ? `受験を乗り越え、${n}に合格しました。` : '受けた学校はすべて不合格でした。地元の公立中学に進みます。'; }
      if (i === 1) { ch(S, 'happy', 3); ch(S, 'rel', 2); return '受験はせず、地元の中学に進むことにしました。'; }
      if (chance(S, 0.4)) { ch(S, 'know', 5); const n = CL.jhsExam(S); return n ? `家族と話し合って受験を決め、${n}に合格しました。` : '家族と話し合って受験しましたが、合格には届きませんでした。'; }
      ch(S, 'rel', 3); return '家族と話し合い、地元の中学に進むことにしました。';
    }
  };
  E.bucho = {
    when: S => S.age >= 14 && S.age <= 16, w: 3, title: '部長を頼まれる',
    body: S => '部活の顧問から、次の部長を頼まれました。まとめ役は大変ですが、引退した先輩たちは「やってよかった」と言っています。',
    opts: () => [{ t: '部長を引き受ける', s: 'まとめる力はつくが、自分の時間は減る', a: 2 }, { t: '副部長として支える', s: '負担は軽いが、目立つ場面は少ない', a: 2 }, { t: '断って勉強に集中する', s: '成績は守れるが、仲間とは少し距離ができる', a: 1 }],
    go: (S, i) => [() => { ch(S, 'facil', 5); ch(S, 'present', 3); ch(S, 'rel', 3); ch(S, 'health', -2); return '部長を引き受けました。練習メニューを表にまとめ、部員の前で毎朝説明しました。'; }, () => { ch(S, 'facil', 2); ch(S, 'rel', 3); return '副部長になり、部長の相談役になりました。'; }, () => { ch(S, 'know', 5); ch(S, 'rel', -3); return '部長は断り、塾の時間を増やしました。'; }][i]()
  };
  E.path = {
    when: S => S.age === 17, must: 1, cat: '大きな選択', title: '高校を出たあと',
    body: S => `${S.edu.hs ? S.edu.hs.n : '高校'}の3年生。進路面談の紙を前に、担任の先生が答えを待っています。`,
    opts: S => { const dev = S.edu.hs ? S.edu.hs.dev : 50; const pu = clamp(sig((dev - 42) / 5) * (0.62 + S.cls * 0.08), 0.05, 0.97); return [{ t: '大学を受験する', s: '道は広がるが、学費と4年の時間がかかる', a: pu * 10 }, { t: '専門学校に進む', s: '早く手に職がつくが、選べる仕事は限られる', a: (1 - pu) * 4.5 }, { t: '就職する', s: 'すぐに稼げるが、学歴で閉じる扉もある', a: (1 - pu) * 5.5 }]; },
    go: (S, i) => { S.edu.path = ['uni', 'senmon', 'work'][i]; return ['大学を受験すると決めました。', '専門学校に進むと決めました。', '高校を出たら働くと決めました。'][i]; }
  };
  E.circle = {
    when: S => uniOn(S) && S.age >= 19 && S.age <= 20, w: 3, title: 'サークルの幹事長',
    body: S => '所属するサークルで、次の幹事長に推されました。100人をまとめる役目で、合宿や会計も任されます。',
    opts: () => [{ t: '幹事長を引き受ける', s: '人を動かす経験になるが、学業は後回しになる', a: 2 }, { t: '会計だけ手伝う', s: '数字に強くなるが、表には立たない', a: 2 }, { t: '断ってアルバイトに打ち込む', s: 'お金はたまるが、仲間との時間は減る', a: 1 }],
    go: (S, i) => [() => { ch(S, 'facil', 6); ch(S, 'present', 4); ch(S, 'rel', 4); ch(S, 'know', -3); return '幹事長を引き受けました。合宿の夜、全員の前で挨拶をしました。'; }, () => { ch(S, 'analysis', 5); ch(S, 'docs', 3); return '会計を担当し、1円単位で帳簿を合わせました。'; }, () => { S.money.sav += 60; ch(S, 'rel', -2); return 'アルバイトのシフトを増やし、貯金が少しできました。'; }][i]()
  };
  E.intern = {
    when: S => uniOn(S) && S.age >= 20 && S.age <= 21, w: 5, cat: '大きな選択', title: '夏のインターン',
    body: S => '就職活動の前の年の夏。周りの友人たちは、インターンの選考を受け始めています。戦略コンサルの選考には、ケース面接があるそうです。',
    opts: S => [{ t: 'コンサルのインターン選考に挑む', s: '鍛えられるが、落ちれば夏が空く', a: 1 + (S.edu.uni.t <= 1 ? 2 : 0) + (S.aspire ? 3 : 0) }, { t: '事業会社のインターンに行く', s: '働く現場は見えるが、コンサルは遠いまま', a: 3 }, { t: '行かずに旅に出る', s: '視野は広がるが、就活では出遅れる', a: 1 }],
    go: (S, i) => {
      if (i === 0) { S.aspire = 1; S.flags.aspU = 1; if (S.maxStage < 1) S.maxStage = 1; const p = sig((CL.newGradScore(S) - 34) / 5); if (chance(S, p)) { S.flags.intern = 1; ch(S, 'logic', 4); ch(S, 'conf', 8); return 'コンサルのインターン選考に通り、5日間、チームで企業の課題に取り組みました。最終日、社員に「筋がいい」と言われました。'; } ch(S, 'conf', -5); return 'ケース面接で言葉に詰まり、選考に落ちました。帰りの電車で、問題をもう一度解き直しました。'; }
      if (i === 1) { ch(S, 'industry', 4); return '食品メーカーのインターンで、工場と営業の現場を見て回りました。'; }
      ch(S, 'happy', 6); ch(S, 'english', 2); return 'インターンには行かず、ひとりで海外を旅しました。';
    }
  };
  E.ryugaku = {
    when: S => uniOn(S) && S.age === 20 && (S.cls >= 3 || S.tal.brain >= 7), w: 3, cat: '大きな選択', title: '交換留学の募集',
    body: S => '大学の掲示板に、1年間の交換留学の募集が出ました。費用はかかり、卒業は1年遅れるかもしれません。',
    opts: S => [{ t: '1年間留学する', s: '英語は大きく伸びるが、費用は約300万円', a: S.cls >= 4 ? 3 : 1 }, { t: '夏の短期留学にする', s: '負担は小さいが、伸びも小さい', a: 2 }, { t: '留学はしない', s: '日本での活動に集中できる', a: 2 }],
    go: (S, i) => [() => { S.money.sav -= 300; ch(S, 'english', 18); ch(S, 'present', 4); ch(S, 'happy', 4); return '1年間、海外の大学で学びました。最初の3か月は、授業の半分も分かりませんでした。'; }, () => { S.money.sav -= 60; ch(S, 'english', 6); return '夏休みの1か月、語学学校に通いました。'; }, () => { ch(S, 'know', 2); return '留学はせず、ゼミの研究に打ち込みました。'; }][i]()
  };
  E.caseprep = {
    when: S => uniOn(S) && S.aspire && S.age >= 21 && !S.edu.grad, w: 6, cat: '大きな選択', title: 'ケース面接の対策',
    body: S => 'コンサルの本選考まで、あと半年。「日本にある電柱の数は？」という問いに、まだうまく答えられません。',
    opts: () => [{ t: '対策の勉強会に入る', s: '仲間と鍛え合えるが、週末はすべて消える', a: 3 }, { t: '本を買って独学する', s: '自分のペースで進めるが、癖に気づきにくい', a: 2 }, { t: '対策はせず、自分の言葉で臨む', s: '素の自分で勝負するが、準備不足は見抜かれる', a: 1 }],
    go: (S, i) => { S.flags.caseprep = [5, 2.5, 0][i]; ch(S, 'logic', [5, 3, 0][i]); return ['勉強会に入り、毎週末、模擬面接を繰り返しました。', '対策本を3冊買い、通学の電車で問題を解き続けました。', '対策はせず、新聞を毎朝読むことだけ続けました。'][i]; }
  };
  E.gradsch = {
    when: S => uniOn(S) && S.age === 21 && S.edu.uni.t <= 3, w: 2, title: '大学院に進むか',
    body: S => 'ゼミの教授から、大学院への進学を勧められました。研究は面白くなってきましたが、同級生は就職活動を始めています。',
    opts: () => [{ t: '大学院に進む', s: '考える力は深まるが、社会に出るのは2年遅れる', a: 1 }, { t: '学部で卒業して就職する', s: '早く働けるが、研究は区切りをつける', a: 4 }, { t: '教授に相談して決める', s: '答えを先に延ばす', a: 1 }],
    go: (S, i) => { if (i === 0 || (i === 2 && chance(S, 0.4))) { S.edu.grad = true; ch(S, 'analysis', 5); ch(S, 'logic', 3); return '大学院に進むことを決めました。'; } return '学部で卒業し、就職すると決めました。'; }
  };

  /* ===== 会社員 ===== */
  E.newbiz = {
    when: S => (S.job.kind === 'corp') && S.age >= 26 && S.age <= 42, w: 2, title: '社内の新規事業公募',
    body: S => `${S.job.org}で、新規事業の社内公募が始まりました。通れば専任のチームを持てますが、今の部署の仕事も抱えたままです。`,
    opts: () => [{ t: '企画書を書いて応募する', s: '考える力が試されるが、夜と週末が消える', a: 2 }, { t: '同僚の応募を手伝う', s: '学びはあるが、手柄は人のもの', a: 2 }, { t: '今の仕事に集中する', s: '評価は守れるが、変化はない', a: 2 }],
    go: (S, i) => {
      if (i === 0) { ch(S, 'logic', 4); ch(S, 'industry', 3); S.flags.unlock = 1; if (chance(S, sig((CL.avgAb(S) - 38) / 6))) { S.aspire = 1; ch(S, 'conf', 8); return '企画書が最終審査に残り、役員の前で発表しました。審査員だった外部のコンサルタントに名刺をもらいました。'; } return '企画書は一次審査で落ちました。講評の「論点がずれている」という一言が、しばらく頭から離れませんでした。'; }
      if (i === 1) { ch(S, 'facil', 3); ch(S, 'rel', 3); return '同僚の企画書づくりを手伝い、資料の構成を一緒に考えました。'; }
      ch(S, 'boss', 5); return '公募には出さず、目の前の仕事に集中しました。';
    }
  };

  /* ===== コンサル ===== */
  E.latenight = {
    when: S => cons(S) && S.job.rank <= 2, w: 3, once: false, cool: 4, title: '深夜の修正依頼',
    body: S => '夜11時、マネージャーからメッセージが届きました。「明日朝のクライアント会議までに、資料を全面的に直したい」。',
    opts: () => [{ t: '朝までに一人で仕上げる', s: '評価は上がるが、体は削れる', a: 2 }, { t: 'チームで分担を提案する', s: '負担は分けられるが、段取りの手間が増える', a: 2 }, { t: '論点を絞って直す範囲を相談する', s: '筋は通るが、言い出すのに勇気がいる', a: 1 }],
    go: (S, i) => [() => { ch(S, 'docs', 3); ch(S, 'boss', 6); ch(S, 'health', -4); S.fatigue = clamp(S.fatigue + 10, 0, 100); return '朝6時に資料を送り、そのまま会議に出ました。マネージャーは何も言わず、コーヒーをおごってくれました。'; }, () => { ch(S, 'facil', 3); ch(S, 'rel', 3); return '同期と分担を決め、2時には全員が帰れました。'; }, () => { ch(S, 'logic', 3); if (chance(S, 0.6)) { ch(S, 'boss', 4); return '直す範囲を3枚に絞る案を出すと、マネージャーは「確かに」とだけ返してきました。'; } ch(S, 'boss', -4); return '範囲を絞る提案は通らず、結局朝まで作業しました。'; }][i]()
  };
  E.enjo = {
    when: S => cons(S) && S.job.rank >= 1, w: 3, once: false, cool: 6, cat: '大きな選択', title: '炎上した案件',
    body: S => `担当している${pick(S, D.INDS)}の案件で、クライアントの役員が「話が違う」と怒っています。チームの半分は体調を崩し、パートナーからは「立て直すか、別の案件に移るか決めてほしい」と言われました。`,
    opts: () => [{ t: '残って立て直す', s: '乗り切れば評価は大きいが、心身を削る', a: 2 }, { t: '別の案件への異動を申し出る', s: '体は守れるが、逃げたと思われる', a: 1 }, { t: 'パートナーに体制の見直しを求める', s: '筋は通るが、上の判断しだい', a: 2 }],
    go: (S, i) => {
      if (i === 0) { S.fatigue = clamp(S.fatigue + 15, 0, 100); ch(S, 'health', -6); if (chance(S, sig((CL.avgAb(S) - (35 + S.job.rank * 8)) / 6))) { ch(S, 'boss', 12); ch(S, 'conf', 10); ch(S, 'facil', 5); return '3か月かけて案件を立て直しました。最終報告のあと、クライアントの役員が握手を求めてきました。'; } ch(S, 'boss', -6); ch(S, 'happy', -6); return '手を尽くしましたが、案件は途中で打ち切りになりました。'; }
      if (i === 1) { ch(S, 'health', 4); ch(S, 'boss', -8); return '別の案件に移りました。廊下で元のチームの同僚とすれ違うと、少し気まずい空気が流れました。'; }
      if (chance(S, 0.55)) { ch(S, 'facil', 4); ch(S, 'boss', 4); return '人員の追加が認められ、案件は持ち直しました。'; }
      ch(S, 'boss', -3); return '体制の見直しは「予算がない」と退けられ、そのまま走り続けました。';
    }
  };
  E.senpai = {
    when: S => cons(S) && S.cons.years >= 2 && S.age < 50, w: 2, cat: '大きな選択', title: '尊敬する先輩の退職',
    body: S => '新人の頃から面倒を見てくれた先輩が、スタートアップを立ち上げるために退職します。送別会の帰り道、「一緒に来ないか」と誘われました。',
    opts: () => [{ t: '先輩についていく', s: '挑戦はできるが、収入も肩書きも不安定になる', a: 1 }, { t: 'ファームに残る', s: '積み上げは守れるが、誘いは二度と来ない', a: 3 }, { t: '副業として手伝う', s: '両方を見られるが、どちらも中途半端になる', a: 1 }],
    go: (S, i) => {
      if (i === 0) { CL.leaveConsult(S, `${S.job.org}を退職しました。`); CL.setJob(S, 'startup', '先輩が立ち上げたスタートアップ', pick(S, ['COO', 'CFO', '事業開発責任者'])); return '先輩の会社に、創業メンバーとして加わりました。最初のオフィスは、雑居ビルの一室でした。'; }
      if (i === 1) { ch(S, 'boss', 3); return 'ファームに残ると伝えると、先輩は「そう言うと思った」と笑いました。'; }
      ch(S, 'rel', 4); S.fatigue = clamp(S.fatigue + 8, 0, 100); return '週末だけ、先輩の会社の事業計画づくりを手伝いました。';
    }
  };
  E.mba = {
    when: S => cons(S) && S.job.rank >= 1 && S.job.rank <= 3 && S.age >= 26 && S.age <= 33, w: 2, cat: '大きな選択', title: '海外MBAへの挑戦',
    body: S => '社内でMBA留学の派遣の募集が出ました。合格すれば2年間、海外で学べますが、帰国後は数年間ファームに勤める約束があります。',
    opts: S => [{ t: '社費で留学する', s: '学費は出るが、戻ってからの縛りがある', a: S.ab.english > 40 ? 3 : 1 }, { t: '私費で留学する', s: '自由だが、費用は約2,000万円', a: S.money.sav > 1500 ? 1 : 0.2 }, { t: '今は行かない', s: '昇進の流れは途切れない', a: 3 }],
    go: (S, i) => {
      if (i === 2) return '留学は見送り、目の前の案件を続けました。';
      if (i === 0 && !chance(S, sig((S.ab.english - 35) / 6))) { ch(S, 'conf', -4); return '社内選考で、英語の点数が届きませんでした。'; }
      if (i === 1) S.money.sav -= 2000;
      ch(S, 'english', 14); ch(S, 'logic', 5); ch(S, 'industry', 5); ch(S, 'rel', 5); S.flags.unlock = 1; S.flags.mba = 1;
      return '海外のビジネススクールで2年間学び、MBAを取りました。卒業式には家族が来てくれました。';
    }
  };
  E.spec = {
    when: S => cons(S) && S.job.rank >= 1 && !S.flags.spec, w: 3, title: '専門の業界を決める',
    body: S => '上司から「そろそろ得意な業界を持ったほうがいい」と言われました。次の案件の希望を出す締め切りが迫っています。',
    opts: () => [{ t: '金融を専門にする', s: '案件は多いが、規制の勉強が欠かせない', a: 2 }, { t: '製造業を専門にする', s: '現場は面白いが、地方への出張が多い', a: 2 }, { t: '官公庁を専門にする', s: '社会の役に立つが、単価は低め', a: 1 }],
    go: (S, i) => { S.flags.spec = ['金融', '製造業', '官公庁'][i]; ch(S, 'industry', 4); return `${S.flags.spec}を専門にすると決め、関連する案件を中心に担当するようになりました。`; }
  };
  E.client = {
    when: S => cons(S) && S.job.rank >= 2 && S.age <= 52, w: 2, cat: '大きな選択', title: 'クライアントからの誘い',
    body: S => '長く担当してきたクライアントの社長から、食事の席で「うちの経営企画を任せたい」と言われました。',
    opts: () => [{ t: 'クライアントの会社に移る', s: '当事者として動けるが、外からの視点は失う', a: 1 }, { t: 'ファームに残ってこれからも支える', s: '関係は続くが、決める側にはなれない', a: 3 }, { t: '丁寧に断る', s: '筋は通るが、先方は少し寂しそうだった', a: 1 }],
    go: (S, i) => {
      if (i === 0) { CL.leaveConsult(S, `${S.job.org}を退職しました。`); CL.setJob(S, 'corp', 'クライアントだった会社', S.job.rank >= 3 ? '経営企画部長' : '経営企画部', { rank: S.job.rank >= 3 ? 4 : 3, big: 1 }); return 'クライアントだった会社に、経営企画の責任者として移りました。'; }
      if (i === 1) { ch(S, 'rel', 4); ch(S, 'boss', 3); return 'ファームに残り、その会社の担当を続けました。'; }
      ch(S, 'rel', -1); return '誘いを丁寧に断りました。';
    }
  };
  E.fraud = {
    when: S => cons(S) && S.cons.years >= 2, w: 1.5, title: '稼働時間の水増し',
    body: S => '同じチームの同僚が、クライアントへの請求の稼働時間を水増ししているのに気づきました。案件の責任者は、見て見ぬふりをしているようです。',
    opts: () => [{ t: 'コンプライアンス窓口に報告する', s: '筋は通るが、チームでは浮くかもしれない', a: 2 }, { t: '本人と直接話す', s: '穏便だが、続くかもしれない', a: 2 }, { t: '見なかったことにする', s: '波風は立たないが、気持ちは晴れない', a: 1 }],
    go: (S, i) => [() => { ch(S, 'rel', -4); ch(S, 'happy', 2); return '窓口に報告しました。数週間後、請求は訂正され、同僚は別の部署に移りました。'; }, () => { ch(S, 'rel', 2); return '同僚と二人で話しました。翌月から、請求の数字は正しくなりました。'; }, () => { ch(S, 'happy', -5); return '何も言いませんでした。その案件の請求書を見るたび、目をそらしました。'; }][i]()
  };
  E.found = {
    when: S => cons(S) && S.job.rank >= 3 && S.age >= 35 && S.age <= 55, w: 1.5, cat: '大きな選択', title: '独立の誘い',
    body: S => '昔のクライアント数社から「独立するなら仕事を出す」と言われています。自分のファームを持つなら、今がいちばんの機会かもしれません。',
    opts: () => [{ t: '独立して自分のファームを作る', s: '自由になるが、収入の保証はない', a: 1 }, { t: '仲間と共同で立ち上げる', s: 'リスクは分けられるが、意見がぶつかる', a: 1 }, { t: 'ファームに残る', s: '安定は守れるが、自分の看板は持てない', a: 4 }],
    go: (S, i) => {
      if (i === 2) return 'ファームに残ることにしました。';
      CL.leaveConsult(S, `${S.job.org}を退職しました。`);
      CL.setJob(S, 'founder', i === 0 ? '自分で立ち上げたファーム' : '仲間と立ち上げたファーム', '代表', { size: i === 0 ? 1 : 3 });
      S.flags.found = 1;
      CL.cut(S, '自分のファームを立ち上げました。', '登記の書類に、代表として自分の名前を書きました。');
      return i === 0 ? '独立し、自分のファームを立ち上げました。最初の社員は自分ひとりです。' : '同期だった仲間2人と、ファームを共同で立ち上げました。';
    }
  };
  E.prof = {
    when: S => S.cons.years >= 8 && S.age >= 45 && S.age <= 60 && S.job.kind !== 'prof' && S.job.kind !== 'retired', w: 0.6, title: '大学からの誘い',
    body: S => '母校の大学から、経営学部の教員にならないかと声がかかりました。収入は下がりますが、学生に経験を伝えられます。',
    opts: () => [{ t: '大学の教員になる', s: '時間はゆるやかになるが、収入は下がる', a: 1 }, { t: '非常勤で講義だけ持つ', s: '両立できるが、忙しさは増す', a: 2 }, { t: '断る', s: '今の仕事を続ける', a: 2 }],
    go: (S, i) => {
      if (i === 0) { if (S.job.kind === 'consult') CL.leaveConsult(S, `${S.job.org}を退職しました。`); CL.setJob(S, 'prof', '母校の大学', '教授'); return '大学の教員になりました。最初の講義では、緊張で声が裏返りました。'; }
      if (i === 1) { ch(S, 'present', 3); ch(S, 'happy', 3); return '週に一度、非常勤で講義を持つことにしました。'; }
      return '大学からの誘いは断りました。';
    }
  };
  E.pol = {
    when: S => S.cons.years >= 5 && S.age >= 40 && S.age <= 60 && S.job.kind !== 'pol' && S.job.kind !== 'retired', w: 0.4, cat: '大きな選択', title: '選挙への誘い',
    body: S => '地元の政党の支部から、次の選挙に出ないかと打診がありました。経営の分かる候補者を探しているそうです。',
    opts: () => [{ t: '立候補する', s: '費用は約300万円。落ちれば職を失う', a: 1 }, { t: '政策づくりだけ手伝う', s: '関わりは持てるが、表には出ない', a: 2 }, { t: '断る', s: '今の暮らしを守る', a: 3 }],
    go: (S, i) => {
      if (i === 0) { S.money.sav -= 300; if (chance(S, 0.35 + (S.st.rel - 50) * 0.01)) { if (S.job.kind === 'consult') CL.leaveConsult(S, `${S.job.org}を退職しました。`); CL.setJob(S, 'pol', '市議会', '議員'); CL.cut(S, '選挙で当選しました。', '開票の夜、事務所でだるまに目を入れました。'); return '選挙に出て、当選しました。'; } ch(S, 'happy', -8); return '選挙に出ましたが、わずかな差で落選しました。'; }
      if (i === 1) { ch(S, 'rel', 3); return '政策の勉強会に、外部の専門家として加わりました。'; }
      return '打診は断りました。';
    }
  };

  /* ===== 暮らし ===== */
  E.move = {
    when: S => S.job.started && S.age >= 24 && S.age <= 40 && !D.METRO.includes(S.loc) && S.job.kind !== 'consult', w: 2, title: '都会に出るか',
    body: S => `${S.loc}での暮らしにも慣れました。ただ、東京の会社の求人を見るたび、自分の可能性を試したくなります。`,
    opts: () => [{ t: '東京に出る', s: '機会は増えるが、家賃も寂しさも増える', a: 1 }, { t: '地元に残る', s: '暮らしは守れるが、選べる仕事は限られる', a: 3 }, { t: 'リモートで東京の仕事を探す', s: '両方を狙えるが、見つかるかは運しだい', a: 1 }],
    go: (S, i) => {
      if (i === 0) { S.loc = '東京都'; S.aspire = S.aspire || (chance(S, 0.3) ? 1 : 0); ch(S, 'happy', -2); const po = S.job.org; S.job.org = pick(S, D.CORP_L); S.job.big = 1; S.job.from = S.age; S.post.push({ k: 'corp', org: S.job.org, t: S.job.title, from: S.age }); CL.bizMax(S); CL.mile(S, 'move', `${S.job.org}に転職`, { f: po, t: S.job.title, o: S.job.org, c: '事業会社', s: '東京に引っ越しました。', seg: 'b' }); return `東京に引っ越し、${S.job.org}に転職しました。`; }
      if (i === 1) { ch(S, 'happy', 3); ch(S, 'rel', 3); return '地元に残ることにしました。'; }
      if (chance(S, 0.4)) { S.aspire = 1; return 'リモートで働ける東京の会社を見つけ、地元に住んだまま転職しました。'; }
      return 'リモートの求人は、なかなか見つかりませんでした。';
    }
  };
  E.house = {
    when: S => S.job.started && S.age >= 30 && S.age <= 48 && S.money.home !== '持ち家' && S.money.sav > 600, w: 2, cat: '大きな選択', title: '家を買うか',
    body: S => `住宅展示場の帰り道、${S.fam.spouse ? S.fam.spouse.n + 'さんと' : 'ひとりで'}ローンの計算をしました。今の貯金は約${man(S.money.sav)}万円です。`,
    opts: () => [{ t: '家を買う', s: '落ち着いて暮らせるが、長いローンを背負う', a: 2 }, { t: '賃貸のまま暮らす', s: '身軽だが、家賃は払い続ける', a: 2 }, { t: '決めるのは先にする', s: '今は何も変えない', a: 1 }],
    go: (S, i) => { if (i === 0) { S.money.home = '持ち家'; S.money.sav -= Math.min(S.money.sav, 600); ch(S, 'happy', 5); return '家を買いました。引っ越しの日、柱に子どもの身長の印をつけました。'; } if (i === 1) { S.money.home = '賃貸'; return '賃貸のまま暮らすことにしました。'; } return '家のことは、もう少し考えることにしました。'; }
  };
  E.kaigo = {
    when: S => S.age >= 45 && S.age <= 70 && ((S.fam.father.alive && S.fam.father.age >= 80) || (S.fam.mother.alive && S.fam.mother.age >= 80)), w: 3, cat: '大きな選択', title: '親の介護',
    body: S => `${S.pref}に住む親が、転んで足を痛めました。ひとりでの暮らしは、そろそろ難しそうです。`,
    opts: () => [{ t: '地元に戻って一緒に暮らす', s: '親のそばにいられるが、仕事は変えることになる', a: 1 }, { t: '介護の施設を探す', s: '仕事は続けられるが、費用がかかる', a: 2 }, { t: 'きょうだいや親戚と分担する', s: '負担は分けられるが、話し合いがこじれることもある', a: 2 }],
    go: (S, i) => {
      if (i === 0) { S.loc = S.pref; ch(S, 'rel', 6); ch(S, 'happy', -2); if (S.job.kind === 'consult') { CL.leaveConsult(S, `${S.job.org}を退職しました。`); CL.setJob(S, 'freelance', 'フリーランス', '独立コンサルタント'); return `${S.pref}に戻り、親と暮らし始めました。仕事は独立して、地元から続けることにしました。`; } return `${S.pref}に戻り、親と暮らし始めました。`; }
      if (i === 1) { S.money.sav -= 400; return '親と一緒に施設を見学し、海の見える部屋に決めました。'; }
      ch(S, 'rel', 2); return 'きょうだいと週ごとの当番表を作り、交代で実家に通いました。';
    }
  };
  E.kidcons = {
    when: S => S.fam.kids.some(k => k.age >= 19 && k.age <= 21) && S.cons.years > 0, w: 3, title: '子の進路相談',
    body: S => { const k = S.fam.kids.find(k => k.age >= 19 && k.age <= 21); return `${k.n}が、「コンサルティングファームに入りたい」と言い出しました。自分の若い頃を思い出します。`; },
    opts: () => [{ t: '全力で応援する', s: 'ケース面接の練習相手になる', a: 2 }, { t: '大変さを正直に話す', s: '現実は伝わるが、水を差すかもしれない', a: 2 }, { t: '自分で決めさせる', s: '口は出さない', a: 1 }],
    go: (S, i) => { if (i === 0) S.flags.kidOk = 1; ch(S, 'rel', 3); return ['週末ごとに、ケース面接の練習相手になりました。', '終電の日々も含めて、正直に話しました。黙って聞いてくれました。', '何も言わず、決めるのを待ちました。'][i]; }
  };
  E.kenshin = {
    when: S => S.age >= 42 && S.age <= 72, w: 2, once: false, cool: 10, title: '健康診断の再検査',
    body: S => '健康診断の結果に「要再検査」の文字がありました。仕事は立て込んでいて、病院に行く時間がなかなか取れません。',
    opts: () => [{ t: 'すぐに再検査を受ける', s: '安心は買えるが、仕事に穴が空く', a: 3 }, { t: '生活を見直してから受ける', s: '体は整うが、受診は遅れる', a: 1 }, { t: '忙しさを理由に後回しにする', s: '時間は守れるが、体のことは分からない', a: 1 }],
    go: (S, i) => { S.flags.checkup = i === 2 ? 2 : 1; if (i === 0) { ch(S, 'health', 4); return '再検査を受け、早いうちに治療を始めました。'; } if (i === 1) { ch(S, 'health', 6); ch(S, 'happy', 2); return '酒を控え、毎朝歩くようにしてから再検査を受けました。'; } ch(S, 'health', -3); return '再検査は後回しにしました。封筒は机の引き出しにしまったままです。'; }
  };
  E.localhelp = {
    when: S => S.cons.years > 0 && S.tal.social >= 7 && S.age >= 58 && S.age <= 76 && (S.job.kind === 'retired' || S.job.kind === 'freelance'), w: 0.7, title: '町の会社の相談',
    body: S => '近所の町工場の社長から、「後継ぎのことで相談に乗ってほしい」と頼まれました。お礼はほとんど出せないそうです。',
    opts: () => [{ t: '無償で引き受ける', s: '地域の役に立てるが、時間は取られる', a: 3 }, { t: '少額の顧問料で引き受ける', s: 'けじめはつくが、相手には負担になる', a: 1 }, { t: '若い専門家を紹介する', s: '自分は関わらない', a: 1 }],
    go: (S, i) => { if (i <= 1) { S.flags.localHelp = 1; ch(S, 'happy', 6); ch(S, 'rel', 5); return '週に一度、工場の事務所で社長と後継ぎの相談をしました。2年後、息子さんが会社を継ぎました。'; } return '知り合いの若い中小企業診断士を紹介しました。'; }
  };
  E.dousoukai = {
    when: S => S.age >= 30 && S.age <= 55, w: 1, title: '同期会の誘い',
    body: S => '新卒で入った頃の同期から、10年ぶりの同期会の誘いが届きました。その日は、大事な締め切りの前日です。',
    opts: () => [{ t: '顔を出す', s: '懐かしい話はできるが、締め切りは苦しくなる', a: 2 }, { t: '仕事を優先する', s: '仕事は守れるが、次の機会はいつか分からない', a: 2 }, { t: '一次会だけ出る', s: 'ほどほどに両立する', a: 2 }],
    go: (S, i) => { if (i === 0) { ch(S, 'rel', 6); ch(S, 'happy', 5); S.fatigue = clamp(S.fatigue + 6, 0, 100); return '同期会に出て、朝まで昔の話をしました。'; } if (i === 1) { ch(S, 'rel', -3); return '同期会は欠席し、写真だけ送ってもらいました。'; } ch(S, 'rel', 3); return '一次会だけ顔を出し、近況を話して帰りました。'; }
  };

  /* ===== 動的に出す決断 ===== */
  const CAT_SUB = { gai: '年収は高く成長も早いが、残れるのは一握り', koku: '濃い経験ができるが、規模は小さい', sogo: 'Big4の看板で学べるが、担当は細かく分かれる', it: 'システムの強みがつくが、戦略からは遠い', think: '調べる力がつくが、華やかさは少ない', bou: '若手から任されるが、常駐の案件が多い', loc: '地域の会社に近いが、年収は低め' };
  E.offer = {
    cat: '大きな選択', title: '内定先を選ぶ',
    body: S => `就職活動が終わりました。手元にある内定は次のとおりです。どこで社会人の一歩目を踏み出しますか。`,
    opts: (S, d) => d.offers.map(x => typeof x === 'string' ? { c: x } : x).map(x => ({ t: `${x.o ? x.o : D.CATS[x.c].n}（${D.CATS[x.c].sh}）に入る`, s: CAT_SUB[x.c], a: D.CATS[x.c].pres + 1 })).concat([{ t: d.biz ? `${d.biz.org}に就職する` : '事業会社に就職する', s: 'コンサルの内定は辞退する。いつかまた機会は来る', a: 0.4 }]),
    go: (S, i, d) => { if (i < d.offers.length) { const x = typeof d.offers[i] === 'string' ? { c: d.offers[i] } : d.offers[i]; CL.joinConsult(S, x.c, '新卒', 0, x.o); return ''; } CL.startOtherJob(S, 'uni', d.biz); return `コンサルの内定を辞退し、${S.job.org}に就職しました。`; }
  };
  // 期限の年齢までにコンサルに入っていない人生に必ず出る、コンサルへの転身
  CL.turnCats = function (S) {
    const t = S.edu.uni ? S.edu.uni.t : 6;
    const sc = avgAb(S) * 0.5 + S.ab.logic * 0.25 + S.ab.industry * 0.25;
    const p = c => { const K = D.CATS[c]; const tm = t >= 6 ? (K.pres <= 2 ? 0.8 : 0.1) : Math.min(1, K.tm[t] * 1.6); return sig((sc - (K.thr + 3)) / 5) * tm; };
    const order = D.CAT_ORDER.slice().sort((a, b) => D.CATS[b].pres - D.CATS[a].pres);
    const out = [];
    const reach = order.find(c => p(c) >= 0.3 && chance(S, 0.7));
    if (reach) out.push(reach);
    order.filter(c => !out.includes(c) && p(c) >= 0.5).forEach(c => { if (out.length < 2 && chance(S, 0.6)) out.push(c); });
    ['loc', 'bou', 'it', 'think', 'sogo'].forEach(c => { if (out.length < 3 && !out.includes(c) && chance(S, 0.5)) out.push(c); });
    ['loc', 'bou', 'it'].forEach(c => { if (out.length < 3 && !out.includes(c)) out.push(c); });
    return out.slice(0, 3);
  };
  const TURN_WHY = ['部署の再編をきっかけに', '取引先の担当だったコンサルタントの紹介で', '社内の改善プロジェクトで成果を出したのをきっかけに', '大学の同級生に誘われて', '転職エージェントの熱心な説得で'];
  E.turn = {
    cat: '大きな選択', title: 'コンサルへの転身',
    body: S => `${S.age}歳。${S.job.org ? S.job.org + 'での' : ''}仕事にひと区切りが見えてきたころ、${pick(S, TURN_WHY)}、コンサルティングファームから声がかかりました。これまでの経験を、外から会社を支える仕事に生かせそうです。どこに移りますか。`,
    opts: (S, d) => d.cats.map(c => ({ t: `${D.CATS[c].n}に入る`, s: CAT_SUB[c], a: D.CATS[c].pres + 1 })),
    go: (S, i, d) => {
      const sc = avgAb(S) * 0.5 + S.ab.logic * 0.25 + S.ab.industry * 0.25;
      const rank = S.age < 30 ? 1 : S.age < 36 ? (sc > 46 ? 2 : 1) : sc > 50 ? 3 : 2;
      const o = pick(S, D.CATS[d.cats[i]].firms);
      CL.exam(S, 'tenshoku', `${o}から内定`, [{ n: o, ok: true, w: `コンサル・${D.CATS[d.cats[i]].sh}` }]);
      CL.joinConsult(S, d.cats[i], '中途', rank, o);
      return '';
    }
  };
  E.mid = {
    cat: '大きな選択', title: S => S.cons.years ? '出戻りの誘い' : '中途採用の誘い',
    body: S => S.cons.years ? `以前いたファームの元同僚から、「戻ってこないか」と連絡が来ました。今は${S.job.org}で${S.job.title}として働いています。` : `転職エージェントから連絡がありました。「${S.job.org}での経験なら、コンサルティングファームの中途採用を狙えます」。`,
    opts: S => [{ t: '応募する', s: '年収と成長の機会は増えるが、働き方は激変する', a: S.aspire ? 3 : 1.2 }, { t: '今の仕事を続ける', s: '積み上げてきた評価と暮らしを守る', a: 3 }, { t: '話だけ聞いておく', s: '答えは出さず、選択肢を残す', a: 1 }],
    go: (S, i) => {
      if (i === 1) { ch(S, 'boss', 2); return '転職の話は断り、今の仕事を続けることにしました。'; }
      if (i === 2) { S.aspire = 1; if (S.maxStage < 1) S.maxStage = 1; return 'エージェントと面談し、コンサル業界の話を聞きました。いつか、と思うようになりました。'; }
      S.aspire = 1; if (S.maxStage < 1) S.maxStage = 1;
      const t = S.edu.uni ? S.edu.uni.t : 6;
      const sc = avgAb(S) * 0.5 + S.ab.logic * 0.25 + S.ab.industry * 0.25 + (S.cons.years ? 6 : 0);
      const cats = D.CAT_ORDER.slice(), res = [];
      for (const c of cats) {
        const K = D.CATS[c];
        const tm = t >= 6 ? 0.15 : Math.min(1, K.tm[t] * 1.6);
        const p = sig((sc - (K.thr + 3)) / 5) * tm * 0.8;
        const ok = chance(S, p);
        if (p < 0.03 && !ok && !(K.pres >= 4 && chance(S, 0.3))) continue;
        const o = pick(S, K.firms);
        res.push({ n: o, ok, w: `コンサル・${K.sh}` });
        if (ok) {
          const rank = S.age < 30 ? 1 : S.age < 36 ? (sc > 46 ? 2 : 1) : sc > 56 ? 3 : 2;
          CL.exam(S, 'tenshoku', `${o}から内定`, res);
          CL.joinConsult(S, c, '中途', rank, o);
          return '';
        }
      }
      CL.exam(S, 'tenshoku', `${res.length}社すべて不採用`, res, '今の会社に残ります。');
      ch(S, 'conf', -5); return '何社か選考を受けましたが、どこにも通りませんでした。今の会社に残ることにしました。';
    }
  };
  E.upout = {
    cat: '大きな選択', title: (S, d) => d.pip ? '改善計画の面談' : 'Up or Out の面談',
    body: (S, d) => d.pip ? 'PIP（改善計画）の期間が終わっても、評価は戻りませんでした。人事との面談で、次の道を考えるよう求められました。' : `${D.RANKS[S.job.rank]}になって${S.job.ry}年。人事の面談で「来期に昇進できなければ、ここでのキャリアは厳しい」と告げられました。`,
    opts: (S, d) => [{ t: '昇進に向けて最後の1年を粘る', s: '残れれば道が開けるが、駄目なら居場所がなくなる', a: 2 }, { t: '自分から転職先を探す', s: '傷は浅いが、ここでの挑戦は終わる', a: 2 }, { t: d.pip ? '降格を受け入れて残る' : 'ナレッジ部門への異動を願い出る', s: d.pip ? '残ることはできるが、職位はひとつ下がる' : '残ることはできるが、出世の道からは外れる', a: 1 }],
    go: (S, i, d) => {
      if (i === 0) { S.fatigue = CL.clamp(S.fatigue + 12, 0, 100); const p = sig((avgAb(S) - (35 + S.job.rank * 10)) / 5 + 0.4); if (chance(S, p) && S.job.rank < 5) { if (S.job.rank === 4) { CL.promote(S); return '最後の1年で大型案件を取り、パートナーへの昇進が認められました。'; } CL.promote(S); return '最後の1年でクライアントの信頼を取り戻し、昇進が認められました。'; } exitTo(S); return '粘りましたが、昇進は見送られました。ファームを去ることになりました。'; }
      if (i === 1) { exitTo(S); return ''; }
      if (d.pip && S.job.rank > 0) { CL.demote(S, 'PIPの結果、職位をひとつ下げて残ることになりました。'); S.fatigue = CL.clamp(S.fatigue - 10, 0, 100); return ''; }
      S.job.ry = 0; ch(S, 'happy', -3); S.fatigue = CL.clamp(S.fatigue - 20, 0, 100); return '異動が認められ、残業の少ない部署で働くことになりました。';
    }
  };
  function exitTo(S) {
    const r = S.job.rank, pres = C(S).pres;
    CL.leaveConsult(S, `${S.job.org}を退職しました。`);
    const w = [['corp', 5], ['startup', S.age < 45 ? 1.5 : 0.2], ['firm', pres >= 2 ? 2 : 0.5], ['freelance', r >= 3 ? 1.5 : 0.4], ['pe', pres >= 4 && r >= 2 ? 0.8 : 0]];
    const to = CL.wpick(S, w, x => x[1])[0];
    if (to === 'corp') { CL.setJob(S, 'corp', pick(S, D.CORP_L), r >= 3 ? '経営企画部長' : '経営企画部', { rank: r >= 3 ? 3 : 2, big: 1 }); L2(S, `${S.job.org}の経営企画に移りました。`); }
    else if (to === 'startup') { CL.setJob(S, 'startup', pick(S, ['物流のスタートアップ', '医療のスタートアップ', 'AIのスタートアップ', '教育のスタートアップ']), pick(S, ['COO', '事業責任者'])); L2(S, `${S.job.org}に${S.job.title}として加わりました。`); }
    else if (to === 'firm') { const lower = D.CAT_ORDER.filter(c => D.CATS[c].pres < pres); CL.joinConsult(S, lower.length ? pick(S, lower) : 'loc', '中途', Math.min(r + 1, 4)); }
    else if (to === 'pe') { CL.setJob(S, 'pe', '投資ファンド', D.PE_RANKS[r >= 3 ? 1 : 0], { rank: r >= 3 ? 1 : 0 }); L2(S, '投資ファンドに移りました。'); }
    else { CL.setJob(S, 'freelance', 'フリーランス', '独立コンサルタント'); L2(S, '独立して、フリーランスのコンサルタントになりました。'); }
  }
  const L2 = (S, t) => CL.L(S, t, 1);
  E.quit = {
    cat: '大きな選択', title: '辞めたいと思った夜',
    body: S => `終電のない帰り道、タクシーの窓に映る自分の顔が知らない人のように見えました。${S.job.org}に入って${Math.max(1, S.age - (S.job.from || S.age))}年。このまま続けるべきか、迷っています。`,
    opts: S => [{ t: '転職先を探す', s: '暮らしは取り戻せるが、ここで得られたはずの経験は手放す', a: 3 }, { t: 'もう少し続けてみる', s: '踏ん張れば道は開けるが、疲れは残る', a: 3 }, { t: '長めの休みを取る', s: '気持ちは整うが、評価は少し下がる', a: 1 }],
    go: (S, i) => {
      if (i === 0) { exitTo(S); return ''; }
      if (i === 1) { ch(S, 'conf', 2); S.flags.unlock = 1; return 'もう少し続けてみることにしました。翌朝、いつもより早く家を出ました。'; }
      S.fatigue = CL.clamp(S.fatigue - 30, 0, 100); ch(S, 'happy', 6); ch(S, 'boss', -4); return '2週間の休みを取り、何も考えずに海辺の町で過ごしました。';
    }
  };
  E.burnout = {
    cat: '大きな選択', title: '朝、起き上がれない',
    body: S => '月曜の朝、目は覚めているのに、体が布団から出ません。ここ数か月、ほとんど眠れていませんでした。',
    opts: () => [{ t: '休職する', s: '回復はできるが、昇進は遅れる', a: 3 }, { t: 'このまま走り続ける', s: '評価は守れるが、体が持つかは分からない', a: 1 }, { t: 'ファームを辞める', s: '心身は守れるが、積み上げは手放す', a: 1 }],
    go: (S, i) => {
      if (i === 0) { S.fatigue = 15; ch(S, 'health', 15); ch(S, 'happy', 5); S.job.ry = Math.max(0, S.job.ry - 1); ch(S, 'boss', -8); S.job.inc = Math.round(S.job.inc * 0.5); return '半年間休職しました。復帰の日、デスクには同期からのメモが貼られていました。'; }
      if (i === 1) { ch(S, 'health', -12); ch(S, 'happy', -6); S.flags.unlock = 1; return '休まずに走り続けました。'; }
      CL.leaveConsult(S, `${S.job.org}を退職しました。`); S.job = { kind: 'none', org: '', title: '', rank: 0, ry: 0, inc: 0, started: 1 }; S.fatigue = 10; ch(S, 'health', 12); return '少し休んでから、次の仕事を探すことにしました。';
    },
    later: (S, i, d, check) => { if (check) return i === 1; if (S.st.health < 45 && chance(S, 0.5)) { ch(S, 'health', -10); return '無理がたたり、2か月入院しました。病室の天井を見ながら、働き方を考えました。'; } return '忙しさの波を越え、少しずつ眠れるようになりました。'; }, laterY: 2
  };
  E.headhunt = {
    cat: '大きな選択', title: (S, d) => ({ pe: '投資ファンドからの誘い', corp: '事業会社からの誘い', startup: 'スタートアップからの誘い', firm: '別のファームからの誘い' })[d.to],
    body: (S, d) => ({ pe: 'ヘッドハンターから連絡がありました。投資ファンドが、投資先の経営を立て直せる人を探しているそうです。', corp: 'ヘッドハンターから、大手企業の経営企画の幹部候補の話が届きました。', startup: '急成長中のスタートアップの創業者から、「経営の右腕になってほしい」と誘われました。', firm: `${d.cat ? D.CATS[d.cat].n : '別のファーム'}から、今より上の待遇で来ないかと誘われました。` })[d.to],
    opts: (S, d) => [{ t: ({ pe: 'ファンドに移る', corp: '事業会社に移る', startup: 'スタートアップに移る', firm: 'ファームを移る' })[d.to], s: ({ pe: '年収は上がるが、結果がすべての世界', corp: '当事者として動けるが、年収は下がることも', startup: '大きく化けるかもしれないが、会社ごと消えるかもしれない', firm: '格は上がるが、また一から信頼を積む' })[d.to], a: 1 }, { t: '今のファームに残る', s: '積み上げを守る', a: 3 }, { t: '条件を聞いてから考える', s: '答えを出さず、市場での価値を知る', a: 1 }],
    go: (S, i, d) => {
      if (i === 1) { return '誘いは断り、今のファームに残りました。'; }
      if (i === 2) { ch(S, 'conf', 4); return '条件を聞くだけ聞いて、今回は見送りました。自分の値段を、はじめて知りました。'; }
      const r = S.job.rank;
      if (d.to === 'firm' && d.cat) { CL.leaveConsult(S, `${S.job.org}を退職しました。`); CL.joinConsult(S, d.cat, '中途', r); return ''; }
      CL.leaveConsult(S, `${S.job.org}を退職しました。`);
      if (d.to === 'pe') { CL.setJob(S, 'pe', '投資ファンド', D.PE_RANKS[r >= 3 ? 1 : 0], { rank: r >= 3 ? 1 : 0 }); return '投資ファンドに移りました。'; }
      if (d.to === 'corp') { CL.setJob(S, 'corp', pick(S, D.CORP_L), r >= 3 ? '経営企画部長' : '経営企画部', { rank: r >= 3 ? 4 : 2, big: 1 }); return `${S.job.org}の経営企画に移りました。`; }
      CL.setJob(S, 'startup', pick(S, ['AIのスタートアップ', '医療のスタートアップ', '金融のスタートアップ', '農業のスタートアップ']), pick(S, ['COO', 'CFO', '経営企画責任者'])); return `${S.job.org}に${S.job.title}として加わりました。`;
    }
  };
  E.partner = {
    cat: '大きな選択', title: 'パートナー選考',
    body: S => 'パートナーへの昇進の候補に挙がりました。選考では、案件を自分で取ってこられるかが問われます。',
    opts: () => [{ t: '営業に全力を注ぐ', s: '人脈が物を言うが、体力も削られる', a: 2 }, { t: '専門性で勝負する', s: '業界の知見が鍵になる', a: 2 }, { t: '今年は見送る', s: '準備の時間は取れるが、次がある保証はない', a: 1 }],
    go: (S, i) => {
      if (i === 2) { S.job.ry = Math.max(0, S.job.ry - 1); return '今年の選考は見送ることにしました。'; }
      const k = i === 0 ? (S.st.rel * 0.5 + S.ab.present * 0.5) : (S.ab.industry * 0.6 + S.ab.logic * 0.4);
      S.fatigue = CL.clamp(S.fatigue + 8, 0, 100);
      if (chance(S, sig((k - 52) / 6))) { CL.promote(S); return 'パートナーへの昇進が決まりました。'; }
      ch(S, 'conf', -6); return 'パートナー選考では、今回は見送りとなりました。';
    }
  };
  E.retire = {
    cat: '大きな選択', title: '定年を前に',
    body: (S, d) => d.cons ? `${S.age}歳。${S.job.org}の${S.job.title}として、ひとつの区切りが近づいています。` : `${S.age}歳。${S.job.org}で定年を迎えました。`,
    opts: (S, d) => d.cons ? [{ t: '引退する', s: '自由な時間ができる', a: 2 }, { t: 'シニアアドバイザーとして残る', s: '関わりは続くが、収入は下がる', a: 2 }, { t: '独立して顧問の仕事をする', s: '経験を生かせるが、自分で仕事を取る', a: 1 }] : [{ t: '定年で退く', s: '自由な時間ができる', a: 2 }, { t: '再雇用で働き続ける', s: '収入は下がるが、張り合いは残る', a: 2 }, { t: '独立して顧問になる', s: '経験を生かせるが、仕事は自分で探す', a: 0.12 }],
    go: (S, i, d) => {
      if (i === 0) { if (d.cons) CL.leaveConsult(S, `${S.job.org}を退職しました。`); CL.retireNow(S); CL.cut(S, '長く勤めた仕事を退きました。', '最後の日、机の引き出しから新人の頃のメモが出てきました。'); return ''; }
      if (i === 1) { if (d.cons) { S.job.title = 'シニアアドバイザー'; S.flags.adv = 1; S.job.inc = Math.round(S.job.inc * 0.5); return 'シニアアドバイザーとして残ることにしました。'; } S.flags.rehire = 1; S.job.inc = Math.round(S.job.inc * 0.6); return '再雇用で働き続けることにしました。'; }
      if (d.cons) CL.leaveConsult(S, `${S.job.org}を退職しました。`);
      CL.setJob(S, 'freelance', 'フリーランス', '顧問'); return '独立し、いくつかの会社の顧問を引き受けました。';
    }
  };
})();
