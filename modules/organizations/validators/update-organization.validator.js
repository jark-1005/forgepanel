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
      "Organization name must be between 2 and 100 characters."
    ),

  body("settings")
    .optional()
    .isObject()
    .withMessage("Settings must be an object."),

  body("settings.timezone")
    .optional()
    .isString()
    .withMessage("Timezone must be a string."),

  body("settings.locale")
    .optional()
    .isString()
    .withMessage("Locale must be a string."),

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

  body("settings.notifications")
    .optional()
    .isBoolean()
    .withMessage(
      "Notifications must be a boolean."
    ),
];