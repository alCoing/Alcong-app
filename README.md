# 알콩 (Alcong)

둘이서 쓰는 그림일기 — React Native (Expo) 앱

- 작업 계획: [docs/개발계획.md](docs/개발계획.md)
- 디자인: [Figma — 새 디자인 — 그림일기 톤](https://www.figma.com/design/mEHO43qhOgv783osvDZK5Q/%EC%95%8C%EC%BD%A9?node-id=130-2) (최우선 기준)

## 실행

필요한 것: Node.js LTS, 휴대폰에 **Expo Go** 앱 (SDK 58)

```bash
npm install
# 폰트 파일을 assets/fonts/OwnglyphPDH.ttf 로 넣기 (아래 "폰트" 참고)
npm start          # QR 코드를 Expo Go로 찍으면 실행됩니다
```

### 폰트

앱 글꼴은 **온글잎 박다현체**입니다. 앱에 넣어 쓰는 것은 확인됐지만, 공개 저장소에 파일을 올려도 되는지는 확인되지 않아 폰트 파일은 git에 올리지 않습니다 (`.gitignore` 처리).

1. 온글잎 박다현체 TTF 파일을 받습니다 (팀 공유 드라이브 또는 배포처).
2. `assets/fonts/OwnglyphPDH.ttf` 이름으로 넣습니다.

폰트 파일이 없으면 앱 번들을 만들 수 없습니다. CI의 번들 생성 단계도 폰트가 없으면 건너뜁니다.

**EAS 빌드:** 폰트는 git에 없으므로 `.easignore`로 빌드 서버에 직접 올립니다 (`.easignore`가 있으면 EAS는 `.gitignore`를 보지 않아서, 두 파일을 같이 고쳐야 합니다). 빌드하는 PC의 `assets/fonts/`에 폰트 파일이 있어야 합니다.

같은 Wi-Fi가 아니면 `npx expo start --tunnel`로 실행합니다.

## 스크립트

| 명령 | 내용 |
|---|---|
| `npm start` | 개발 서버 |
| `npm run typecheck` | TypeScript 타입 검사 |
| `npm run lint` | ESLint |
| `npm run format` | Prettier로 `src` 정리 |
| `npm run doctor` | Expo 의존성·설정 점검 |

| `npm test` | Jest 테스트 |
| `npm run format:check` | 포맷 검사 (CI용) |

## 브랜치

- `develop`이 기본 브랜치입니다. 작업은 **이슈를 먼저 만들고**, `develop`에서 `feat/<이슈번호>-<이름>` 브랜치를 만들어 `develop`으로 PR을 엽니다.
- PR 본문에는 `Closes #이슈번호`가 꼭 있어야 하고, 제목·커밋·브랜치 이름에 개발 단계 번호는 쓰지 않습니다. 머지는 일반 머지(merge 커밋)로 합니다.
- `main`은 배포용입니다. `develop` → `main` PR로만 들어갑니다.
- 두 브랜치 모두 직접 푸시, 강제 푸시, 삭제가 막혀 있고 CI(`check`)와 PR 규칙(`pr-rules`)을 통과해야 병합됩니다.
- 자세한 규칙: [docs/개발계획.md 10장](docs/개발계획.md#10-작업-규칙)

## 라이브러리 설치

```bash
npx expo install <패키지>   # npm install 대신 사용 (SDK 버전에 맞춰 설치)
```

1~8단계는 **Expo Go**로 개발합니다. Expo Go에 없는 네이티브 라이브러리는 설치하지 마세요. 위젯 단계(9단계)부터 개발 빌드로 바꿉니다.

## 구조

```
src/
  app/              expo-router 화면만 (파일 하나 = 화면 하나). 로직은 features로
    _layout.tsx     폰트, 쿼리 클라이언트, 제스처, 바텀시트 Provider
    (tabs)/         홈, 오늘의 주제, 그림, 채팅, 펫
  features/         기능별 코드 (auth, couple, home, topic, drawing, chat, pet, mood, notification, settings, widget)
    <기능>/hooks, components, __tests__
  components/       여러 기능에서 쓰는 UI (ui, canvas, doodle, pet)
  data/             Repository 인터페이스, mock(목업 구현), remote(서버 구현, 10단계)
  lib/              순수 함수 (D-day, 시간, 코드 형식)
  hooks/            공통 훅
  constants/        고정 값 (스티커, 기분, 경험치 표)
  theme/            Figma에서 뽑은 색상·글자·간격 토큰
  types/            도메인 타입
  dev/              개발자 패널 (__DEV__ 전용)
test/               Jest 설정용 mock
assets/
  fonts/            온글잎 박다현체 (OwnglyphPDH.ttf)
  icons/            SVG 아이콘 — 컴포넌트로 import, color prop으로 색 변경
  images/           캐릭터, 텍스처
```

## 디자인 토큰 쓰는 법

```tsx
import { AppText } from '@/components/ui/AppText';
import { colors, radius, spacing } from '@/theme';

<AppText variant="title">오늘의 주제</AppText>
<AppText variant="callout" color="primary">3시간 43분 남음</AppText>
```

- 색상, 크기, 간격 값을 코드에 직접 쓰지 말고 `src/theme`의 토큰을 씁니다.
- 글자는 `Text` 대신 `AppText`를 씁니다 (손글씨 폰트가 기본 적용됨).
- SVG 아이콘: `import BellIcon from '@/assets/icons/bell.svg'` → `<BellIcon width={24} height={24} color={colors.ink} />`

## 데이터 쓰는 법

화면은 `features/*/hooks`의 react-query 훅만 씁니다. 훅은 `src/data`의 Repository를 부르고, 지금은 목업 구현(`src/data/mock`, AsyncStorage)이 연결돼 있습니다.

```tsx
import { usePet, useFeedPet } from '@/features/pet/hooks/usePet';

const { data: pet } = usePet(); // { name: '콩떡', level: 3, hunger: 35, ... }
const feed = useFeedPet();
feed.mutate(); // 결과 { ok: false, error: 'limit' }면 오늘 횟수를 다 씀
```

- 배고픔, 경험치, 주제 공개, 코드 검증 같은 규칙은 서버가 판단합니다. 화면에서 계산하지 말고 Repository 결과를 그대로 보여 주세요. 목업에서는 `mock/rules.ts`가 흉내 냅니다.
- 현재 시각은 `Date.now()` 대신 `@/lib/clock`의 `now()`를 씁니다 (개발자 패널의 시간 이동 반영).
- 실시간 이벤트(상대 메시지, 그림, 주제 제출)는 루트 레이아웃의 `useRealtimeSync`가 받아서 해당 쿼리를 다시 불러옵니다.

### 개발자 패널

개발 모드에서 화면 오른쪽 위의 **DEV** 버튼으로 엽니다.

- 샘플 커플로 시작: 온보딩을 건너뛰고 Figma 홈과 같은 상태 (D+97, 🔥5일, 콩떡 Lv.3)
- 상대방 행동: 메시지, 그림, 오늘의 주제 제출, 기분, 캔버스에서 그리기, 접속·오프라인
- 시간 이동: +6시간, +1일 (배고픔, 새 주제, 알림 확인)
- 테스트 초대 코드: `K7M2QP` 성공, `XPRD24` 만료, `USED88` 이미 사용됨
