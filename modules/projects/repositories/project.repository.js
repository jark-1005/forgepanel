import Project from "../../../models/Project.js";

class ProjectRepository {
  /**
   * Create
   */
  async create(data) {
    return Project.create(data);
  }
async findByWorkspace(workspaceId) {
  return Project.find({
    workspace: workspaceId,
    isDeleted: false,
  })
    .populate("server")
    .populate("createdBy")
    .sort({
      createdAt: -1,
    });
}

async findByWorkspaceAndId(
  workspaceId,
  projectId
) {
  return Project.findOne({
    _id: projectId,
    workspace: workspaceId,
    isDeleted: false,
  });
}
/**
 * Find By Organization
 */
async findByOrganization(
  organizationId
) {
  return Project.find({
    organization: organizationId,
    isDeleted: false,
  })
    .populate("server")
    .sort({
      createdAt: -1,
    });
}

/**
 * Find By Organization + Workspace
 */
async findByOrganizationAndWorkspace(
  organizationId,
  workspaceId
) {
  return Project.find({
    organization: organizationId,
    workspace: workspaceId,
    isDeleted: false,
  })
    .populate("server")
    .sort({
      createdAt: -1,
    });
}

/**
 * Find By Organization + Workspace + ID
 */
async findByOrganizationWorkspaceAndId(
  organizationId,
  workspaceId,
  projectId
) {
  return Project.findOne({
    _id: projectId,
    organization: organizationId,
    workspace: workspaceId,
    isDeleted: false,
  }).populate("server");
}
/**
 * Find By Server + Organization + Workspace
 */
async findByServerAndWorkspace(
  serverId,
  organizationId,
  workspaceId
) {
  return Project.find({
    server: serverId,
    organization: organizationId,
    workspace: workspaceId,
    isDeleted: false,
  })
    .populate("server")
    .populate("createdBy")
    .sort({
      createdAt: -1,
    });
}
/**
 * Count By Workspace
 */
async countByWorkspace(
  workspaceId
) {
  return Project.countDocuments({
    workspace: workspaceId,
    isDeleted: false,
  });
}
async countByWorkspace(workspaceId) {
  return Project.countDocuments({
    workspace: workspaceId,
    isDeleted: false,
  });
}
  /**
   * Find by ID
   */
  async findById(id) {
    return Project.findOne({
      _id: id,
      isDeleted: false,
    });
  }

  /**
   * Find by Slug
   */
  async findBySlug(slug) {
    return Project.findOne({
      slug,
      isDeleted: false,
    });
  }

  /**
   * Find by PM2 Name
   */
  async findByPm2Name(pm2Name) {
    return Project.findOne({
      pm2Name,
      isDeleted: false,
    });
  }

  /**
   * Get All Projects
   */
  async findAll(filter = {}) {
    return Project.find({
      isDeleted: false,
      ...filter,
    })
      .populate("server")
      .populate("createdBy")
      .sort({
        createdAt: -1,
      });
  }

  /**
   * Get Projects by Server
   */
  async findByServer(serverId) {
    return Project.find({
      server: serverId,
      isDeleted: false,
    }).sort({
      createdAt: -1,
    });
  }

  /**
   * Update
   */
  async update(id, data) {
    return Project.findOneAndUpdate(
      {
        _id: id,
        isDeleted: false,
      },
      data,
      {
        new: true,
        runValidators: true,
      }
    );
  }

   /**
   * Atomically acquire deployment lock
   */
  async acquireDeploymentLock(id) {
    return Project.findOneAndUpdate(
      {
        _id: id,
        isDeleted: false,
        deploymentLocked: false,
      },
      {
        $set: {
          deploymentLocked: true,
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );
  }

  /**
   * Release deployment lock
   */
  async releaseDeploymentLock(id) {
    return Project.findOneAndUpdate(
      {
        _id: id,
        isDeleted: false,
      },
      {
        $set: {
          deploymentLocked: false,
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );
  }

  /**
   * Soft Delete
   */
  async softDelete(id) {
    return Project.findByIdAndUpdate(
      id,
      {
        isDeleted: true,
        deletedAt: new Date(),
      },
      {
        new: true,
      }
    );
  }



  /*
-------------------------------------------------------
FIND PROJECT FOR WEBHOOK
-------------------------------------------------------
*/

async findWebhookProject(id) {
  return Project.findOne({
    _id:
      id,

    isDeleted:
      false,
  })
    .select(
      "+webhookSecret"
    );
}
  /**
   * Hard Delete
   */
  async delete(id) {
    return Project.findByIdAndDelete(id);
  }

  /**
   * Count
   */
  async count(filter = {}) {
    return Project.countDocuments({
      isDeleted: false,
      ...filter,
    });
  }

  /**
   * Exists
   */
  async exists(id) {
    return Project.exists({
      _id: id,
      isDeleted: false,
    });
  }

  /**
   * Update Status
   */
  async updateStatus(id, status) {
    return Project.findByIdAndUpdate(
      id,
      {
        status,
      },
      {
        new: true,
      }
    );
  }

  /**
   * Update Deployment
   */
  async updateDeployment(id, data) {
    return Project.findByIdAndUpdate(
      id,
      data,
      {
        new: true,
      }
    );
  }
}

export default new ProjectRepository();