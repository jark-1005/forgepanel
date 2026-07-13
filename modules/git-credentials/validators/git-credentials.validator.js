import Joi from "joi";

const objectIdSchema =
  Joi.string()
    .hex()
    .length(24);

const providerSchema =
  Joi.string()
    .valid(
      "github",
      "gitlab",
      "bitbucket",
      "custom"
    );

const authTypeSchema =
  Joi.string()
    .valid(
      "token",
      "ssh"
    );

export const credentialParamsSchema =
  Joi.object({
    id:
      objectIdSchema
        .required(),
  });

export const providerParamsSchema =
  Joi.object({
    provider:
      providerSchema
        .required(),
  });

export const listGitCredentialSchema =
  Joi.object({
    provider:
      providerSchema,

    authType:
      authTypeSchema,
  });

export const createGitCredentialSchema =
  Joi.object({
    name:
      Joi.string()
        .trim()
        .min(1)
        .max(100)
        .required(),

    provider:
      providerSchema
        .required(),

    authType:
      authTypeSchema
        .default("token"),

    username:
      Joi.string()
        .trim()
        .max(255)
        .allow("")
        .default(""),

    secret:
      Joi.when(
        "authType",
        {
          is:
            "token",

          then:
            Joi.string()
              .min(1)
              .max(8192)
              .required(),

          otherwise:
            Joi.forbidden(),
        }
      ),

    sshKey:
      Joi.when(
        "authType",
        {
          is:
            "ssh",

          then:
            objectIdSchema
              .required(),

          otherwise:
            Joi.forbidden(),
        }
      ),

    isDefault:
      Joi.boolean()
        .default(false),
  });

export const updateGitCredentialSchema =
  Joi.object({
    name:
      Joi.string()
        .trim()
        .min(1)
        .max(100),

    provider:
      providerSchema,

    authType:
      authTypeSchema,

    username:
      Joi.string()
        .trim()
        .max(255)
        .allow(""),

    secret:
      Joi.string()
        .min(1)
        .max(8192),

    sshKey:
      objectIdSchema
        .allow(null),

    isDefault:
      Joi.boolean(),
  })
    .min(1);

export const setDefaultGitCredentialSchema =
  Joi.object({
    id:
      objectIdSchema
        .required(),
  });