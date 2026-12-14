const { withDangerousMod } = require('expo/config-plugins');
const fs = require('node:fs');
const path = require('node:path');

/**
 * SDK 58의 iOS 프로젝트는 주소를 AppDelegate가 아니라 SceneDelegate로 받습니다.
 * 카카오 로그인 플러그인은 AppDelegate의 `application(_:open:options:)`에만 코드를 넣기 때문에
 * 카카오톡 앱에서 로그인하고 돌아와도 SDK가 결과 주소를 받지 못하고 로그인이 끝나지 않습니다.
 * 같은 처리를 SceneDelegate에 넣어 줍니다.
 */
const MARKER = 'RNKakaoLogins.isKakaoTalkLoginUrl';
const IMPORTS = 'import UIKit\nimport kakao_login\n';
const OVERRIDE = `
  override func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
    // 카카오톡 앱 로그인 결과는 카카오 SDK가 처리하고, 나머지 주소만 Expo로 넘깁니다.
    if let url = URLContexts.first?.url, kakao_login.RNKakaoLogins.isKakaoTalkLoginUrl(url) {
      _ = kakao_login.RNKakaoLogins.handleOpen(url)
      return
    }
    super.scene(scene, openURLContexts: URLContexts)
  }
`;

function patchSceneDelegate(contents) {
  if (contents.includes(MARKER)) return contents;
  const withImports = contents.replace(
    'internal import Expo\n',
    `internal import Expo\n${IMPORTS}`,
  );
  const patched = withImports.replace(
    /(class SceneDelegate: ExpoAppSceneDelegate \{\n)/,
    `$1${OVERRIDE}`,
  );
  if (patched === withImports) {
    throw new Error('SceneDelegate.swift 형식이 달라서 카카오 로그인 처리를 넣지 못했어요');
  }
  return patched;
}

module.exports = function withKakaoSceneDelegate(config) {
  return withDangerousMod(config, [
    'ios',
    (cfg) => {
      const root = cfg.modRequest.platformProjectRoot;
      const dir = fs
        .readdirSync(root, { withFileTypes: true })
        .find(
          (d) => d.isDirectory() && fs.existsSync(path.join(root, d.name, 'SceneDelegate.swift')),
        );
      if (!dir) throw new Error('SceneDelegate.swift를 찾지 못했어요');
      const file = path.join(root, dir.name, 'SceneDelegate.swift');
      fs.writeFileSync(file, patchSceneDelegate(fs.readFileSync(file, 'utf8')));
      return cfg;
    },
  ]);
};

module.exports.patchSceneDelegate = patchSceneDelegate;
