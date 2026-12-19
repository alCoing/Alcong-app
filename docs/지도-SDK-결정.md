# 지도 SDK 결정

이슈 #88. 데이트 기록의 이동 경로, 머문 곳, 사진 핀을 그릴 지도 SDK를 정한 기록이에요.
Expo SDK 58 공식 문서(`sdk/maps`, `sdk/map-view`)를 읽고 정했어요.

## 결론

**`react-native-maps`(1.29.x)를 쓰고, 지도는 Android = 구글 지도, iOS = 애플 지도로 그려요.**
화면은 SDK를 직접 쓰지 않고 `src/components/map/DateMap.tsx`만 써요. 나중에 SDK를 바꿔도 이 파일만 고치면 돼요.

## 후보 비교

| | react-native-maps | expo-maps | 카카오맵 | 네이버 지도 |
| --- | --- | --- | --- | --- |
| 출처 | 커뮤니티(Expo 문서가 third-party 라이브러리로 안내) | Expo 공식 | 공식 RN SDK 없음, WebView 또는 비공식 | 비공식 RN 래퍼 (`@mj-studio/react-native-naver-map` 등) |
| Expo config plugin | 있음 (`react-native-maps`) | 있음 (`expo-maps`) | 없음 | 비공식 래퍼 plugin에 의존 |
| Expo Go | 지원 | 미지원(개발 빌드 필요) | 해당 없음 | 미지원 |
| 지도 제공자 | Android 구글, iOS 애플 (iOS도 구글 선택 가능) | Android 구글, iOS 애플 (iOS 17+) | 카카오 | 네이버 |
| 폴리라인 | `Polyline` | `polylines` prop | 웹 API | 지원 |
| 커스텀 마커 | React 뷰를 자식으로 (사진 핀, 숫자 배지 쉬움) | 이미지(`useImage`)만 가능, 뷰 불가 | 웹 API | 이미지/뷰 |
| 클러스터링 | SDK에 없음 (직접 구현) | SDK에 없음 (직접 구현) | 웹 라이브러리 있음 | 일부 |
| 카메라 맞춤 | `fitToCoordinates` | `setCameraPosition`(좌표+줌만, 직접 계산) | - | 지원 |
| 마커·폴리라인 탭 | 전 OS 지원 | iOS는 18 이상에서만 | - | 지원 |
| 비용 | Android 구글 지도 SDK 모바일 호출은 무료, iOS 애플은 무료 | 같음 | 무료(할당량) | 무료(할당량) |
| 국내 장소 품질 | 구글/애플 (국내 지도 대비 보통) | 같음 | 매우 좋음 | 매우 좋음 |
| 유지보수 | 활발, Expo가 버전 관리 | Expo 공식이지만 상대적으로 새로움 | 앱 쪽 지원 부족 | 개인/소규모 유지보수 |

## 선택 이유

1. **마커를 React 뷰로 그릴 수 있어요.** 사진 핀(작은 폴라로이드), 머문 곳 점, 묶음 숫자 배지를 알콩 디자인 시스템 그대로 그릴 수 있어요. `expo-maps`는 이미지로만 가능해요.
2. **카메라 맞춤(`fitToCoordinates`)과 마커 탭이 양쪽 OS에서 다 돼요.** `expo-maps`는 iOS 18 미만에서 마커 탭이 안 돼요.
3. **Expo 문서가 공식 안내하는 라이브러리이고 config plugin이 있어요.** CNG(`ios/`, `android/`를 직접 만들지 않음)로 설정돼요.
4. 카카오맵·네이버 지도는 국내 품질은 좋지만 Expo config plugin이 공식이 아니거나 없고, 유지보수 위험이 커서 점수를 낮췄어요.
5. 국내 장소 정확도는 구글/애플이 국내 지도보다 떨어져요. 이 앱은 "장소 검색"이 아니라 "내가 다닌 길과 찍은 사진"을 그리는 거라 허용 범위로 봤어요. 장소 이름 검색이 필요해지면 그 이슈에서 카카오 로컬 REST API 같은 검색만 따로 붙이면 돼요(지도는 그대로).

## 클러스터링

두 SDK 모두 클러스터링이 없어서 `src/lib/cluster.ts`에 격자 클러스터링 순수 함수를 직접 썼어요(테스트 있음).
보이는 영역 높이를 격자로 나눠 같은 칸의 점을 하나로 묶고, 확대하면 풀려요. 데이트 하나의 점은 수십~수백 개라 충분해요.
묶음을 누르면 안의 마커 전부가 `onSelect`로 와요. 이후 화면에서 시트로 보여 주거나 그 영역으로 확대하면 돼요.

## 설정 방법

- `npx expo install react-native-maps`로 설치했어요.
- Android 구글 지도 키는 **환경변수 `GOOGLE_MAPS_API_KEY`** 로 받아요. `app.json`은 환경변수를 못 읽고 키를 커밋하면 안 돼서, `app.config.js`가 환경변수가 있을 때 `react-native-maps` 플러그인에 `androidGoogleMapsApiKey`로 넣어요.
- `app.config.js`가 `extra.googleMapsConfigured`(키 유무, 값 아님)를 넣고, `DateMap`은 Android에서 키가 없으면 지도 대신 안내(`MapUnavailable`)를 보여 줘요. 그래서 키 없는 개발 환경에서도 앱이 죽지 않아요.
- iOS는 애플 지도를 써서 키가 필요 없어요.
- EAS 빌드: `eas env:create`로 `GOOGLE_MAPS_API_KEY`를 비밀값(secret)으로 등록해요. 로컬 개발은 `.env.local`에 넣어요(gitignore 대상).

## 제약

- Android는 키가 있어야 지도가 나와요. 키는 SHA-1 인증서 지문과 패키지명(`com.alcong.app`)으로 제한해요.
- 개발용·스토어용 서명 키가 다르면 SHA-1도 둘 다 등록해야 해요.
- 지도 SDK는 네이티브 모듈이라 개발 빌드를 다시 만들어야 해요.
- EAS 빌드는 Android arm64만 빌드하는 기존 설정 그대로예요. react-native-maps는 arm64를 지원해요.
- 웹에서는 지도가 없고 안내만 나와요.

## 사용법

```tsx
<DateMap
  path={[{ latitude: 37.55, longitude: 126.98 }, ...]}
  markers={[{ id: 's1', kind: 'stay', latitude: 37.55, longitude: 126.98, label: '카페' }]}
  onSelect={({ markers, clustered }) => { ... }}
/>
```

- `kind`: `stay`(머문 곳), `photo`(사진 핀, `thumbnailUri`), `current`(현재 위치, 묶이지 않음)
- 경로·마커 개수가 바뀌면 전부 보이도록 카메라를 자동으로 맞춰요(`fitToContent`).
- 영역·거리 계산은 `src/lib/geo.ts`.

## 사용자가 해야 할 일

1. Google Cloud 프로젝트에서 **Maps SDK for Android**를 켜고 API 키를 만들어요(앱 제한: `com.alcong.app` + SHA-1).
2. 키를 EAS에 비밀값으로 등록: `eas env:create --name GOOGLE_MAPS_API_KEY --visibility secret` (로컬은 `.env.local`).
3. 개발 빌드를 다시 만들어요.
