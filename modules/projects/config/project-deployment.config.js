/* -------------------------------------------------------
 * PROJECT DEPLOYMENT CONFIG
 * ----------------------------------------------------- */

const projectDeploymentConfig = {
  git: {
    commandTimeoutMs: 15000,

    defaultRemote: "origin",

    maxCommitMessageLength: 500,
  },

  dependencies: {
    commandTimeoutMs: 300000,

    supportedPackageManagers: [
      "npm",
      "pnpm",
      "yarn",
    ],

    lockfiles: {
      npm: "package-lock.json",

      pnpm: "pnpm-lock.yaml",

      yarn: "yarn.lock",
    },

    installCommands: {
      npm: [
        "ci",
      ],

      pnpm: [
        "install",
        "--frozen-lockfile",
      ],

      yarn: [
        "install",
        "--frozen-lockfile",
      ],
    },

    maxOutputLength: 20000,
  },


   build: {
    commandTimeoutMs: 300000,

    scriptName: "build",

    maxOutputLength: 20000,
  },
};

export default projectDeploymentConfig;