import Domain from "../../../models/Domain.js";

class DomainsRepository {
  async create(data) {
    return Domain.create(data);
  }
async listByWorkspace(
  workspaceId
) {
  return Domain.find({
    workspace: workspaceId,
  })
    .populate("project")
    .sort({
      createdAt: -1,
    });
}

async findByWorkspaceAndId(
  workspaceId,
  domainId
) {
  return Domain.findOne({
    _id: domainId,
    workspace: workspaceId,
  }).populate("project");
}
async listByOrganizationAndWorkspace(
  organizationId,
  workspaceId
) {
  return Domain.find({
    organization: organizationId,
    workspace: workspaceId,
  })
    .populate("project")
    .sort({
      createdAt: -1,
    });
}

async findByOrganizationWorkspaceAndId(
  organizationId,
  workspaceId,
  domainId
) {
  return Domain.findOne({
    _id: domainId,
    organization: organizationId,
    workspace: workspaceId,
  }).populate("project");
}

async countByOrganizationWorkspace(
  organizationId,
  workspaceId
) {
  return Domain.countDocuments({
    organization: organizationId,
    workspace: workspaceId,
  });
}
async countByWorkspace(
  workspaceId
) {
  return Domain.countDocuments({
    workspace: workspaceId,
  });
}
async list(
  organizationId,
  workspaceId,
  serverId
) {
  return Domain.find({
    organization: organizationId,
    workspace: workspaceId,
    server: serverId,
  })
    .populate("project")
    .sort({
      createdAt: -1,
    });
}

async findById(
  organizationId,
  workspaceId,
  domainId
) {
  return Domain.findOne({
    _id: domainId,
    organization: organizationId,
    workspace: workspaceId,
  }).populate("project");
}

async findByServerAndDomain(
  organizationId,
  workspaceId,
  serverId,
  domain
) {
  return Domain.findOne({
    organization: organizationId,
    workspace: workspaceId,
    server: serverId,
    domain: domain.toLowerCase(),
  });
}

  async update(
    domainId,
    updates
  ) {
    return Domain.findOneAndUpdate(
  {
    _id: domainId,
    organization: organizationId,
    workspace: workspaceId,
  },
  {
    $set: updates,
  },
  {
    new: true,
    runValidators: true,
  }
).populate("project")
  }

async delete(
  organizationId,
  workspaceId,
  domainId
) {
  return Domain.findOneAndDelete({
    _id: domainId,
    organization: organizationId,
    workspace: workspaceId,
  });
}

async countByServer(
  organizationId,
  workspaceId,
  serverId
) {
  return Domain.countDocuments({
    organization: organizationId,
    workspace: workspaceId,
    server: serverId,
  });
}

  async findRuntimeHealthCandidates(
    staleBefore,
    limit = 100
  ) {
    return Domain.find({
      status: {
        $in: [
          "active",
          "disabled",
        ],
      },

      $or: [
        {
          runtimeHealthStatus:
            "unchecked",
        },

        {
          runtimeHealthStatus: {
            $exists: false,
          },
        },

        {
          runtimeHealthCheckedAt:
            null,
        },

        {
          runtimeHealthCheckedAt: {
            $lte: staleBefore,
          },
        },
      ],
    })
      .sort({
        runtimeHealthCheckedAt: 1,

        createdAt: 1,
      })
      .limit(limit);
  }
}

export default new DomainsRepository();