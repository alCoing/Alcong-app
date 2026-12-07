const { withGradleProperties } = require('expo/config-plugins');

/**
 * EAS Android 빌드 서버(4 vCPU, 16 GB)에서 Gradle이 메모리 부족으로 죽지 않게 합니다.
 * - Kotlin 컴파일 데몬은 따로 JVM을 띄우고, 정하지 않으면 Gradle과 같은 힙(4 GB)을 씁니다.
 * - 한 번에 한 모듈만 빌드합니다. 모듈마다 ninja가 CPU 수만큼 C++ 컴파일러를 띄우므로,
 *   2개만 겹쳐도 메모리가 모자랐습니다.
 */
const PROPERTIES = {
  'kotlin.daemon.jvmargs': '-Xmx2g -XX:MaxMetaspaceSize=512m',
  'org.gradle.workers.max': '1',
};

module.exports = function withAndroidBuildMemory(config) {
  return withGradleProperties(config, (cfg) => {
    for (const [key, value] of Object.entries(PROPERTIES)) {
      cfg.modResults = cfg.modResults.filter(
        (item) => !(item.type === 'property' && item.key === key),
      );
      cfg.modResults.push({ type: 'property', key, value });
    }
    return cfg;
  });
};
