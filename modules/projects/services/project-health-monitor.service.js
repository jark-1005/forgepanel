import projectHealthService from "./project-health.service.js";

import projectHealthRepository from "../repositories/project-health.repository.js";

import {
  PROJECT_HEALTH_FAILED_STATUSES,
  PROJECT_HEALTH_STATUSES,
  PROJECT_HEALTH_TRANSITIONS,
} from "../constants/project-health-monitor.constants.js";

/* -------------------------------------------------------
 * PROJECT HEALTH MONITOR SERVICE
 * ----------------------------------------------------- */

class ProjectHealthMonitorService {
  /* -------------------------------------------------------
   * STATUS CLASSIFICATION
   * ----------------------------------------------------- */

  isHealthyStatus(status) {
    return (
      status ===
      PROJECT_HEALTH_STATUSES.HEALTHY
    );
  }

  isDegradedStatus(status) {
    return (
      status ===
      PROJECT_HEALTH_STATUSES.DEGRADED
    );
  }

  isFailedStatus(status) {
    return PROJECT_HEALTH_FAILED_STATUSES.includes(
      status
    );
  }

  /* -------------------------------------------------------
   * DETECT HEALTH TRANSITION
   * ----------------------------------------------------- */

  detectTransition(
    previousStatus,
    currentStatus
  ) {
    if (!previousStatus) {
      return PROJECT_HEALTH_TRANSITIONS.NORMAL;
    }

    if (
      this.isHealthyStatus(previousStatus) &&
      this.isHealthyStatus(currentStatus)
    ) {
      return PROJECT_HEALTH_TRANSITIONS.NORMAL;
    }

    if (
      this.isHealthyStatus(previousStatus) &&
      this.isDegradedStatus(currentStatus)
    ) {
      return PROJECT_HEALTH_TRANSITIONS
        .DEGRADATION_DETECTED;
    }

    if (
      this.isHealthyStatus(previousStatus) &&
      this.isFailedStatus(currentStatus)
    ) {
      return PROJECT_HEALTH_TRANSITIONS
        .OUTAGE_STARTED;
    }

    if (
      this.isFailedStatus(previousStatus) &&
      this.isFailedStatus(currentStatus)
    ) {
      return PROJECT_HEALTH_TRANSITIONS
        .FAILURE_STREAK_CONTINUES;
    }

    if (
      (
        this.isFailedStatus(previousStatus) ||
        this.isDegradedStatus(previousStatus)
      ) &&
      this.isHealthyStatus(currentStatus)
    ) {
      return PROJECT_HEALTH_TRANSITIONS
        .RECOVERY_DETECTED;
    }

    if (
      this.isDegradedStatus(previousStatus) &&
      this.isFailedStatus(currentStatus)
    ) {
      return PROJECT_HEALTH_TRANSITIONS
        .OUTAGE_STARTED;
    }

    return PROJECT_HEALTH_TRANSITIONS.NORMAL;
  }

  /* -------------------------------------------------------
   * BUILD HEALTH RECORD
   * ----------------------------------------------------- */

  buildHealthRecord(
    project,
    health,
    transition
  ) {
    return {
      project:
        project._id,

      server:
        project.server,

      status:
        health.status,

      failureCode:
        health.failureCode ?? null,

      diagnosis:
        health.diagnosis ?? null,

      processStatus:
        health.processStatus ?? null,

      processManager:
        health.processManager ?? null,

      processName:
        health.processName ?? null,

      pid:
        health.pid ?? null,

      configuredPort:
        health.configuredPort ?? null,

      portListening:
        health.portListening ?? null,

      httpStatus:
        health.httpStatus ?? null,

      responseTimeMs:
        health.responseTimeMs ?? null,

      transition,

      checkedAt:
        health.checkedAt
          ? new Date(health.checkedAt)
          : new Date(),
    };
  }

  /* -------------------------------------------------------
   * RUN PROJECT HEALTH CHECK
   * ----------------------------------------------------- */

  async checkProject(
    project,
    currentUser
  ) {
    const previousRecord =
      await projectHealthRepository
        .findLatestByProject(
          project._id
        );

    const health =
      await projectHealthService.getHealth(
        project._id,
        currentUser
      );

    const transition =
      this.detectTransition(
        previousRecord?.status ?? null,
        health.status
      );

    const healthRecord =
      this.buildHealthRecord(
        project,
        health,
        transition
      );

    return projectHealthRepository.create(
      healthRecord
    );
  }
}

export default new ProjectHealthMonitorService();