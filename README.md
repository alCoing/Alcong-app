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

앱 글꼴은 **온글잎 박다현체**입니다. 라이선스를 확인하기 전까지는 폰트 파일을 저장소에 올리지 않습니다 (`.gitignore` 처리).

1. 온글잎 박다현체 TTF 파일을 받습니다 (팀 공유 드라이브 또는 배포처).
2. `assets/fonts/OwnglyphPDH.ttf` 이름으로 넣습니다.

폰트 파일이 없으면 앱 번들을 만들 수 없습니다. CI의 번들 생성 단계도 폰트가 없으면 건너뜁니다.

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
- PR 본문에는 `Closes #이슈번호`가 꼭 있어야 하고, 제목·커밋·브랜치 이름에 개발 단계 번호는 쓰지 않습니다. `develop`에는 squash로 머지됩니다.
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
