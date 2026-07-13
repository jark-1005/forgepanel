import Joi from "joi";

export const createServerSchema = Joi.object({
  name: Joi.string()
    .trim()
    .max(100)
    .required(),

  description: Joi.string()
    .allow("")
    .default(""),

  hostname: Joi.string()
    .trim()
    .required(),

  ipAddress: Joi.string()
    .ip({
      version: ["ipv4", "ipv6"],
    })
    .required(),

  sshPort: Joi.number()
    .integer()
    .min(1)
    .max(65535)
    .default(22),

  username: Joi.string()
    .trim()
    .required(),

  authType: Joi.string()
    .valid("password", "privateKey")
    .default("privateKey"),

  encryptedPassword: Joi.string()
    .allow(null, ""),

  sshKey: Joi.string()
    .hex()
    .length(24)
    .allow(null),

  encryptedPassphrase: Joi.string()
    .allow(null, ""),

  operatingSystem: Joi.string()
    .default("Ubuntu"),

  timezone: Joi.string()
    .default("Asia/Kolkata"),

  workspace: Joi.string()
    .default("/var/www"),

  provider: Joi.string().valid(
    "Hostinger",
    "AWS",
    "Azure",
    "GCP",
    "DigitalOcean",
    "Hetzner",
    "Vultr",
    "Local",
    "Custom"
  ).default("Custom"),

  region: Joi.string()
    .allow(""),

  notes: Joi.string()
    .allow(""),

  tags: Joi.array()
    .items(Joi.string().trim())
    .default([]),

  isLocal: Joi.boolean()
    .default(false),
});

export const updateServerSchema =
  createServerSchema.fork(
    [
      "name",
      "hostname",
      "ipAddress",
      "username",
    ],
    (schema) => schema.optional()
  );

export const testConnectionSchema =
  Joi.object({
    id: Joi.string()
      .hex()
      .length(24)
      .required(),
  });