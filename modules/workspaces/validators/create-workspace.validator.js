import { body } from "express-validator";

export default [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Workspace name is required.")
    .isLength({
      min: 2,
      max: 100,
    })
    .withMessage(
      "Workspace name must be between 2 and 100 characters."
    ),

  body("slug")
    .optional()
    .trim()
    .isLength({
      min: 2,
      max: 100,
    })
    .withMessage(
      "Workspace slug must be between 2 and 100 characters."
    )
    .matches(/^[a-z0-9-]+$/)
    .withMessage(
      "Workspace slug may only contain lowercase letters, numbers and hyphens."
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
];