import {
  EventEmitter,
} from "node:events";

export const SSL_EVENTS = {
  DOMAIN_CHECKING_DNS:
    "ssl:domain:checking-dns",

  DOMAIN_BLOCKED:
    "ssl:domain:blocked",

  DOMAIN_ISSUING:
    "ssl:domain:issuing",

  DOMAIN_RENEWING:
    "ssl:domain:renewing",

  DOMAIN_REVOKING:
    "ssl:domain:revoking",

  DOMAIN_UPDATED:
    "ssl:domain:updated",

  SERVER_RENEW_STARTED:
    "ssl:server:renew-started",

  SERVER_RENEW_COMPLETED:
    "ssl:server:renew-completed",
};

const sslEvents =
  new EventEmitter();

sslEvents.setMaxListeners(
  50
);

export default sslEvents;