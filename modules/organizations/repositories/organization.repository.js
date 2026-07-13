import Organization from "../../../models/Organization.js";

class OrganizationRepository {
  async create(payload, session = null) {
    const organization = new Organization(payload);

    return session
      ? organization.save({ session })
      : organization.save();
  }

  async findById(id) {
    return Organization.findById(id)
      .populate("owner", "-password")
      .populate("members.user", "-password");
  }

  async findBySlug(slug) {
    return Organization.findOne({
      slug: slug.toLowerCase(),
    });
  }

  async findByOwner(ownerId) {
    return Organization.find({
      owner: ownerId,
    }).sort({
      createdAt: -1,
    });
  }

  async findByMember(userId) {
    return Organization.find({
      "members.user": userId,
      "members.status": "ACTIVE",
    }).sort({
      createdAt: -1,
    });
  }

  async list(filter = {}, options = {}) {
    const {
      page = 1,
      limit = 20,
      sort = { createdAt: -1 },
      populate = false,
    } = options;

    const query = Organization.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit);

    if (populate) {
      query
        .populate("owner", "-password")
        .populate("members.user", "-password");
    }

    return query;
  }

  async count(filter = {}) {
    return Organization.countDocuments(filter);
  }

  async update(id, payload, session = null) {
    return Organization.findByIdAndUpdate(
      id,
      payload,
      {
        new: true,
        runValidators: true,
        session,
      }
    );
  }

  async delete(id, session = null) {
    return Organization.findByIdAndDelete(
      id,
      {
        session,
      }
    );
  }

  async existsBySlug(slug) {
    return Organization.exists({
      slug: slug.toLowerCase(),
    });
  }

  async existsById(id) {
    return Organization.exists({
      _id: id,
    });
  }

  async addMember(organizationId, member, session = null) {
    return Organization.findByIdAndUpdate(
      organizationId,
      {
        $push: {
          members: member,
        },
      },
      {
        new: true,
        session,
      }
    );
  }

  async removeMember(organizationId, userId, session = null) {
    return Organization.findByIdAndUpdate(
      organizationId,
      {
        $pull: {
          members: {
            user: userId,
          },
        },
      },
      {
        new: true,
        session,
      }
    );
  }

  async updateMemberRole(
    organizationId,
    userId,
    role,
    session = null
  ) {
    return Organization.findOneAndUpdate(
      {
        _id: organizationId,
        "members.user": userId,
      },
      {
        $set: {
          "members.$.role": role,
        },
      },
      {
        new: true,
        session,
      }
    );
  }
}

export default new OrganizationRepository();