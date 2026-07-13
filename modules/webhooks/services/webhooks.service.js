import projectRepository from "../../projects/repositories/project.repository.js";

import deploymentService from "../../deployments/services/deployments.service.js";

import webhookSignatureService from "./webhook-signature.service.js";

import AppError from "../../../utils/AppError.js";

import WEBHOOK_CONSTANTS from "../constants/webhooks.constants.js";

import {
  detectWebhookProvider,
  normalizeBranch,
  normalizeRepository,
  safeString,
} from "../helpers/webhooks.helpers.js";

class WebhookService {
  /*
  -------------------------------------------------------
  PROCESS WEBHOOK
  -------------------------------------------------------
  */

  async process({
    projectId,
    headers,
    payload,
    rawBody,
  }) {
    /*
    -------------------------------------------------------
    LOAD PROJECT
    -------------------------------------------------------
    */

   const project =
  await projectRepository.findWebhookProject(
    projectId
  );
    if (!project) {
      throw new AppError(
        "Project not found.",
        404
      );
    }

    /*
    -------------------------------------------------------
    AUTO DEPLOY CHECK
    -------------------------------------------------------
    */

    if (!project.autoDeploy) {
      return {
        accepted:
          true,

        deployed:
          false,

        reason:
          "auto-deploy-disabled",
      };
    }

    /*
    -------------------------------------------------------
    DETECT PROVIDER
    -------------------------------------------------------
    */

    const provider =
      detectWebhookProvider(
        headers
      );

    if (!provider) {
      throw new AppError(
        "Webhook provider could not be detected.",
        400
      );
    }

    if (
      project.gitProvider !==
      provider
    ) {
      throw new AppError(
        "Webhook provider does not match the project Git provider.",
        409
      );
    }

    /*
    -------------------------------------------------------
    VERIFY SIGNATURE
    -------------------------------------------------------
    */

    const webhookSecret =
      project.webhookSecret;

    if (!webhookSecret) {
      throw new AppError(
        "Project webhook secret is not configured.",
        409
      );
    }

    webhookSignatureService.verify({
      provider,

      rawBody,

      headers,

      secret:
        webhookSecret,
    });

    /*
    -------------------------------------------------------
    NORMALIZE PAYLOAD
    -------------------------------------------------------
    */

    const normalized =
      this.normalizePayload(
        provider,
        headers,
        payload
      );

    /*
    -------------------------------------------------------
    PUSH EVENT ONLY
    -------------------------------------------------------
    */

    if (
      normalized.event !==
      WEBHOOK_CONSTANTS
        .EVENTS
        .PUSH
    ) {
      return {
        accepted:
          true,

        deployed:
          false,

        reason:
          "event-ignored",

        event:
          normalized.event,
      };
    }

    /*
    -------------------------------------------------------
    REPOSITORY CHECK
    -------------------------------------------------------
    */

    if (
      normalizeRepository(
        normalized.repository
      ) !==
      normalizeRepository(
        project.repository
      )
    ) {
      throw new AppError(
        "Webhook repository does not match the project repository.",
        409
      );
    }

    /*
    -------------------------------------------------------
    BRANCH CHECK
    -------------------------------------------------------
    */

    if (
      normalizeBranch(
        normalized.branch
      ) !==
      normalizeBranch(
        project.branch
      )
    ) {
      return {
        accepted:
          true,

        deployed:
          false,

        reason:
          "branch-ignored",

        branch:
          normalized.branch,
      };
    }

    /*
    -------------------------------------------------------
    CREATE SYSTEM USER SNAPSHOT
    -------------------------------------------------------
    */

    const webhookUser = {
      _id:
        project.createdBy?._id ||
        project.createdBy,
    };

    if (!webhookUser._id) {
      throw new AppError(
        "Project owner could not be resolved for webhook deployment.",
        409
      );
    }

    /*
    -------------------------------------------------------
    CREATE DEPLOYMENT
    -------------------------------------------------------
    */

    const deployment =
      await deploymentService.create(
        {
          project:
            project._id,

          server:
            project.server?._id ||
            project.server,

          trigger:
            "webhook",

          source:
            provider,

          commitHash:
            normalized.commitHash,

          commitMessage:
            normalized.commitMessage,

          commitAuthor:
            normalized.commitAuthor,
        },

        webhookUser
      );

    return {
      accepted:
        true,

      deployed:
        true,

      provider,

      branch:
        normalized.branch,

      commitHash:
        normalized.commitHash,

      deployment,
    };
  }

  /*
  -------------------------------------------------------
  NORMALIZE PAYLOAD
  -------------------------------------------------------
  */

  normalizePayload(
    provider,
    headers,
    payload
  ) {
    switch (provider) {
      case WEBHOOK_CONSTANTS
        .PROVIDERS
        .GITHUB:
        return this.normalizeGitHub(
          headers,
          payload
        );

      case WEBHOOK_CONSTANTS
        .PROVIDERS
        .GITLAB:
        return this.normalizeGitLab(
          headers,
          payload
        );

      case WEBHOOK_CONSTANTS
        .PROVIDERS
        .BITBUCKET:
        return this.normalizeBitbucket(
          headers,
          payload
        );

      default:
        throw new AppError(
          "Unsupported webhook provider.",
          400
        );
    }
  }

  /*
  -------------------------------------------------------
  GITHUB
  -------------------------------------------------------
  */

  normalizeGitHub(
    headers,
    payload
  ) {
    const event =
      headers[
        WEBHOOK_CONSTANTS
          .HEADERS
          .GITHUB_EVENT
      ];

    const commit =
      payload.head_commit ||
      {};

    return {
      event:
        event === "push"
          ? "push"
          : event,

      deliveryId:
        headers[
          WEBHOOK_CONSTANTS
            .HEADERS
            .GITHUB_DELIVERY
        ] ||
        "",

      repository:
        payload.repository
          ?.clone_url ||
        payload.repository
          ?.html_url ||
        "",

      branch:
        normalizeBranch(
          payload.ref ||
          ""
        ),

      commitHash:
        safeString(
          payload.after ||
          commit.id
        ),

      commitMessage:
        safeString(
          commit.message
        ),

      commitAuthor:
        safeString(
          commit.author?.name
        ),
    };
  }

  /*
  -------------------------------------------------------
  GITLAB
  -------------------------------------------------------
  */

  normalizeGitLab(
    headers,
    payload
  ) {
    const eventHeader =
      headers[
        WEBHOOK_CONSTANTS
          .HEADERS
          .GITLAB_EVENT
      ];

    const commit =
      payload.commits?.[
        payload.commits.length -
          1
      ] ||
      {};

    return {
      event:
        eventHeader ===
        "Push Hook"
          ? "push"
          : eventHeader,

      deliveryId:
        headers[
          WEBHOOK_CONSTANTS
            .HEADERS
            .GITLAB_EVENT_UUID
        ] ||
        "",

      repository:
        payload.project
          ?.git_http_url ||
        payload.repository
          ?.homepage ||
        "",

      branch:
        normalizeBranch(
          payload.ref ||
          ""
        ),

      commitHash:
        safeString(
          payload.after ||
          commit.id
        ),

      commitMessage:
        safeString(
          commit.message
        ),

      commitAuthor:
        safeString(
          commit.author?.name ||
          payload.user_name
        ),
    };
  }

  /*
  -------------------------------------------------------
  BITBUCKET
  -------------------------------------------------------
  */

  normalizeBitbucket(
    headers,
    payload
  ) {
    const event =
      headers[
        WEBHOOK_CONSTANTS
          .HEADERS
          .BITBUCKET_EVENT
      ];

    const change =
      payload.push
        ?.changes?.[0] ||
      {};

    const commit =
      change.new?.target ||
      {};

    return {
      event:
        event ===
        "repo:push"
          ? "push"
          : event,

      deliveryId:
        headers[
          WEBHOOK_CONSTANTS
            .HEADERS
            .BITBUCKET_REQUEST_UUID
        ] ||
        "",

      repository:
        payload.repository
          ?.links
          ?.html
          ?.href ||
        "",

      branch:
        safeString(
          change.new?.name
        ),

      commitHash:
        safeString(
          commit.hash
        ),

      commitMessage:
        safeString(
          commit.message
        ),

      commitAuthor:
        safeString(
          commit.author
            ?.user
            ?.display_name ||
          commit.author
            ?.raw
        ),
    };
  }
}

export default new WebhookService();