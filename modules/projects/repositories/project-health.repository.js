import ProjectHealthRecord from "../../../models/ProjectHealthRecord.js";

/* -------------------------------------------------------
 * PROJECT HEALTH REPOSITORY
 * ----------------------------------------------------- */

class ProjectHealthRepository {
  create(data) {
    return ProjectHealthRecord.create(
      data
    );
  }

  findLatestByProject(projectId) {
    return ProjectHealthRecord.findOne({
      project: projectId,
    })
      .sort({
        checkedAt: -1,
      })
      .lean();
  }

  findHistoryByProject(
    projectId,
    limit
  ) {
    return ProjectHealthRecord.find({
      project: projectId,
    })
      .sort({
        checkedAt: -1,
      })
      .limit(limit)
      .lean();
  }

  findSummaryRecordsByProject(
    projectId
  ) {
    return ProjectHealthRecord.find({
      project: projectId,
    })
      .sort({
        checkedAt: 1,
      })
      .lean();
  }

  deleteOlderThan(date) {
    return ProjectHealthRecord.deleteMany({
      checkedAt: {
        $lt: date,
      },
    });
  }
}

export default new ProjectHealthRepository();