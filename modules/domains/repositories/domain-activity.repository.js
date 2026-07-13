import DomainActivity from "../../../models/DomainActivity.js";

class DomainActivityRepository {
  async create(data) {
    return DomainActivity.create(data);
  }

  async listByDomain(
    domainId,
    {
      action = null,
      status = null,
      actorType = null,
      page = 1,
      limit = 25,
    } = {}
  ) {
    const query = {
      domain: domainId,
    };

    if (action) {
      query.action = action;
    }

    if (status) {
      query.status = status;
    }

    if (actorType) {
      query.actorType = actorType;
    }

    const skip = (page - 1) * limit;

    return DomainActivity.find(query)
      .populate("actor")
      .sort({
        createdAt: -1,
      })
      .skip(skip)
      .limit(limit);
  }

  async countByDomain(
    domainId,
    {
      action = null,
      status = null,
      actorType = null,
    } = {}
  ) {
    const query = {
      domain: domainId,
    };

    if (action) {
      query.action = action;
    }

    if (status) {
      query.status = status;
    }

    if (actorType) {
      query.actorType = actorType;
    }

    return DomainActivity.countDocuments(
      query
    );
  }

  async listByServer(
    serverId,
    {
      action = null,
      status = null,
      actorType = null,
      page = 1,
      limit = 25,
    } = {}
  ) {
    const query = {
      server: serverId,
    };

    if (action) {
      query.action = action;
    }

    if (status) {
      query.status = status;
    }

    if (actorType) {
      query.actorType = actorType;
    }

    const skip = (page - 1) * limit;

    return DomainActivity.find(query)
      .populate("actor")
      .sort({
        createdAt: -1,
      })
      .skip(skip)
      .limit(limit);
  }

  async countByServer(
    serverId,
    {
      action = null,
      status = null,
      actorType = null,
    } = {}
  ) {
    const query = {
      server: serverId,
    };

    if (action) {
      query.action = action;
    }

    if (status) {
      query.status = status;
    }

    if (actorType) {
      query.actorType = actorType;
    }

    return DomainActivity.countDocuments(
      query
    );
  }
}

export default new DomainActivityRepository();