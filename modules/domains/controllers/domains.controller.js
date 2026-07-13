import domainsService from "../services/domains.service.js";

import domainActivityService from "../services/domain-activity.service.js";
import { domainLogsService } from "../services/domain-logs.service.js";

import { successResponse } from "../../../utils/response.js";
class DomainsController {
  async list(req, res, next) {
    try {
      const data = await domainsService.list(
        req.params.serverId,
        req.user
      );

      return successResponse(
        res,
        data,
        "Domains fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }
async activity(
  req,
  res,
  next
) {
  try {
    /*
    |--------------------------------------------------------------------------
    | DOMAIN OWNERSHIP CHECK
    |--------------------------------------------------------------------------
    |
    | Activity history must not expose a Domain that the authenticated user
    | does not own.
    |
    */

    await domainsService.get(
      req.params.domainId,
      req.user
    );

    const data =
      await domainActivityService
        .listByDomain(
          req.params.domainId,
          req.query
        );

    return successResponse(
      res,
      data,
      "Domain activity fetched successfully."
    );
  } catch (error) {
    next(error);
  }
}
  async get(req, res, next) {
    try {
      const data = await domainsService.get(
        req.params.domainId,
        req.user
      );

      return successResponse(
        res,
        data,
        "Domain fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async create(req, res, next) {
    try {
      const {
        projectId,
        domain,
        type,
        mode,
        documentRoot,
        proxyHost,
        proxyPort,
        redirectTo,
        isPrimary,
      } = req.body;

      const data = await domainsService.create(
        req.params.serverId,
        {
          projectId,
          domain,
          type,
          mode,
          documentRoot,
          proxyHost,
          proxyPort,
          redirectTo,
          isPrimary,
        },
        req.user
      );

      return successResponse(
        res,
        data,
        "Domain created successfully.",
        201
      );
    } catch (error) {
      next(error);
    }
  }

async update(req, res, next) {
  try {
    const {
      domain,
      mode,
      documentRoot,
      proxyHost,
      proxyPort,
      redirectTo,
      isPrimary,
    } = req.body;

    const data =
      await domainsService.update(
        req.params.domainId,
        {
          domain,
          mode,
          documentRoot,
          proxyHost,
          proxyPort,
          redirectTo,
          isPrimary,
        },
        req.user
      );

    return successResponse(
      res,
      data,
      "Domain updated successfully."
    );
  } catch (error) {
    next(error);
  }
}
  async remove(req, res, next) {
    try {
      const data = await domainsService.remove(
        req.params.domainId,
        req.user
      );

      return successResponse(
        res,
        data,
        "Domain removed successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async enable(req, res, next) {
    try {
      const data = await domainsService.enable(
        req.params.domainId,
        req.user
      );

      return successResponse(
        res,
        data,
        "Domain enabled successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async disable(req, res, next) {
    try {
      const data = await domainsService.disable(
        req.params.domainId,
        req.user
      );

      return successResponse(
        res,
        data,
        "Domain disabled successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async testConfig(req, res, next) {
    try {
      const data = await domainsService.testConfig(
        req.params.domainId,
        req.user
      );

      return successResponse(
        res,
        data,
        "Nginx configuration tested successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async readConfig(req, res, next) {
    try {
      const data = await domainsService.readConfig(
        req.params.domainId,
        req.user
      );

      return successResponse(
        res,
        data,
        "Nginx configuration fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async runtimeStatus(req, res, next) {
    try {
      const data = await domainsService.runtimeStatus(
        req.params.domainId,
        req.user
      );

      return successResponse(
        res,
        data,
        "Domain runtime status fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }


  async checkHealth(
    req,
    res,
    next
  ) {
    try {
      const data =
        await domainsService.checkHealth(
          req.params.domainId,
          req.user
        );

      return successResponse(
        res,
        data,
        "Domain runtime health checked successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async repairRuntime(
    req,
    res,
    next
  ) {
    try {
      const data =
        await domainsService.repairRuntime(
          req.params.domainId,
          req.user
        );

      return successResponse(
        res,
        data,
        "Domain runtime repaired successfully."
      );
    } catch (error) {
      next(error);
    }
  }



  async retry(req, res, next) {
  try {
    const data =
      await domainsService.retry(
        req.params.domainId,
        req.user
      );

    return successResponse(
      res,
      data,
      "Domain retry completed successfully."
    );
  } catch (error) {
    next(error);
  }
}



  /*
  |--------------------------------------------------------------------------
  | DOMAIN TRAFFIC METRICS OVERVIEW
  |--------------------------------------------------------------------------
  |
  | GET /api/domains/domain/:domainId/metrics
  |
  */

  async metrics(
    req,
    res,
    next
  ) {
    try {
      const data =
        await domainsService.metrics(
          req.params.domainId,
          req.query,
          req.user
        );

      return successResponse(
        res,
        data,
        "Domain traffic metrics fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async metricsTimeline(
    req,
    res,
    next
  ) {
    try {
      const data =
        await domainsService.metricsTimeline(
          req.params.domainId,
          req.query,
          req.user
        );

      return successResponse(
        res,
        data,
        "Domain traffic timeline fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async metricsStatus(
    req,
    res,
    next
  ) {
    try {
      const data =
        await domainsService.metricsStatus(
          req.params.domainId,
          req.query,
          req.user
        );

      return successResponse(
        res,
        data,
        "Domain traffic status distribution fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  async metricsPaths(
    req,
    res,
    next
  ) {
    try {
      const data =
        await domainsService.metricsPaths(
          req.params.domainId,
          req.query,
          req.user
        );

      return successResponse(
        res,
        data,
        "Domain top traffic paths fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }
  /*
  |--------------------------------------------------------------------------
  | DOMAIN LOGS
  |--------------------------------------------------------------------------
  |
  | GET /api/domains/domain/:domainId/logs
  |
  */

  async logs(
    req,
    res,
    next
  ) {
    try {
      const data =
        await domainLogsService.getLogs(
          req.params.domainId,
          req.user,
          req.query
        );

      return successResponse(
        res,
        data,
        "Domain logs fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | DOMAIN LOG TAIL
  |--------------------------------------------------------------------------
  |
  | GET /api/domains/domain/:domainId/logs/tail
  |
  */

  async logsTail(
    req,
    res,
    next
  ) {
    try {
      const data =
        await domainLogsService.getTail(
          req.params.domainId,
          req.user,
          req.query
        );

      return successResponse(
        res,
        data,
        "Domain log tail fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | DOMAIN LOG SUMMARY
  |--------------------------------------------------------------------------
  |
  | GET /api/domains/domain/:domainId/logs/summary
  |
  */

  async logsSummary(
    req,
    res,
    next
  ) {
    try {
      const data =
        await domainLogsService.getSummary(
          req.params.domainId,
          req.user
        );

      return successResponse(
        res,
        data,
        "Domain log summary fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }




}

export default new DomainsController();