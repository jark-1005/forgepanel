import Joi from "joi";

/*
-------------------------------------------------------
COMMON SCHEMAS
-------------------------------------------------------
*/

const pathSchema = Joi.string()
  .trim()
  .min(1)
  .max(4096);

const serverIdSchema = Joi.string()
  .hex()
  .length(24)
  .required();

const withServer = (fields = {}) =>
  Joi.object({
    serverId: serverIdSchema,
    ...fields,
  });

/*
-------------------------------------------------------
SERVER PARAMS
-------------------------------------------------------
*/

export const serverParamsSchema =
  withServer();

/*
-------------------------------------------------------
LIST
-------------------------------------------------------
*/

export const listSchema = withServer({
  path: pathSchema.default("/"),
});

/*
-------------------------------------------------------
STAT
-------------------------------------------------------
*/

export const statSchema = withServer({
  path: pathSchema.required(),
});

/*
-------------------------------------------------------
READ
-------------------------------------------------------
*/

export const readSchema = withServer({
  path: pathSchema.required(),
});

/*
-------------------------------------------------------
WRITE
-------------------------------------------------------
*/

export const writeSchema = withServer({
  path: pathSchema.required(),

  content: Joi.string()
    .allow("")
    .required(),
});

/*
-------------------------------------------------------
MKDIR
-------------------------------------------------------
*/

export const mkdirSchema = withServer({
  path: pathSchema.required(),
});

/*
-------------------------------------------------------
RENAME
-------------------------------------------------------
*/

export const renameSchema = withServer({
  oldPath: pathSchema.required(),

  newPath: pathSchema.required(),
});

/*
-------------------------------------------------------
DELETE
-------------------------------------------------------
*/

export const deleteSchema = withServer({
  path: pathSchema.required(),
});

/*
-------------------------------------------------------
DELETE RECURSIVE
-------------------------------------------------------
*/

export const deleteRecursiveSchema =
  withServer({
    path: pathSchema
      .invalid("/")
      .required(),
  });

/*
-------------------------------------------------------
CHMOD
-------------------------------------------------------
*/

export const chmodSchema = withServer({
  path: pathSchema.required(),

  mode: Joi.alternatives()
    .try(
      Joi.number()
        .integer()
        .min(0)
        .max(0o7777),

      Joi.string()
        .pattern(/^[0-7]{3,4}$/)
    )
    .required(),
});

/*
-------------------------------------------------------
UPLOAD
-------------------------------------------------------
*/

export const uploadSchema = withServer({
  remotePath: pathSchema.required(),
});

/*
-------------------------------------------------------
DOWNLOAD
-------------------------------------------------------
*/

export const downloadSchema = withServer({
  remotePath: pathSchema.required(),

  localPath: Joi.string()
    .trim()
    .min(1)
    .max(4096)
    .required(),
});

/*
-------------------------------------------------------
SEARCH
-------------------------------------------------------
*/

export const searchSchema = withServer({
  directory: pathSchema.default("/"),

  keyword: Joi.string()
    .trim()
    .min(1)
    .max(255)
    .required(),
});

/*
-------------------------------------------------------
COPY
-------------------------------------------------------
*/

export const copySchema = withServer({
  source: pathSchema.required(),

  destination: pathSchema.required(),
});

/*
-------------------------------------------------------
MOVE
-------------------------------------------------------
*/

export const moveSchema = withServer({
  source: pathSchema.required(),

  destination: pathSchema.required(),
});

/*
-------------------------------------------------------
ZIP
-------------------------------------------------------
*/

export const zipSchema = withServer({
  source: pathSchema.required(),

  archive: pathSchema.required(),
});

/*
-------------------------------------------------------
UNZIP
-------------------------------------------------------
*/

export const unzipSchema = withServer({
  archive: pathSchema.required(),

  destination: pathSchema.required(),
});

/*
-------------------------------------------------------
PREVIEW
-------------------------------------------------------
*/

export const previewSchema = withServer({
  path: pathSchema.required(),
});


/*
-------------------------------------------------------
HISTORY
-------------------------------------------------------
*/

export const historySchema =
  Joi.object({
    limit:
      Joi.number()
        .integer()
        .min(1)
        .max(500)
        .default(100),
  });