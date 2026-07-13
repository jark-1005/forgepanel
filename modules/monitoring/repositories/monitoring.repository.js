import Monitoring from "../../../models/Monitoring.js";

class MonitoringRepository {
  async create(data) {
    return Monitoring.create(data);
  }

  async findLatest(serverId) {
    return Monitoring.findOne({
      server: serverId,
    }).sort({
      createdAt: -1,
    });
  }

  async findHistory(
    serverId,
    limit = 60
  ) {
    return Monitoring.find({
      server: serverId,
    })
      .sort({
        createdAt: -1,
      })
      .limit(limit);
  }

  async deleteOlderThan(date) {
    return Monitoring.deleteMany({
      createdAt: {
        $lt: date,
      },
    });
  }
}

export default new MonitoringRepository();