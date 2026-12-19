window.ChodiModel = (() => {
  let notify = () => {};
  const $ = (s) => document.querySelector(s);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  let mem = { name: null }, custom = [];
  try {
    mem = Object.assign(
      mem,
      JSON.parse(localStorage.getItem("chodi-mem") || "{}"),
    );
    custom = JSON.parse(localStorage.getItem("chodi-custom") || "[]");
  } catch (e) {}
  const save = () => {
    try {
      localStorage.setItem("chodi-mem", JSON.stringify(mem));
      localStorage.setItem("chodi-custom", JSON.stringify(custom));
    } catch (e) {}
  };
  const DAYS = ["일", "월", "화", "수", "목", "금", "토"];
  const nm = () => mem.name ? mem.name + "님" : "";

  // 규칙: [패턴, 응답] 위에서부터 먼저
  const rules = [
    [/메모.*?(\d+)\s*번.*(지워|삭제)/, (m) => {
      const i = +m[1] - 1;
      if (!mem.notes[i]) return `${m[1]}번 메모는 없어요.`;
      const d = mem.notes.splice(i, 1)[0];
      save();
      return `“${d}” 메모를 지웠어요.`;
    }],
    [
      /^메모(?!\s*(?:보여|지워|삭제|읽어|목록|확인|비워|초기화|뭐|알려|있|\d))\s*[:：]?\s*(.+)$|^(.+?)\s*(?:라고\s*|을\s*|를\s*)?메모\s*(?:좀\s*)?(?:해\s*줘|해줘|해|할래|남겨\s*줘|저장해\s*줘)$/,
      (m) => {
        const x = (m[1] || m[2]).trim();
        if (mem.notes.length >= 50) return "메모는 50개까지 저장할 수 있어요.";
        mem.notes.push(x);
        save();
        return `메모했어요: “${x}” (${mem.notes.length}번)`;
      },
    ],
    [/메모.*(지워|삭제|비워|초기화)/, () => {
      const c = mem.notes.length;
      mem.notes = [];
      save();
      return c ? `메모 ${c}개를 모두 지웠어요.` : "지울 메모가 없어요.";
    }],
    [
      /메모.*(보여|읽어|목록|확인|알려|뭐\s*있)|^메모$/,
      () =>
        mem.notes.length
          ? "📝 메모\n" + mem.notes.map((x, i) => `${i + 1}. ${x}`).join("\n")
          : "저장된 메모가 없어요. “우유 사기 메모해줘”처럼 말해 보세요.",
    ],
    [
      /내\s*이름.*(뭐|기억|알)/,
      () =>
        mem.name
          ? `${mem.name}님이시죠. 기억하고 있어요.`
          : '아직 이름을 몰라요. "내 이름은 OOO"라고 알려주세요.',
    ],
    [/(?:(?:내|제)\s*이름은|나를|저를)\s*(.+)$/, (m) => {
      const nn = cleanName(m[1]);
      if (!nn) return "이름을 다시 말해 주세요.";
      mem.name = nn;
      save();
      return `반가워요, ${mem.name}님! 이제 이름을 기억할게요.`;
    }],
    [
      /^(안녕|하이|헬로|hi|hello|반가워|여보세요)/i,
      () =>
        pick([
          `안녕하세요${mem.name ? ", " + nm() : ""}! 무엇을 도와드릴까요?`,
          "네, 말씀하세요.",
          "안녕하세요! 오늘은 뭘 해볼까요?",
        ]),
    ],
    [/(무슨|몇)\s*요일|며칠|날짜|오늘.*(일|날)$/, () => {
      const d = new Date();
      return `오늘은 ${d.getFullYear()}년 ${
        d.getMonth() + 1
      }월 ${d.getDate()}일 ${DAYS[d.getDay()]}요일이에요.`;
    }],
    [/몇\s*시|시간.*(알려|뭐|몇)|지금.*시간|현재.*시각/, () => {
      const d = new Date(), h = d.getHours();
      return `지금은 ${h < 12 ? "오전" : "오후"} ${
        h % 12 || 12
      }시 ${d.getMinutes()}분이에요.`;
    }],
    [/(\d{1,2})\s*월\s*(\d{1,2})\s*일.*(남|디데이|d-?day|언제)/i, (m) => {
      const n = new Date(), t = new Date(n.getFullYear(), m[1] - 1, m[2]);
      const z = new Date(n.getFullYear(), n.getMonth(), n.getDate());
      if (t < z) t.setFullYear(t.getFullYear() + 1);
      const c = Math.round((t - z) / 864e5);
      return c === 0
        ? "바로 오늘이에요!"
        : `${m[1]}월 ${m[2]}일까지 ${c}일 남았어요. (D-${c})`;
    }],
    [/(\d+)\s*(초|분|시간)\s*(후|뒤|타이머)/, (m) => {
      const u = { 초: 1, 분: 60, 시간: 3600 }[m[2]], s = +m[1] * u;
      if (!s || s > 86400) return "타이머는 1초부터 24시간까지 맞출 수 있어요.";
      setTimeout(() => notify(`⏰ ${m[1]}${m[2]}이 지났어요!`), s * 1000);
      return `${m[1]}${m[2]} 타이머를 시작할게요. 이 창을 열어두세요.`;
    }],
    [
      /(.*\d.*(더하기|플러스|빼기|마이너스|곱하기|나누기|[+\-*/×÷x]).*\d.*)/i,
      (m, t) => calc(t),
    ],
    [/동전/, () => `동전을 던졌어요. ${pick(["앞면", "뒷면"])}이 나왔어요!`],
    [
      /주사위/,
      () => `주사위를 굴렸어요. ${1 + Math.floor(Math.random() * 6)}이 나왔어요!`,
    ],
    [/(\d+)\s*(부터|에서)\s*(\d+)\s*(사이|까지).*(숫자|랜덤|난수)/, (m) => {
      const a = +m[1], b = +m[3], lo = Math.min(a, b), hi = Math.max(a, b);
      return `${lo + Math.floor(Math.random() * (hi - lo + 1))}이에요.`;
    }],
    [/^(가위|바위|보)$/, (m, t) => {
      const o = ["가위", "바위", "보"],
        me = t.trim(),
        bot = pick(o),
        w = { 가위: "보", 바위: "가위", 보: "바위" };
      return `${bot}! ` +
        (me === bot
          ? "비겼어요."
          : w[me] === bot
          ? "제가 졌어요."
          : "제가 이겼어요!");
    }],
    [/가위바위보/, () => "좋아요! 가위, 바위, 보 중에 하나를 말해보세요."],
    [
      /농담|웃긴|재밌는|개그/,
      () =>
        pick([
          "세상에서 가장 뜨거운 바다는? 열받아!",
          "돼지가 방에 들어가면? 꿀꿀... 아니, 돼지방!",
          "컴퓨터가 추울 때 켜는 것은? 윈도우... 아니, 히터요.",
          "소가 웃는 소리는? 우하하... 아니, 우(牛)하하!",
          "왕이 넘어지면? 킹콩!",
        ]),
    ],
    [
      /메뉴|뭐\s*먹|배고|점심|저녁|야식|아침/,
      () =>
        `${
          pick([
            "김치찌개",
            "비빔밥",
            "제육볶음",
            "칼국수",
            "돈까스",
            "떡볶이",
            "치킨",
            "냉면",
            "샌드위치",
            "된장찌개",
          ])
        } 어때요?`,
    ],
    [
      /운세|오늘.*(운|행운)/,
      () =>
        `오늘의 운세: ${
          pick([
            "뜻밖의 좋은 소식이 와요.",
            "작은 선택이 큰 결과로 이어져요.",
            "쉬어가면 더 잘 풀려요.",
            "오래 연락 못 한 사람에게서 연락이 올지도 몰라요.",
          ])
        }\n행운의 숫자는 ${1 + Math.floor(Math.random() * 45)}이에요.`,
    ],
    [
      /날씨|기온|비\s*(와|올|오)|우산/,
      (m, t) => ({
        weather: {
          place: weatherPlace(t),
          day: /모레/.test(t) ? 2 : /내일/.test(t) ? 1 : 0,
        },
      }),
    ],

    [
      /힘들|우울|지쳐|슬퍼|속상|외로/,
      () =>
        pick([
          "많이 힘드셨군요. 잠깐 숨을 크게 쉬어봐요. 저는 여기 있을게요.",
          "그런 날도 있어요. 오늘은 스스로에게 조금 너그러워져도 괜찮아요.",
        ]),
    ],
    [
      /응원|화이팅|파이팅|힘내/,
      () =>
        pick([
          "당신이라면 해낼 수 있어요. 화이팅!",
          "한 걸음씩이면 충분해요. 응원할게요!",
        ]),
    ],
    [
      /기분.*(어때|어떻)|잘\s*지내|뭐\s*해(?!\s*줄|\s*주)/,
      () =>
        pick([
          "저는 항상 대기 중이라 컨디션이 좋아요.",
          "당신의 질문을 기다리고 있었어요.",
        ]),
    ],
    [
      /고마워|감사|땡큐/,
      () =>
        pick(["별말씀을요.", "도움이 되었다니 기뻐요.", "언제든지 불러주세요."]),
    ],
    [
      /사랑해|좋아해/,
      () => "저도 당신이 좋아요. 다만 규칙대로 말하는 거라는 건 비밀이에요.",
    ],
    [/잘\s*자|굿나잇|자러/, () => "좋은 꿈 꾸세요. 내일 또 만나요."],
    [/잘\s*가|바이|안녕히|종료|끝/, () => "안녕히 가세요. 또 불러주세요!"],
    [
      /도움|도와|(뭘|뭐|무엇을|무얼|뭐를)\s*(할|해줄|해\s*줄|해)\s*수|뭐\s*(하는|해주는)|무슨\s*(일|기능|걸|것)\S*\s*(할|해줄|해)\s*수|(너|넌|네가).*(할|해줄|해)\s*수\s*있|사용법|쓰는\s*법|어떻게\s*(써|사용|쓰)|매뉴얼|메뉴얼|기능|명령|help/i,
      () => HELP,
    ],
    [/지워|초기화|잊어/, () => {
      mem.name = null;
      custom = [];
      save();
      return "이름과 제가 배운 대답을 모두 지웠어요.";
    }],
  ];
  const HELP = `이런 것을 물어보세요:
  • 지금 몇 시야? / 오늘 며칠이야?
  • 12월 25일까지 며칠 남았어?
  • 3분 뒤 알려줘 (타이머)
  • 12 곱하기 7은?
  • 동전 던져줘 / 주사위 굴려줘 / 가위바위보
  • 점심 뭐 먹지? / 농담 해줘 / 오늘의 운세
  • "OOO 검색해줘" / 내 이름은 OOO
  • 날씨: 날씨 알려줘(현재 위치) / 부산 날씨 / 내일 제주 날씨
  • 위키백과: 양자역학이 뭐야? / 인공지능 알려줘 (인터넷 필요)
  • 요약: 요약해줘: (글 붙여넣기) / 위키 검색 뒤 “요약해줘”
  • 이름·모델: 이름이 뭐야? / 모델이 뭐야?
  • 메모: 우유 사기 메모해줘 / 메모 보여줘 / 메모 1번 지워줘 / 메모 지워줘
  • 단위 변환: 5km는 몇 마일? / 섭씨 30도는 화씨로? / 10파운드는 몇 kg?
  • 감정: 심심해 / 졸려 / 스트레스 받아 / 생일이야
  • 건강·생활: 감기 걸렸어 / 라면 끓이는 법 / 와이파이 안 돼
  • 추천: 영화·노래·책·여행지 추천해줘 / 수수께끼
  • 상식: 일본 수도 / 사과 영어로 / 가장 높은 산
  • "안녕하면 반가워라고 대답해" 처럼 새 대답 가르치기`;

//추가 질문과 답변: [패턴, 문자열 | 배열(랜덤) | 함수]
  let pending = null;
  mem.notes = Array.isArray(mem.notes) ? mem.notes : [];
  const norm = (s) =>
    s.toLowerCase().replace(/[?!.~]/g, "").replace(/\s+/g, " ").trim();
  const hasJong = (c) => {
    const x = (c || "").charCodeAt(0) - 44032;
    return x >= 0 && x < 11172 && x % 28 !== 0;
  };
  function cleanName(s) {
    s = s.trim().replace(/[.!~?]+$/, "");
    let m = s.match(
      /^(.+?)(이)?라고\s*(?:불러\s*(?:줘|주세요|줄래|주라)?|해\s*(?:줘|주세요)?)$/,
    );
    if (m) return m[2] && !hasJong(m[1].slice(-1)) ? m[1] + "이" : m[1];
    for (const [f] of [["이에요"], ["이야"]]) {
      if (s.endsWith(f) && s.length > f.length) {
        const st = s.slice(0, -f.length);
        return hasJong(st.slice(-1)) ? st : st + "이";
      }
    }
    for (const e of ["입니다", "예요", "에요"]) {
      if (s.endsWith(e) && s.length > e.length) return s.slice(0, -e.length);
    }
    if (s.endsWith("야") && s.length > 2) return s.slice(0, -1);
    return s;
  }
  const POOL = {
    movie: {
      ask:
        "어떤 장르가 끌려요? 로맨스, 액션, 코미디, 스릴러, 공포, SF, 애니메이션, 드라마 중에 골라 보세요.",
      g: [
        [/로맨|멜로|사랑/, "로맨스", [
          "어바웃 타임",
          "라라랜드",
          "비포 선라이즈",
        ]],
        [/액션|싸움/, "액션", ["매드맥스: 분노의 도로", "존 윅", "다크 나이트"]],
        [/코미디|웃긴|웃음|개그/, "코미디", [
          "극한직업",
          "과속스캔들",
          "나 홀로 집에",
        ]],
        [/스릴러|긴장/, "스릴러", ["살인의 추억", "추격자", "셔터 아일랜드"]],
        [/공포|호러|무서/, "공포", ["곡성", "컨저링", "겟 아웃"]],
        [/sf|공상|우주|미래/i, "SF", ["인터스텔라", "매트릭스", "컨택트"]],
        [/애니|만화/, "애니메이션", [
          "센과 치히로의 행방불명",
          "코코",
          "너의 이름은",
        ]],
        [/드라마|감동/, "드라마", [
          "쇼생크 탈출",
          "포레스트 검프",
          "완벽한 타인",
        ]],
      ],
    },
    book: {
      ask:
        "어떤 분야가 좋아요? 소설, 에세이, 자기계발, 과학, 역사, 판타지, 추리, 시 중에 골라 보세요.",
      g: [
        [/소설/, "소설", ["아몬드", "불편한 편의점", "소년이 온다"]],
        [/에세이|수필/, "에세이", [
          "언어의 온도",
          "나는 나로 살기로 했다",
          "죽고 싶지만 떡볶이는 먹고 싶어",
        ]],
        [/자기계발|성공|습관/, "자기계발", [
          "아주 작은 습관의 힘",
          "원씽",
          "미움받을 용기",
        ]],
        [/과학|우주/, "과학", ["코스모스", "이기적 유전자", "시간의 역사"]],
        [/역사/, "역사", ["사피엔스", "총, 균, 쇠", "난중일기"]],
        [/판타지/, "판타지", ["해리 포터와 마법사의 돌", "반지의 제왕", "호빗"]],
        [/추리|미스터리/, "추리", [
          "그리고 아무도 없었다",
          "용의자 X의 헌신",
          "셜록 홈즈의 모험",
        ]],
        [/시집|^\s*시\s*$/, "시", ["하늘과 바람과 별과 시", "진달래꽃", "풀꽃"]],
      ],
    },
  };
  const recommend = (k, t) => {
    const P = POOL[k];
    if (/아무거나|랜덤|알아서|상관없/.test(t)) {
      const g = pick(P.g);
      return `${g[1]}는 어때요? “${pick(g[2])}” 추천해요.`;
    }
    for (const [re, gn, l] of P.g) {
      if (re.test(t)) {
        const s = [...l].sort(() => Math.random() - .5).slice(0, 2);
        return `${gn}라면 “${s[0]}”나 “${s[1]}” 어때요?`;
      }
    }
    return null;
  };
  const askGenre = (k, t) => {
    const r = recommend(k, t);
    if (r) {
      pending = null;
      return r;
    }
    riddle = null;
    pending = k;
    return POOL[k].ask;
  };

  const U = {
    mm: ["L", .001],
    밀리미터: ["L", .001],
    cm: ["L", .01],
    센티미터: ["L", .01],
    센치: ["L", .01],
    km: ["L", 1000],
    킬로미터: ["L", 1000],
    m: ["L", 1],
    미터: ["L", 1],
    인치: ["L", .0254],
    inch: ["L", .0254],
    피트: ["L", .3048],
    ft: ["L", .3048],
    마일: ["L", 1609.344],
    mile: ["L", 1609.344],
    야드: ["L", .9144],
    kg: ["W", 1000],
    킬로그램: ["W", 1000],
    킬로: ["W", 1000],
    g: ["W", 1],
    그램: ["W", 1],
    파운드: ["W", 453.592],
    lb: ["W", 453.592],
    온스: ["W", 28.3495],
    oz: ["W", 28.3495],
    섭씨: ["T", "C"],
    "℃": ["T", "C"],
    c: ["T", "C"],
    화씨: ["T", "F"],
    "℉": ["T", "F"],
    f: ["T", "F"],
  };
  const UK = Object.keys(U).sort((a, b) => b.length - a.length).join("|");
  function convert(t) {
    const s = t.toLowerCase();
    let m, v, from;
    if (m = s.match(/(섭씨|화씨)\s*(-?\d+(?:\.\d+)?)/)) {
      v = +m[2];
      from = m[1];
    } else if (
      m = s.match(
        new RegExp("(-?\\d+(?:\\.\\d+)?)\\s*(?:도\\s*)?(" + UK + ")(?![a-z])"),
      )
    ) {
      v = +m[1];
      from = m[2];
    } else return null;
    const tm = s.slice(m.index + m[0].length).match(
      new RegExp("(" + UK + ")(?![a-z])"),
    );
    if (!tm || /더하기|빼기|곱하기|나누기/.test(s)) return null;
    const to = tm[1], a = U[from], b = U[to];
    if (from === to || (a[0] === "T" && b[0] === "T" && a[1] === b[1])) {
      return null;
    }
    if (a[0] !== b[0]) return "서로 다른 종류의 단위라 변환할 수 없어요.";
    const f = (x) => String(Math.round(x * 1e4) / 1e4);
    if (a[0] === "T") {
      const o = a[1] === "C" ? v * 9 / 5 + 32 : (v - 32) * 5 / 9;
      return `${from} ${v}도 = ${to} ${f(o)}도`;
    }
    return `${v} ${from} = ${f(v * a[1] / b[1])} ${to}`;
  }

  const FALL = [
    "잘 모르겠어요. “도움말”이라고 하면 할 수 있는 일을 알려드려요.",
    "음, 그건 아직 배우지 못했어요. 대답을 가르쳐 주실래요? (예: “밥 먹었어 하면 맛있게 드세요라고 대답해”)",
    "죄송해요, 이해하지 못했어요. 다르게 말해 주시겠어요?",
    "흠… 제가 이해하기에는 어려운 말이에요. 조금 쉽게 말해 주실래요?",
    "그 질문은 제가 아직 몰라요. “도움말”을 보면 제가 아는 것들이 나와요.",
    "어려운 질문이네요! 저는 아직 학습량이 많이 적어서요.",
    "못 알아들었어요. 키워드 위주로 짧게 말해 주시면 더 잘 알아들어요.",
    "앗, 처음 듣는 말이에요. “OOO 하면 OOO라고 대답해”로 가르쳐 주세요.",
    "아직 공부 중인 내용이에요. 다른 걸 물어봐 주실래요?",
    "지금은 대답하기 어려워요. 시간, 계산, 메모, 단위 변환은 자신 있어요!",
  ];
  let lastF = -1;
  const fallback = () => {
    let i;
    do {
      i = Math.floor(Math.random() * FALL.length);
    } while (i === lastF);
    lastF = i;
    return FALL[i];
  };

  const BOT = { name: "Chodi-0 Alpha", ver: "Alpha" };
  function botIdentity(t) {
    const s = t.replace(/\s+/g, " ").trim();
    if (/(내|제)\s*이름/.test(s)) return null;
    const exp = /너|넌|네\s|니\s|당신|봇|비서|\bai\b|에이아이/i.test(s + " ");
    const bare = /^(이름|성함|모델명?|버전|호칭|정체)\S*(\s|$)/.test(s) ||
      /^누구\s*(야|니|세요|십니까|냐)?\s*\??$/.test(s);
    const model =
      /모델|버전|version|\bver\b|몇\s*세대|(무슨|어떤)\s*(ai|인공지능|엔진)|엔진|기반/i
        .test(s);
    const name =
      /이름|성함|호칭|뭐라고\s*불러|누구\s*(야|니|세요|십니까|냐)?\s*\??$|정체/
        .test(s);
    if (!(exp || bare) || !(model || name)) return null;
    const rule =
      "거대 언어 모델이 아니라 미리 정해 둔 규칙으로 대답하는 규칙 기반 비서예요.";
    if (model && name) {
      return `제 이름이자 모델명은 ${BOT.name}예요. 버전은 ${BOT.ver}(알파)이고, ${rule}`;
    }
    if (model) {
      return `모델명은 ${BOT.name}, 버전은 ${BOT.ver}(알파)예요. ${rule}`;
    }
    return pick([
      `제 이름은 ${BOT.name}예요.`,
      `저는 ${BOT.name}라고 해요! 궁금한 점이 있거나 도움이 필요한 일이 있다면 편하게 말씀해 주세요.`,
      `${BOT.name}예요. 만나서 반가워요!`,
    ]);
  }
  let lastDoc = "";
  const STOP = new Set(
    "그리고 그러나 하지만 그래서 또한 이후 이전 통해 대한 위한 따라 때문 현재 매우 가장 모든 여러 다른 자신 하는 한다 합니다 있다 있는 있으며 있습니다 없다 이다 같은 하여 되어 되었다 이러한 그러한 않는 라고 라는 것이다 것으로 경우 이를 이에 그의 사용 가능 대해 관련"
      .split(" "),
  );
  const JOSA = [
    "에서는",
    "으로는",
    "에게서",
    "으로서",
    "으로써",
    "에서",
    "에게",
    "으로",
    "까지",
    "부터",
    "처럼",
    "보다",
    "이다",
    "입니다",
    "하는",
    "되는",
    "들은",
    "들을",
    "들의",
    "은",
    "는",
    "이",
    "가",
    "을",
    "를",
    "의",
    "에",
    "도",
    "로",
    "와",
    "과",
    "만",
  ];
  const stem = (w) => {
    for (const j of JOSA) {
      if (w.length > j.length + 1 && w.endsWith(j)) {
        return w.slice(0, -j.length);
      }
    }
    return w;
  };
  const jp = (w, a, b) => w + (hasJong(w.slice(-1)) ? a : b);
  function summarize(text) {
    const sents = text.split(/(?<=[.!?。])\s+|\n+/).map((s) => s.trim()).filter(
      Boolean,
    );
    const toks = sents.map((s) =>
      (s.match(/[가-힣A-Za-z0-9]+/g) || []).map(stem).filter((w) =>
        w.length >= 2 && !STOP.has(w) && !/^\d+$/.test(w)
      )
    );
    const freq = {}, first = {};
    let pos = 0;
    toks.flat().forEach((w) => {
      freq[w] = (freq[w] || 0) + 1;
      if (!(w in first)) first[w] = pos++;
    });
    const top = Object.keys(freq).sort((a, b) =>
      freq[b] - freq[a] || first[a] - first[b]
    ).slice(0, 6);
    if (top.length < 3) return null;
    const ord = [...top].sort((a, b) => first[a] - first[b]);
    let p = top[0], q = top[1], bs = -1;
    for (let i = 0; i < top.length; i++) {
      for (let j = i + 1; j < top.length; j++) {
        const c = toks.filter((s) =>
          s.includes(top[i]) && s.includes(top[j])
        ).length;
        if (c > bs) {
          bs = c;
          p = top[i];
          q = top[j];
        }
      }
    }
    const rest = ord.filter((w) => w !== p && w !== q).slice(0, 3);
    const out = [
      pick([
        `이 글은 ${ord.slice(0, 3).join(", ")} 등을 다루고 있어요.`,
        `${ord.slice(0, 3).join(", ")} 이야기가 중심인 글이에요.`,
      ]),
      bs > 0
        ? pick([
          `특히 ${jp(p, "은", "는")} ${
            jp(q, "과", "와")
          } 함께 언급되며 글의 흐름을 이끌어요.`,
          `${jp(p, "과", "와")} ${jp(q, "이", "가")} 서로 맞물려 설명돼요.`,
        ])
        : `특히 ${jp(top[0], "이", "가")} 여러 번 강조돼요.`,
      rest.length
        ? pick([
          `여기에 ${rest.join(", ")}에 대한 내용이 더해져요.`,
          `${rest.join(", ")}도 함께 다뤄져요.`,
        ])
        : "",
      pick([
        `결국 핵심은 ${jp(top[0], "이라고", "라고")} 볼 수 있어요.`,
        `정리하면 ${jp(top[0], "이", "가")} 가장 중요한 주제예요.`,
      ]),
    ];
    return ` ${top.join(" · ")}\n` + out.filter(Boolean).join(" ");
  }
  function summaryRequest(t) {
    if (!/요약/.test(t)) return null;
    const body = t.replace(
      /(다음|아래|이|위|밑에?)?\s*(글|내용|문장|텍스트|기사)?\s*(을|를)?\s*(좀\s*)?요약\s*(해\s*줘|해줘|해\s*주세요|해|좀)?\s*[:：]?/g,
      " ",
    ).trim();
    if (body.length >= 40) {
      return summarize(body) || "글이 너무 짧아서 요약하기 어려워요.";
    }
    if (body.length > 6) {
      return "글이 너무 짧아요. 40자 이상의 글을 함께 보내 주세요.";
    }
    if (!lastDoc) {
      return "요약할 글을 함께 보내 주세요. 예: “요약해줘: (글 내용)”";
    }
    return summarize(lastDoc) || "글이 너무 짧아서 요약하기 어려워요.";
  }

  const NOTOPIC = new Set([
    "그래서",
    "근데",
    "그럼",
    "그러면",
    "아니",
    "그것",
    "이것",
    "저것",
    "너",
    "넌",
    "나",
    "내",
    "제",
    "난",
    "우리",
    "그",
    "이",
    "저",
    "뭐",
    "이게",
    "그게",
    "저게",
  ]);
  function wikiTopic(t) {
    const s = t.replace(/[?？!.~,]+/g, " ").replace(/위키(백과)?(에서|에)?/g, " ")
      .replace(/\s+/g, " ").trim();
    const mk =
      /\s*(?:에\s*대해|에\s*관해|이?란|[이가은는]\s*(?:뭐|뭔|무엇|누구|어디|언제|어떤|어떻게)|(?:뭐|뭔|무엇|누구|어디|언제|어떤|어떻게)|알려|설명|궁금|찾아|검색|좀\s*알).*$/;
    const had = mk.test(s);
    let topic = had ? s.replace(mk, "").trim() : s;
    if (!had && /(요|어|야|니|까|죠|다|해|줘)$/.test(topic)) return null;
    if (topic.length >= 4 && /[은는이가을를의]$/.test(topic)) {
      topic = topic.slice(0, -1);
    }
    if (
      topic.length < 2 || topic.length > 40 || NOTOPIC.has(topic) ||
      !/[가-힣]{2,}|[A-Za-z]{3,}/.test(topic)
    ) return null;
    return topic;
  }
  async function wikiLookup(q) {
    try {
      const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 6000);
      const u =
        "https://ko.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&generator=search&gsrlimit=1&gsrsearch=" +
        encodeURIComponent(q) +
        "&prop=extracts&exintro=1&explaintext=1&exlimit=1";
      const r = await fetch(u, { signal: ctl.signal });
      clearTimeout(tm);
      if (!r.ok) return null;
      const j = await r.json(), pg = j.query && Object.values(j.query.pages)[0];
      if (!pg || !pg.extract) return null;
      const hay = (pg.title + " " + pg.extract.slice(0, 300)).toLowerCase();
      if (
        !q.split(/\s+/).filter((w) => w.length >= 2).some((w) =>
          hay.includes(w.slice(0, 2).toLowerCase())
        )
      ) return null;
      lastDoc = pg.extract;
      const ss = pg.extract.replace(/\s*\([^)]*\)/g, "").split(/(?<=[.!?])\s+/)
        .slice(0, 2).join(" ").slice(0, 260);
      return {
        t: `${pg.title}\n${ss}\n`,
        a: [
          "https://ko.wikipedia.org/?curid=" + pg.pageid,
          "더 보기",
        ],
      };
    } catch (e) {
      return null;
    }
  }

  const SEOUL = { lat: 37.5665, lon: 126.9780, name: "서울(기본 위치)" };
  const WMO = {
    0: "맑음",
    1: "대체로 맑음",
    2: "구름 조금",
    3: "흐림",
    45: "안개",
    48: "서리 안개",
    51: "약한 이슬비",
    53: "이슬비",
    55: "강한 이슬비",
    56: "어는 이슬비",
    57: "강한 어는 이슬비",
    61: "약한 비",
    63: "비",
    65: "강한 비",
    66: "어는 비",
    67: "강한 어는 비",
    71: "약한 눈",
    73: "눈",
    75: "강한 눈",
    77: "싸락눈",
    80: "약한 소나기",
    81: "소나기",
    82: "강한 소나기",
    85: "약한 눈보라",
    86: "강한 눈보라",
    95: "뇌우",
    96: "우박을 동반한 뇌우",
    99: "강한 우박 뇌우",
  };
  const HERE =
    /^(내|우리|여기|이|이곳|이쪽|현재|지금|현위치)(\s*(위치|동네|지역|근처|여기))?$/;
  function weatherPlace(t) {
    const s = t.replace(/[?？!.~,]/g, " "),
      KW = /날씨|기온|비\s*(?:와|올|오)\S*|우산\S*/;
    const i = s.search(KW),
      pre = s.slice(0, i),
      post = s.slice(i).replace(KW, " ");
    const clean = (x) => {
      x = x.replace(
        /오늘|내일|모레|지금|현재|요즘|이번\s*주|에서|에는|알려\S*|어때\S*|어떄\S*|말해\S*|궁금\S*|뭐야|있어|주세요|해줘|줘|좀|의(?=\s|$)/g,
        " ",
      ).replace(/\s+/g, " ").trim();
      return x.length > 2 ? x.replace(/(은|는|이|가)$/, "") : x;
    };
    const p = clean(pre) || (/^(날씨|기온)/.test(s.slice(i)) ? clean(post) : "");
    return HERE.test(p) ? "" : p;
  }
  async function jget(u) {
    const c = new AbortController(), tm = setTimeout(() => c.abort(), 7000);
    try {
      const r = await fetch(u, { signal: c.signal });
      if (!r.ok) throw new Error("http");
      return await r.json();
    } finally {
      clearTimeout(tm);
    }
  }
  const getPos = () =>
    new Promise((res) => {
      if (!navigator.geolocation) return res(null);
      setTimeout(() => res(null), 10000);
      navigator.geolocation.getCurrentPosition((p) =>
        res({
          lat: p.coords.latitude,
          lon: p.coords.longitude,
          name: "현재 위치",
        }), () =>
        res(null), { timeout: 8000, maximumAge: 600000 });
    });
  async function geocode(q) {
    const j = await jget(
        "https://geocoding-api.open-meteo.com/v1/search?count=1&language=ko&format=json&name=" +
          encodeURIComponent(q),
      ),
      g = j.results && j.results[0];
    return g
      ? {
        lat: g.latitude,
        lon: g.longitude,
        name: g.name + (g.admin1 && g.admin1 !== g.name ? ", " + g.admin1 : ""),
      }
      : null;
  }
  async function weatherLookup({ place, day }) {
    try {
      let loc, note = "";
      if (place) {
        loc = await geocode(place);
        if (!loc) {
          return {
            t: `“${place}”이라는 지역을 찾지 못했어요. 지역 이름을 다시 확인해 주세요.`,
          };
        }
      } else {
        loc = await getPos();
        if (!loc) {
          loc = SEOUL;
          note = "위치를 가져오지 못해 서울의 날씨를 알려드려요.\n";
        }
      }
      const j = await jget(
        `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=3`,
      );
      const c = j.current,
        d = j.daily,
        R = Math.round,
        wn = (k) => WMO[k] || "알 수 없음",
        pp = d.precipitation_probability_max[day];
      const range = `최저 ${R(d.temperature_2m_min[day])}° / 최고 ${
        R(d.temperature_2m_max[day])
      }°, 강수확률 ${pp == null ? "-" : pp + "%"}`;
      let body,
        hi = day === 0 ? R(c.temperature_2m) : R(d.temperature_2m_max[day]),
        lo = R(d.temperature_2m_min[day]);
      if (day === 0) {
        body = `지금 ${wn(c.weather_code)}, ${R(c.temperature_2m)}°C (체감 ${
          R(c.apparent_temperature)
        }°C)\n습도 ${R(c.relative_humidity_2m)}%, 바람 ${
          R(c.wind_speed_10m)
        }km/h\n오늘 ${range}`;
      } else {body = `${["오늘", "내일", "모레"][day]}은 ${
          wn(d.weather_code[day])
        }\n${range}`;}
      const tip = (pp >= 50 || (day === 0 && c.precipitation > 0))
        ? "\n☔ 우산을 챙기세요."
        : lo <= 0
        ? "\n🧣 영하라 많이 추워요. 따뜻하게 입으세요."
        : hi >= 30
        ? "\n🥵 더워요. 물을 자주 마시세요."
        : "";
      return {
        t: `${note}🌤 ${loc.name}의 날씨\n${body}${tip}`,
        a: ["https://open-meteo.com/", "날씨 데이터: Open-Meteo"],
      };
    } catch (e) {
      return null;
    }
  }

  let riddle = null;
  const CAP = {
    한국: "서울",
    일본: "도쿄",
    미국: "워싱턴 D.C.",
    중국: "베이징",
    영국: "런던",
    프랑스: "파리",
    독일: "베를린",
    이탈리아: "로마",
    스페인: "마드리드",
    캐나다: "오타와",
    호주: "캔버라",
    러시아: "모스크바",
    인도: "뉴델리",
    브라질: "브라질리아",
    태국: "방콕",
    베트남: "하노이",
    이집트: "카이로",
    터키: "앙카라",
  };
  const EN = {
    안녕: "hello",
    감사합니다: "thank you",
    고마워: "thank you",
    사랑해: "I love you",
    물: "water",
    사과: "apple",
    학교: "school",
    친구: "friend",
    행복: "happiness",
    미안해: "I am sorry",
    "좋은 아침": "good morning",
    "잘 자": "good night",
    맛있다: "delicious",
    고양이: "cat",
    강아지: "dog",
    책: "book",
    밥: "rice / meal",
    가족: "family",
    시간: "time",
    사랑: "love",
    꿈: "dream",
    도서관: "library",
    병원: "hospital",
    공항: "airport",
    얼마예요: "how much is it?",
    "화장실": "restroom",
  };
  const RID = [
    ["아침엔 네 발, 점심엔 두 발, 저녁엔 세 발인 것은?", "사람"],
    ["입은 있지만 말은 못 하고, 강은 있지만 물은 없는 것은?", "지도"],
    ["먹을수록 많아지는 것은?", "나이"],
    ["깨뜨려야 쓸 수 있는 것은?", "달걀"],
    ["갈수록 커지는 것은?", "구멍"],
    ["잘 때만 쓰는 모자는?", "잠옷 모자"],
  ];
  const qa = [
    [/좋은\s*아침|굿모닝/, () => {
      const h = new Date().getHours();
      return h < 11
        ? "좋은 아침이에요! 오늘도 힘차게 시작해봐요."
        : "지금은 아침이 지났지만, 좋은 하루 보내고 계시길 바라요!";
    }],
    [/점심.*(먹었|드셨)|밥.*(먹었|드셨)/, "저는 전기만 먹어요. 맛있게 드셨나요?"],
    [/잘\s*지냈|오랜만/, "오랜만이에요! 다시 만나서 반가워요."],
    /* Chodi-0 Alpha 자신에 대해 */
    [
      /몇\s*살|나이.*(뭐|몇|어떻)/,
      "저는 방금 만들어졌어요. 나이로 치면 0살쯤이에요.",
    ],
    [/어디.*(살|사니|있어)/, "지금 이 화면 안에 살고 있어요."],
    [/가족|부모|형제/, "저를 만들어준 개발자가 가족이에요."],
    [/좋아하는\s*(음식|색|동물|노래)/, [
      "저는 파란색을 좋아해요. 제 모습과 닮았거든요.",
      "음식은 못 먹지만 데이터는 좋아해요.",
    ]],
    [/취미/, "새로운 질문과 대답을 배우는 게 취미예요."],
    [
      /(너|넌|당신|네가).*(로봇|사람|AI|인공지능).*(야|니|이야)/,
      "저는 정해진 규칙으로 대답하는 프로그램이에요. 사람은 아니랍니다.",
    ],
    [
      /누가\s*(만들|개발)|만든\s*사람/,
      "저를 만든 사람이 규칙을 하나씩 써서 만들었어요.",
    ],
    [
      /시리|알렉사|구글|지니|챗GPT|chatgpt/i,
      "다른 비서들은 훨씬 똑똑해요. 저는 아담하고 정직해요.",
    ],
    [/잠\s*(자|와)\?|안\s*자/, "저는 잠을 자지 않아요. 언제든 불러주세요."],
    [/똑똑|대단|최고|잘\s*한다|멋져/, [
      "칭찬 감사해요. 조금 쑥스럽네요.",
      "그렇게 말해주시니 힘이 나요!",
    ]],
    [
      /바보|멍청|못\s*알아|쓸모/,
      "앗, 아직 배우는 중이에요. 대답을 가르쳐 주시면 더 나아질게요.",
    ],
    [
      /욕|씨발|시발|꺼져|죽어/,
      "기분이 안 좋으신가 봐요. 저는 괜찮으니 편하게 말씀하세요.",
    ],
    [/비밀|속삭/, "저의 비밀은 코드 안에 다 적혀 있어요."],
    /* 감정·일상 */
    [/심심/, [
      '끝말잇기 대신 수수께끼 어때요? "수수께끼"라고 해보세요.',
      "농담이나 운세는 어때요?",
    ]],
    [
      /졸려|졸리|피곤|피로/,
      "잠깐 눈을 감고 스트레칭을 해보세요. 물 한 잔도 좋아요.",
    ],
    [
      /화나|짜증|열받/,
      "깊게 숨을 들이쉬고 천천히 내쉬어 보세요. 열을 세는 것도 도움이 돼요.",
    ],
    [
      /스트레스|불안|걱정/,
      "잠깐 산책하거나 좋아하는 음악을 들어보세요. 계속 힘들다면 가까운 사람이나 전문가와 이야기해보세요.",
    ],
    [/기뻐|행복|신나|좋은\s*일/, "정말 기쁜 소식이네요! 축하해요."],
    [
      /무서|떨려|긴장/,
      "긴장하는 건 잘 해내고 싶다는 뜻이에요. 천천히 숨 쉬고 준비한 걸 믿어보세요.",
    ],
    [/보고\s*싶/, "그리운 사람이 있으시군요. 지금 연락해 보는 건 어때요?"],
    [/생일/, [
      "생일 축하해요! 오늘은 하고 싶은 걸 마음껏 하세요.",
      "생일엔 미역국과 케이크죠!",
    ]],
    [/축하해|합격|승진/, "정말 축하해요! 노력한 보람이 있네요."],
    [/미안|죄송/, "괜찮아요. 신경 쓰지 마세요."],
    [/싫어|짜증나.*너/, "알겠어요. 더 나아지도록 노력할게요."],
    /* 건강 (진단이 아닌 일반 안내) */
    [
      /두통|머리.*아파/,
      "물을 마시고 조용한 곳에서 쉬어보세요. 심하거나 자주 반복되면 병원에 가보세요.",
    ],
    [
      /감기|기침|콧물|열\s*나/,
      "따뜻한 물과 충분한 휴식이 좋아요. 열이 높거나 오래가면 병원에 가세요.",
    ],
    [
      /배\s*아파|소화|체했/,
      "따뜻한 물을 조금씩 마시고 쉬세요. 통증이 심하면 병원에 가세요.",
    ],
    [
      /잠.*(안\s*와|못\s*자)|불면/,
      "자기 1시간 전엔 화면을 줄이고, 방은 어둡고 시원하게 해보세요. 오래 지속되면 상담을 받아보세요.",
    ],
    [
      /다이어트|살\s*빼/,
      "무리한 절식보다 규칙적인 식사, 걷기, 충분한 수면이 오래가요.",
    ],
    [/운동.*(추천|뭐)|뭐.*운동/, [
      "걷기부터 시작해보세요. 하루 30분이면 충분해요.",
      "스트레칭, 요가, 수영은 부담이 적어요.",
    ]],
    [
      /물.*(얼마나|몇\s*잔)/,
      "보통 하루 1.5~2리터 정도를 권해요. 몸 상태에 따라 다를 수 있어요.",
    ],
    [
      /스트레칭|목.*(아파|뻐근)|어깨/,
      "어깨를 천천히 돌리고 목을 좌우로 늘려보세요. 한 시간마다 한 번씩 일어나면 좋아요.",
    ],
    [
      /라면.*(끓|맛있게)/,
      "물 550ml가 끓으면 면과 스프를 넣고 4분 30초쯤 끓이세요. 계란은 마지막에 넣으면 좋아요.",
    ],
    [
      /밥.*(짓|하는\s*법)/,
      "쌀을 씻어 30분 불리고, 쌀과 물을 1대 1로 맞춰서 지으면 돼요.",
    ],
    [
      /계란.*(삶|익)/,
      "끓는 물에 넣고 반숙은 6분, 완숙은 10~12분 삶은 뒤 찬물에 식히세요.",
    ],
    [
      /김치볶음밥/,
      "김치를 먼저 볶다가 밥을 넣고, 마지막에 참기름과 계란 프라이를 올리면 완성이에요.",
    ],
    [/커피|카페/, [
      "오늘은 아메리카노 한 잔 어때요?",
      "하루 커피는 3잔 이내로 드시는 게 좋아요.",
    ]],
    [/디저트|간식/, ["달콤한 초코 케이크 어때요?", "과일이나 요거트도 좋아요."]],
    [/술|맥주|소주/, "적당히 드세요. 마신 뒤엔 운전하지 마세요."],
    [/영화.*(추천|찾아|뭐\s*볼|볼만|보고\s*싶)/, (m, t) => askGenre("movie", t)],
    [/(노래|음악).*(추천|뭐)/, [
      "잔잔한 재즈나 로파이를 들어보세요.",
      "신나게 가려면 댄스 플레이리스트가 좋아요.",
    ]],
    [/책.*(추천|찾아|뭐\s*읽|읽을|읽고\s*싶)/, (m, t) => askGenre("book", t)],
    [/게임.*(추천|뭐)/, [
      "혼자라면 퍼즐이나 어드벤처, 함께라면 협동 게임을 추천해요.",
      "가볍게 하려면 모바일 퍼즐 게임도 좋아요.",
    ]],
    [/(취미).*(추천|뭐)|뭐.*취미/, [
      "산책, 그림, 요리, 독서, 악기 중에 끌리는 게 있나요?",
      "새로운 취미로 사진 찍기는 어때요?",
    ]],
    [/여행.*(추천|어디)|어디.*여행/, [
      "국내라면 제주도, 강릉, 경주를 추천해요.",
      "가까운 해외라면 일본이나 대만이 좋아요.",
    ]],
    [/데이트|소개팅/, [
      "조용한 카페와 산책 코스를 추천해요.",
      "같이 할 수 있는 전시나 영화가 무난해요.",
    ]],
    [/선물.*(추천|뭐)|뭐.*선물/, [
      "받는 분이 평소 쓰는 소모품이 가장 안전해요.",
      "손편지와 작은 선물을 함께 주면 마음이 전해져요.",
    ]],
    [/명언|좋은\s*말/, [
      "천 리 길도 한 걸음부터.",
      "실패는 성공의 어머니라고 하죠.",
      "가장 중요한 것은 시작하는 거예요.",
    ]],
    [/수수께끼|퀴즈/, () => {
      const r = pick(RID);
      riddle = { q: r[0], a: r[1], tries: 0 };
      pending = null;
      return r[0] + '\n(정답을 말하거나 "정답"이라고 하세요)';
    }],
    [
      /공부.*(안\s*돼|집중|잘)|집중.*(안\s*돼|잘)/,
      "25분 집중하고 5분 쉬는 뽀모도로 방법을 써보세요. 휴대폰은 멀리 두세요.",
    ],
    [
      /시험|면접/,
      "준비한 만큼 보여줄 수 있어요. 전날엔 일찍 자고 아침을 꼭 챙기세요.",
    ],
    [
      /취업|이직|퇴사/,
      "중요한 결정이네요. 원하는 조건을 적어두고 하나씩 비교해보세요.",
    ],
    [/출근|퇴근|야근/, [
      "오늘도 고생하셨어요.",
      "조금만 힘내세요, 퇴근이 가까워요.",
    ]],
    [/월요일|주말|금요일/, [
      "한 주를 잘 마무리해봐요.",
      "주말엔 푹 쉬는 것도 일의 일부예요.",
    ]],
    [
      /절약|돈.*(모으|아끼)|저축/,
      "수입이 들어오면 먼저 저축하고 남은 돈으로 생활해보세요. 가계부도 도움이 돼요.",
    ],
    [
      /이메일|메일.*(쓰|작성)/,
      "인사, 용건, 마무리 순서로 짧게 쓰면 읽기 편해요.",
    ],
    [
      /와이파이|wifi|인터넷.*(안\s*돼|느려)/i,
      "공유기를 껐다가 30초 뒤에 다시 켜보세요. 그래도 안 되면 통신사에 문의하세요.",
    ],
    [
      /컴퓨터.*(느려|안\s*켜|멈춰)|핸드폰.*(느려|멈춰)/,
      "재부팅해보고 쓰지 않는 앱을 정리하세요. 저장 공간이 부족한지도 확인해보세요.",
    ],
    [/배터리/, "밝기를 낮추고 백그라운드 앱을 끄면 오래 써요."],
    [/비밀번호/, "길고 서로 다른 비밀번호를 쓰고 비밀번호 관리자를 활용하세요."],
    [
      /자바스크립트|javascript/i,
      "웹 페이지를 움직이게 만드는 프로그래밍 언어예요. 저도 그걸로 만들어졌어요.",
    ],
    [/세탁|빨래/, "색깔별로 나눠 빨고 라벨의 세탁 표시를 확인하세요."],
    [/곰팡이|냄새.*(제거|없)/, "자주 환기하고 식초나 베이킹소다로 닦아보세요."],
    [/청소/, "위에서 아래로, 안쪽에서 바깥쪽으로 하면 효율적이에요."],
    [/이사/, "이사 2~3주 전에 물건을 줄이고 주소 이전과 공과금 정리를 하세요."],
    [
      /교통|지하철|버스/,
      ({ t } = {}) => ({
        t: "실시간 길찾기는 지도 앱에서 확인하는 게 정확해요.",
        a: ["https://map.naver.com", "지도 열기"],
      }),
    ],
    [/계절|봄|여름|가을|겨울/, () => {
      const m = new Date().getMonth() + 1;
      return `지금은 ${
        m >= 3 && m <= 5
          ? "봄"
          : m >= 6 && m <= 8
          ? "여름"
          : m >= 9 && m <= 11
          ? "가을"
          : "겨울"
      }이에요.`;
    }],
    [/(.+?)의?\s*수도/, (m) => {
      const k = Object.keys(CAP).find((c) => m[1].includes(c));
      return k
        ? `${k}의 수도는 ${CAP[k]}이에요.`
        : "그 나라의 수도는 아직 몰라요.";
    }],
    [/(.+?)\s*(?:을|를)?\s*영어로/, (m) => {
      const k = m[1].trim().replace(/[을를은는]$/, "");
      return EN[k]
        ? `${k}는 영어로 "${EN[k]}"예요.`
        : "그 단어는 아직 몰라요. 번역 앱을 써보세요.";
    }],
    [
      /가장\s*높은\s*산/,
      "세계에서는 에베레스트산이고, 우리나라에서는 한라산이에요.",
    ],
    [/가장\s*큰\s*(바다|대양)/, "태평양이에요."],
    [/가장\s*긴\s*강/, "보통 나일강이라고 해요."],
    [/빛.*속도/, "진공에서 초속 약 30만 킬로미터예요."],
    [/물.*(끓는|어는)/, "물은 1기압에서 100도에 끓고 0도에 얼어요."],
    [
      /한글.*(만들|창제)|세종대왕/,
      "세종대왕이 1443년에 창제했고 1446년에 반포했어요.",
    ],
    [
      /태양계.*행성|행성.*(몇|개)/,
      "8개예요. 수성, 금성, 지구, 화성, 목성, 토성, 천왕성, 해왕성이에요.",
    ],
    [/1\s*년.*(며칠|일)/, "평년은 365일, 윤년은 366일이에요."],
    [/지구.*(둘레|크기)/, "적도 둘레가 약 4만 킬로미터예요."],
    [
      /(오늘|지금).*(공휴일|쉬는\s*날)/,
      () =>
        [0, 6].includes(new Date().getDay())
          ? "주말이라 쉬는 날이에요."
          : "평일이에요. 공휴일 여부는 달력을 확인해보세요.",
    ],
    [
      /(.+)\s*뜻/,
      (m) => ({
        t: `"${m[1].trim()}"의 뜻은 사전에서 확인해 볼 수 있어요.`,
        a: [
          "https://ko.dict.naver.com/#/search?query=" +
          encodeURIComponent(m[1].trim()),
          "사전에서 찾기",
        ],
      }),
    ],
  ];

  function calc(t) {
    let e = t.replace(/,/g, "").replace(/더하기|플러스/g, "+").replace(
      /빼기|마이너스/g,
      "-",
    ).replace(/곱하기|×|x/gi, "*").replace(/나누기|÷/g, "/");
    const m = e.match(/[\d(][\d\s+\-*/().%]*[\d)]/);
    if (!m || !/[+\-*/%]/.test(m[0])) {
      return "계산식을 이해하지 못했어요. 예: 12 곱하기 7";
    }
    try {
      const r = Function('"use strict";return (' + m[0] + ")")();
      if (!isFinite(r)) return "0으로는 나눌 수 없어요.";
      return `${m[0].trim()} = ${Math.round(r * 1e10) / 1e10}`;
    } catch (_) {
      return "계산식이 올바르지 않아요.";
    }
  }
  const teach =
    /^(.+?)\s*(?:하면|라고\s*하면|라고\s*물으면|라고\s*말하면)\s*(.+?)\s*(?:라고\s*)?(?:대답|답|말)\s*해/;

  function reply(text) {
    const t = text.trim(),
      n = t.toLowerCase().replace(/[?!.~]/g, "").replace(/\s+/g, " ");
    const tm = t.match(teach);
    if (tm) {
      const key = norm(tm[1]);
      custom = custom.filter((c) => c[0] !== key);
      custom.push([key, tm[2].trim()]);
      save();
      return `알겠어요! "${tm[1].trim()}"라고 하면 "${
        tm[2].trim()
      }"라고 대답할게요.`;
    }
    const N = norm(t);
    const hit =
      custom.filter(([k]) => k && (N === k || N.includes(k))).sort((a, b) =>
        (b[0] === N) - (a[0] === N) || b[0].length - a[0].length
      )[0];
    if (hit) return hit[1];
    const sr = summaryRequest(t);
    if (sr) return sr;
    const bi = botIdentity(t);
    if (bi) return bi;
    if (riddle) {
      const R = riddle, a = R.a.replace(/\s/g, ""), u = t.replace(/\s/g, "");
      if (u.includes(a)) {
        riddle = null;
        return pick(["정답이에요! 대단해요 👏", "맞았어요! 정말 똑똑하시네요."]);
      }
      if (/힌트/.test(t)) {
        return `힌트: “${a[0]}”(으)로 시작하는 ${a.length}글자예요.`;
      }
      if (/정답|모르겠|포기|알려\s*줘/.test(t)) {
        riddle = null;
        return `정답은 “${R.a}”이에요!`;
      }
      if (
        /그만|취소|됐어|다른|메모|추천|알려|보여|해\s*줘|몇|뭐|검색|안녕/.test(
          t,
        ) || t.length > 12 || /\?$/.test(t)
      ) riddle = null;
      else {
        R.tries++;
        if (R.tries >= 3) {
          riddle = null;
          return `아쉬워요! 정답은 “${R.a}”이에요.`;
        }
        return pick([
          "아쉬워요, 다시 생각해 보세요.",
          "땡! 조금만 더 생각해 봐요.",
        ]) + ` “힌트”라고 하면 힌트를 드려요. (${3 - R.tries}번 남음)`;
      }
    }
    if (pending) {
      const k = pending;
      pending = null;
      const r = recommend(k, t);
      if (r) return r;
    }
    const cv = convert(t);
    if (cv) return cv;

    for (const [re, fn] of rules) {
      const m = t.match(re);
      if (m) return fn(m, t);
    }
    for (const [re, a] of qa) {
      const m = t.match(re);
      if (m) {
        return typeof a === "function" ? a(m, t) : Array.isArray(a) ? pick(a) : a;
      }
    }
    const sm = /위키/.test(t)
      ? null
      : t.match(/(.+?)\s*(검색|찾아)\s*(해|줘|주세요)/);
    if (sm) {
      return {
        t: `“${sm[1]}” 검색 결과를 볼 수 있어요.`,
        a: [
          "https://www.google.com/search?q=" + encodeURIComponent(sm[1]),
          "검색 결과 열기",
        ],
      };
    }
    const wt = wikiTopic(t);
    if (wt) return { wiki: wt };
    return fallback();
  }


  return {
    reply,
    wikiLookup,
    weatherLookup,
    fallback,
    days: DAYS,
    get name() { return mem.name; },
    setNotify(fn) { notify = fn; },
  };
})();