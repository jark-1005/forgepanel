export { default as controller } from "./controllers/monitoring.controller.js";
export { default as service } from "./services/monitoring.service.js";
export { default as repository } from "./repositories/monitoring.repository.js";
import monitoringSocket from "./sockets/monitoring.socket.js";

export default function registerMonitoring(io) {
    monitoringSocket(io);
}