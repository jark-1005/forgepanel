import Joi from "joi";

export const createSSHKeySchema =
  Joi.object({
    name: Joi.string()
      .trim()
      .max(100)
      .required(),

    publicKey: Joi.string()
      .trim()
      .required(),

    privateKey: Joi.string()
      .required(),

    fingerprint: Joi.string()
      .trim()
      .required(),
  });

export const updateSSHKeySchema =
  Joi.object({
    name: Joi.string()
      .trim()
      .max(100),

    publicKey: Joi.string()
      .trim(),

    privateKey: Joi.string(),

    fingerprint: Joi.string()
      .trim(),
  })
  .min(1);