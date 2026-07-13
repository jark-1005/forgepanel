import projectRepository from "../repositories/project.repository.js";

import projectHealthRepository from "../repositories/project-health.repository.js";

import projectHealthMonitorService from "../services/project-health-monitor.service.js";

import projectHealthMonitorConfig from "../config/project-health-monitor.config.js";

/* -------------------------------------------------------
 * PROJECT HEALTH MONITOR JOB
 * ----------------------------------------------------- */

class ProjectHealthMonitorJob {
  constructor() {
    this.running = false;
  }

  /* -------------------------------------------------------
   * BUILD PROJECT OWNER CONTEXT
   * ----------------------------------------------------- */

  buildProjectOwnerContext(project) {
    const ownerId =
      project?.createdBy?._id ??
      project?.createdBy;

    if (!ownerId) {
      return null;
    }

    return {
      _id: ownerId,
    };
  }

  /* -------------------------------------------------------
   * RUN PROJECT CHECK
   * ----------------------------------------------------- */

  async checkProject(project) {
    const currentUser =
      this.buildProjectOwnerContext(project);

    if (!currentUser) {
      console.error(
        `[PROJECT HEALTH MONITOR] Project ${project?._id} has no owner context.`
      );

      return null;
    }

    try {
      return await projectHealthMonitorService
        .checkProject(
          project,
          currentUser
        );
    } catch (error) {
      console.error(
        `[PROJECT HEALTH MONITOR] Failed project ${project._id}:`,
        error.message
      );

      return null;
    }
  }

  /* -------------------------------------------------------
   * DELETE EXPIRED HEALTH RECORDS
   * ----------------------------------------------------- */

  async cleanupExpiredRecords() {
    const retentionDate =
      new Date(
        Date.now() -
          projectHealthMonitorConfig.retentionDays *
            24 *
            60 *
            60 *
            1000
      );

    return projectHealthRepository.deleteOlderThan(
      retentionDate
    );
  }

  /* -------------------------------------------------------
   * RUN MONITOR CYCLE
   * ----------------------------------------------------- */

  async run() {
    if (this.running) {
      console.warn(
        "[PROJECT HEALTH MONITOR] Previous cycle is still running."
      );

      return;
    }

    this.running = true;

    try {
      const projects =
        await projectRepository.findAll({
          deploymentType: "pm2",
        });

      for (const project of projects) {
        await this.checkProject(project);
      }

      await this.cleanupExpiredRecords();
    } catch (error) {
      console.error(
        "[PROJECT HEALTH MONITOR] Cycle failed:",
        error.message
      );
    } finally {
      this.running = false;
    }
  }
}

export default new ProjectHealthMonitorJob();