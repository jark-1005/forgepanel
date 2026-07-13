import serverRepository from "../repositories/server.repository.js";
import sshKeyRepository from "../../ssh-keys/repositories/ssh-key.repository.js";

import sshManager from "../../../integrations/ssh/ssh.manager.js";

import {
  encrypt,
  decrypt,
} from "../../../utils/crypto.js";

import AppError from "../../../utils/AppError.js";
class ServerService {
  /**
   * Create Server
   */
  async create(data, currentUser) {
    const existsByName = await serverRepository.findByName(data.name);

    if (existsByName) {
      throw new AppError("Server name already exists.", 409);
    }

    const existsByIp = await serverRepository.findByIp(data.ipAddress);

    if (existsByIp) {
      throw new AppError("IP address already exists.", 409);
    }

if (
  typeof data.encryptedPassword === "string" &&
  data.encryptedPassword.trim() !== ""
) {
  data.encryptedPassword = encrypt(
    data.encryptedPassword
  );
}

if (
  typeof data.encryptedPassphrase === "string" &&
  data.encryptedPassphrase.trim() !== ""
) {
  data.encryptedPassphrase = encrypt(
    data.encryptedPassphrase
  );
}
  

    data.createdBy = currentUser._id;

data.organization =
  currentUser.organizationId;

data.workspace =
  currentUser.workspaceId;

    return serverRepository.create(data);
  }

  /**
   * Get All Servers
   */
 async getAll(currentUser) {
  return serverRepository.findByOrganizationAndWorkspace(
    currentUser.organizationId,
    currentUser.workspaceId
  );
}
  /**
   * Get One Server
   */
async getById(
  id,
  currentUser
) {
  const server =
    await serverRepository.findByOrganizationWorkspaceAndId(
      currentUser.organizationId,
      currentUser.workspaceId,
      id
    );

  if (!server) {
    throw new AppError(
      "Server not found.",
      404
    );
  }

  return server;
}

  /**
   * Update Server
   */
  async update(id, data, currentUser) {
    const server =
  await this.getById(
    id,
    currentUser
  );

    if (
  typeof data.encryptedPassword === "string" &&
  data.encryptedPassword.trim() !== ""
) {
      data.encryptedPassword = encrypt(
        data.encryptedPassword
      );
    }

   if (
  typeof data.encryptedPassphrase === "string" &&
  data.encryptedPassphrase.trim() !== ""
) {
      data.encryptedPassphrase = encrypt(
        data.encryptedPassphrase
      );
    }

    data.updatedBy = currentUser._id;

    return serverRepository.update(server._id, data);
  }

  /**
   * Delete Server
   */
async delete(
  id,
  currentUser
) {
  const server =
    await this.getById(
      id,
      currentUser
    );

  return serverRepository.softDelete(
    server._id
  );
}
/**
 * Test SSH Connection
 */
  /**
   * Test SSH Connection
   */
  async testConnection(id) {
    const server =
  await serverRepository.findByOrganizationWorkspaceAndId(
    currentUser.organizationId,
    currentUser.workspaceId,
    id
  );

if (!server) {
  throw new AppError(
    "Server not found.",
    404
  );
}

const credentials =
  await serverRepository.findByIdWithCredentials(
    server._id
  );

    if (!server) {
      throw new AppError(
        "Server not found.",
        404
      );
    }

    const result =
      await sshManager
        .testConnection(
          server
        );

    await serverRepository
      .updateStatus(
        id,
        result.success
          ? "online"
          : "error"
      );

    return result;
  }
  /**
   * Update Server Status
   */
  async updateStatus(id, status) {
    return serverRepository.updateStatus(id, status);
  }
}

export default new ServerService();