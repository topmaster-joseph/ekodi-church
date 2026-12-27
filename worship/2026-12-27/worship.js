(() => {
  'use strict';
  const allowedViews = new Set(['bulletin','operator','stage','vertical']);
  const query = new URLSearchParams(location.search);
  const view = allowedViews.has(query.get('view')) ? query.get('view') : 'bulletin';
  document.body.dataset.view = view;
  document.querySelectorAll('[data-mode-link]').forEach(link => {
    if (link.dataset.modeLink === view) {
      link.setAttribute('aria-current','page');
      // Preparation views live in the folded "예배 준비" group; keep it open when active.
      const group = link.closest('.mode-nav-prep');
      if (group) group.open = true;
    }
  });

  // Public, fixed data derived from the 2026-12-27 worship preparation packet.
  // No viewer data, platform tokens, stream keys or unpublished member content.
  // Original Google Slides pages (261227에코디PPT) exported 1:1 as images.
  // Score pages are withheld from the public web (copyright).
  const slides = [
    {
      "title": "에코디교회",
      "kicker": "WHO IS GOD? WHO AM I? WHAT DO I DO?",
      "lines": [
        "잠시 후 예배가 시작됩니다",
        "기대하는 마음으로 미리 준비해 주세요"
      ],
      "image": "./slides/p01.webp",
      "sourcePage": 1,
      "cover": true
    },
    {
      "title": "Praise & Worship",
      "kicker": "경배찬양",
      "lines": [
        "예수 피를 힘입어, 믿음으로 서리라"
      ],
      "image": "./slides/p02.webp",
      "sourcePage": 2
    },
    {
      "title": "Praise & Worship",
      "kicker": "경배찬양",
      "lines": [
        "예수 피를 힘입어, 믿음으로 서리라"
      ],
      "image": "./slides/p03.webp",
      "sourcePage": 3,
      "score": true
    },
    {
      "title": "Praise & Worship",
      "kicker": "경배찬양",
      "lines": [
        "예수 피를 힘입어, 믿음으로 서리라"
      ],
      "image": "./slides/p04.webp",
      "sourcePage": 4,
      "score": true
    },
    {
      "title": "Praise & Worship",
      "kicker": "경배찬양",
      "lines": [
        "예수 피를 힘입어, 믿음으로 서리라"
      ],
      "image": "./slides/p05.webp",
      "sourcePage": 5,
      "score": true
    },
    {
      "title": "Call to Worship *",
      "kicker": "예배부름",
      "lines": [
        "세상을 이기신 주님을 믿는 우리를",
        "하나님이 예배에 초대하십니다"
      ],
      "image": "./slides/p06.webp",
      "sourcePage": 6
    },
    {
      "title": "Processional Hymn *",
      "kicker": "입례찬송",
      "lines": [
        "예수 우리 왕이여"
      ],
      "image": "./slides/p07.webp",
      "sourcePage": 7
    },
    {
      "title": "Processional Hymn *",
      "kicker": "입례찬송",
      "lines": [
        "예수 우리 왕이여"
      ],
      "image": "./slides/p08.webp",
      "sourcePage": 8,
      "score": true
    },
    {
      "title": "Processional Hymn *",
      "kicker": "입례찬송",
      "lines": [
        "예수 우리 왕이여"
      ],
      "image": "./slides/p09.webp",
      "sourcePage": 9,
      "score": true
    },
    {
      "title": "Community Confession *",
      "kicker": "공동고백",
      "lines": [
        "우리를 자녀로 낳으신 아버지 하나님 앞에서",
        "공동체가 함께 고백합니다"
      ],
      "image": "./slides/p10.webp",
      "sourcePage": 10
    },
    {
      "title": "공동체 고백",
      "kicker": "Community Confession",
      "lines": [
        "하나님은 우리를 세상에서",
        "하나님의 구별된 백성으로 부르셨습니다.",
        "(갈 4:4-7, 롬 8:14-17, 벧전 2:9, 히 10:24-25)",
        "하나님은 우리를 복음으로",
        "서로 환대하며 나누는 공동체로 세우셨습니다.",
        "(창 1:27, 31, 행 2:42-47, 롬 12:13)",
        "하나님은 우리를 세상에서",
        "자기비움과 자기부정으로 자유롭고 거룩하게",
        "하십니다.",
        "(행 1:8, 롬 8:28, 벧전 2:11-12, 렘 29:4-7, 빌 2:5-8, 눅 9:23)"
      ],
      "image": "./slides/p11.webp",
      "sourcePage": 11
    },
    {
      "title": "Hymn of Repentance",
      "kicker": "회개찬송",
      "lines": [
        "나 주님의 기쁨되기 원하네"
      ],
      "image": "./slides/p12.webp",
      "sourcePage": 12
    },
    {
      "title": "Hymn of Repentance",
      "kicker": "회개찬송",
      "lines": [
        "나 주님의 기쁨되기 원하네"
      ],
      "image": "./slides/p13.webp",
      "sourcePage": 13,
      "score": true
    },
    {
      "title": "Congregational Prayer",
      "kicker": "대표기도",
      "lines": [],
      "image": "./slides/p14.webp",
      "sourcePage": 14
    },
    {
      "title": "Scripture Reading",
      "kicker": "말씀봉독",
      "lines": [
        "요한일서 5:1–5"
      ],
      "image": "./slides/p15.webp",
      "sourcePage": 15
    },
    {
      "title": "Hymn before the Sermon",
      "kicker": "말씀찬송",
      "lines": [
        "예수로 나의 구주 삼고"
      ],
      "image": "./slides/p16.webp",
      "sourcePage": 16
    },
    {
      "title": "Hymn before the Sermon",
      "kicker": "말씀찬송",
      "lines": [
        "예수로 나의 구주 삼고"
      ],
      "image": "./slides/p17.webp",
      "sourcePage": 17,
      "score": true
    },
    {
      "title": "세상을 이기는 믿음",
      "kicker": "Sermon",
      "lines": [
        "세상을 이기는 믿음",
        "요한일서 5:1–5",
        "한국어",
        "English",
        "中文",
        "日本語",
        "Tiếng Việt"
      ],
      "image": "./slides/p18.webp",
      "sourcePage": 18,
      "cover": true,
      "links": [
        {
          "label": "한국어",
          "to": 17,
          "x": 5.0,
          "y": 86.42,
          "w": 6.67,
          "h": 5.68
        },
        {
          "label": "English",
          "to": 38,
          "x": 21.67,
          "y": 86.42,
          "w": 7.64,
          "h": 5.68
        },
        {
          "label": "中文",
          "to": 39,
          "x": 40.28,
          "y": 86.42,
          "w": 4.86,
          "h": 5.68
        },
        {
          "label": "日本語",
          "to": 40,
          "x": 56.67,
          "y": 86.42,
          "w": 6.53,
          "h": 5.68
        },
        {
          "label": "Tiếng Việt",
          "to": 41,
          "x": 72.22,
          "y": 86.42,
          "w": 9.72,
          "h": 5.68
        }
      ]
    },
    {
      "title": "세상을 이기는 믿음",
      "kicker": "설교",
      "lines": [
        "요한은 믿음과 사랑과 순종을 하나로 묶습니다.",
        "예수를 그리스도로 믿는 사람은 하나님께로부터 난",
        "자녀입니다.",
        "그 믿음이 세상을 이깁니다.",
        "우리 힘이 아니라 세상을 이기신 주님 때문입니다.",
        "성탄 후 첫째 주일, 우리는",
        "오신 주님을 믿는 믿음으로 한 해를 마무리합니다."
      ],
      "image": "./slides/p19.webp",
      "sourcePage": 19
    },
    {
      "title": "1 | 하나님께로부터 난 사람 (1절)",
      "kicker": "설교 1",
      "lines": [
        "예수께서 그리스도이심을 믿는 사람은",
        "하나님께로부터 난 자녀입니다.",
        "낳으신 분을 사랑하는 사람은",
        "그분에게서 난 형제자매도 사랑합니다.",
        "믿음은 새 가족으로 태어나는 일입니다."
      ],
      "image": "./slides/p20.webp",
      "sourcePage": 20
    },
    {
      "title": "2 | 무겁지 않은 계명 (2–3절)",
      "kicker": "설교 2",
      "lines": [
        "하나님을 사랑하는 것은 그분의 계명을 지키는 것입니다.",
        "하나님 사랑 · 계명 순종 · 형제 사랑",
        "이 셋은 따로 떨어지지 않으며",
        "그분의 계명은 무거운 짐이 아닙니다."
      ],
      "image": "./slides/p21.webp",
      "sourcePage": 21
    },
    {
      "title": "3 | 세상을 이기는 승리 (4–5절)",
      "kicker": "설교 3",
      "lines": [
        "하나님께로부터 난 사람은",
        "세상을 이깁니다.",
        "세상을 이기는 승리는 바로 우리의 믿음입니다.",
        "예수께서 하나님의 아들이심을 믿는 사람이",
        "세상을 이기는 사람입니다."
      ],
      "image": "./slides/p22.webp",
      "sourcePage": 22
    },
    {
      "title": "그리스도의 복음 | 세상을 이기신 아들",
      "kicker": "그리스도의 복음",
      "lines": [
        "구유에 오신 아기 예수께서",
        "십자가와 부활로 세상을 이기셨습니다(요 16:33).",
        "하나님은 독생자를 보내심으로 그 사랑을 나타내셨고(요일 4:9–10)",
        "그 아들을 믿는 우리를 자녀로 낳으셨습니다.",
        "그래서 우리의 승리는 그분 안에 있습니다."
      ],
      "image": "./slides/p23.webp",
      "sourcePage": 23
    },
    {
      "title": "응답 교독",
      "kicker": "인도자 · 회중",
      "lines": [
        "하나님께로부터 난 자녀로",
        "예수를 그리스도로 믿겠습니다",
        "하나님을 사랑하는 마음으로",
        "그 계명을 기쁘게 지키겠습니다",
        "세상이 우리를 흔들 때",
        "믿음으로 이기겠습니다",
        "세상을 이기신 주님을 따라",
        "새해에도 서로 사랑하겠습니다",
        "다함께 말씀대로 살아내고 살려내겠습니다"
      ],
      "image": "./slides/p24.webp",
      "sourcePage": 24
    },
    {
      "title": "적용질문",
      "kicker": "Application Question",
      "lines": [
        "적용질문",
        "1. 예수께서 그리스도이심을 믿는 나는",
        "하나님의 자녀임을 확신하며 살고 있습니까?",
        "2. 하나님을 사랑한다는 나의 고백이",
        "형제자매를 향한 사랑으로 이어지고 있습니까?",
        "3. 한 해를 마무리하며 내가 믿음으로",
        "이겨야 할 세상의 것은 무엇입니까?"
      ],
      "image": "./slides/p25.webp",
      "sourcePage": 25
    },
    {
      "title": "이번 주, 한걸음 실천을 위한 다짐",
      "kicker": "결단",
      "lines": [
        "이번 주, 한걸음 실천을 위한 다짐",
        "날마다 5분, 요한일서·이서·삼서를 읽으며",
        "올해 믿음으로 이긴 일 하나를 적고",
        "감사하겠습니다.",
        "한 해가 가기 전 한 사람에게",
        "하나님의 사랑을 말과 행동으로 전하겠습니다.",
        "상대의 형편과 동의를 존중하겠습니다."
      ],
      "image": "./slides/p26.webp",
      "sourcePage": 26
    },
    {
      "title": "Prayer in Response to the Word",
      "kicker": "말씀기도",
      "lines": [
        "말씀기도"
      ],
      "image": "./slides/p27.webp",
      "sourcePage": 27
    },
    {
      "title": "Hymn of Commitment",
      "kicker": "결단찬송",
      "lines": [
        "나의 갈 길 다 가도록"
      ],
      "image": "./slides/p28.webp",
      "sourcePage": 28
    },
    {
      "title": "Hymn of Commitment",
      "kicker": "결단찬송",
      "lines": [
        "나의 갈 길 다 가도록"
      ],
      "image": "./slides/p29.webp",
      "sourcePage": 29,
      "score": true
    },
    {
      "title": "Community Announce",
      "kicker": "교회소식",
      "lines": [],
      "image": "./slides/p30.webp",
      "sourcePage": 30
    },
    {
      "title": "Sending Hymn *",
      "kicker": "파송찬송",
      "lines": [
        "주 믿는 사람 일어나"
      ],
      "image": "./slides/p31.webp",
      "sourcePage": 31
    },
    {
      "title": "Sending Hymn *",
      "kicker": "파송찬송",
      "lines": [
        "주 믿는 사람 일어나"
      ],
      "image": "./slides/p32.webp",
      "sourcePage": 32,
      "score": true
    },
    {
      "title": "주기도문",
      "kicker": "언어 선택",
      "lines": [
        "*주기도문",
        "한국어",
        "English",
        "中文",
        "日本語",
        "Tiếng Việt",
        "언어 버튼을 누르면 해당 언어의 주기도문 전문으로 이동합니다."
      ],
      "image": "./slides/p33.webp",
      "sourcePage": 33,
      "links": [
        {
          "label": "한국어",
          "to": 33,
          "x": 11.94,
          "y": 53.83,
          "w": 7.64,
          "h": 6.42
        },
        {
          "label": "English",
          "to": 34,
          "x": 28.61,
          "y": 53.83,
          "w": 8.61,
          "h": 6.42
        },
        {
          "label": "中文",
          "to": 35,
          "x": 47.36,
          "y": 53.83,
          "w": 5.42,
          "h": 6.42
        },
        {
          "label": "日本語",
          "to": 36,
          "x": 63.33,
          "y": 53.83,
          "w": 7.64,
          "h": 6.42
        },
        {
          "label": "Tiếng Việt",
          "to": 37,
          "x": 78.89,
          "y": 53.83,
          "w": 10.97,
          "h": 6.42
        }
      ]
    },
    {
      "title": "주기도문 · 한국어",
      "kicker": "주기도문",
      "lines": [
        "하늘에 계신 우리 아버지,",
        "아버지의 이름을 거룩하게 하시며 아버지의 나라가 오게 하시며",
        "아버지의 뜻이 하늘에서와 같이 땅에서도 이루어지게 하소서.",
        "오늘 우리에게 일용할 양식을 주시고",
        "우리가 우리에게 잘못한 사람을 용서하여 준 것 같이",
        "우리 죄를 용서하여 주시고 우리를 시험에 빠지지 않게 하시고",
        "악에서 구하소서.",
        "나라와 권능과 영광이 영원히 아버지의 것입니다.아멘."
      ],
      "image": "./slides/p34.webp",
      "sourcePage": 34
    },
    {
      "title": "주기도문 · English",
      "kicker": "주기도문",
      "lines": [
        "Our Father which art in heaven,",
        "Hallowed be thy name. Thy kingdom come.",
        "Thy will be done in earth, as it is in heaven.",
        "Give us this day our daily bread.",
        "And forgive us our debts, as we forgive our debtors.",
        "And lead us not into temptation, but deliver us from evil:",
        "For thine is the kingdom, and the power, and the glory,",
        "for ever. Amen."
      ],
      "image": "./slides/p35.webp",
      "sourcePage": 35
    },
    {
      "title": "주기도문 · 中文",
      "kicker": "주기도문",
      "lines": [
        "我们在天上的父:",
        "(워먼 짜이 톈상 더 푸)",
        "愿人都尊你的名 为圣。愿你的国降 临。",
        "(위앤 런 떠우 쭌 니 더 밍 웨이 셩)",
        "(위앤 니 더 궈 지앙린)",
        "愿你的旨意行在地上,如同行在天上。",
        "(위앤 니 더 즈이 싱 짜이 띠상, 루퉁 싱 짜이 톈상)",
        "我们日用的饮食,今日赐给我们。",
        "(워먼 르용 더 인스, 진르 츠 게이 워먼)",
        "免我们的债,如同我们免了人的债。",
        "(미앤 워먼 더 짜이, 루퉁 워먼 미앤 러 런 더 짜이)",
        "不叫我们遇见试探,救我们脱离凶恶。"
      ],
      "image": "./slides/p36.webp",
      "sourcePage": 36
    },
    {
      "title": "주기도문 · 日本語",
      "kicker": "주기도문",
      "lines": [
        "天にまします我らの父よ、",
        "(텐니 마시마스 와레라노 치치요)",
        "願わくは御名をあがめさせたまえ。御国を来たらせたまえ。",
        "(네가와쿠와 미나오 아가메사세타마에)",
        "(미쿠니오 키타라세타마에)",
        "御心の天になるごとく、地にもなさせたまえ。",
        "(미코코로노 텐니 나루고토쿠, 치니모 나사세타마에)",
        "我らの日用の糧を、今日も与えたまえ。",
        "(와레라노 니치요오노 카테오, 쿄오모 아타에타마에)",
        "我らに罪を犯す者を我らが赦すごとく、",
        "(와레라니 츠미오 오카스 모노오 와레라가 유루스고토쿠)",
        "我らの罪をも赦したまえ。"
      ],
      "image": "./slides/p37.webp",
      "sourcePage": 37
    },
    {
      "title": "주기도문 · Tiếng Việt",
      "kicker": "주기도문",
      "lines": [
        "Lạy Cha chúng con ở trên trời,",
        "(라이 짜 쭝 꼰 어 쩬 쩌이)",
        "danh Cha được thánh. Nước Cha được đến.",
        "(잔 짜 드억 타잉)",
        "(느억 짜 드억 덴)",
        "Ý Cha được nên, ở đất như trời.",
        "(이 짜 드억 넨, 어 덧 느 쩌이)",
        "Xin cho chúng con hôm nay đồ ăn đủ ngày.",
        "(씬 쪼 쭝 꼰 홈 나이 도 안 두 응아이)",
        "Xin tha tội lỗi cho chúng con,",
        "(씬 타 또이 로이 쪼 쭝 꼰)",
        "như chúng con cũng tha kẻ phạm tội nghi ̣ch cùng chúng con."
      ],
      "image": "./slides/p38.webp",
      "sourcePage": 38
    },
    {
      "title": "설교 제목 · English",
      "kicker": "Sermon",
      "lines": [
        "The Faith That Overcomes the World",
        "요한일서 5:1–5",
        "한국어",
        "English",
        "中文",
        "日本語",
        "Tiếng Việt"
      ],
      "image": "./slides/p39.webp",
      "sourcePage": 39,
      "links": [
        {
          "label": "한국어",
          "to": 17,
          "x": 9.17,
          "y": 85.19,
          "w": 6.53,
          "h": 5.68
        },
        {
          "label": "English",
          "to": 38,
          "x": 27.92,
          "y": 85.19,
          "w": 7.64,
          "h": 5.68
        },
        {
          "label": "中文",
          "to": 39,
          "x": 48.61,
          "y": 85.19,
          "w": 4.72,
          "h": 5.68
        },
        {
          "label": "日本語",
          "to": 40,
          "x": 66.94,
          "y": 85.19,
          "w": 6.53,
          "h": 5.68
        },
        {
          "label": "Tiếng Việt",
          "to": 41,
          "x": 84.58,
          "y": 85.19,
          "w": 9.72,
          "h": 5.68
        }
      ]
    },
    {
      "title": "설교 제목 · 中文",
      "kicker": "Sermon",
      "lines": [
        "胜过世界的信心",
        "요한일서 5:1–5",
        "한국어",
        "English",
        "中文",
        "日本語",
        "Tiếng Việt"
      ],
      "image": "./slides/p40.webp",
      "sourcePage": 40,
      "links": [
        {
          "label": "한국어",
          "to": 17,
          "x": 9.17,
          "y": 85.19,
          "w": 6.53,
          "h": 5.68
        },
        {
          "label": "English",
          "to": 38,
          "x": 27.92,
          "y": 85.19,
          "w": 7.64,
          "h": 5.68
        },
        {
          "label": "中文",
          "to": 39,
          "x": 48.61,
          "y": 85.19,
          "w": 4.72,
          "h": 5.68
        },
        {
          "label": "日本語",
          "to": 40,
          "x": 66.94,
          "y": 85.19,
          "w": 6.53,
          "h": 5.68
        },
        {
          "label": "Tiếng Việt",
          "to": 41,
          "x": 84.58,
          "y": 85.19,
          "w": 9.72,
          "h": 5.68
        }
      ]
    },
    {
      "title": "설교 제목 · 日本語",
      "kicker": "Sermon",
      "lines": [
        "世に勝つ信仰",
        "요한일서 5:1–5",
        "한국어",
        "English",
        "中文",
        "日本語",
        "Tiếng Việt"
      ],
      "image": "./slides/p41.webp",
      "sourcePage": 41,
      "links": [
        {
          "label": "한국어",
          "to": 17,
          "x": 9.17,
          "y": 85.19,
          "w": 6.53,
          "h": 5.68
        },
        {
          "label": "English",
          "to": 38,
          "x": 27.92,
          "y": 85.19,
          "w": 7.64,
          "h": 5.68
        },
        {
          "label": "中文",
          "to": 39,
          "x": 48.61,
          "y": 85.19,
          "w": 4.72,
          "h": 5.68
        },
        {
          "label": "日本語",
          "to": 40,
          "x": 66.94,
          "y": 85.19,
          "w": 6.53,
          "h": 5.68
        },
        {
          "label": "Tiếng Việt",
          "to": 41,
          "x": 84.58,
          "y": 85.19,
          "w": 9.72,
          "h": 5.68
        }
      ]
    },
    {
      "title": "설교 제목 · Tiếng Việt",
      "kicker": "Sermon",
      "lines": [
        "Đức tin thắng thế gian",
        "요한일서 5:1–5",
        "한국어",
        "English",
        "中文",
        "日本語",
        "Tiếng Việt"
      ],
      "image": "./slides/p42.webp",
      "sourcePage": 42,
      "links": [
        {
          "label": "한국어",
          "to": 17,
          "x": 9.17,
          "y": 85.19,
          "w": 6.53,
          "h": 5.68
        },
        {
          "label": "English",
          "to": 38,
          "x": 27.92,
          "y": 85.19,
          "w": 7.64,
          "h": 5.68
        },
        {
          "label": "中文",
          "to": 39,
          "x": 48.61,
          "y": 85.19,
          "w": 4.72,
          "h": 5.68
        },
        {
          "label": "日本語",
          "to": 40,
          "x": 66.94,
          "y": 85.19,
          "w": 6.53,
          "h": 5.68
        },
        {
          "label": "Tiếng Việt",
          "to": 41,
          "x": 84.58,
          "y": 85.19,
          "w": 9.72,
          "h": 5.68
        }
      ]
    }
  ];


  // Korean is the canonical sermon title. Translation buttons only alter this
  // title on the dedicated sermon slide; no other liturgical slide is translated.
  const SERMON_TITLES=Object.freeze({
    ko:'세상을 이기는\n믿음',
    en:'The Faith That Overcomes the World',
    zh:'胜过世界的信心',
    ja:'世に勝つ信仰',
    vi:'Đức tin thắng thế gian'
  });
  const validTitleLanguage=value=>Object.hasOwn(SERMON_TITLES,value)?value:'ko';
  let sermonLanguage='ko';
  let sermonTitleOverride='';

  const storageKey='ekodi:church:worship:2026-12-27:slide';
  let slideIndex=0;
  let blackout=false;
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey)||'null');
    if(saved && Number.isInteger(saved.slide) && saved.slide>=0 && saved.slide<slides.length) slideIndex=saved.slide;
    if(saved && saved.blackout===true) blackout=true;
    if(saved) sermonLanguage=validTitleLanguage(saved.sermonLanguage);
  } catch { /* Blocked/private storage starts safely from the first slide. */ }
  const slideEl=document.querySelector('#slide');
  const kickerEl=document.querySelector('#slide-kicker');
  const titleEl=document.querySelector('#slide-title');
  const bodyEl=document.querySelector('#slide-body');
  const numberEl=document.querySelector('#slide-number');
  const progressEl=document.querySelector('#progress');
  const selectEl=document.querySelector('#slide-picker');
  const sermonLangNav=document.querySelector('#sermon-title-languages');


  // Clickable link areas copied from the Google Slides original (language
  // buttons on the sermon and 주기도문 pages), placed over the rendered image.
  const linkLayer=document.createElement('div');linkLayer.className='slide-links';slideEl.append(linkLayer);
  function placeLinks(){
    const picture=slideEl.querySelector('.slide-picture');
    if(!picture||!linkLayer.childElementCount){return;}
    const W=slideEl.clientWidth,H=slideEl.clientHeight,scale=Math.min(W/1920,H/1080);
    const w=1920*scale,h=1080*scale;
    Object.assign(linkLayer.style,{left:((W-w)/2)+'px',top:((H-h)/2)+'px',width:w+'px',height:h+'px'});
  }
  function renderLinks(data){
    linkLayer.replaceChildren();
    for(const link of (data.image&&Array.isArray(data.links))?data.links:[]){
      const button=document.createElement('button');button.type='button';button.className='slide-link';
      button.setAttribute('aria-label',link.label+' 화면으로 이동');button.title=link.label;
      Object.assign(button.style,{left:link.x+'%',top:link.y+'%',width:link.w+'%',height:link.h+'%'});
      button.addEventListener('click',event=>{event.stopPropagation();goTo(link.to);});
      linkLayer.append(button);
    }
    linkLayer.hidden=!linkLayer.childElementCount;placeLinks();
  }
  window.addEventListener('resize',placeLinks);
  if(window.ResizeObserver){new ResizeObserver(placeLinks).observe(slideEl);}

  function render(){
    const data=slides[slideIndex];
    // A sermon title changed in the Google 주보 original replaces every
    // language: the prepared translations would no longer match it.
    const displayedTitle=data.sermonTitle?(sermonTitleOverride||SERMON_TITLES[sermonLanguage]):data.title;
    titleEl.textContent=displayedTitle;
    kickerEl.textContent=data.kicker;
    if(sermonLangNav){
      sermonLangNav.hidden=!data.sermonTitle;
      sermonLangNav.querySelectorAll('[data-sermon-lang]').forEach(button=>{
        button.setAttribute('aria-pressed',String(data.sermonTitle&&button.dataset.sermonLang===sermonLanguage));
      });
    }
    bodyEl.replaceChildren();
    for(const line of data.lines){const p=document.createElement('p');p.textContent=line;bodyEl.append(p);}
    // Original Google Slides page rendered as an image; the text above stays
    // in the DOM for screen readers, search and the operator picker.
    let picture=slideEl.querySelector('.slide-picture');
    if(data.image){
      if(!picture){picture=document.createElement('img');picture.className='slide-picture';picture.decoding='async';slideEl.prepend(picture);}
      picture.src=data.image;picture.alt=[data.title,data.kicker,...data.lines].join(' · ');
      const next=slides[slideIndex+1];if(next&&next.image){const pre=new Image();pre.src=next.image;}
    }else if(picture){picture.remove();}
    renderLinks(data);
    slideEl.dataset.image=data.image?'true':'false';
    slideEl.dataset.titleSlide=data.cover?'true':'false';
    slideEl.dataset.blackout=blackout?'true':'false';
    numberEl.textContent=(slideIndex+1)+' / '+slides.length;
    progressEl.textContent=(slideIndex+1)+' / '+slides.length;
    document.querySelectorAll('#blackout,#operator-blackout').forEach(button=>button.setAttribute('aria-pressed',String(blackout)));
    if(selectEl)selectEl.value=String(slideIndex);
    document.title=displayedTitle.replaceAll('\n',' ')+' | 에코디교회';
  }
  function broadcastState(){
    const state=JSON.stringify({slide:slideIndex,blackout,sermonLanguage});
    try {localStorage.setItem(storageKey,state);}catch{/* Slide still works if storage is blocked. */}
    if(channel) try{channel.postMessage({slide:slideIndex,blackout,sermonLanguage});}catch{}
  }
  function goTo(index){
    slideIndex=Math.min(slides.length-1,Math.max(0,index));
    render();broadcastState();
  }
  function toggleBlackout(){blackout=!blackout;render();broadcastState();}
  function applyState(saved){
    if(!saved||!Number.isInteger(saved.slide)||saved.slide<0||saved.slide>=slides.length)return;
    slideIndex=saved.slide;blackout=saved.blackout===true;
    sermonLanguage=validTitleLanguage(saved.sermonLanguage);
    render();
  }
  let channel=null;
  if(typeof BroadcastChannel==='function'){
    try{channel=new BroadcastChannel('ekodi-church-worship-20261227');channel.onmessage=event=>applyState(event.data);}catch{}
  }
  window.addEventListener('storage',event=>{
    if(event.key!==storageKey||!event.newValue)return;
    try{applyState(JSON.parse(event.newValue));}catch{}
  });
  if(selectEl){
    slides.forEach((data,index)=>{const option=document.createElement('option');option.value=String(index);option.textContent=(index+1)+'. '+data.title.replaceAll('\n',' ');selectEl.append(option);});
    selectEl.addEventListener('change',()=>goTo(Number(selectEl.value)));
  }
  for(const [id,callback] of Object.entries({
    'previous':()=>goTo(slideIndex-1),'next':()=>goTo(slideIndex+1),
    'operator-prev':()=>goTo(slideIndex-1),'operator-next':()=>goTo(slideIndex+1),
    'blackout':toggleBlackout,'operator-blackout':toggleBlackout,
    'fullscreen':()=>{if(document.fullscreenElement){document.exitFullscreen?.();}else{document.querySelector('#presentation').requestFullscreen?.();}},
    'print-bulletin':()=>window.print(),
    'open-stage':()=>window.open('?view=stage','ekodi-church-stage'),
    'open-vertical':()=>window.open('?view=vertical','ekodi-church-vertical'),
    'copy-stage-url':async()=>{
      const url=new URL(location.href);url.search='?view=stage';
      try{await navigator.clipboard.writeText(url.href);}catch{window.prompt('발표 화면 주소를 복사하세요',url.href);}
    }
  })){
    document.getElementById(id)?.addEventListener('click',callback);
  }

  sermonLangNav?.querySelectorAll('[data-sermon-lang]').forEach(button=>{
    button.addEventListener('click',()=>{
      if(!slides[slideIndex]?.sermonTitle)return;
      sermonLanguage=validTitleLanguage(button.dataset.sermonLang);
      render();
      broadcastState(); // Keep presenter, stage and 9:16 view synchronized.
    });
  });

  document.addEventListener('keydown',event=>{
    const tag=event.target?.tagName;
    if(event.altKey||event.metaKey||event.ctrlKey||['INPUT','SELECT','TEXTAREA','BUTTON'].includes(tag))return;
    if(view==='bulletin')return;
    let fn;
    if(['ArrowRight','PageDown',' '].includes(event.key))fn=()=>goTo(slideIndex+1);
    if(['ArrowLeft','PageUp'].includes(event.key))fn=()=>goTo(slideIndex-1);
    if(event.key==='Home')fn=()=>goTo(0);
    if(event.key==='End')fn=()=>goTo(slides.length-1);
    if(event.key.toLowerCase()==='b')fn=toggleBlackout;
    if(event.key.toLowerCase()==='f')fn=()=>{
      if(document.fullscreenElement)document.exitFullscreen?.();
      else document.querySelector('#presentation').requestFullscreen?.();
    };
    if(fn){event.preventDefault();fn();}
  });
  render();
  // Synced Google originals (worship/bulletin-data.js) patch song titles,
  // scripture and the sermon title on these slides, then redraw.
  window.EkodiWorshipSlides={
    slides,
    refresh:()=>render(),
    setSermonTitle:title=>{
      const clean=String(title||'').trim();
      sermonTitleOverride=clean&&clean.replace(/\s+/g,' ')!==SERMON_TITLES.ko.replace(/\s+/g,' ')?clean:'';
      render();
    }
  };

  // Bulletin sheets keep the A4-landscape layout and scale proportionally so a
  // whole page always fits one screen (window resize and browser zoom alike).
  function fitSheets(){
    const top=(document.querySelector('#topbar')?.offsetHeight||0)+24;
    document.querySelectorAll('.bp-frame').forEach(frame=>{
      const avail=frame.parentElement.clientWidth;
      const scale=Math.min(avail/1123,Math.max(.2,(window.innerHeight-top)/794));
      frame.style.setProperty('--bp-scale',String(scale));
      frame.style.width=Math.floor(1123*scale)+'px';frame.style.height=Math.floor(794*scale)+'px';frame.style.margin='0 auto';
    });
  }
  fitSheets();window.addEventListener('resize',fitSheets);
  if(window.ResizeObserver){const ro=new ResizeObserver(fitSheets);document.querySelectorAll('.bp-pages').forEach(el=>ro.observe(el));}
})();