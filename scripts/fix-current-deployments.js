import mongoose from "mongoose";

import Deployment from "../models/Deployment.js";

import connectDatabase from "../config/database.js";

/*
-------------------------------------------------------
FIX DUPLICATE CURRENT DEPLOYMENTS
-------------------------------------------------------
*/

async function fixCurrentDeployments() {
  await connectDatabase();

  console.log(
    "Scanning current deployment states..."
  );

  /*
  -------------------------------------------------------
  FIND PROJECTS WITH CURRENT DEPLOYMENTS
  -------------------------------------------------------
  */

  const projects =
    await Deployment.aggregate([
      {
        $match: {
          isCurrent:
            true,

          isDeleted:
            false,
        },
      },

      {
        $group: {
          _id:
            "$project",

          deployments: {
            $push: {
              id:
                "$_id",

              finishedAt:
                "$finishedAt",

              createdAt:
                "$createdAt",
            },
          },

          count: {
            $sum:
              1,
          },
        },
      },

      {
        $match: {
          count: {
            $gt:
              1,
          },
        },
      },
    ]);

  console.log(
    `Found ${projects.length} projects with duplicate current deployments.`
  );

  /*
  -------------------------------------------------------
  FIX EACH PROJECT
  -------------------------------------------------------
  */

  for (
    const project of projects
  ) {
    const deployments =
      project.deployments.sort(
        (a, b) => {
          const aTime =
            new Date(
              a.finishedAt ||
              a.createdAt
            ).getTime();

          const bTime =
            new Date(
              b.finishedAt ||
              b.createdAt
            ).getTime();

          return bTime - aTime;
        }
      );

    const keepDeployment =
      deployments[0];

    const removeCurrentFrom =
      deployments
        .slice(1)
        .map(
          (deployment) =>
            deployment.id
        );

    await Deployment.updateMany(
      {
        _id: {
          $in:
            removeCurrentFrom,
        },
      },
      {
        $set: {
          isCurrent:
            false,
        },
      }
    );

    console.log(
      `Project ${project._id}: keeping deployment ${keepDeployment.id} as current.`
    );
  }

  console.log(
    "Current deployment cleanup completed."
  );
}

/*
-------------------------------------------------------
RUN
-------------------------------------------------------
*/

fixCurrentDeployments()
  .then(async () => {
    await mongoose.disconnect();

    process.exit(0);
  })
  .catch(async (error) => {
    console.error(
      "Current deployment cleanup failed:",
      error
    );

    await mongoose.disconnect();

    process.exit(1);
  });