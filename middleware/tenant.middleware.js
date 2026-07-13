class TenantMiddleware {
  async handle(req, res, next) {
    try {
      const {
        organizationId,
        workspaceId,
      } = req.user;

      if (!organizationId) {
        return res.status(400).json({
          success: false,
          message: "No active organization selected.",
        });
      }

      if (!workspaceId) {
        return res.status(400).json({
          success: false,
          message: "No active workspace selected.",
        });
      }

      req.tenant = {
        organizationId,
        workspaceId,
      };

      next();
    } catch (error) {
      next(error);
    }
  }
}

export default new TenantMiddleware();