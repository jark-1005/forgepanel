export { default as controller } from "./controllers/backups.controller.js";
export { default as service } from "./services/backups.service.js";
export { default as repository } from "./repositories/backups.repository.js";
import backupsSocket from "./sockets/backups.socket.js";

export default function register(io) {
    backupsSocket(io);
}