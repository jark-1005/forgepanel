import sshKeyRepository from "../repositories/ssh-key.repository.js";

import Server from "../../../models/Server.js";
import GitCredential from "../../../models/GitCredentials.js";

import AppError from "../../../utils/AppError.js";

class SSHKeyService {
  /**
   * Create SSH Key
   */
  async create(data, currentUser) {
    const existingName =
      await sshKeyRepository.findByName(
        data.name
      );

    if (existingName) {
      throw new AppError(
        "SSH key name already exists.",
        409
      );
    }

    const existingFingerprint =
      await sshKeyRepository.findByFingerprint(
        data.fingerprint
      );

    if (existingFingerprint) {
      throw new AppError(
        "SSH key fingerprint already exists.",
        409
      );
    }

    data.createdBy = currentUser._id;

    return sshKeyRepository.create(data);
  }

  /**
   * Get All SSH Keys
   */
  async getAll(filter = {}) {
    return sshKeyRepository.findAll(filter);
  }

  /**
   * Get SSH Key
   */
  async getById(id) {
    const sshKey =
      await sshKeyRepository.findById(id);

    if (!sshKey) {
      throw new AppError(
        "SSH key not found.",
        404
      );
    }

    return sshKey;
  }

  /**
   * Update SSH Key
   */
  async update(id, data) {
    const sshKey = await this.getById(id);

    if (
      data.name &&
      data.name !== sshKey.name
    ) {
      const existing =
        await sshKeyRepository.findByName(
          data.name
        );

      if (existing) {
        throw new AppError(
          "SSH key name already exists.",
          409
        );
      }
    }

    if (
      data.fingerprint &&
      data.fingerprint !== sshKey.fingerprint
    ) {
      const existing =
        await sshKeyRepository.findByFingerprint(
          data.fingerprint
        );

      if (existing) {
        throw new AppError(
          "SSH key fingerprint already exists.",
          409
        );
      }
    }

    return sshKeyRepository.update(
      id,
      data
    );
  }

  /**
   * Delete SSH Key
   */
  async delete(id) {
    await this.getById(id);

    const server = await Server.findOne({
      sshKey: id,
      isDeleted: false,
    });

    if (server) {
      throw new AppError(
        "SSH key is currently used by a server.",
        409
      );
    }

    const gitCredential =
      await GitCredential.findOne({
        sshKey: id,
      });

    if (gitCredential) {
      throw new AppError(
        "SSH key is currently used by a Git credential.",
        409
      );
    }

    return sshKeyRepository.delete(id);
  }
}

export default new SSHKeyService();