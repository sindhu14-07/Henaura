import { ZodError } from 'zod';

/**
 * Validate request body/query/params against a Zod schema
 * @param {Object} schemas - { body?, query?, params? }
 */
export function validate(schemas) {
  return (req, res, next) => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      if (schemas.query) {
        req.query = schemas.query.parse(req.query);
      }
      if (schemas.params) {
        req.params = schemas.params.parse(req.params);
      }
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const details = err.errors.map(e => ({
          field: e.path.join('.'),
          message: e.message,
        }));
        return res.status(400).json({
          success: false,
          error: {
            message: 'Validation failed',
            details,
          },
        });
      }
      next(err);
    }
  };
}
