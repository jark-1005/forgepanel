import serverRepository from "../repositories/server.repository.js";
import sshManager from "../../../integrations/ssh/ssh.manager.js";
import { encrypt, decrypt } from "../../../utils/crypto.js";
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

    if (data.encryptedPassword) {
      data.encryptedPassword = encrypt(data.encryptedPassword);
    }

    if (data.encryptedPassphrase) {
      data.encryptedPassphrase = encrypt(data.encryptedPassphrase);
    }

    data.createdBy = currentUser._id;

    return serverRepository.create(data);
  }

  /**
   * Get All Servers
   */
  async getAll(filter = {}) {
    return serverRepository.findAll(filter);
  }

  /**
   * Get One Server
   */
  async getById(id) {
    const server = await serverRepository.findById(id);

    if (!server) {
      throw new AppError("Server not found.", 404);
    }

    return server;
  }

  /**
   * Update Server
   */
  async update(id, data, currentUser) {
    const server = await this.getById(id);

    if (
      data.encryptedPassword &&
      data.encryptedPassword !== ""
    ) {
      data.encryptedPassword = encrypt(
        data.encryptedPassword
      );
    }

    if (
      data.encryptedPassphrase &&
      data.encryptedPassphrase !== ""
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
  async delete(id) {
    await this.getById(id);

    return serverRepository.softDelete(id);
  }

  /**
   * Test SSH Connection
   */
  async testConnection(id) {
    const server = await this.getById(id);

    const config = {
      ...server.toObject(),
      encryptedPassword: server.encryptedPassword
        ? decrypt(server.encryptedPassword)
        : null,
      encryptedPassphrase: server.encryptedPassphrase
        ? decrypt(server.encryptedPassphrase)
        : null,
    };

    const result = await sshManager.testConnection(config);

    await serverRepository.updateStatus(
      id,
      result.success ? "online" : "error"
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