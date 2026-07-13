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
      'mkdir -p "$ROOT/src"',
      'printf "ForgePanel controlled file audit\\n" > "$ROOT/src/audit.txt"',
      'rm -f "$ROOT/internal-link"',
      'rm -f "$ROOT/escape-passwd"',
      'rm -f "$ROOT/escape-directory"',
      'rm -f "$ROOT/oversized-audit.bin"',
      'ln -s "package.json" "$ROOT/internal-link"',
      'ln -s "/etc/passwd" "$ROOT/escape-passwd"',
      'ln -s "/etc" "$ROOT/escape-directory"',
      'dd if=/dev/zero of="$ROOT/oversized-audit.bin" bs=1048577 count=1 status=none',
      'printf "SETUP_OK\\n"',
      'find "$ROOT" -mindepth 1 -maxdepth 2 -printf "%y %p -> %l\\n" | sort',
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

    console.log("");
    console.log("STDOUT:");
    console.log(result.stdout);

    if (result.stderr) {
      console.log("");
      console.log("STDERR:");
      console.log(result.stderr);
    }

    if (!result.success) {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error(error);

    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();


