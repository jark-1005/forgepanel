import serverRepository from "../../servers/repositories/server.repository.js";

import sshPool from "../../../integrations/ssh/ssh.pool.js";

import nginxManager from "../../../integrations/nginx/nginx.manager.js";

import constants from "../constants/domains.constants.js";

import domainsRepository from "../repositories/domains.repository.js";

import domainEvents, {
  DOMAIN_EVENTS,
} from "../events/domains.events.js";

const {
  DOMAIN_STATUS,
  DOMAIN_RUNTIME_HEALTH_STATUS,
} = constants;

class DomainHealthService {
  _classify(
    domain,
    runtime
  ) {
    const expectedEnabled =
      domain.status ===
      DOMAIN_STATUS.ACTIVE;

    const expectedDisabled =
      domain.status ===
      DOMAIN_STATUS.DISABLED;

    /*
    |--------------------------------------------------------------------------
    | NGINX CONFIG TEST FAILURE
    |--------------------------------------------------------------------------
    */

    if (!runtime.nginxValid) {
      return {
        status:
          DOMAIN_RUNTIME_HEALTH_STATUS.FAILED,

        driftDetected:
          true,

        reason:
          runtime.nginxError ||
          "Nginx configuration validation failed.",
      };
    }

    /*
    |--------------------------------------------------------------------------
    | CONFIG MISSING
    |--------------------------------------------------------------------------
    */

    if (!runtime.configExists) {
      return {
        status:
          DOMAIN_RUNTIME_HEALTH_STATUS.DRIFTED,

        driftDetected:
          true,

        reason:
          "Expected Nginx site configuration does not exist.",
      };
    }

    /*
    |--------------------------------------------------------------------------
    | CONFIG UNREADABLE
    |--------------------------------------------------------------------------
    */

    if (!runtime.configReadable) {
      return {
        status:
          DOMAIN_RUNTIME_HEALTH_STATUS.DEGRADED,

        driftDetected:
          false,

        reason:
          "Nginx site configuration exists but could not be read.",
      };
    }

    /*
    |--------------------------------------------------------------------------
    | ACTIVE DOMAIN MUST BE ENABLED
    |--------------------------------------------------------------------------
    */

    if (
      expectedEnabled &&
      !runtime.enabled
    ) {
      return {
        status:
          DOMAIN_RUNTIME_HEALTH_STATUS.DRIFTED,

        driftDetected:
          true,

        reason:
          "Domain is active in MongoDB but disabled in Nginx.",
      };
    }

    /*
    |--------------------------------------------------------------------------
    | DISABLED DOMAIN MUST NOT BE ENABLED
    |--------------------------------------------------------------------------
    */

    if (
      expectedDisabled &&
      runtime.enabled
    ) {
      return {
        status:
          DOMAIN_RUNTIME_HEALTH_STATUS.DRIFTED,

        driftDetected:
          true,

        reason:
          "Domain is disabled in MongoDB but enabled in Nginx.",
      };
    }

    /*
    |--------------------------------------------------------------------------
    | TRANSITIONAL / FAILED DOMAIN STATE
    |--------------------------------------------------------------------------
    */

    if (
      !expectedEnabled &&
      !expectedDisabled
    ) {
      return {
        status:
          DOMAIN_RUNTIME_HEALTH_STATUS.DEGRADED,

        driftDetected:
          false,

        reason:
          `Domain lifecycle state "${domain.status}" is not runtime-stable.`,
      };
    }

    return {
      status:
        DOMAIN_RUNTIME_HEALTH_STATUS.HEALTHY,

      driftDetected:
        false,

      reason:
        null,
    };
  }

  _eventForStatus(
    status
  ) {
    switch (status) {
      case DOMAIN_RUNTIME_HEALTH_STATUS.HEALTHY:
        return DOMAIN_EVENTS.DOMAIN_HEALTHY;

      case DOMAIN_RUNTIME_HEALTH_STATUS.DEGRADED:
        return DOMAIN_EVENTS.DOMAIN_HEALTH_DEGRADED;

      case DOMAIN_RUNTIME_HEALTH_STATUS.DRIFTED:
        return DOMAIN_EVENTS.DOMAIN_RUNTIME_DRIFTED;

      case DOMAIN_RUNTIME_HEALTH_STATUS.FAILED:
        return DOMAIN_EVENTS.DOMAIN_HEALTH_CHECK_FAILED;

      default:
        return null;
    }
  }

  _runtimeSnapshot(
    domain
  ) {
    return {
      runtimeHealthStatus:
        domain.runtimeHealthStatus,

      runtimeDriftDetected:
        domain.runtimeDriftDetected,

      runtimeConfigExists:
        domain.runtimeConfigExists,

      runtimeEnabled:
        domain.runtimeEnabled,

      runtimeConfigReadable:
        domain.runtimeConfigReadable,

      runtimeNginxValid:
        domain.runtimeNginxValid,

      runtimeObservedConfigPath:
        domain.runtimeObservedConfigPath,

      runtimeHealthCheckedAt:
        domain.runtimeHealthCheckedAt,

      runtimeHealthyAt:
        domain.runtimeHealthyAt,

      runtimeDriftDetectedAt:
        domain.runtimeDriftDetectedAt,

      runtimeHealthLastError:
        domain.runtimeHealthLastError,
    };
  }

  _normalizeActivityContext(
    context = {}
  ) {
    const actorType =
      context.actorType ||
      "worker";

    const actor =
      actorType === "user"
        ? context.actor || null
        : null;

    return {
      actorType,
      actor,

      metadata: {
        source:
          context.source ||
          "domain-health-worker",

        ...(
          context.metadata ||
          {}
        ),
      },
    };
  }

  async _getSSH(
    serverId
  ) {
    const server =
      await serverRepository
        .findByIdWithCredentials(
          serverId
        );

    if (!server) {
      throw new Error(
        "Server not found."
      );
    }

    const ssh =
      await sshPool.get(
        server
      );

    return {
      server,
      ssh,
    };
  }

  async check(
    domain,
    context = {}
  ) {
    const checkedAt =
      new Date();

    const activityContext =
      this._normalizeActivityContext(
        context
      );

    const previousState =
      this._runtimeSnapshot(
        domain
      );

    domainEvents.emit(
      DOMAIN_EVENTS.DOMAIN_HEALTH_CHECKING,
      {
        serverId:
          domain.server.toString(),

        domainId:
          domain.id,

        domain:
          domain.domain,

        actorType:
          activityContext.actorType,

        actor:
          activityContext.actor,

        previousState,

        metadata:
          activityContext.metadata,
      }
    );

    await domainsRepository.update(
      domain.id,
      {
        runtimeHealthStatus:
          DOMAIN_RUNTIME_HEALTH_STATUS.CHECKING,

        runtimeHealthLastError:
          null,
      }
    );

    try {
      const {
        ssh,
      } =
        await this._getSSH(
          domain.server
        );

      const runtime =
        await nginxManager.inspectSite(
          ssh,
          domain.domain
        );

      const classification =
        this._classify(
          domain,
          runtime
        );

      const previousDrift =
        Boolean(
          domain.runtimeDriftDetected
        );

      const driftDetectedAt =
        classification.driftDetected
          ? previousDrift &&
            domain.runtimeDriftDetectedAt
            ? domain.runtimeDriftDetectedAt
            : checkedAt
          : null;

      const projection = {
        runtimeHealthStatus:
          classification.status,

        runtimeDriftDetected:
          classification.driftDetected,

        runtimeConfigExists:
          runtime.configExists,

        runtimeEnabled:
          runtime.enabled,

        runtimeConfigReadable:
          runtime.configReadable,

        runtimeNginxValid:
          runtime.nginxValid,

        runtimeObservedConfigPath:
          runtime.availablePath ||
          null,

        runtimeHealthCheckedAt:
          checkedAt,

        runtimeHealthyAt:
          classification.status ===
          DOMAIN_RUNTIME_HEALTH_STATUS.HEALTHY
            ? checkedAt
            : domain.runtimeHealthyAt ||
              null,

        runtimeDriftDetectedAt:
          driftDetectedAt,

        runtimeHealthLastError:
          classification.reason,
      };

      const updated =
        await domainsRepository.update(
          domain.id,
          projection
        );

      const newState =
        this._runtimeSnapshot(
          updated
        );

      const event =
        this._eventForStatus(
          classification.status
        );

      if (event) {
        domainEvents.emit(
          event,
          {
            serverId:
              domain.server.toString(),

            domainId:
              domain.id,

            domain:
              domain.domain,

            actorType:
              activityContext.actorType,

            actor:
              activityContext.actor,

            previousState,

            newState,

            healthStatus:
              classification.status,

            driftDetected:
              classification.driftDetected,

            reason:
              classification.reason,

            metadata:
              activityContext.metadata,
          }
        );
      }

      return {
        domain:
          updated,

        runtime,

        classification,
      };
    } catch (error) {
      const updated =
        await domainsRepository.update(
          domain.id,
          {
            runtimeHealthStatus:
              DOMAIN_RUNTIME_HEALTH_STATUS.FAILED,

            runtimeHealthCheckedAt:
              checkedAt,

            runtimeHealthLastError:
              error.message,
          }
        );

      const newState =
        this._runtimeSnapshot(
          updated
        );

      domainEvents.emit(
        DOMAIN_EVENTS.DOMAIN_HEALTH_CHECK_FAILED,
        {
          serverId:
            domain.server.toString(),

          domainId:
            domain.id,

          domain:
            domain.domain,

          actorType:
            activityContext.actorType,

          actor:
            activityContext.actor,

          previousState,

          newState,

          reason:
            error.message,

          metadata:
            activityContext.metadata,
        }
      );

      return {
        domain:
          updated,

        runtime:
          null,

        classification: {
          status:
            DOMAIN_RUNTIME_HEALTH_STATUS.FAILED,

          driftDetected:
            Boolean(
              domain.runtimeDriftDetected
            ),

          reason:
            error.message,
        },
      };
    }
  }
}

export default new DomainHealthService();