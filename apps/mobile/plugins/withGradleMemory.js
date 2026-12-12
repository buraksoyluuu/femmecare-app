// Android derlemesinde R8 (küçültme) Crashlytics ile büyüyen kodda bellek yetmiyordu: Gradle yığınını büyüt.
const { withGradleProperties } = require('expo/config-plugins');

module.exports = function withGradleMemory(config) {
  return withGradleProperties(config, (c) => {
    const set = (key, value) => {
      const i = c.modResults.findIndex((p) => p.type === 'property' && p.key === key);
      if (i >= 0) c.modResults[i].value = value;
      else c.modResults.push({ type: 'property', key, value });
    };
    set('org.gradle.jvmargs', '-Xmx6g -XX:MaxMetaspaceSize=1536m -XX:+HeapDumpOnOutOfMemoryError -Dfile.encoding=UTF-8');
    return c;
  });
};
