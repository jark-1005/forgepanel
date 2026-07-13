import Project from "../../../models/Project.js";

import {
  normalizeRepository,
} from "../helpers/webhooks.helpers.js";

class WebhookRepository {
  /*
  -------------------------------------------------------
  FIND AUTO DEPLOY PROJECTS
  -------------------------------------------------------
  */

  async findAutoDeployProjects() {
    return Project.find({
      autoDeploy:
        true,

      isDeleted:
        false,

      archived:
        false,

      repository: {
        $ne:
          "",
      },
    });
  }

  /*
  -------------------------------------------------------
  FIND PROJECT BY REPOSITORY
  -------------------------------------------------------
  */

  async findProjectByRepository(
    repository,
    provider
  ) {
    const normalizedRepository =
      normalizeRepository(
        repository
      );

    const projects =
      await Project.find({
        autoDeploy:
          true,

        isDeleted:
          false,

        archived:
          false,

        gitProvider:
          provider,
      });

    return (
      projects.find(
        (project) =>
          normalizeRepository(
            project.repository
          ) ===
          normalizedRepository
      ) ||
      null
    );
  }
}

export default new WebhookRepository();