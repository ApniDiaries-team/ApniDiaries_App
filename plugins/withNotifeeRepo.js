const { withProjectBuildGradle } = require('@expo/config-plugins');

module.exports = (config) =>
  withProjectBuildGradle(config, (cfg) => {
    const marker = '@notifee/react-native/android/libs';
    if (!cfg.modResults.contents.includes(marker)) {
      cfg.modResults.contents = cfg.modResults.contents.replace(
        /allprojects\s*\{\s*repositories\s*\{/,
        (match) =>
          `${match}\n        maven { url "$rootDir/../node_modules/${marker}" }`
      );
    }
    return cfg;
  });