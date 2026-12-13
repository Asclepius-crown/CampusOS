const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");
const {
  AndroidConfig,
  IOSConfig,
  createRunOncePlugin,
  withAndroidManifest,
  withAppBuildGradle,
  withDangerousMod,
  withXcodeProject,
} = require("expo/config-plugins");

const PLUGIN_NAME = "with-ocria-offline";
const GRADLE_MARKER = "// @ocria-offline-assets";

const OCRIA_ASSET_FILES = [
  "det.onnx",
  "det.meta.asset",
  "router.onnx",
  "rec_latin.onnx",
  "rec_latin.charset.asset",
  "rec_latin.meta.asset",
  "LICENSE.asset",
  "liteparse_wasm.js",
  "liteparse_wasm_bg.wasm",
];

const NETWORK_SECURITY_CONFIG_XML = `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <domain-config cleartextTrafficPermitted="true">
    <domain includeSubdomains="false">127.0.0.1</domain>
    <domain includeSubdomains="false">localhost</domain>
  </domain-config>
</network-security-config>
`;

const DEBUG_NETWORK_SECURITY_CONFIG_XML = `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <base-config cleartextTrafficPermitted="true" />
</network-security-config>
`;

const GRADLE_SYNC_SNIPPET = `
${GRADLE_MARKER}
tasks.register("syncOcriaAssets", Sync) {
    from(layout.projectDirectory.dir("../../assets/ocria"))
    into(layout.projectDirectory.dir("src/main/assets/ocria"))
}
tasks.matching {
    it.name == "preBuild" || ((it.name.startsWith("merge") || it.name.startsWith("generate")) && it.name.endsWith("Assets"))
}.configureEach {
    dependsOn("syncOcriaAssets")
}
`;

function withOcriaAndroidManifest(config) {
  return withAndroidManifest(config, (modConfig) => {
    const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(modConfig.modResults);
    mainApplication.$["android:networkSecurityConfig"] = "@xml/network_security_config";
    return modConfig;
  });
}

function withOcriaNetworkSecurityFile(config) {
  return withDangerousMod(config, [
    "android",
    async (modConfig) => {
      const platformRoot = modConfig.modRequest.platformProjectRoot;
      const targets = [
        { dir: path.join(platformRoot, "app/src/main/res/xml"), xml: NETWORK_SECURITY_CONFIG_XML },
        {
          dir: path.join(platformRoot, "app/src/debug/res/xml"),
          xml: DEBUG_NETWORK_SECURITY_CONFIG_XML,
        },
        {
          dir: path.join(platformRoot, "app/src/debugOptimized/res/xml"),
          xml: DEBUG_NETWORK_SECURITY_CONFIG_XML,
        },
      ];
      for (const target of targets) {
        await fsp.mkdir(target.dir, { recursive: true });
        await fsp.writeFile(
          path.join(target.dir, "network_security_config.xml"),
          target.xml,
          "utf8",
        );
      }
      return modConfig;
    },
  ]);
}

function withOcriaAndroidGradle(config) {
  return withAppBuildGradle(config, (modConfig) => {
    if (!modConfig.modResults.contents.includes(GRADLE_MARKER)) {
      modConfig.modResults.contents = `${modConfig.modResults.contents.trimEnd()}\n${GRADLE_SYNC_SNIPPET}`;
    }
    return modConfig;
  });
}

function withOcriaIosAssets(config) {
  return withXcodeProject(config, async (modConfig) => {
    const projectRoot = modConfig.modRequest.projectRoot;
    const platformProjectRoot = modConfig.modRequest.platformProjectRoot;
    const sourceDir = path.join(projectRoot, "assets/ocria");
    const project = modConfig.modResults;

    IOSConfig.XcodeUtils.ensureGroupRecursively(project, "Resources");
    for (const fileName of OCRIA_ASSET_FILES) {
      const fullPath = path.join(sourceDir, fileName);
      if (!fs.existsSync(fullPath)) {
        throw new Error(`Missing OCRia asset at ${fullPath}. Run "pnpm run ensure:ocria" first.`);
      }
      const relativePath = path.relative(platformProjectRoot, fullPath);
      IOSConfig.XcodeUtils.addResourceFileToGroup({
        filepath: relativePath,
        groupName: "Resources",
        project,
        isBuildFile: true,
        verbose: false,
      });
    }
    return modConfig;
  });
}

function withOcriaOffline(config) {
  config = withOcriaAndroidManifest(config);
  config = withOcriaNetworkSecurityFile(config);
  config = withOcriaAndroidGradle(config);
  config = withOcriaIosAssets(config);
  return config;
}

module.exports = createRunOncePlugin(withOcriaOffline, PLUGIN_NAME, "1.0.0");
