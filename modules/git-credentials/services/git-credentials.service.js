import gitCredentialRepository from "../repositories/git-credentials.repository.js";

import gitEncryptionService from "./git-encryption.service.js";

import Project from "../../../models/Project.js";

import SSHKey from "../../../models/SSHKey.js";

import AppError from "../../../utils/AppError.js";

class GitCredentialService {
  async create(
    data,
    currentUser
  ) {
    const authType =
      data.authType ||
      "token";

    let encrypted = {};

    if (
      authType ===
      "token"
    ) {
      if (!data.secret) {
        throw new AppError(
          "Git token is required.",
          400
        );
      }

      encrypted =
        gitEncryptionService.encrypt(
          data.secret
        );
    }

    if (
      authType ===
      "ssh"
    ) {
      await this.validateSSHKey(
        data.sshKey,
        currentUser
      );
    }

    if (data.isDefault) {
      await gitCredentialRepository.clearDefault(
        currentUser._id,
        data.provider
      );
    }

    const credential =
      await gitCredentialRepository.create({
        user:
          currentUser._id,

        name:
          data.name,

        provider:
          data.provider,

        authType,

        username:
          data.username ||
          "",

        sshKey:
          authType ===
          "ssh"
            ? data.sshKey
            : null,

        ...encrypted,

        isDefault:
          Boolean(
            data.isDefault
          ),
      });

    return this.sanitize(
      credential
    );
  }

  async getAll(
    currentUser,
    filter = {}
  ) {
    const safeFilter = {};

    if (filter.provider) {
      safeFilter.provider =
        filter.provider;
    }

    if (
      filter.authType
    ) {
      safeFilter.authType =
        filter.authType;
    }

    const credentials =
      await gitCredentialRepository.findByUser(
        currentUser._id,
        safeFilter
      );

    return credentials.map(
      (credential) =>
        this.sanitize(
          credential
        )
    );
  }

  async getById(
    id,
    currentUser
  ) {
    const credential =
      await gitCredentialRepository.findById(
        id
      );

    this.assertOwner(
      credential,
      currentUser
    );

    return this.sanitize(
      credential
    );
  }

  async getByProvider(
    provider,
    currentUser
  ) {
    const credentials =
      await gitCredentialRepository.findByProvider(
        currentUser._id,
        provider
      );

    return credentials.map(
      (credential) =>
        this.sanitize(
          credential
        )
    );
  }

  async update(
    id,
    data,
    currentUser
  ) {
    const credential =
      await gitCredentialRepository.findByIdWithSecret(
        id
      );

    this.assertOwner(
      credential,
      currentUser
    );

    const authType =
      data.authType ||
      credential.authType;

    const provider =
      data.provider ||
      credential.provider;

    const updateData = {
      ...data,

      authType,

      provider,
    };

    delete updateData.secret;

    if (
      authType ===
      "token"
    ) {
      if (
        data.secret !==
        undefined
      ) {
        Object.assign(
          updateData,
          gitEncryptionService.encrypt(
            data.secret
          )
        );
      } else if (
        credential.authType !==
        "token"
      ) {
        throw new AppError(
          "Git token is required when changing authentication to token.",
          400
        );
      }

      updateData.sshKey =
        null;
    }

    if (
      authType ===
      "ssh"
    ) {
      const sshKeyId =
        data.sshKey ||
        credential.sshKey;

      await this.validateSSHKey(
        sshKeyId,
        currentUser
      );

      updateData.sshKey =
        sshKeyId;

      updateData.encryptedSecret =
        null;

      updateData.encryptionIv =
        null;

      updateData.encryptionAuthTag =
        null;
    }

    if (data.isDefault) {
      await gitCredentialRepository.clearDefault(
        currentUser._id,
        provider,
        credential._id
      );
    }

    const updated =
      await gitCredentialRepository.update(
        credential._id,
        updateData
      );

    return this.sanitize(
      updated
    );
  }

  async setDefault(
    id,
    currentUser
  ) {
    const credential =
      await gitCredentialRepository.findById(
        id
      );

    this.assertOwner(
      credential,
      currentUser
    );

    await gitCredentialRepository.clearDefault(
      currentUser._id,
      credential.provider,
      credential._id
    );

    const updated =
      await gitCredentialRepository.update(
        credential._id,
        {
          isDefault:
            true,
        }
      );

    return this.sanitize(
      updated
    );
  }

  async delete(
    id,
    currentUser
  ) {
    const credential =
      await gitCredentialRepository.findById(
        id
      );

    this.assertOwner(
      credential,
      currentUser
    );

    const project =
      await Project.findOne({
        gitCredential:
          credential._id,

        isDeleted:
          false,
      });

    if (project) {
      throw new AppError(
        "Git credential is currently used by a project.",
        409
      );
    }

    await gitCredentialRepository.softDelete(
      credential._id
    );

    return {
      deleted:
        true,

      credentialId:
        credential._id,
    };
  }

  async validateSSHKey(
    sshKeyId,
    currentUser
  ) {
    if (!sshKeyId) {
      throw new AppError(
        "SSH key is required for Git SSH authentication.",
        400
      );
    }

    const sshKey =
      await SSHKey.findById(
        sshKeyId
      );

    if (!sshKey) {
      throw new AppError(
        "SSH key not found.",
        404
      );
    }

    const owner =
      sshKey.user ||
      sshKey.createdBy;

    if (
      owner &&
      owner.toString() !==
        currentUser._id.toString()
    ) {
      throw new AppError(
        "You do not have access to this SSH key.",
        403
      );
    }

    return sshKey;
  }

  assertOwner(
    credential,
    currentUser
  ) {
    if (!credential) {
      throw new AppError(
        "Git credential not found.",
        404
      );
    }

    if (
      credential.user.toString() !==
      currentUser._id.toString()
    ) {
      throw new AppError(
        "You do not have access to this Git credential.",
        403
      );
    }
  }

  sanitize(credential) {
    const data =
      credential?.toObject
        ? credential.toObject()
        : {
            ...credential,
          };

    delete data.encryptedSecret;
    delete data.encryptionIv;
    delete data.encryptionAuthTag;

    return {
      ...data,

      secret:
        data.authType ===
        "token"
          ? "********"
          : undefined,
    };
  }
}

export default new GitCredentialService();