export {
  default as controller,
} from "./controllers/webhooks.controller.js";

export {
  default as service,
} from "./services/webhooks.service.js";

export {
  default as repository,
} from "./repositories/webhooks.repository.js";

import webhooksRoutes from "./routes/webhooks.routes.js";

export default {
  path:
    "/webhooks",

  router:
    webhooksRoutes,
};