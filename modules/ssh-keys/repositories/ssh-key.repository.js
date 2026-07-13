import SSHKey from "../../../models/SSHKey.js";

class SSHKeyRepository {
  /*
  -------------------------------------------------------
  CREATE
  -------------------------------------------------------
  */

  async create(data) {
    return SSHKey.create(
      data
    );
  }

  /*
  -------------------------------------------------------
  FIND BY ID
  -------------------------------------------------------
  */

  async findById(id) {
    return SSHKey.findOne({
      _id:
        id,

      isDeleted:
        false,
    });
  }

  /*
  -------------------------------------------------------
  FIND BY ID WITH PRIVATE KEY
  -------------------------------------------------------
  */

  async findByIdWithPrivateKey(
    id
  ) {
    return SSHKey
      .findOne({
        _id:
          id,

        isDeleted:
          false,
      })
      .select(
        [
          "+encryptedPrivateKey",
          "+encryptionIv",
          "+encryptionAuthTag",
        ].join(" ")
      );
  }

  /*
  -------------------------------------------------------
  FIND ALL
  -------------------------------------------------------
  */

  async findAll(
    filter = {}
  ) {
    return SSHKey
      .find({
        ...filter,

        isDeleted:
          false,
      })
      .sort({
        createdAt:
          -1,
      });
  }

  /*
  -------------------------------------------------------
  FIND BY NAME
  -------------------------------------------------------
  */

  async findByName(name) {
    return SSHKey.findOne({
      name,

      isDeleted:
        false,
    });
  }

  /*
  -------------------------------------------------------
  FIND BY FINGERPRINT
  -------------------------------------------------------
  */

  async findByFingerprint(
    fingerprint
  ) {
    return SSHKey.findOne({
      fingerprint,

      isDeleted:
        false,
    });
  }

  /*
  -------------------------------------------------------
  UPDATE
  -------------------------------------------------------
  */

  async update(
    id,
    data
  ) {
    return SSHKey.findOneAndUpdate(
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

  /*
  -------------------------------------------------------
  SOFT DELETE
  -------------------------------------------------------
  */

  async delete(id) {
    return SSHKey.findOneAndUpdate(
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
        },
      },

      {
        new:
          true,
      }
    );
  }

  /*
  -------------------------------------------------------
  EXISTS
  -------------------------------------------------------
  */

  async exists(id) {
    return SSHKey.exists({
      _id:
        id,

      isDeleted:
        false,
    });
  }

  /*
  -------------------------------------------------------
  COUNT
  -------------------------------------------------------
  */

  async count(
    filter = {}
  ) {
    return SSHKey.countDocuments({
      ...filter,

      isDeleted:
        false,
    });
  }
}

export default new SSHKeyRepository();