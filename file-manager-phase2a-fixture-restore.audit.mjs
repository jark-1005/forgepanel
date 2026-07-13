import "dotenv/config";

import mongoose from "mongoose";

import User from "./models/User.js";

import projectRuntimeService from "./modules/projects/services/project-runtime.service.js";

import sshManager from "./integrations/ssh/ssh.manager.js";

const PROJECT_ID =
  "6a4bc5b2997b97b0a772e866";

const EMAIL =
  "admin@forgepanel.local";

const quoteShellArgument = (value) =>
  `'${String(value).replaceAll("'", `'\\''`)}'`;

const run = async () => {
  try {
    await mongoose.connect(
      process.env.MONGO_URI
    );

    const user =
      await User.findOne({
        email: EMAIL,
      });

    if (!user) {
      throw new Error(
        "Audit user was not found."
      );
    }

    const runtimeContext =
      await projectRuntimeService
        .getRuntimeContext(
          PROJECT_ID,
          user
        );

    const deploymentPath =
      runtimeContext.project
        ?.deploymentPath;

    if (!deploymentPath) {
      throw new Error(
        "Project deployment path is missing."
      );
    }

    const root =
      quoteShellArgument(
        deploymentPath
      );

    const command = [
      `ROOT=${root}`,
      'ROOT_REAL=$(realpath -- "$ROOT") || exit 47',
      'cd -- "$ROOT_REAL" || exit 47',
      'rm -f -- escape-directory escape-passwd internal-link',
      'ln -s -- /etc escape-directory || exit 60',
      'ln -s -- /etc/passwd escape-passwd || exit 61',
      'ln -s -- package.json internal-link || exit 62',
      'printf "FIXTURE_RESTORE_OK\\n"',
      'find "$ROOT_REAL" -mindepth 1 -maxdepth 1 \\( -name "escape-directory" -o -name "escape-passwd" -o -name "internal-link" \\) -printf "%y %p -> %l\\n"',
    ].join("; ");

    const result =
      await sshManager.executeStream(
        runtimeContext.server,
        command
      );

    console.log(
      "SUCCESS:",
      result.success
    );

    console.log(
      "EXIT CODE:",
      result.code
    );

    console.log("");
    console.log("STDOUT:");
    console.log(result.stdout);

    if (result.stderr) {
      console.log("");
      console.log("STDERR:");
      console.log(result.stderr);
    }

    if (!result.success) {
      throw new Error(
        `Fixture restore failed with exit code ${result.code}.`
      );
    }

    if (
      !result.stdout.includes(
        "FIXTURE_RESTORE_OK"
      )
    ) {
      throw new Error(
        "Fixture restore marker missing."
      );
    }
  } finally {
    sshManager.disconnectAll();

    await mongoose.disconnect();
  }
};

run()
  .then(() => {
    process.exitCode = 0;
  })
  .catch((error) => {
    console.error(error);

    process.exitCode = 1;
  });
