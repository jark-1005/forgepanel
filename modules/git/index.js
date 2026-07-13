import gitRoutes from "./routes/git.routes.js";

export {
  default as controller,
} from "./controllers/git.controller.js";

export {
  default as service,
} from "./services/git.service.js";

export {
  default as repository,
} from "./repositories/git.repository.js";

export {
  default as events,
} from "./events/git.events.js";

export {
  default as socket,
} from "./sockets/git.socket.js";

export default {
  path:
    "/git",

  router:
    gitRoutes,
};