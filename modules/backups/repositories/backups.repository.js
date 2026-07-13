import Backup from "../../../models/Backup.js";

class BackupRepository {
  async create(data) {
    return Backup.create(data);
  }

  async findAll(
    organizationId,
    workspaceId,
    filter
) {
   return Backup.find({
  organization: organizationId,
  workspace: workspaceId,
  isDeleted: false,
  ...filter,
})
  .populate("project")
  .populate("server")
  .populate("createdBy")
  .sort({
    createdAt: -1,
  });
     
  }

  async findById(
    organizationId,
    workspaceId,
    id
) {
   return Backup.findOne({
  _id: id,
  organization: organizationId,
  workspace: workspaceId,
  isDeleted: false,
})
  .populate("project")
  .populate("server")
  .populate("createdBy");
      
  }

async findByProject(
  organizationId,
  workspaceId,
  projectId
) {
  return Backup.find({
    organization: organizationId,
    workspace: workspaceId,
    project: projectId,
    isDeleted: false,
  })
    .populate("project")
    .populate("server")
    .populate("createdBy")
    .sort({
      createdAt: -1,
    });
}

async update(
  organizationId,
  workspaceId,
  id,
  data
) {
  return Backup.findOneAndUpdate(
    {
      _id: id,
      organization: organizationId,
      workspace: workspaceId,
      isDeleted: false,
    },
    data,
    {
      new: true,
      runValidators: true,
    }
  );
}
async softDelete(
  organizationId,
  workspaceId,
  id
) {
  return Backup.findOneAndUpdate(
    {
      _id: id,
      organization: organizationId,
      workspace: workspaceId,
      isDeleted: false,
    },
    {
      isDeleted: true,
      deletedAt: new Date(),
    },
    {
      new: true,
      runValidators: true,
    }
  );
}
/*
-------------------------------------------------------
FIND LATEST COMPLETED PROJECT BACKUP
-------------------------------------------------------
*/

async findLatestCompletedProjectBackup(
  organizationId,
  workspaceId,
  projectId
) {
  return Backup.findOne({
    organization: organizationId,
    workspace: workspaceId,
    project: projectId,
    type: "project",
    method: "before-deployment",
    status: "completed",
    isDeleted: false,
  }).sort({
    createdAt: -1,
  });
}
async deleteMany(
  organizationId,
  workspaceId,
  filter = {}
) {
  return Backup.deleteMany({
    organization: organizationId,
    workspace: workspaceId,
    ...filter,
  });
}
}

export default new BackupRepository();