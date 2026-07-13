import Workspace from "../../../models/Workspace.js";

class WorkspaceRepository {
  async create(payload, session = null) {
    const workspace = new Workspace(payload);

    return session
      ? workspace.save({ session })
      : workspace.save();
  }

  async findById(id) {
    return Workspace.findById(id).populate(
      "organization"
    );
  }

  async findBySlug(
    organizationId,
    slug
  ) {
    return Workspace.findOne({
      organization: organizationId,
      slug: slug.toLowerCase(),
    });
  }

  async findByOrganization(
    organizationId
  ) {
    return Workspace.find({
      organization: organizationId,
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

    const query = Workspace.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit);

    if (populate) {
      query.populate("organization");
    }

    return query;
  }

  async count(filter = {}) {
    return Workspace.countDocuments(filter);
  }

  async update(
    id,
    payload,
    session = null
  ) {
    return Workspace.findByIdAndUpdate(
      id,
      payload,
      {
        new: true,
        runValidators: true,
        session,
      }
    );
  }

  async delete(
    id,
    session = null
  ) {
    return Workspace.findByIdAndDelete(
      id,
      {
        session,
      }
    );
  }

  async existsById(id) {
    return Workspace.exists({
      _id: id,
    });
  }

  async existsBySlug(
    organizationId,
    slug
  ) {
    return Workspace.exists({
      organization: organizationId,
      slug: slug.toLowerCase(),
    });
  }

  async archive(
    id,
    session = null
  ) {
    return Workspace.findByIdAndUpdate(
      id,
      {
        status: "ARCHIVED",
      },
      {
        new: true,
        session,
      }
    );
  }
}

export default new WorkspaceRepository();