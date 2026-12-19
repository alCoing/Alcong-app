const fs = require('node:fs');

/**
 * app.json을 바탕으로 Firebase 설정 파일 경로만 더합니다.
 * `google-services.json`(Android)과 `GoogleService-Info.plist`(iOS)는 공개 레포에 올리지 않고,
 * EAS 빌드에서는 파일 환경변수 `GOOGLE_SERVICES_JSON`, `GOOGLE_SERVICE_INFO_PLIST`로 받습니다.
 * 로컬에서는 프로젝트 루트의 파일을 씁니다.
 * 파일이 없으면 (CI 등) 경로를 넣지 않아서 푸시 토큰만 못 받을 뿐 빌드 설정은 그대로 돌아갑니다.
 *
 * 지도(react-native-maps)의 Android 구글 지도 키는 환경변수 `GOOGLE_MAPS_API_KEY`로 받습니다.
 * app.json은 환경변수를 못 읽고 키를 커밋하면 안 되므로 플러그인 항목을 여기서 더해요.
 * 키가 없으면 키 없이 플러그인만 넣어서 빌드는 되고, 앱에서는 지도 대신 안내가 보입니다.
 * (iOS는 애플 지도라 키가 필요 없어요.)
 */
module.exports = ({ config }) => {
  const androidFile = process.env.GOOGLE_SERVICES_JSON ?? './google-services.json';
  const iosFile = process.env.GOOGLE_SERVICE_INFO_PLIST ?? './GoogleService-Info.plist';
  const mapsKey = process.env.GOOGLE_MAPS_API_KEY;
  return {
    ...config,
    plugins: [
      ...(config.plugins ?? []),
      ['react-native-maps', mapsKey ? { androidGoogleMapsApiKey: mapsKey } : {}],
    ],
    // 앱이 런타임에 Android 지도 키 유무를 알 수 있게 (키 값 자체는 넣지 않음)
    extra: { ...config.extra, googleMapsConfigured: Boolean(mapsKey) },
    android: {
      ...config.android,
      ...(fs.existsSync(androidFile) ? { googleServicesFile: androidFile } : {}),
    },
    ios: {
      ...config.ios,
      ...(fs.existsSync(iosFile) ? { googleServicesFile: iosFile } : {}),
    },
  };
};
