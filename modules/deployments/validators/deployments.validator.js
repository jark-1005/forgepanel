import Joi from "joi";

export const createDeploymentSchema = Joi.object({
  project: Joi.string()
    .hex()
    .length(24)
    .required(),

  server: Joi.string()
    .hex()
    .length(24)
    .required(),

  trigger: Joi.string()
    .valid(
      "manual",
      "auto",
      "webhook",
      "scheduler"
    )
    .default("manual"),

  source: Joi.string()
    .valid(
      "manual",
      "github",
      "gitlab",
      "bitbucket",
      "webhook",
      "api"
    )
    .default("manual"),

  repository: Joi.string()
    .allow("")
    .uri(),

  branch: Joi.string()
    .default("main"),

  commitHash: Joi.string()
    .allow(""),

  commitMessage: Joi.string()
    .allow(""),

  commitAuthor: Joi.string()
    .allow(""),

  installCommand: Joi.string()
    .allow(""),

  buildCommand: Joi.string()
    .allow(""),

  startCommand: Joi.string()
    .allow(""),

  /*
  -------------------------------------------------------
  HEALTH CHECK
  -------------------------------------------------------
  */

  healthCheckUrl: Joi.string()
    .allow("")
    .uri()
    .default(""),

  healthCheckInterval: Joi.number()
    .integer()
    .min(1)
    .default(5),

  healthCheckRetries: Joi.number()
    .integer()
    .min(1)
    .default(3),

  /*
  -------------------------------------------------------
  DEPLOYMENT METHOD
  -------------------------------------------------------
  */

  deploymentMethod: Joi.string()
    .valid(
      "pm2",
      "static",
      "docker",
      "docker-compose",
      "systemd"
    )
    .default("pm2"),
});

export const updateDeploymentSchema =
  createDeploymentSchema.fork(
    [
      "project",
      "server",
    ],
    (schema) =>
      schema.optional()
  );

export const rollbackDeploymentSchema =
  Joi.object({
    deploymentId: Joi.string()
      .hex()
      .length(24)
      .required(),
  });