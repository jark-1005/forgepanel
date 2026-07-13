import monitoringService from "../services/monitoring.service.js";
import { successResponse } from "../../../utils/response.js";

class MonitoringController {
  /**
   * Get Live Metrics
   */
  async collect(req, res, next) {
    try {
      const metrics =
        await monitoringService.collect(
          req.params.serverId
        );

      return successResponse(
        res,
        metrics,
        "Live metrics fetched successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Save Snapshot
   */
  async snapshot(req, res, next) {
    try {
      const snapshot =
        await monitoringService.snapshot(
          req.params.serverId
        );

      return successResponse(
        res,
        snapshot,
        "Monitoring snapshot saved successfully.",
        201
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Latest Snapshot
   */
  async latest(req, res, next) {
    try {
      const monitoring =
        await monitoringService.latest(
          req.params.serverId
        );

      return successResponse(
        res,
        monitoring
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Monitoring History
   */
  async history(req, res, next) {
    try {
      const limit =
        Number(req.query.limit) || 60;

      const history =
        await monitoringService.history(
          req.params.serverId,
          limit
        );

      return successResponse(
        res,
        history
      );
    } catch (error) {
      next(error);
    }
  }
}

export default new MonitoringController();