export {
  default as controller,
} from "./controllers/filesystem.controller.js";

export {
  default as service,
} from "./services/filesystem.service.js";

export {
  default as repository,
} from "./repositories/filesystem.repository.js";

import filesystemRoutes from "./routes/filesystem.routes.js";

export default {
  path: "/filesystem",
  router: filesystemRoutes,
};