import projectRepository from "../repositories/project.repository.js";
import serverRepository from "../../servers/repositories/server.repository.js";
import AppError from "../../../utils/AppError.js";
import gitCredentialRepository from "../../git-credentials/repositories/git-credentials.repository.js";
class ProjectService {
  /**
   * Create Project
   */
/**
 * Create Project
 */
async create(data, currentUser) {
  const existingSlug =
    await projectRepository.findBySlug(
      data.slug
    );

  if (existingSlug) {
    throw new AppError(
      "Project slug already exists.",
      409
    );
  }

  const existingPm2 =
    await projectRepository.findByPm2Name(
      data.pm2Name
    );

  if (existingPm2) {
    throw new AppError(
      "PM2 name already exists.",
      409
    );
  }

  /*
  -------------------------------------------------------
  VALIDATE SERVER (TENANT SAFE)
  -------------------------------------------------------
  */

  const server =
    await serverRepository.findByOrganizationWorkspaceAndId(
      currentUser.organizationId,
      currentUser.workspaceId,
      data.server
    );

  if (!server) {
    throw new AppError(
      "Server not found.",
      404
    );
  }

  /*
  -------------------------------------------------------
  VALIDATE GIT CREDENTIAL
  -------------------------------------------------------
  */

  if (data.gitCredential) {
    const credential =
      await gitCredentialRepository.findById(
        data.gitCredential
      );

    if (!credential) {
      throw new AppError(
        "Git credential not found.",
        404
      );
    }

    if (
      !credential.user ||
      credential.user.toString() !==
        currentUser._id.toString()
    ) {
      throw new AppError(
        "You do not have access to this Git credential.",
        403
      );
    }
  }

  data.createdBy =
    currentUser._id;

  data.organization =
    currentUser.organizationId;

  data.workspace =
    currentUser.workspaceId;

  return projectRepository.create(
    data
  );
}

  /**
   * Get All Projects
   */
/**
 * Get All Projects
 */
async getAll(currentUser) {
  return projectRepository.findByOrganizationAndWorkspace(
    currentUser.organizationId,
    currentUser.workspaceId
  );
}

  /**
   * Get Project
   */
/**
 * Get Project
 */
async getById(
  id,
  currentUser
) {
  const project =
    await projectRepository.findByOrganizationWorkspaceAndId(
      currentUser.organizationId,
      currentUser.workspaceId,
      id
    );

  if (!project) {
    throw new AppError(
      "Project not found.",
      404
    );
  }

  return project;
}

  /**
   * Update Project
   */
/**
 * Update Project
 */
async update(
  id,
  data,
  currentUser
) {
  const project =
    await this.getById(
      id,
      currentUser
    );

  /*
  -------------------------------------------------------
  VALIDATE SLUG
  -------------------------------------------------------
  */

  if (
    data.slug &&
    data.slug !== project.slug
  ) {
    const exists =
      await projectRepository.findBySlug(
        data.slug
      );

    if (exists) {
      throw new AppError(
        "Project slug already exists.",
        409
      );
    }
  }

  /*
  -------------------------------------------------------
  VALIDATE PM2 NAME
  -------------------------------------------------------
  */

  if (
    data.pm2Name &&
    data.pm2Name !== project.pm2Name
  ) {
    const exists =
      await projectRepository.findByPm2Name(
        data.pm2Name
      );

    if (exists) {
      throw new AppError(
        "PM2 name already exists.",
        409
      );
    }
  }

  /*
  -------------------------------------------------------
  VALIDATE SERVER
  -------------------------------------------------------
  */

  if (data.server) {
    const server =
      await serverRepository.findByOrganizationWorkspaceAndId(
        currentUser.organizationId,
        currentUser.workspaceId,
        data.server
      );

    if (!server) {
      throw new AppError(
        "Server not found.",
        404
      );
    }
  }

  /*
  -------------------------------------------------------
  VALIDATE GIT CREDENTIAL
  -------------------------------------------------------
  */

  if (data.gitCredential) {
    const credential =
      await gitCredentialRepository.findById(
        data.gitCredential
      );

    if (!credential) {
      throw new AppError(
        "Git credential not found.",
        404
      );
    }

    if (
      !credential.user ||
      credential.user.toString() !==
        currentUser._id.toString()
    ) {
      throw new AppError(
        "You do not have access to this Git credential.",
        403
      );
    }
  }

  data.updatedBy =
    currentUser._id;

  data.organization =
    currentUser.organizationId;

  data.workspace =
    currentUser.workspaceId;

  return projectRepository.update(
    project._id,
    data
  );
}
  /**
   * Delete Project
   */
/**
 * Delete Project
 */
async delete(
  id,
  currentUser
) {
  const project =
    await this.getById(
      id,
      currentUser
    );

  return projectRepository.softDelete(
    project._id
  );
}

async updateByOrganizationWorkspace(
  organizationId,
  workspaceId,
  projectId,
  data
) {
  return Project.findOneAndUpdate(
    {
      _id: projectId,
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
  /**
   * Update Status
   */
  async updateStatus(id, status) {
    return projectRepository.updateStatus(
      id,
      status
    );
  }

  /**
   * Mark Deployment
   */
  async markDeployment(id) {
    return projectRepository.updateDeployment(
      id,
      {
        lastDeployment: new Date(),
      }
    );
  }

  /**
   * Get Projects By Server
   */
/**
 * Get Projects By Server
 */
async getByServer(
  serverId,
  currentUser
) {
  const server =
    await serverRepository.findByOrganizationWorkspaceAndId(
      currentUser.organizationId,
      currentUser.workspaceId,
      serverId
    );

  if (!server) {
    throw new AppError(
      "Server not found.",
      404
    );
  }

  return projectRepository.find({
    server: server._id,

    organization:
      currentUser.organizationId,

    workspace:
      currentUser.workspaceId,

    isDeleted: false,
  });
}
}

export default new ProjectService();