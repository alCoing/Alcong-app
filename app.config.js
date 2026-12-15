const fs = require('node:fs');

/**
 * app.json을 바탕으로 Firebase 설정 파일 경로만 더합니다.
 * `google-services.json`(Android)과 `GoogleService-Info.plist`(iOS)는 공개 레포에 올리지 않고,
 * EAS 빌드에서는 파일 환경변수 `GOOGLE_SERVICES_JSON`, `GOOGLE_SERVICE_INFO_PLIST`로 받습니다.
 * 로컬에서는 프로젝트 루트의 파일을 씁니다.
 * 파일이 없으면 (CI 등) 경로를 넣지 않아서 푸시 토큰만 못 받을 뿐 빌드 설정은 그대로 돌아갑니다.
 */
module.exports = ({ config }) => {
  const androidFile = process.env.GOOGLE_SERVICES_JSON ?? './google-services.json';
  const iosFile = process.env.GOOGLE_SERVICE_INFO_PLIST ?? './GoogleService-Info.plist';
  return {
    ...config,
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
