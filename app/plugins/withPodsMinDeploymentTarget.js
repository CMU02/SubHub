/**
 * Pods 최소 배포 버전 보정 config plugin
 *
 * CocoaPods는 리소스 번들 타깃(예: Sentry-Sentry, GoogleMobileAdsResources)을
 * 각 pod의 podspec 최소 버전(9.0~13.4)으로 만든다. Xcode 26+는 iOS 15.0 미만
 * 배포 버전을 지원하지 않아 빌드가 실패하므로, post_install에서 앱 배포 버전보다
 * 낮은 pod 타깃만 앱 배포 버전으로 올린다.
 */
const { withDangerousMod } = require("expo/config-plugins");
const fs = require("fs");
const path = require("path");

const MARKER = "# @subhub/pods-min-deployment-target";
const ANCHOR = "  post_install do |installer|\n";

// react_native_post_install 이후(post_install 블록 끝)에 넣어 최종 값을 보장한다
const SNIPPET = `    ${MARKER}
    min_ios_target = podfile_properties['ios.deploymentTarget'] || '15.1'
    installer.pods_project.targets.each do |target|
      target.build_configurations.each do |build_config|
        current = build_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET']
        if current && Gem::Version.new(current) < Gem::Version.new(min_ios_target)
          build_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = min_ios_target
        end
      end
    end
`;

function addSnippet(podfile) {
  if (podfile.includes(MARKER)) return podfile;
  const start = podfile.indexOf(ANCHOR);
  const blockEnd = start === -1 ? -1 : podfile.indexOf("\n  end\n", start);
  if (blockEnd === -1) {
    throw new Error(
      "[withPodsMinDeploymentTarget] Podfile에서 post_install 블록을 찾지 못했습니다.",
    );
  }
  const insertAt = blockEnd + 1; // "  end" 줄 바로 앞
  return podfile.slice(0, insertAt) + SNIPPET + podfile.slice(insertAt);
}

const withPodsMinDeploymentTarget = (config) =>
  withDangerousMod(config, [
    "ios",
    async (cfg) => {
      const podfilePath = path.join(cfg.modRequest.platformProjectRoot, "Podfile");
      const podfile = fs.readFileSync(podfilePath, "utf8");
      fs.writeFileSync(podfilePath, addSnippet(podfile));
      return cfg;
    },
  ]);

module.exports = withPodsMinDeploymentTarget;
module.exports.addSnippet = addSnippet;
