import "dotenv/config";

import mongoose from "mongoose";

import User from "./models/User.js";

import projectRuntimeService from "./modules/projects/services/project-runtime.service.js";

import sshManager from "./integrations/ssh/ssh.manager.js";

const PROJECT_ID =
  "6a4bc5b2997b97b0a772e866";

const EMAIL =
  "admin@forgepanel.local";

const run = async () => {
  try {
    await mongoose.connect(
      process.env.MONGO_URI
    );

    const user = await User.findOne({
      email: EMAIL,
    });

    if (!user) {
      throw new Error(
        "Controlled audit user not found."
      );
    }

    const context =
      await projectRuntimeService
        .getRuntimeContext(
          PROJECT_ID,
          user
        );

    const root =
      context.project.deploymentPath;

    const command = [
      `ROOT='${root}'`,
      'rm -f -- "$ROOT/src/audit.txt"',
      'rmdir -- "$ROOT/src" 2>/dev/null || exit 51',
      'rm -f -- "$ROOT/internal-link"',
      'rm -f -- "$ROOT/escape-passwd"',
      'rm -f -- "$ROOT/escape-directory"',
      'rm -f -- "$ROOT/oversized-audit.bin"',
      'printf "CLEANUP_OK\\n"',
      'find "$ROOT" -mindepth 1 -maxdepth 1 -printf "%y\\0%s\\0%f\\0"',
    ].join("; ");

    const result =
      await sshManager.executeStream(
        context.server,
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

    if (!result.success) {
      console.log("");
      console.log("STDERR:");
      console.log(result.stderr);

      throw new Error(
        "Controlled cleanup command failed."
      );
    }

    const separator =
      result.stdout.indexOf("\n");

    if (separator === -1) {
      throw new Error(
        "Cleanup verification output is invalid."
      );
    }

    const marker =
      result.stdout.slice(
        0,
        separator
      );

    const metadata =
      result.stdout.slice(
        separator + 1
      );

    if (marker !== "CLEANUP_OK") {
      throw new Error(
        "Cleanup marker missing."
      );
    }

    const parts =
      metadata.length > 0
        ? metadata.split("\0")
        : [];

    const records = [];

    for (
      let index = 0;
      index + 2 < parts.length;
      index += 3
    ) {
      const type = parts[index];
      const size = Number.parseInt(
        parts[index + 1],
        10
      );
      const name = parts[index + 2];

      if (!name) {
        continue;
      }

      records.push({
        type,
        size,
        name,
      });
    }

    console.log("");
    console.log("ROOT RECORDS:");
    console.table(records);

    const names =
      records
        .map((record) => record.name)
        .sort();

    const expected = [
      "package.json",
      "server.js",
    ];

    const rootRestored =
      names.length === expected.length &&
      expected.every(
        (name, index) =>
          names[index] === name
      );

    if (!rootRestored) {
      console.error("");
      console.error(
        "ROOT RESTORE VERIFICATION FAILED"
      );

      console.error(
        "ACTUAL:",
        names
      );

      console.error(
        "EXPECTED:",
        expected
      );

      process.exitCode = 1;

      return;
    }

    console.log("");
    console.log(
      "CONTROLLED AUDIT ARTIFACT CLEANUP PASSED"
    );

    console.log(
      "DEPLOYMENT ROOT RESTORED"
    );
  } catch (error) {
    console.error(error);

    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
