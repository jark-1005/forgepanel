import { body } from "express-validator";

export default [
  body("name")
    .optional()
    .trim()
    .isLength({
      min: 2,
      max: 100,
    })
    .withMessage(
      "Workspace name must be between 2 and 100 characters."
    ),

  body("description")
    .optional()
    .trim()
    .isLength({
      max: 500,
    })
    .withMessage(
      "Description cannot exceed 500 characters."
    ),

  body("settings")
    .optional()
    .isObject()
    .withMessage("Settings must be an object."),

  body("settings.theme")
    .optional()
    .isIn([
      "light",
      "dark",
      "system",
    ])
    .withMessage(
      "Theme must be light, dark or system."
    ),

  body("settings.defaultRuntime")
    .optional()
    .isIn([
      "node",
      "python",
      "php",
    ])
    .withMessage(
      "Default runtime must be node, python or php."
    ),

  body("settings.environment")
    .optional()
    .isIn([
      "development",
      "staging",
      "production",
    ])
    .withMessage(
      "Environment must be development, staging or production."
    ),

  body("settings.region")
    .optional()
    .isString()
    .withMessage(
      "Region must be a string."
    ),
];