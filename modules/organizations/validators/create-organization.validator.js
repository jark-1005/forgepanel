import { body } from "express-validator";

export default [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Organization name is required.")
    .isLength({
      min: 2,
      max: 100,
    })
    .withMessage(
      "Organization name must be between 2 and 100 characters."
    ),

  body("slug")
    .optional()
    .trim()
    .isLength({
      min: 2,
      max: 100,
    })
    .withMessage(
      "Slug must be between 2 and 100 characters."
    )
    .matches(/^[a-z0-9-]+$/)
    .withMessage(
      "Slug may only contain lowercase letters, numbers and hyphens."
    ),
];