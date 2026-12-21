const { withAppBuildGradle } = require("expo/config-plugins");

const MARKER = "// @campusos-release-signing";

function withAndroidReleaseSigning(config) {
  const version = process.env.CAMPUSOS_ANDROID_VERSION;
  const versionCode = Number(process.env.CAMPUSOS_ANDROID_VERSION_CODE);
  if (version) config.version = version;
  if (Number.isInteger(versionCode) && versionCode > 0) {
    config.android = { ...config.android, versionCode };
  }

  return withAppBuildGradle(config, (modConfig) => {
    let contents = modConfig.modResults.contents;
    if (contents.includes(MARKER)) return modConfig;

    const signingConfigs = contents.indexOf("    signingConfigs {");
    const buildTypes = contents.indexOf("    buildTypes {");
    const release = contents.indexOf("        release {", buildTypes);
    const debugSigning = contents.indexOf("signingConfig signingConfigs.debug", release);
    if (
      signingConfigs < 0 ||
      release < 0 ||
      debugSigning < 0 ||
      debugSigning > contents.indexOf("\n        }", release)
    ) {
      throw new Error("Could not find the generated Android release signing configuration");
    }

    contents = `${contents.slice(0, signingConfigs)}${contents
      .slice(signingConfigs)
      .replace(
        "    signingConfigs {",
        `    signingConfigs {\n        ${MARKER}\n        release {\n            def keystorePath = System.getenv('ANDROID_KEYSTORE_PATH')\n            if (keystorePath) {\n                storeFile file(keystorePath)\n                storePassword System.getenv('ANDROID_KEYSTORE_PASSWORD')\n                keyAlias System.getenv('ANDROID_KEY_ALIAS')\n                keyPassword System.getenv('ANDROID_KEY_PASSWORD')\n            }\n        }`,
      )}`;

    const releaseOffset = contents.indexOf(
      "        release {",
      contents.indexOf("    buildTypes {"),
    );
    const releaseSigning = contents.indexOf("signingConfig signingConfigs.debug", releaseOffset);
    contents = `${contents.slice(0, releaseSigning)}signingConfig signingConfigs.release${contents.slice(releaseSigning + "signingConfig signingConfigs.debug".length)}`;
    modConfig.modResults.contents = contents;
    return modConfig;
  });
}

module.exports = withAndroidReleaseSigning;
