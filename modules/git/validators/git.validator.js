import Joi from "joi";

/*
-------------------------------------------------------
COMMON SCHEMAS
-------------------------------------------------------
*/

const objectIdSchema =
  Joi.string()
    .hex()
    .length(24)
    .required();

const serverIdSchema =
  objectIdSchema;

const projectIdSchema =
  objectIdSchema;


  const credentialIdSchema =
  Joi.string()
    .hex()
    .length(24);
const directorySchema =
  Joi.string()
    .trim()
    .min(1)
    .max(4096)
    .required();

const branchSchema =
  Joi.string()
    .trim()
    .min(1)
    .max(255)
    .required();

const repositorySchema =
  Joi.string()
    .trim()
    .min(1)
    .max(2048)
    .required();

const commitHashSchema =
  Joi.string()
    .trim()
    .pattern(
      /^[a-fA-F0-9]{7,64}$/
    )
    .required();

/*
-------------------------------------------------------
SERVER PARAMS
-------------------------------------------------------
*/

export const serverParamsSchema =
  Joi.object({
    serverId:
      serverIdSchema,
  });

/*
-------------------------------------------------------
PROJECT PARAMS
-------------------------------------------------------
*/

export const projectParamsSchema =
  Joi.object({
    serverId:
      serverIdSchema,

    projectId:
      projectIdSchema,
  });

/*
-------------------------------------------------------
CLONE
-------------------------------------------------------
*/

export const cloneSchema =
  Joi.object({
    serverId:
      serverIdSchema,

    repository:
      repositorySchema,

    directory:
      directorySchema,

    branch:
      Joi.string()
        .trim()
        .min(1)
        .max(255)
        .default("main"),

    credentialId:
      credentialIdSchema
        .allow(null),
  });

/*
-------------------------------------------------------
PROJECT ACTION
-------------------------------------------------------
*/

export const projectActionSchema =
  Joi.object({
    serverId:
      serverIdSchema,

    projectId:
      projectIdSchema,
      credentialId:
  credentialIdSchema
    .allow(null),
  });

/*
-------------------------------------------------------
CHECKOUT BRANCH
-------------------------------------------------------
*/

export const checkoutSchema =
  Joi.object({
    serverId:
      serverIdSchema,

    projectId:
      projectIdSchema,

    branch:
      branchSchema,
  });

/*
-------------------------------------------------------
CHECKOUT COMMIT
-------------------------------------------------------
*/

export const checkoutCommitSchema =
  Joi.object({
    serverId:
      serverIdSchema,

    projectId:
      projectIdSchema,

    commitHash:
      commitHashSchema,
  });



  
/*
-------------------------------------------------------
HISTORY
-------------------------------------------------------
*/

export const historySchema =
  Joi.object({
    serverId:
      serverIdSchema,

    projectId:
      projectIdSchema,

    limit:
      Joi.number()
        .integer()
        .min(1)
        .max(100)
        .default(20),
  });