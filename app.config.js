const fs = require('node:fs');

/**
 * app.json을 바탕으로 Firebase 설정 파일 경로만 더합니다.
 * `google-services.json`은 공개 레포에 올리지 않고, EAS 빌드에서는 파일 환경변수
 * `GOOGLE_SERVICES_JSON`으로 받습니다. 로컬에서는 프로젝트 루트의 파일을 씁니다.
 * 파일이 없으면 (CI 등) 경로를 넣지 않아서 푸시 토큰만 못 받을 뿐 빌드 설정은 그대로 돌아갑니다.
 */
module.exports = ({ config }) => {
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON ?? './google-services.json';
  if (!fs.existsSync(googleServicesFile)) return config;
  return { ...config, android: { ...config.android, googleServicesFile } };
};
