import domainEvents, {
  DOMAIN_EVENTS,
} from "../events/domains.events.js";

import domainActivityService from "../services/domain-activity.service.js";

import {
  DOMAIN_ACTIVITY_ACTIONS,
  DOMAIN_ACTIVITY_STATUSES,
  DOMAIN_ACTIVITY_ACTOR_TYPES,
} from "../constants/domain-activity.constants.js";
/*
|--------------------------------------------------------------------------
| DOMAIN ACTIVITY EVENT MAP
|--------------------------------------------------------------------------
|
| Maps Domain lifecycle/runtime events to persistent audit actions.
|
| Domain events describe what happened.
| Domain Activity stores the permanent historical record.
|
*/

const EVENT_ACTIVITY_MAP =
  new Map([
    [
      DOMAIN_EVENTS.DOMAIN_CREATED,
      {
        action:
          DOMAIN_ACTIVITY_ACTIONS.CREATED,

        status:
          DOMAIN_ACTIVITY_STATUSES.SUCCESS,
      },
    ],

    [
      DOMAIN_EVENTS.DOMAIN_UPDATED,
      {
        action:
          DOMAIN_ACTIVITY_ACTIONS.UPDATED,

        status:
          DOMAIN_ACTIVITY_STATUSES.SUCCESS,
      },
    ],

    [
      DOMAIN_EVENTS.DOMAIN_ENABLED,
      {
        action:
          DOMAIN_ACTIVITY_ACTIONS.ENABLED,

        status:
          DOMAIN_ACTIVITY_STATUSES.SUCCESS,
      },
    ],

    [
      DOMAIN_EVENTS.DOMAIN_DISABLED,
      {
        action:
          DOMAIN_ACTIVITY_ACTIONS.DISABLED,

        status:
          DOMAIN_ACTIVITY_STATUSES.SUCCESS,
      },
    ],

    [
      DOMAIN_EVENTS.DOMAIN_REMOVING,
      {
        action:
          DOMAIN_ACTIVITY_ACTIONS.REMOVING,

        status:
          DOMAIN_ACTIVITY_STATUSES.PROCESSING,
      },
    ],

    [
      DOMAIN_EVENTS.DOMAIN_REMOVED,
      {
        action:
          DOMAIN_ACTIVITY_ACTIONS.REMOVED,

        status:
          DOMAIN_ACTIVITY_STATUSES.SUCCESS,
      },
    ],

    [
      DOMAIN_EVENTS.DOMAIN_REMOVE_FAILED,
      {
        action:
          DOMAIN_ACTIVITY_ACTIONS.REMOVE_FAILED,

        status:
          DOMAIN_ACTIVITY_STATUSES.FAILED,
      },
    ],

    [
      DOMAIN_EVENTS.DOMAIN_RETRYING,
      {
        action:
          DOMAIN_ACTIVITY_ACTIONS.RETRYING,

        status:
          DOMAIN_ACTIVITY_STATUSES.PROCESSING,
      },
    ],

    [
      DOMAIN_EVENTS.DOMAIN_RETRIED,
      {
        action:
          DOMAIN_ACTIVITY_ACTIONS.RETRIED,

        status:
          DOMAIN_ACTIVITY_STATUSES.SUCCESS,
      },
    ],

    [
      DOMAIN_EVENTS.DOMAIN_RETRY_FAILED,
      {
        action:
          DOMAIN_ACTIVITY_ACTIONS.RETRY_FAILED,

        status:
          DOMAIN_ACTIVITY_STATUSES.FAILED,
      },
    ],

    [
      DOMAIN_EVENTS.DOMAIN_HEALTHY,
      {
        action:
          DOMAIN_ACTIVITY_ACTIONS.HEALTH_CHECKED,

        status:
          DOMAIN_ACTIVITY_STATUSES.SUCCESS,
      },
    ],

    [
      DOMAIN_EVENTS.DOMAIN_HEALTH_DEGRADED,
      {
        action:
          DOMAIN_ACTIVITY_ACTIONS.HEALTH_CHECKED,

        status:
          DOMAIN_ACTIVITY_STATUSES.WARNING,
      },
    ],

    [
      DOMAIN_EVENTS.DOMAIN_RUNTIME_DRIFTED,
      {
        action:
          DOMAIN_ACTIVITY_ACTIONS.DRIFT_DETECTED,

        status:
          DOMAIN_ACTIVITY_STATUSES.WARNING,
      },
    ],

    [
      DOMAIN_EVENTS.DOMAIN_HEALTH_CHECK_FAILED,
      {
        action:
          DOMAIN_ACTIVITY_ACTIONS.HEALTH_CHECKED,

        status:
          DOMAIN_ACTIVITY_STATUSES.FAILED,
      },
    ],

    [
      DOMAIN_EVENTS.DOMAIN_REPAIRING,
      {
        action:
          DOMAIN_ACTIVITY_ACTIONS.REPAIRING,

        status:
          DOMAIN_ACTIVITY_STATUSES.PROCESSING,
      },
    ],

    [
      DOMAIN_EVENTS.DOMAIN_REPAIRED,
      {
        action:
          DOMAIN_ACTIVITY_ACTIONS.REPAIRED,

        status:
          DOMAIN_ACTIVITY_STATUSES.SUCCESS,
      },
    ],

    [
      DOMAIN_EVENTS.DOMAIN_REPAIR_FAILED,
      {
        action:
          DOMAIN_ACTIVITY_ACTIONS.REPAIR_FAILED,

        status:
          DOMAIN_ACTIVITY_STATUSES.FAILED,
      },
    ],
  ]);

/*
|--------------------------------------------------------------------------
| NORMALIZE ACTOR
|--------------------------------------------------------------------------
|
| Old/internal events may not yet provide actor context.
|
| Missing actor context is treated as system activity.
|
| Explicit worker events remain worker attributed.
|
*/

function normalizeActor(
  payload
) {
  const actorType =
    payload.actorType ||
    DOMAIN_ACTIVITY_ACTOR_TYPES.SYSTEM;

  const actor =
    actorType ===
      DOMAIN_ACTIVITY_ACTOR_TYPES.USER
      ? payload.actor || null
      : null;

  return {
    actorType,
    actor,
  };
}

/*
|--------------------------------------------------------------------------
| RESOLVE ACTIVITY ACTION
|--------------------------------------------------------------------------
|
| DOMAIN_UPDATED represents both a normal update and a hostname rename.
|
| Rename events carry:
|
| renamed: true
|
| or:
|
| metadata.renamed: true
|
*/

function resolveAction(
  event,
  payload,
  mapping
) {
  if (
    event ===
      DOMAIN_EVENTS.DOMAIN_UPDATED &&
    (
      payload.renamed === true ||
      payload.metadata?.renamed ===
        true
    )
  ) {
    return DOMAIN_ACTIVITY_ACTIONS.RENAMED;
  }

  return mapping.action;
}

/*
|--------------------------------------------------------------------------
| RECORD DOMAIN ACTIVITY
|--------------------------------------------------------------------------
|
| Event listeners must never break the originating Domain operation.
|
| Activity persistence failures are logged but are not re-thrown into the
| lifecycle operation that already emitted the event.
|
*/

async function recordActivity(
  event,
  payload
) {
  const mapping =
    EVENT_ACTIVITY_MAP.get(
      event
    );

  if (!mapping) {
    return;
  }

  try {
    const {
      actorType,
      actor,
    } =
      normalizeActor(
        payload
      );

    const action =
      resolveAction(
        event,
        payload,
        mapping
      );

    await domainActivityService.record({
      server:
        payload.serverId,

      domain:
        payload.domainId,

      domainName:
        payload.domain,

      action,

      status:
        mapping.status,

      actorType,

      actor,

      previousState:
        payload.previousState ||
        null,

      newState:
        payload.newState ||
        null,

      reason:
        payload.reason ||
        null,

      metadata:
        payload.metadata ||
        null,
    });
  } catch (error) {
    console.error(
      "[DOMAIN ACTIVITY RECORD FAILED]",
      {
        event,

        domainId:
          payload?.domainId ||
          null,

        domain:
          payload?.domain ||
          null,

        error:
          error.message,
      }
    );
  }
}

/*
|--------------------------------------------------------------------------
| REGISTER DOMAIN ACTIVITY LISTENERS
|--------------------------------------------------------------------------
*/

for (
  const event
  of EVENT_ACTIVITY_MAP.keys()
) {
  domainEvents.on(
    event,
    (payload) => {
      void recordActivity(
        event,
        payload
      );
    }
  );
}

console.log(
  "[DOMAIN ACTIVITY LISTENER] Registered"
);