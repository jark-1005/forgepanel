import mongoose from "mongoose";

import connectDatabase from "../config/database.js";

import Domain from "../models/Domain.js";

async function run() {
  try {
    await connectDatabase();

    const domain =
      await Domain.findOne({
        domain:
          "domain-test.kloop.in",
      });

    if (!domain) {
      throw new Error(
        "Test domain not found."
      );
    }

    console.log(
      "BEFORE:",
      {
        id:
          domain.id,

        domain:
          domain.domain,

        mode:
          domain.mode,

        proxyHost:
          domain.proxyHost,

        proxyPort:
          domain.proxyPort,

        status:
          domain.status,
      }
    );

    domain.mode =
      "proxy";

    domain.proxyHost =
      domain.proxyHost ||
      "127.0.0.1";

    domain.proxyPort =
      domain.proxyPort ||
      5000;

    await domain.save();

    const updated =
      await Domain.findById(
        domain.id
      );

    console.log(
      "AFTER:",
      {
        id:
          updated.id,

        domain:
          updated.domain,

        mode:
          updated.mode,

        proxyHost:
          updated.proxyHost,

        proxyPort:
          updated.proxyPort,

        status:
          updated.status,
      }
    );
  } catch (error) {
    console.error(
      "DOMAIN MODE MIGRATION FAILED:",
      error
    );

    process.exitCode =
      1;
  } finally {
    await mongoose.disconnect();
  }
}

run();