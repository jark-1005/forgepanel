import DeploymentPolicy from "../../../models/DeploymentPolicy.js";

class DeploymentPolicyRepository {
  /*
  -------------------------------------------------------
  CREATE
  -------------------------------------------------------
  */

  async create(data) {
    return DeploymentPolicy.create(
      data
    );
  }

  /*
  -------------------------------------------------------
  FIND BY PROJECT
  -------------------------------------------------------
  */

  async findByProject(
    projectId
  ) {
    return DeploymentPolicy.findOne({
      project:
        projectId,

      isDeleted:
        false,
    });
  }

  /*
  -------------------------------------------------------
  FIND OR CREATE
  -------------------------------------------------------
  */

  async findOrCreate(
    projectId,
    data = {}
  ) {
    const existingPolicy =
      await this.findByProject(
        projectId
      );

    if (
      existingPolicy
    ) {
      return existingPolicy;
    }

    try {
      return await DeploymentPolicy.create({
        ...data,

        project:
          projectId,
      });
    } catch (error) {
      if (
        error?.code ===
        11000
      ) {
        return this.findByProject(
          projectId
        );
      }

      throw error;
    }
  }

  /*
  -------------------------------------------------------
  UPDATE BY PROJECT
  -------------------------------------------------------
  */

  async updateByProject(
    projectId,
    data
  ) {
    return DeploymentPolicy.findOneAndUpdate(
      {
        project:
          projectId,

        isDeleted:
          false,
      },
      {
        $set:
          data,
      },
      {
        new:
          true,

        runValidators:
          true,
      }
    );
  }

  /*
  -------------------------------------------------------
  UPSERT
  -------------------------------------------------------
  */

  async upsert(
    projectId,
    data
  ) {
    return DeploymentPolicy.findOneAndUpdate(
      {
        project:
          projectId,

        isDeleted:
          false,
      },
      {
        $set:
          data,

        $setOnInsert: {
          project:
            projectId,
        },
      },
      {
        new:
          true,

        upsert:
          true,

        runValidators:
          true,

        setDefaultsOnInsert:
          true,
      }
    );
  }

  /*
  -------------------------------------------------------
  FIND ENABLED POLICIES
  -------------------------------------------------------
  */

  async findEnabled() {
    return DeploymentPolicy.find({
      enabled:
        true,

      isDeleted:
        false,
    });
  }

  /*
  -------------------------------------------------------
  SOFT DELETE
  -------------------------------------------------------
  */

  async softDelete(
    projectId
  ) {
    return DeploymentPolicy.findOneAndUpdate(
      {
        project:
          projectId,

        isDeleted:
          false,
      },
      {
        $set: {
          isDeleted:
            true,

          deletedAt:
            new Date(),
        },
      },
      {
        new:
          true,
      }
    );
  }
}

export {
  DeploymentPolicyRepository,
};

export default new DeploymentPolicyRepository();