import GitCredential from "../../../models/GitCredentials.js";

class GitCredentialRepository {
  async create(data) {
    return GitCredential.create(
      data
    );
  }

  async findById(id) {
    return GitCredential.findOne({
      _id:
        id,

      isDeleted:
        false,
    });
  }

  async findByIdWithSecret(id) {
    return GitCredential.findOne({
      _id:
        id,

      isDeleted:
        false,
    }).select(
      "+encryptedSecret +encryptionIv +encryptionAuthTag"
    );
  }

  async findByUser(
    userId,
    filter = {}
  ) {
    return GitCredential.find({
      ...filter,

      user:
        userId,

      isDeleted:
        false,
    }).sort({
      createdAt:
        -1,
    });
  }

  async findByProvider(
    userId,
    provider
  ) {
    return GitCredential.find({
      user:
        userId,

      provider,

      isDeleted:
        false,
    }).sort({
      createdAt:
        -1,
    });
  }

  async findDefaultWithSecret(
    userId,
    provider
  ) {
    return GitCredential.findOne({
      user:
        userId,

      provider,

      isDefault:
        true,

      isDeleted:
        false,
    }).select(
      "+encryptedSecret +encryptionIv +encryptionAuthTag"
    );
  }

  async update(
    id,
    data
  ) {
    return GitCredential.findOneAndUpdate(
      {
        _id:
          id,

        isDeleted:
          false,
      },

      data,

      {
        new:
          true,

        runValidators:
          true,
      }
    );
  }

  async clearDefault(
    userId,
    provider,
    excludeId = null
  ) {
    const filter = {
      user:
        userId,

      provider,

      isDeleted:
        false,
    };

    if (excludeId) {
      filter._id = {
        $ne:
          excludeId,
      };
    }

    return GitCredential.updateMany(
      filter,
      {
        $set: {
          isDefault:
            false,
        },
      }
    );
  }

  async markUsed(id) {
    return GitCredential.findByIdAndUpdate(
      id,
      {
        $set: {
          lastUsedAt:
            new Date(),
        },
      }
    );
  }

  async softDelete(id) {
    return GitCredential.findOneAndUpdate(
      {
        _id:
          id,

        isDeleted:
          false,
      },

      {
        $set: {
          isDeleted:
            true,

          deletedAt:
            new Date(),

          isDefault:
            false,
        },
      },

      {
        new:
          true,
      }
    );
  }

  async exists(id) {
    return GitCredential.exists({
      _id:
        id,

      isDeleted:
        false,
    });
  }

  async count(
    userId,
    filter = {}
  ) {
    return GitCredential.countDocuments({
      ...filter,

      user:
        userId,

      isDeleted:
        false,
    });
  }
}

export default new GitCredentialRepository();