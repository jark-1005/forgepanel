import Joi from "joi";

export const createBackupSchema = Joi.object({
  project: Joi.string()
    .hex()
    .length(24)
    .required(),

  type: Joi.string()
    .valid(
      "project",
      "database",
      "full-server"
    )
    .default("project"),

  filename: Joi.string().required(),

  path: Joi.string().required(),

  compression: Joi.string()
    .valid(
      "zip",
      "tar",
      "tar.gz"
    )
    .default("tar.gz"),

  method: Joi.string()
    .valid(
      "manual",
      "scheduled",
      "before-deployment"
    )
    .default("manual"),
});

export const restoreBackupSchema =
  Joi.object({
    id: Joi.string()
      .hex()
      .length(24)
      .required(),
  });

export const deleteBackupSchema =
  Joi.object({
    id: Joi.string()
      .hex()
      .length(24)
      .required(),
  });