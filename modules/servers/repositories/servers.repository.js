import Server from "../../../models/Server.js";

class ServerRepository {
  /**
   * Create
   */
  async create(data) {
    return Server.create(data);
  }

  /**
   * Find by ID
   */
  async findById(id) {
    return Server.findOne({
      _id: id,
      isDeleted: false,
    });
  }

  /**
   * Find by IP
   */
  async findByIp(ipAddress) {
    return Server.findOne({
      ipAddress,
      isDeleted: false,
    });
  }

  /**
   * Find by Name
   */
  async findByName(name) {
    return Server.findOne({
      name,
      isDeleted: false,
    });
  }

  /**
   * Get All Servers
   */
  async findAll(filter = {}) {
    return Server.find({
      isDeleted: false,
      ...filter,
    }).sort({
      createdAt: -1,
    });
  }

  /**
   * Update
   */
  async update(id, data) {
    return Server.findOneAndUpdate(
      {
        _id: id,
        isDeleted: false,
      },
      data,
      {
        new: true,
        runValidators: true,
      }
    );
  }

  /**
   * Soft Delete
   */
  async softDelete(id) {
    return Server.findByIdAndUpdate(
      id,
      {
        isDeleted: true,
        deletedAt: new Date(),
      },
      {
        new: true,
      }
    );
  }

  /**
   * Hard Delete
   */
  async delete(id) {
    return Server.findByIdAndDelete(id);
  }

  /**
   * Count
   */
  async count(filter = {}) {
    return Server.countDocuments({
      isDeleted: false,
      ...filter,
    });
  }

  /**
   * Exists
   */
  async exists(id) {
    return Server.exists({
      _id: id,
      isDeleted: false,
    });
  }

  /**
   * Update Status
   */
  async updateStatus(id, status) {
    return Server.findByIdAndUpdate(
      id,
      {
        status,
      },
      {
        new: true,
      }
    );
  }

  /**
   * Update Health
   */
  async updateHealth(id, data) {
    return Server.findByIdAndUpdate(
      id,
      data,
      {
        new: true,
      }
    );
  }
}

export default new ServerRepository();