// pm2.events.js

import { EventEmitter } from "node:events";
import constants from "../constants/pm2.constants.js";

class PM2EventBus extends EventEmitter {}

const pm2Events = new PM2EventBus();

export const PM2_EVENTS = constants.EVENTS;
export default pm2Events;
