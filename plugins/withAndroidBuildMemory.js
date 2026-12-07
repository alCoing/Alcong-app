const { withGradleProperties } = require('expo/config-plugins');

/**
 * EAS Android 빌드 서버(4 vCPU, 16 GB)에서 Gradle이 메모리 부족으로 죽지 않게 합니다.
 * - Kotlin 컴파일 데몬은 따로 JVM을 띄우고, 정하지 않으면 Gradle과 같은 힙(4 GB)을 씁니다.
 * - 동시에 도는 작업 수를 줄여 C++ 컴파일러가 한꺼번에 메모리를 쓰지 않게 합니다.
 */
const PROPERTIES = {
  'kotlin.daemon.jvmargs': '-Xmx2g -XX:MaxMetaspaceSize=512m',
  'org.gradle.workers.max': '2',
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
