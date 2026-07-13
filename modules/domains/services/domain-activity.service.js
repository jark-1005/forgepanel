import AppError from "../../../utils/AppError.js";

import domainActivityRepository from "../repositories/domain-activity.repository.js";

import {
  DOMAIN_ACTIVITY_ACTION_VALUES,
  DOMAIN_ACTIVITY_STATUS_VALUES,
  DOMAIN_ACTIVITY_ACTOR_TYPE_VALUES,
  DOMAIN_ACTIVITY_ACTOR_TYPES,
  DOMAIN_ACTIVITY_PAGINATION,
} from "../constants/domain-activity.constants.js";

class DomainActivityService {
  _assertAction(action) {
    if (
      !action ||
      !DOMAIN_ACTIVITY_ACTION_VALUES.includes(
        action
      )
    ) {
      throw new AppError(
        "Invalid domain activity action.",
        400
      );
    }
  }

  _assertStatus(status) {
    if (
      !status ||
      !DOMAIN_ACTIVITY_STATUS_VALUES.includes(
        status
      )
    ) {
      throw new AppError(
        "Invalid domain activity status.",
        400
      );
    }
  }

  _assertActorType(actorType) {
    if (
      !actorType ||
      !DOMAIN_ACTIVITY_ACTOR_TYPE_VALUES.includes(
        actorType
      )
    ) {
      throw new AppError(
        "Invalid domain activity actor type.",
        400
      );
    }
  }

  _normalizePagination({
    page,
    limit,
  } = {}) {
    const normalizedPage =
      Number.parseInt(
        page,
        10
      );

    const normalizedLimit =
      Number.parseInt(
        limit,
        10
      );

    const safePage =
      Number.isInteger(
        normalizedPage
      ) &&
      normalizedPage > 0
        ? normalizedPage
        : DOMAIN_ACTIVITY_PAGINATION.DEFAULT_PAGE;

    const safeLimit =
      Number.isInteger(
        normalizedLimit
      ) &&
      normalizedLimit > 0
        ? Math.min(
            normalizedLimit,
            DOMAIN_ACTIVITY_PAGINATION.MAX_LIMIT
          )
        : DOMAIN_ACTIVITY_PAGINATION.DEFAULT_LIMIT;

    return {
      page: safePage,
      limit: safeLimit,
    };
  }

  _cloneSnapshot(value) {
    if (
      value === null ||
      value === undefined
    ) {
      return null;
    }

    if (
      typeof value.toObject ===
      "function"
    ) {
      return structuredClone(
        value.toObject()
      );
    }

    return structuredClone(
      value
    );
  }

  _normalizeActor(
    actorType,
    actor
  ) {
    if (
      actorType ===
        DOMAIN_ACTIVITY_ACTOR_TYPES.USER &&
      !actor
    ) {
      throw new AppError(
        "User actor is required for user domain activity.",
        400
      );
    }

    if (
      actorType !==
      DOMAIN_ACTIVITY_ACTOR_TYPES.USER
    ) {
      return null;
    }

    return actor._id || actor;
  }

  _normalizeFilters({
    action = null,
    status = null,
    actorType = null,
  } = {}) {
    if (action) {
      this._assertAction(
        action
      );
    }

    if (status) {
      this._assertStatus(
        status
      );
    }

    if (actorType) {
      this._assertActorType(
        actorType
      );
    }

    return {
      action,
      status,
      actorType,
    };
  }

  async record({
    server,
    domain,
    domainName,
    action,
    status,
    actorType,
    actor = null,
    previousState = null,
    newState = null,
    reason = null,
    metadata = null,
  }) {
    if (!server) {
      throw new AppError(
        "Domain activity server is required.",
        400
      );
    }

    if (!domain) {
      throw new AppError(
        "Domain activity domain is required.",
        400
      );
    }

    if (
      !domainName ||
      typeof domainName !==
        "string"
    ) {
      throw new AppError(
        "Domain activity domain name is required.",
        400
      );
    }

    this._assertAction(
      action
    );

    this._assertStatus(
      status
    );

    this._assertActorType(
      actorType
    );

    const normalizedActor =
      this._normalizeActor(
        actorType,
        actor
      );

    return domainActivityRepository.create({
      server:
        server._id || server,

      domain:
        domain._id || domain,

      domainName:
        domainName
          .trim()
          .toLowerCase(),

      action,

      status,

      actorType,

      actor:
        normalizedActor,

      previousState:
        this._cloneSnapshot(
          previousState
        ),

      newState:
        this._cloneSnapshot(
          newState
        ),

      reason:
        reason || null,

      metadata:
        this._cloneSnapshot(
          metadata
        ),
    });
  }

  async listByDomain(
    domainId,
    query = {}
  ) {
    const pagination =
      this._normalizePagination(
        query
      );

    const filters =
      this._normalizeFilters(
        query
      );

    const options = {
      ...filters,
      ...pagination,
    };

    const [
      activities,
      total,
    ] = await Promise.all([
      domainActivityRepository
        .listByDomain(
          domainId,
          options
        ),

      domainActivityRepository
        .countByDomain(
          domainId,
          filters
        ),
    ]);

    const totalPages =
      total === 0
        ? 0
        : Math.ceil(
            total /
              pagination.limit
          );

    return {
      activities,

      pagination: {
        page:
          pagination.page,

        limit:
          pagination.limit,

        total,

        totalPages,

        hasNextPage:
          pagination.page <
          totalPages,

        hasPreviousPage:
          pagination.page > 1 &&
          totalPages > 0,
      },
    };
  }

  async listByServer(
    serverId,
    query = {}
  ) {
    const pagination =
      this._normalizePagination(
        query
      );

    const filters =
      this._normalizeFilters(
        query
      );

    const options = {
      ...filters,
      ...pagination,
    };

    const [
      activities,
      total,
    ] = await Promise.all([
      domainActivityRepository
        .listByServer(
          serverId,
          options
        ),

      domainActivityRepository
        .countByServer(
          serverId,
          filters
        ),
    ]);

    const totalPages =
      total === 0
        ? 0
        : Math.ceil(
            total /
              pagination.limit
          );

    return {
      activities,

      pagination: {
        page:
          pagination.page,

        limit:
          pagination.limit,

        total,

        totalPages,

        hasNextPage:
          pagination.page <
          totalPages,

        hasPreviousPage:
          pagination.page > 1 &&
          totalPages > 0,
      },
    };
  }
}

export default new DomainActivityService();