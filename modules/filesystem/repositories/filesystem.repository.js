import FileOperation from "../../../models/FileOperation.js";

class FilesystemRepository {
  /*
  -------------------------------------------------------
  CREATE OPERATION
  -------------------------------------------------------
  */

  async create(data) {
    return FileOperation.create(data);
  }

  /*
  -------------------------------------------------------
  OPERATION HISTORY
  -------------------------------------------------------
  */

  async history(
    serverId,
    limit = 100
  ) {
    return FileOperation.find({
      server: serverId,
    })
      .sort({
        createdAt: -1,
      })
      .limit(limit);
  }

  /*
  -------------------------------------------------------
  DELETE SERVER HISTORY
  -------------------------------------------------------
  */

  async deleteByServer(serverId) {
    return FileOperation.deleteMany({
      server: serverId,
    });
  }

  /*
  -------------------------------------------------------
  COUNT OPERATIONS
  -------------------------------------------------------
  */

  async count(serverId) {
    return FileOperation.countDocuments({
      server: serverId,
    });
  }
}

export default new FilesystemRepository();