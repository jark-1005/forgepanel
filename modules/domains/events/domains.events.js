// domains.events.js

import { EventEmitter } from "node:events";
import constants from "../constants/domains.constants.js";

class DomainEventBus extends EventEmitter {}

const domainEvents = new DomainEventBus();

export const DOMAIN_EVENTS = constants.EVENTS;
export default domainEvents;
