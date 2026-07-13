import crypto from "node:crypto";

import mongoose from "mongoose";

import Deployment from "../../../models/Deployment.js";

import DEPLOYMENT_CONSTANTS from "../constants/deployments.constants.js";

import {
  DEPLOYMENT_CLAIM_STATES,
  DEPLOYMENT_RELEASE_STATES,
} from "../constants/deployment-operations.constants.js";

class DeploymentRepository {
  /*
  -------------------------------------------------------
  CREATE
  -------------------------------------------------------
  */

  async create(data) {
    return Deployment.create(
      data
    );
  }

  /*
  -------------------------------------------------------
  FIND INTERRUPTED DEPLOYMENTS
  -------------------------------------------------------
  */

  async findInterruptedDeployments() {
    return Deployment.find({
      isDeleted:
        false,

      status: {
        $in: [
          "queued",
          "running",
        ],
      },
    }).sort({
      createdAt:
        1,
    });
  }

  /*
  -------------------------------------------------------
  FIND STALE CLAIMED DEPLOYMENTS
  -------------------------------------------------------
  */

  async findStaleClaimedDeployments({
    staleBefore,
  }) {
    if (
      !staleBefore
    ) {
      throw new TypeError(
        "Stale claim lookup requires a stale-before timestamp."
      );
    }

    return Deployment.find({
      isDeleted:
        false,

      status:
        "running",

      claimState:
        DEPLOYMENT_CLAIM_STATES
          .CLAIMED,

      $or: [
        {
          heartbeatAt: {
            $lt:
              staleBefore,
          },
        },

        {
          heartbeatAt:
            null,

          claimedAt: {
            $lt:
              staleBefore,
          },
        },
      ],
    }).sort({
      claimedAt:
        1,
    });
  }

  /*
  -------------------------------------------------------
  FIND BY ID
  -------------------------------------------------------
  */

  async findById(id) {
    return Deployment.findOne({
      _id:
        id,

      isDeleted:
        false,
    })
      .populate(
        "project"
      )
      .populate(
        "server"
      )
      .populate(
        "triggeredBy"
      )
      .populate(
        "rollbackDeployment"
      )
      .populate(
        "rollbackBackup"
      )
      .populate(
        "preDeploymentBackup"
      )
      .populate(
        "releaseBackup"
      )
      .populate(
        "previousDeployment"
      )
      .populate(
        "parentRelease"
      )
      .populate(
        "sourceDeployment"
      );
  }

  /*
  -------------------------------------------------------
  FIND ALL
  -------------------------------------------------------
  */

async findAll(
  organizationId,
  workspaceId,
  filter = {}
) {
  return Deployment.find({
    organization: organizationId,
    workspace: workspaceId,
    isDeleted: false,
    ...filter,
  })
    .populate("project")
    .populate("server")
    .populate("triggeredBy")
    .sort({
      createdAt: -1,
    });
}

  /*
  -------------------------------------------------------
  FIND ALL CURRENT DEPLOYMENTS
  -------------------------------------------------------
  */

  async findAllCurrent() {
    return Deployment.find({
      isCurrent:
        true,

      isDeleted:
        false,
    })
      .populate(
        "project"
      )
      .populate(
        "server"
      )
      .sort({
        createdAt:
          -1,
      });
  }

  /*
  -------------------------------------------------------
  FIND BY PROJECT
  -------------------------------------------------------
  */

async findByProject(
  organizationId,
  workspaceId,
  projectId
) {
  return Deployment.find({
    organization: organizationId,
    workspace: workspaceId,
    project: projectId,
    isDeleted: false,
  })
    .populate("server")
    .populate("triggeredBy")
    .sort({
      createdAt: -1,
    });
}

  /*
  -------------------------------------------------------
  FIND RELEASES BY PROJECT
  -------------------------------------------------------
  */

async findReleasesByProject(
  organizationId,
  workspaceId,
  projectId
) {
  return Deployment.find({
    organization: organizationId,
    workspace: workspaceId,
    project: projectId,
    releaseId: {
      $ne: "",
    },
    isDeleted: false,
  }).sort({
    releaseSequence: -1,
    createdAt: -1,
  });
}

  /*
  -------------------------------------------------------
  FIND RELEASE BY IDENTITY
  -------------------------------------------------------
  */

 async findByReleaseId(
  organizationId,
  workspaceId,
  releaseId
) {
  return Deployment.findOne({
    organization: organizationId,
    workspace: workspaceId,
    releaseId,
    isDeleted: false,
  });
}

  /*
  -------------------------------------------------------
  FIND BY IDEMPOTENCY KEY
  -------------------------------------------------------
  */

 async findByIdempotencyKey(
  organizationId,
  workspaceId,
  idempotencyKey
) {
  if (!idempotencyKey) {
    return null;
  }

  return Deployment.findOne({
    organization: organizationId,
    workspace: workspaceId,
    idempotencyKey,
    isDeleted: false,
  });
}

  /*
  -------------------------------------------------------
  FIND BY QUEUE JOB ID
  -------------------------------------------------------
  */

 async findByQueueJobId(
  organizationId,
  workspaceId,
  queueJobId
) {
  if (!queueJobId) {
    return null;
  }

  return Deployment.findOne({
    organization: organizationId,
    workspace: workspaceId,
    queueJobId,
    isDeleted: false,
  });
}

  /*
  -------------------------------------------------------
  FIND BY SERVER
  -------------------------------------------------------
  */

async findByServer(
  organizationId,
  workspaceId,
  serverId
) {
  return Deployment.find({
    organization: organizationId,
    workspace: workspaceId,
    server: serverId,
    isDeleted: false,
  })
    .populate("project")
    .populate("triggeredBy")
    .sort({
      createdAt: -1,
    });
}

  /*
  -------------------------------------------------------
  FIND LATEST
  -------------------------------------------------------
  */

async findLatest(
  organizationId,
  workspaceId,
  projectId
) {
  return Deployment.findOne({
    organization: organizationId,
    workspace: workspaceId,
    project: projectId,
    isDeleted: false,
  }).sort({
    deploymentNumber: -1,
  });
}

  /*
  -------------------------------------------------------
  FIND ACTIVE PROJECT OPERATION
  -------------------------------------------------------
  */

 async findActiveProjectOperation(
  organizationId,
  workspaceId,
  projectId
) {
  return Deployment.findOne({
    organization: organizationId,
    workspace: workspaceId,
    project: projectId,
    isDeleted: false,
    status: {
      $in: [
        "queued",
        "pending",
        "running",
      ],
    },
  }).sort({
    createdAt: 1,
  });
}
  /*
  -------------------------------------------------------
  CREATE CLAIM TOKEN
  -------------------------------------------------------
  */

  createClaimToken() {
    return crypto
      .randomBytes(
        24
      )
      .toString(
        "hex"
      );
  }

  /*
  -------------------------------------------------------
  CLAIM QUEUED DEPLOYMENT
  -------------------------------------------------------
  */

async claimQueued(
  organizationId,
  workspaceId,
  id,
  startedAt = new Date(),
  claimToken = this.createClaimToken()
) {
  return Deployment.findOneAndUpdate(
    {
      _id: id,
      organization: organizationId,
      workspace: workspaceId,
      isDeleted: false,
      status: "queued",
      claimState: {
        $in: [
          DEPLOYMENT_CLAIM_STATES.UNCLAIMED,
          DEPLOYMENT_CLAIM_STATES.RELEASED,
          DEPLOYMENT_CLAIM_STATES.STALE,
        ],
      },
    },
    {
      $set: {
        status: "running",
        startedAt,
        finishedAt: null,
        duration: 0,
        exitCode: null,
        errorMessage: "",
        claimState: DEPLOYMENT_CLAIM_STATES.CLAIMED,
        claimToken,
        claimedAt: startedAt,
        heartbeatAt: startedAt,
        claimReleasedAt: null,
      },
      $inc: {
        queueAttempt: 1,
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );
}

  /*
  -------------------------------------------------------
  UPDATE CLAIM HEARTBEAT
  -------------------------------------------------------
  */

async heartbeatClaim(
  organizationId,
  workspaceId,
  id,
  claimToken,
  heartbeatAt = new Date()
) {
  if (!claimToken) {
    return null;
  }

  return Deployment.findOneAndUpdate(
    {
      _id: id,
      organization: organizationId,
      workspace: workspaceId,
      isDeleted: false,
      status: "running",
      claimState: DEPLOYMENT_CLAIM_STATES.CLAIMED,
      claimToken,
    },
    {
      $set: {
        heartbeatAt,
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );
}

  /*
  -------------------------------------------------------
  RELEASE CLAIM
  -------------------------------------------------------
  */

async releaseClaim(
  organizationId,
  workspaceId,
  id,
  claimToken,
  releasedAt = new Date()
) {
  if (!claimToken) {
    return null;
  }

  return Deployment.findOneAndUpdate(
    {
      _id: id,
      organization: organizationId,
      workspace: workspaceId,
      isDeleted: false,
      claimState: DEPLOYMENT_CLAIM_STATES.CLAIMED,
      claimToken,
    },
    {
      $set: {
        claimState: DEPLOYMENT_CLAIM_STATES.RELEASED,
        claimToken: "",
        heartbeatAt: releasedAt,
        claimReleasedAt: releasedAt,
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );
}

  /*
  -------------------------------------------------------
  MARK CLAIM STALE
  -------------------------------------------------------
  */

async markClaimStale(
  organizationId,
  workspaceId,
  id,
  claimToken,
  staleAt = new Date()
) {
  return Deployment.findOneAndUpdate(
    {
      _id: id,
      organization: organizationId,
      workspace: workspaceId,
      isDeleted: false,
      status: "running",
      claimState: DEPLOYMENT_CLAIM_STATES.CLAIMED,
      claimToken,
    },
    {
      $set: {
        claimState: DEPLOYMENT_CLAIM_STATES.STALE,
        heartbeatAt: staleAt,
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );
}

  /*
  -------------------------------------------------------
  REQUEUE STALE CLAIM
  -------------------------------------------------------
  */

async requeueStaleClaim(
  organizationId,
  workspaceId,
  id,
  staleClaimToken,
  queuedAt = new Date()
) {
  return Deployment.findOneAndUpdate(
    {
      _id: id,
      organization: organizationId,
      workspace: workspaceId,
      isDeleted: false,
      status: "running",
      claimState: DEPLOYMENT_CLAIM_STATES.STALE,
      claimToken: staleClaimToken,
    },
    {
      $set: {
        status: "queued",
        claimState: DEPLOYMENT_CLAIM_STATES.UNCLAIMED,
        claimToken: "",
        claimedAt: null,
        heartbeatAt: null,
        claimReleasedAt: null,
        queuedAt,
        startedAt: null,
        finishedAt: null,
        duration: 0,
        exitCode: null,
        errorMessage: "",
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );
}

  /*
  -------------------------------------------------------
  CANCEL QUEUED DEPLOYMENT
  -------------------------------------------------------
  */

async cancelQueued(
  organizationId,
  workspaceId,
  id
) {
  const finishedAt = new Date();

  return Deployment.findOneAndUpdate(
    {
      _id: id,
      organization: organizationId,
      workspace: workspaceId,
      isDeleted: false,
      status: "queued",
    },
    {
      $set: {
        status: "cancelled",
        finishedAt,
        duration: 0,
        exitCode: null,
        errorMessage: "",
        claimState:
          DEPLOYMENT_CLAIM_STATES.RELEASED,
        claimToken: "",
        claimReleasedAt: finishedAt,
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );
}

  /*
  -------------------------------------------------------
  FIND SUCCESSFUL DEPLOYMENT
  -------------------------------------------------------
  */

async findSuccessfulById(
  organizationId,
  workspaceId,
  id
) {
  return Deployment.findOne({
    _id: id,
    organization: organizationId,
    workspace: workspaceId,
    status: "success",
    isDeleted: false,
  })
    .populate("project")
    .populate("server")
    .populate("triggeredBy")
    .populate("rollbackDeployment")
    .populate("previousDeployment")
    .populate("preDeploymentBackup")
    .populate("releaseBackup")
    .populate("rollbackBackup")
    .populate("parentRelease")
    .populate("sourceDeployment");
}

  /*
  -------------------------------------------------------
  FIND CURRENT LIVE DEPLOYMENT
  -------------------------------------------------------
  */

async findCurrentLiveByProject(
  organizationId,
  workspaceId,
  projectId
) {
  return Deployment.findOne({
    organization: organizationId,
    workspace: workspaceId,
    project: projectId,
    status: "success",
    isDeleted: false,
  }).sort({
    finishedAt: -1,
    createdAt: -1,
  });
}

  /*
  -------------------------------------------------------
  UPDATE
  -------------------------------------------------------
  */
async update(
  organizationId,
  workspaceId,
  id,
  data
) {
  return Deployment.findOneAndUpdate(
    {
      _id: id,
      organization: organizationId,
      workspace: workspaceId,
      isDeleted: false,
    },
    {
      $set: data,
    },
    {
      new: true,
      runValidators: true,
    }
  );
}

  /*
  -------------------------------------------------------
  UPDATE ACTIVE DEPLOYMENT
  -------------------------------------------------------
  */

 async updateActive(
  organizationId,
  workspaceId,
  id,
  data
) {
  return Deployment.findOneAndUpdate(
    {
      _id: id,
      organization: organizationId,
      workspace: workspaceId,
      isDeleted: false,
      status: {
        $in: [
          "queued",
          "pending",
          "running",
        ],
      },
    },
    {
      $set: data,
    },
    {
      new: true,
      runValidators: true,
    }
  );
}

  /*
  -------------------------------------------------------
  UPDATE TERMINAL DEPLOYMENT
  -------------------------------------------------------
  */

 async completeRunning(
  organizationId,
  workspaceId,
  id,
  claimToken,
  data
) {
  return Deployment.findOneAndUpdate(
    {
      _id: id,
      organization: organizationId,
      workspace: workspaceId,
      isDeleted: false,
      status: "running",
      claimState:
        DEPLOYMENT_CLAIM_STATES.CLAIMED,
      claimToken,
    },
    {
      $set: {
        ...data,
        claimState:
          DEPLOYMENT_CLAIM_STATES.RELEASED,
        claimToken: "",
        claimReleasedAt: new Date(),
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );
}

  /*
  -------------------------------------------------------
  FIND CURRENT DEPLOYMENT
  -------------------------------------------------------
  */

 async findCurrentByProject(
  organizationId,
  workspaceId,
  projectId
) {
  return Deployment.findOne({
    organization: organizationId,
    workspace: workspaceId,
    project: projectId,
    isCurrent: true,
    isDeleted: false,
  });
}
  /*
  -------------------------------------------------------
  MARK CURRENT DEPLOYMENT ATOMICALLY
  -------------------------------------------------------
  */

async markCurrent(
  organizationId,
  workspaceId,
  deploymentId,
  projectId,
  activatedAt = new Date()
) {
  const session =
    await mongoose.startSession();

  let currentDeployment =
    null;

  try {
    await session.withTransaction(
      async () => {
        /*
        -------------------------------------------------------
        LOAD TARGET DEPLOYMENT
        -------------------------------------------------------
        */

        const targetDeployment =
          await Deployment.findOne({
            _id: deploymentId,

            organization:
              organizationId,

            workspace:
              workspaceId,

            project:
              projectId,

            status:
              "success",

            isDeleted:
              false,
          }).session(session);

        if (!targetDeployment) {
          throw new Error(
            "Successful deployment could not be marked as current."
          );
        }

        /*
        -------------------------------------------------------
        RETIRE CURRENT RELEASE
        -------------------------------------------------------
        */

        await Deployment.updateMany(
          {
            organization:
              organizationId,

            workspace:
              workspaceId,

            project:
              projectId,

            isCurrent:
              true,

            isDeleted:
              false,

            _id: {
              $ne:
                targetDeployment._id,
            },
          },
          {
            $set: {
              isCurrent:
                false,

              releaseState:
                DEPLOYMENT_RELEASE_STATES.RETIRED,

              releaseRetiredAt:
                activatedAt,
            },
          },
          {
            session,
          }
        );

        /*
        -------------------------------------------------------
        ACTIVATE TARGET RELEASE
        -------------------------------------------------------
        */

        currentDeployment =
          await Deployment.findOneAndUpdate(
            {
              _id:
                targetDeployment._id,

              organization:
                organizationId,

              workspace:
                workspaceId,

              project:
                projectId,

              status:
                "success",

              isDeleted:
                false,
            },
            {
              $set: {
                isCurrent:
                  true,

                releaseState:
                  DEPLOYMENT_RELEASE_STATES.ACTIVE,

                releaseActivatedAt:
                  activatedAt,

                releaseRetiredAt:
                  null,
              },
            },
            {
              new:
                true,

              runValidators:
                true,

              session,
            }
          );

        if (!currentDeployment) {
          throw new Error(
            "Deployment current-state switch failed."
          );
        }
      },
      DEPLOYMENT_CONSTANTS.CURRENT_SWITCH_TRANSACTION
    );

    return currentDeployment;
  } finally {
    await session.endSession();
  }
}

  /*
  -------------------------------------------------------
  MARK RELEASE FAILED
  -------------------------------------------------------
  */

async markReleaseFailed(
  organizationId,
  workspaceId,
  id
) {
  return Deployment.findOneAndUpdate(
    {
      _id: id,
      organization: organizationId,
      workspace: workspaceId,
      isDeleted: false,
      isCurrent: false,
    },
    {
      $set: {
        releaseState: DEPLOYMENT_RELEASE_STATES.FAILED,
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );
}

  /*
  -------------------------------------------------------
  UPDATE STATUS
  -------------------------------------------------------
  */

async updateStatus(
  organizationId,
  workspaceId,
  id,
  status
) {
  return Deployment.findOneAndUpdate(
    {
      _id: id,
      organization: organizationId,
      workspace: workspaceId,
      isDeleted: false,
      status: {
        $nin: [
          "success",
          "failed",
          "cancelled",
        ],
      },
    },
    {
      $set: {
        status,
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );
}

  /*
  -------------------------------------------------------
  SOFT DELETE
  -------------------------------------------------------
  */

async softDelete(
  organizationId,
  workspaceId,
  id
) {
  return Deployment.findOneAndUpdate(
    {
      _id: id,
      organization: organizationId,
      workspace: workspaceId,
      isDeleted: false,
      isCurrent: false,
      status: {
        $nin: [
          "queued",
          "pending",
          "running",
        ],
      },
    },
    {
      $set: {
        isDeleted: true,
        deletedAt: new Date(),
      },
    },
    {
      new: true,
    }
  );
}

  /*
  -------------------------------------------------------
  COUNT
  -------------------------------------------------------
  */

async count(
  organizationId,
  workspaceId,
  filter = {}
) {
  return Deployment.countDocuments({
    organization: organizationId,
    workspace: workspaceId,
    isDeleted: false,
    ...filter,
  });
}

  /*
  -------------------------------------------------------
  EXISTS
  -------------------------------------------------------
  */

 async exists(
  organizationId,
  workspaceId,
  id
) {
  return Deployment.exists({
    _id: id,
    organization: organizationId,
    workspace: workspaceId,
    isDeleted: false,
  });
}
}

export {
  DeploymentRepository,
};

export default new DeploymentRepository();