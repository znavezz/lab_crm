/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = config => ({
  type: "widget",
  name: "Lab Status",
  icon: "assets/icon.png",
  entitlements: {
    "com.apple.security.application-groups": ["group.com.labcrm.presence.widget"],
  },
  colors: {
    accent: "#5D90D4",
    inLab: "#4CAF50",
    workingFromHome: "#2196F3",
    out: "#9E9E9E",
  },
});