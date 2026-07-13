import {
  EventEmitter,
} from "node:events";

/*
|--------------------------------------------------------------------------
| DNS EVENTS
|--------------------------------------------------------------------------
*/

export const DNS_EVENTS = {
  DOMAIN_CHECK_STARTED:
    "dns:domain:check-started",

  DOMAIN_UPDATED:
    "dns:domain:updated",

  SERVER_CHECK_STARTED:
    "dns:server:check-started",

  SERVER_CHECK_COMPLETED:
    "dns:server:check-completed",
};

/*
|--------------------------------------------------------------------------
| DNS EVENT BUS
|--------------------------------------------------------------------------
*/

const dnsEvents =
  new EventEmitter();

dnsEvents.setMaxListeners(
  50
);

export default dnsEvents;