import Joi from "joi";

import {
  PROJECT_RUNTIME_LOG_TYPES,
} from "../constants/project-runtime-log.constants.js";

import PROJECT_RUNTIME_LOG_CONFIG from "../config/project-runtime-log.config.js";

import { projectFileConfig } from "../config/project-file.config.js";
import projectEnvConfig from "../config/project-env.config.js";
import {
  PROJECT_HEALTH_HISTORY,
} from "../constants/project-health-monitor.constants.js";
import {
  PROJECT_ENV_RUNTIME_ACTIONS,
} from "../constants/project-env.constants.js";
export const createProjectSchema = Joi.object({
  // Basic Information
  name: Joi.string()
    .trim()
    .max(100)
    .required(),

  slug: Joi.string()
    .trim()
    .lowercase()
    .required(),

  description: Joi.string()
    .allow("")
    .default(""),

  // Ownership
  server: Joi.string()
    .hex()
    .length(24)
    .required(),

  // Git
  repository: Joi.string()
    .allow("")
    .uri(),

  branch: Joi.string()
    .default("main"),

  gitProvider: Joi.string()
    .valid(
      "github",
      "gitlab",
      "bitbucket",
      "local",
      "other"
    )
    .default("github"),

  gitCredential: Joi.string()
    .hex()
    .length(24)
    .allow(null),

  repositoryVisibility: Joi.string()
    .valid("public", "private")
    .default("private"),

  autoDeploy: Joi.boolean()
    .default(false),

  protectedBranch: Joi.boolean()
    .default(false),

  // Deployment
  deploymentStrategy: Joi.string()
    .valid(
      "rolling",
      "recreate",
      "blue-green"
    )
    .default("rolling"),

  // UI / Project Preferences
  icon: Joi.string()
    .allow("")
    .default(""),

  favorite: Joi.boolean()
    .default(false),

  archived: Joi.boolean()
    .default(false),

  // Framework
  framework: Joi.string()
    .valid(
      "react",
      "vite",
      "next",
      "node",
      "express",
      "nestjs",
      "python",
      "django",
      "flask",
      "docker",
      "static",
      "other"
    )
    .default("node"),

  runtime: Joi.string()
    .default("node"),

  nodeVersion: Joi.string()
    .allow(""),

  deploymentType: Joi.string()
    .valid(
      "pm2",
      "docker",
      "static",
      "python"
    )
    .default("pm2"),

  // Commands
  installCommand: Joi.string()
    .allow("")
    .default("npm install"),

  buildCommand: Joi.string()
    .allow("")
    .default(""),

  startCommand: Joi.string()
    .allow("")
    .default("npm start"),

  workingDirectory: Joi.string()
    .required(),

  deploymentPath: Joi.string()
    .required(),

  publishDirectory: Joi.string()
    .default("dist"),

  // Runtime
  port: Joi.number()
    .integer()
    .min(1)
    .max(65535)
    .required(),

  pm2Name: Joi.string()
    .required(),

  // Health
  healthCheckUrl: Joi.string()
    .allow("")
    .default(""),

  healthCheckInterval: Joi.number()
    .integer()
    .min(1)
    .default(60),

  autoRestart: Joi.boolean()
    .default(true),

  // Notes
  tags: Joi.array()
    .items(Joi.string().trim())
    .default([]),

  notes: Joi.string()
    .allow("")
    .default(""),
});

export const updateProjectSchema =
  createProjectSchema.fork(
    [
      "name",
      "slug",
      "server",
      "workingDirectory",
      "deploymentPath",
      "port",
      "pm2Name",
    ],
    (schema) => schema.optional()
  );

export const deployProjectSchema =
  Joi.object({
    projectId: Joi.string()
      .hex()
      .length(24)
      .required(),

    force: Joi.boolean()
      .default(false),
  });

/* -------------------------------------------------------
 * PROJECT RUNTIME PARAMS
 * ----------------------------------------------------- */

export const projectRuntimeParamsSchema =
  Joi.object({
    projectId: Joi.string()
      .hex()
      .length(24)
      .required(),
  });

/* -------------------------------------------------------
 * PROJECT RUNTIME LOG QUERY
 * ----------------------------------------------------- */

export const projectRuntimeLogsQuerySchema =
  Joi.object({
    type: Joi.string()
      .trim()
      .lowercase()
      .valid(
        ...Object.values(
          PROJECT_RUNTIME_LOG_TYPES
        )
      )
      .default(
        PROJECT_RUNTIME_LOG_CONFIG.DEFAULT_TYPE
      ),

    limit: Joi.number()
      .integer()
      .min(
        PROJECT_RUNTIME_LOG_CONFIG.MIN_LIMIT
      )
      .max(
        PROJECT_RUNTIME_LOG_CONFIG.MAX_LIMIT
      )
      .default(
        PROJECT_RUNTIME_LOG_CONFIG.DEFAULT_LIMIT
      ),

    search: Joi.string()
      .trim()
      .max(
        PROJECT_RUNTIME_LOG_CONFIG.MAX_SEARCH_LENGTH
      )
      .allow("")
      .default(""),
  });

/* -------------------------------------------------------
 * PROJECT HEALTH PARAMS
 * ----------------------------------------------------- */

export const projectHealthParamsSchema =
  Joi.object({
    projectId: Joi.string()
      .hex()
      .length(24)
      .required(),
  });

/* -------------------------------------------------------
 * PROJECT HEALTH HISTORY QUERY
 * ----------------------------------------------------- */

export const projectHealthHistoryQuerySchema =
  Joi.object({
    limit: Joi.number()
      .integer()
      .min(1)
      .max(
        PROJECT_HEALTH_HISTORY.MAX_LIMIT
      )
      .default(
        PROJECT_HEALTH_HISTORY.DEFAULT_LIMIT
      ),
  });


  export const projectRuntimeLogsSchema =
  Joi.object({
    projectId: Joi.string()
      .hex()
      .length(24)
      .required(),

    type: Joi.string()
      .trim()
      .lowercase()
      .valid(
        ...Object.values(
          PROJECT_RUNTIME_LOG_TYPES
        )
      )
      .default(
        PROJECT_RUNTIME_LOG_CONFIG.DEFAULT_TYPE
      ),

    limit: Joi.number()
      .integer()
      .min(
        PROJECT_RUNTIME_LOG_CONFIG.MIN_LIMIT
      )
      .max(
        PROJECT_RUNTIME_LOG_CONFIG.MAX_LIMIT
      )
      .default(
        PROJECT_RUNTIME_LOG_CONFIG.DEFAULT_LIMIT
      ),

    search: Joi.string()
      .trim()
      .max(
        PROJECT_RUNTIME_LOG_CONFIG.MAX_SEARCH_LENGTH
      )
      .allow("")
      .default(""),
  });

/* -------------------------------------------------------
 * PROJECT FILE DIRECTORY
 * ----------------------------------------------------- */

export const projectFilesSchema =
  Joi.object({
    projectId: Joi.string()
      .hex()
      .length(24)
      .required(),

    path: Joi.string()
      .max(
        projectFileConfig.maxPathLength
      )
      .allow("")
      .default(""),
  });

/* -------------------------------------------------------
 * PROJECT FILE CREATE
 * ----------------------------------------------------- */

export const projectFileCreateSchema =
  Joi.object({
    projectId: Joi.string()
      .hex()
      .length(24)
      .required(),

    path: Joi.string()
      .max(
        projectFileConfig.maxPathLength
      )
      .required(),
  });

/* -------------------------------------------------------
 * PROJECT DIRECTORY CREATE
 * ----------------------------------------------------- */

export const projectDirectoryCreateSchema =
  Joi.object({
    projectId: Joi.string()
      .hex()
      .length(24)
      .required(),

    path: Joi.string()
      .max(
        projectFileConfig.maxPathLength
      )
      .required(),
  });


/* -------------------------------------------------------
 * PROJECT FILE MOVE / RENAME
 * ----------------------------------------------------- */

export const projectFileMoveSchema =
  Joi.object({
    projectId: Joi.string()
      .hex()
      .length(24)
      .required(),

    sourcePath: Joi.string()
      .max(
        projectFileConfig.maxPathLength
      )
      .required(),

    destinationPath: Joi.string()
      .max(
        projectFileConfig.maxPathLength
      )
      .required(),
  });
/* -------------------------------------------------------
 * PROJECT FILE CONTENT
 * ----------------------------------------------------- */

export const projectFileContentSchema =
  Joi.object({
    projectId: Joi.string()
      .hex()
      .length(24)
      .required(),

    path: Joi.string()
      .max(
        projectFileConfig.maxPathLength
      )
      .required(),
  });

/* -------------------------------------------------------
 * PROJECT FILE CONTENT UPDATE
 * ----------------------------------------------------- */

export const projectFileContentUpdateSchema =
  Joi.object({
    projectId: Joi.string()
      .hex()
      .length(24)
      .required(),

    path: Joi.string()
      .max(
        projectFileConfig.maxPathLength
      )
      .required(),

    content: Joi.string()
      .allow("")
      .required(),
  });


/* -------------------------------------------------------
 * PROJECT FILE DELETE
 * ----------------------------------------------------- */

export const projectFileDeleteSchema =
  Joi.object({
    projectId: Joi.string()
      .hex()
      .length(24)
      .required(),

    path: Joi.string()
      .max(
        projectFileConfig.maxPathLength
      )
      .required(),
  });





 /* -------------------------------------------------------
 * PROJECT ENVIRONMENT RUNTIME OPTIONS
 * ----------------------------------------------------- */

const projectEnvironmentRuntimeFields = {
  applyRuntime:
    Joi.boolean()
      .default(
        projectEnvConfig
          .defaultApplyRuntime
      ),

  runtimeAction:
    Joi.string()
      .trim()
      .lowercase()
      .valid(
        PROJECT_ENV_RUNTIME_ACTIONS.RELOAD,
        PROJECT_ENV_RUNTIME_ACTIONS.RESTART
      )
      .when(
        "applyRuntime",
        {
          is: true,

          then:
            Joi.required(),

          otherwise:
            Joi.forbidden(),
        }
      ),
};

/* -------------------------------------------------------
 * PROJECT ENVIRONMENT
 * ----------------------------------------------------- */

export const projectEnvironmentSchema =
  Joi.object({
    projectId:
      Joi.string()
        .hex()
        .length(24)
        .required(),
  });

/* -------------------------------------------------------
 * PROJECT ENVIRONMENT UPSERT
 * ----------------------------------------------------- */

export const projectEnvironmentUpsertSchema =
  Joi.object({
    projectId:
      Joi.string()
        .hex()
        .length(24)
        .required(),

    key:
      Joi.string()
        .trim()
        .max(
          projectEnvConfig
            .maxKeyLength
        )
        .pattern(
          projectEnvConfig
            .variableKeyPattern
        )
        .required(),

    value:
      Joi.string()
        .max(
          projectEnvConfig
            .maxValueLength
        )
        .allow("")
        .required(),

    ...projectEnvironmentRuntimeFields,
  });

/* -------------------------------------------------------
 * PROJECT ENVIRONMENT DELETE
 * ----------------------------------------------------- */

export const projectEnvironmentDeleteSchema =
  Joi.object({
    projectId:
      Joi.string()
        .hex()
        .length(24)
        .required(),

    key:
      Joi.string()
        .trim()
        .max(
          projectEnvConfig
            .maxKeyLength
        )
        .pattern(
          projectEnvConfig
            .variableKeyPattern
        )
        .required(),

    ...projectEnvironmentRuntimeFields,
  });

/* -------------------------------------------------------
 * PROJECT DEPLOYMENT GIT
 * ----------------------------------------------------- */

export const projectDeploymentGitSchema =
  Joi.object({
    projectId:
      Joi.string()
        .hex()
        .length(24)
        .required(),
  });