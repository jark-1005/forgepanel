import DeploymentLog from "../../../models/DeploymentLog.js";
import DeploymentLogCounter from "../../../models/DeploymentLogCounter.js";
class DeploymentLogRepository {
  /*
  -------------------------------------------------------
  CREATE LOG
  -------------------------------------------------------
  */

  async create(data) {
    return DeploymentLog.create(
      data
    );
  }

  /*
  -------------------------------------------------------
  GET NEXT SEQUENCE
  -------------------------------------------------------
  */

/*
-------------------------------------------------------
GET NEXT SEQUENCE ATOMICALLY
-------------------------------------------------------
*/

async getNextSequence(
  deploymentId
) {
  const counter =
    await DeploymentLogCounter
      .findOneAndUpdate(
        {
          deployment:
            deploymentId,
        },
        {
          $inc: {
            sequence:
              1,
          },
        },
        {
          new:
            true,

          upsert:
            true,

          setDefaultsOnInsert:
            true,
        }
      );

  return counter.sequence;
}

  /*
  -------------------------------------------------------
  FIND DEPLOYMENT LOGS
  -------------------------------------------------------
  */

  async findByDeployment(
    deploymentId,
    options = {}
  ) {
    const limit =
      Math.min(
        Math.max(
          Number(
            options.limit ||
            500
          ),
          1
        ),
        2000
      );

    const afterSequence =
      Number(
        options.afterSequence ||
        0
      );

    const filter = {
      deployment:
        deploymentId,
    };

    if (
      afterSequence > 0
    ) {
      filter.sequence = {
        $gt:
          afterSequence,
      };
    }

    return DeploymentLog.find(
      filter
    )
      .sort({
        sequence:
          1,
      })
      .limit(
        limit
      )
      .lean();
  }

  /*
  -------------------------------------------------------
  DELETE DEPLOYMENT LOGS
  -------------------------------------------------------
  */

  async deleteByDeployment(
    deploymentId
  ) {
    return DeploymentLog.deleteMany({
      deployment:
        deploymentId,
    });
  }
}

export default new DeploymentLogRepository();