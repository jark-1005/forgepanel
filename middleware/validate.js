import Joi from "joi";

export default function validate(schema) {
  return (req, res, next) => {
    try {
      if (!Joi.isSchema(schema)) {
        throw new TypeError(
          "Validation schema must be a Joi schema."
        );
      }

      const data = {
        ...req.body,
        ...req.params,
        ...req.query,
      };

      const {
        error,
        value,
      } = schema.validate(
        data,
        {
          abortEarly: false,
          allowUnknown: true,
          stripUnknown: true,
          convert: true,
        }
      );

      if (error) {
        return res.status(400).json({
          success: false,
          message:
            "Validation failed.",
          errors: error.details.map(
            (item) => ({
              field:
                item.path.join("."),
              message:
                item.message,
              type:
                item.type,
            })
          ),
        });
      }

      req.validated = value;

      next();
    } catch (error) {
      next(error);
    }
  };
}