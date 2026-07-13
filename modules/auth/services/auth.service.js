import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import env from "../../../config/env.js";
import authRepository from "../repositories/auth.repository.js";
import AppError from "../../../utils/AppError.js";

const SALT_ROUNDS = 12;

const ACCESS_TOKEN_EXPIRY = "15m";
const REFRESH_TOKEN_EXPIRY = "7d";
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function sanitizeUser(user) {
  const plain = user.toObject
    ? user.toObject()
    : { ...user };

  delete plain.password;

  return plain;
}

class AuthService {



  async getContext(currentUser) {
  return {
    organizationId:
      currentUser.organizationId,

    workspaceId:
      currentUser.workspaceId,
  };
}



async switchContext(
  currentUser,
  payload
) {
  const {
    organizationId,
    workspaceId,
  } = payload;

  const accessToken =
    this._signAccessToken(
      currentUser,
      {
        organizationId,
        workspaceId,
      }
    );

  const refreshToken =
    this._signRefreshToken(
      currentUser,
      {
        organizationId,
        workspaceId,
      }
    );

  return {
    accessToken,
    refreshToken,

    organizationId,
    workspaceId,
  };
}
  /*
  -------------------------------------------------------
  INITIAL SETUP
  -------------------------------------------------------
  */

  async setup(data) {
    const { name, email, password } = data || {};

    if (!name || !email || !password) {
      throw new AppError(
        "Name, email and password are required.",
        400
      );
    }

    const existingUserCount =
      await authRepository.countUsers();

    if (existingUserCount > 0) {
      throw new AppError(
        "ForgePanel has already been initialized.",
        409
      );
    }

    const hashedPassword = await bcrypt.hash(
      password,
      SALT_ROUNDS
    );

    const user = await authRepository.createUser({
      name,
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      role: "admin",
    });

    return sanitizeUser(user);
  }

  async setupStatus() {
    const count = await authRepository.countUsers();

    return {
      isSetup: count > 0,
    };
  }

  /*
  -------------------------------------------------------
  AUTHENTICATION
  -------------------------------------------------------
  */

  async login(data) {
    const { email, password } = data || {};

    if (!email || !password) {
      throw new AppError(
        "Email and password are required.",
        400
      );
    }

    const user = await authRepository.findByEmail(
      email.toLowerCase().trim()
    );

    if (!user) {
      throw new AppError(
        "Invalid email or password.",
        401
      );
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      throw new AppError(
        "Invalid email or password.",
        401
      );
    }

    const context = {
  organizationId: null,
  workspaceId: null,
};

const accessToken =
  this._signAccessToken(
    user,
    context
  );

const refreshToken =
  this._signRefreshToken(
    user,
    context
  );

    await authRepository.createSession({
      user: user._id,
      refreshToken,
      expiresAt: new Date(
        Date.now() + REFRESH_TOKEN_TTL_MS
      ),
    });

    return {
      user: sanitizeUser(user),
      accessToken,
      refreshToken,
    };
  }

  async logout(refreshToken) {
    if (!refreshToken) {
      throw new AppError(
        "Refresh token is required.",
        400
      );
    }

    await authRepository.deleteSession(refreshToken);

    return true;
  }

  async refresh(refreshToken) {
    if (!refreshToken) {
      throw new AppError(
        "Refresh token is required.",
        400
      );
    }

    const session = await authRepository.findSession(
      refreshToken
    );

    if (!session) {
      throw new AppError(
        "Invalid or expired refresh token.",
        401
      );
    }

    if (
      session.expiresAt &&
      session.expiresAt.getTime() < Date.now()
    ) {
      await authRepository.deleteSession(refreshToken);

      throw new AppError(
        "Refresh token has expired.",
        401
      );
    }

    let payload;

    try {
    payload = jwt.verify(
  refreshToken,
  env.REFRESH_SECRET
);
    } catch {
      await authRepository.deleteSession(refreshToken);

      throw new AppError(
        "Invalid or expired refresh token.",
        401
      );
    }

    const user = await authRepository.findById(
      payload.id
    );

    if (!user) {
      throw new AppError("User not found.", 404);
    }

    const accessToken = this._signAccessToken(user);
    const newRefreshToken = this._signRefreshToken(user);

    await authRepository.updateSession(session._id, {
      refreshToken: newRefreshToken,
      expiresAt: new Date(
        Date.now() + REFRESH_TOKEN_TTL_MS
      ),
    });

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  }

  async me(userId) {
    const user =
      await authRepository.findById(userId);

    if (!user) {
      throw new AppError(
        "User not found.",
        404
      );
    }

    return user;
  }

  /*
  -------------------------------------------------------
  USER MANAGEMENT
  -------------------------------------------------------
  */

  async createUser(data, currentUser) {
    if (!currentUser || currentUser.role !== "admin") {
      throw new AppError(
        "Only admins can create users.",
        403
      );
    }

    const { name, email, password, role } = data || {};

    if (!name || !email || !password) {
      throw new AppError(
        "Name, email and password are required.",
        400
      );
    }

    const existing = await authRepository.findByEmail(
      email.toLowerCase().trim()
    );

    if (existing) {
      throw new AppError(
        "A user with this email already exists.",
        409
      );
    }

    const hashedPassword = await bcrypt.hash(
      password,
      SALT_ROUNDS
    );

    const user = await authRepository.createUser({
      name,
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      role: role || "developer",
    });

    return sanitizeUser(user);
  }

  /*
  -------------------------------------------------------
  INTERNAL HELPERS
  -------------------------------------------------------
  */

_signAccessToken(
  user,
  context = {}
) {
  return jwt.sign(
    {
      id: user._id,

      role: user.role,

      organizationId:
        context.organizationId ??
        user.organizationId ??
        null,

      workspaceId:
        context.workspaceId ??
        user.workspaceId ??
        null,
    },
    env.JWT_SECRET,
    {
      expiresIn: env.JWT_EXPIRES,
    }
  );
}
_signRefreshToken(
  user,
  context = {}
) {
  return jwt.sign(
    {
      id: user._id,

      organizationId:
        context.organizationId ??
        user.organizationId ??
        null,

      workspaceId:
        context.workspaceId ??
        user.workspaceId ??
        null,
    },
    env.REFRESH_SECRET,
    {
      expiresIn: env.REFRESH_EXPIRES,
    }
  );
}
}

export default new AuthService();