import webhookService from "../services/webhooks.service.js";

import {
  successResponse,
} from "../../../utils/response.js";

class WebhookController {
  /*
  -------------------------------------------------------
  HANDLE WEBHOOK
  -------------------------------------------------------
  */

  async handle(
    req,
    res,
    next
  ) {
    try {
      const result =
        await webhookService.process({
          projectId:
            req.validated.projectId,

          headers:
            req.headers,

          payload:
            req.body,

          rawBody:
            req.rawBody,
        });

      return successResponse(
        res,
        result,
        result.deployed
          ? "Webhook deployment queued successfully."
          : "Webhook processed successfully.",
        202
      );
    } catch (error) {
      next(error);
    }
  }
}

export default new WebhookController();