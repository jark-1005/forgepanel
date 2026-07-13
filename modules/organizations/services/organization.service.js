import slugify from "slugify";
import organizationRepository from "../repositories/organization.repository.js";

class OrganizationService {
  async createOrganization(userId, payload) {
    const name = payload.name.trim();

    let slug =
      payload.slug ||
      slugify(name, {
        lower: true,
        strict: true,
        trim: true,
      });

    const slugExists =
      await organizationRepository.existsBySlug(slug);

    if (slugExists) {
      slug = `${slug}-${Date.now()}`;
    }

    const organization =
      await organizationRepository.create({
        name,
        slug,
        owner: userId,

        members: [
          {
            user: userId,
            role: "OWNER",
            status: "ACTIVE",
            joinedAt: new Date(),
          },
        ],
      });

    return organization;
  }

  async getOrganization(id) {
    const organization =
      await organizationRepository.findById(id);

    if (!organization) {
      throw new Error("Organization not found.");
    }

    return organization;
  }

  async listOrganizations(userId) {
    return organizationRepository.findByMember(userId);
  }

  async updateOrganization(id, payload) {
    const organization =
      await organizationRepository.findById(id);

    if (!organization) {
      throw new Error("Organization not found.");
    }

    if (
      payload.name &&
      payload.name !== organization.name
    ) {
      organization.name = payload.name;
    }

    if (payload.settings) {
      organization.settings = {
        ...organization.settings.toObject(),
        ...payload.settings,
      };
    }

    return organizationRepository.update(
      id,
      {
        name: organization.name,
        settings: organization.settings,
      }
    );
  }

  async deleteOrganization(id) {
    const organization =
      await organizationRepository.findById(id);

    if (!organization) {
      throw new Error("Organization not found.");
    }

    return organizationRepository.delete(id);
  }

  async addMember(
    organizationId,
    userId,
    role = "MEMBER"
  ) {
    return organizationRepository.addMember(
      organizationId,
      {
        user: userId,
        role,
        status: "ACTIVE",
        joinedAt: new Date(),
      }
    );
  }

  async removeMember(
    organizationId,
    userId
  ) {
    return organizationRepository.removeMember(
      organizationId,
      userId
    );
  }

  async changeMemberRole(
    organizationId,
    userId,
    role
  ) {
    return organizationRepository.updateMemberRole(
      organizationId,
      userId,
      role
    );
  }

  async getBySlug(slug) {
    return organizationRepository.findBySlug(slug);
  }

  async exists(id) {
    return organizationRepository.existsById(id);
  }
}

export default new OrganizationService();