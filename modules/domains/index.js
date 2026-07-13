export { default as controller } from "./controllers/domains.controller.js";
export { default as service } from "./services/domains.service.js";
export { default as repository } from "./repositories/domains.repository.js";
export { default as routes } from "./routes/domains.routes.js";
export { default as validator } from "./validators/domains.validator.js";
export { default as constants } from "./constants/domains.constants.js";
export { default as events, DOMAIN_EVENTS } from "./events/domains.events.js";
export { registerDomainSocket } from "./sockets/domains.socket.js";
