import Joi from "joi";

export const webhookParamsSchema =
  Joi.object({
    projectId:
      Joi.string()
        .hex()
        .length(24)
        .required(),
  });