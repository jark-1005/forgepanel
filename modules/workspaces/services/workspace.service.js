import slugify from "slugify";

import workspaceRepository from "../repositories/workspace.repository.js";
import organizationRepository from "../../organizations/repositories/organization.repository.js";

import AppError from "../../../utils/AppError.js";

class WorkspaceService {
  async createWorkspace(
    organizationId,
    payload
  ) {
    const organization =
      await organizationRepository.findById(
        organizationId
      );

    if (!organization) {
      throw new AppError(
        "Organization not found.",
        404
      );
    }

    const name = payload.name.trim();

    let slug =
      payload.slug ||
      slugify(name, {
        lower: true,
        strict: true,
        trim: true,
      });

    const slugExists =
      await workspaceRepository.existsBySlug(
        organizationId,
        slug
      );

    if (slugExists) {
      slug = `${slug}-${Date.now()}`;
    }

    return workspaceRepository.create({
      organization: organizationId,

      name,

      slug,

      description:
        payload.description || "",

      settings: {
        ...payload.settings,
      },
    });
  }

  async getWorkspace(id) {
    const workspace =
      await workspaceRepository.findById(id);

    if (!workspace) {
      throw new AppError(
        "Workspace not found.",
        404
      );
    }

    return workspace;
  }

  async listWorkspaces(
    organizationId
  ) {
    return workspaceRepository.findByOrganization(
      organizationId
    );
  }

  async updateWorkspace(
    workspaceId,
    payload
  ) {
    const workspace =
      await workspaceRepository.findById(
        workspaceId
      );

    if (!workspace) {
      throw new AppError(
        "Workspace not found.",
        404
      );
    }

    return workspaceRepository.update(
      workspaceId,
      {
        ...(payload.name && {
          name: payload.name,
        }),

        ...(payload.description !==
          undefined && {
          description:
            payload.description,
        }),

        ...(payload.settings && {
          settings: {
            ...workspace.settings.toObject(),
            ...payload.settings,
          },
        }),
      }
    );
  }

  async deleteWorkspace(
    workspaceId
  ) {
    const workspace =
      await workspaceRepository.findById(
        workspaceId
      );

    if (!workspace) {
      throw new AppError(
        "Workspace not found.",
        404
      );
    }

    return workspaceRepository.archive(
      workspaceId
    );
  }

  async getWorkspaceBySlug(
    organizationId,
    slug
  ) {
    return workspaceRepository.findBySlug(
      organizationId,
      slug
    );
  }

  async exists(workspaceId) {
    return workspaceRepository.existsById(
      workspaceId
    );
  }
}

export default new WorkspaceService();