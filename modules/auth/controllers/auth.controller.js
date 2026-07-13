import authService from "../services/auth.service.js";
import { successResponse } from "../../../utils/response.js";

class AuthController {
  async setup(req, res, next) {
    try {
      const user = await authService.setup(req.body);

      return successResponse(
        res,
        user,
        "ForgePanel initialized successfully",
        201
      );
    } catch (error) {
      next(error);
    }
  }

  async login(req, res, next) {
    try {
      const result = await authService.login(req.body);

      return successResponse(
        res,
        result,
        "Login successful"
      );
    } catch (error) {
      next(error);
    }
  }

  async logout(req, res, next) {
    try {
      await authService.logout(req.body.refreshToken);

      return successResponse(
        res,
        null,
        "Logged out successfully"
      );
    } catch (error) {
      next(error);
    }
  }

  async refresh(req, res, next) {
    try {
      const token = await authService.refresh(req.body.refreshToken);

      return successResponse(
        res,
        token,
        "Token refreshed"
      );
    } catch (error) {
      next(error);
    }
  }
async getContext(req, res, next) {
  try {
    const context =
      await authService.getContext(
        req.user
      );

    return successResponse(
      res,
      context
    );
  } catch (error) {
    next(error);
  }
}


async switchContext(req, res, next) {
  try {
    const result =
      await authService.switchContext(
        req.user,
        req.body
      );

    return successResponse(
      res,
      result,
      "Context switched successfully."
    );
  } catch (error) {
    next(error);
  }
}
  async me(req, res, next) {
    try {
     const user =
    await authService.me(req.user._id);

      return successResponse(res, user);
    } catch (error) {
      next(error);
    }
  }

  async createUser(req, res, next) {
    try {
      const user = await authService.createUser(
        req.body,
        req.user
      );

      return successResponse(
        res,
        user,
        "User created successfully",
        201
      );
    } catch (error) {
      next(error);
    }
  }

  async setupStatus(req, res, next) {
    try {
      const status = await authService.setupStatus();

      return successResponse(res, status);
    } catch (error) {
      next(error);
    }
  }
}

export default new AuthController();