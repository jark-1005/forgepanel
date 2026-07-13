import backupsService from "../services/backups.service.js";
import { successResponse } from "../../../utils/response.js";

class BackupsController {
  /*
  -------------------------------------------------------
  CREATE
  -------------------------------------------------------
  */

  async create(req, res, next) {
    try {
   const backup = await backupsService.create(
  req.validated,
  req.user
);
      return successResponse(
        res,
        backup,
        "Backup created successfully.",
        201
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  GET ALL
  -------------------------------------------------------
  */

  async getAll(req, res, next) {
    try {
      const backups =
        await backupsService.getAll();

      return successResponse(
        res,
        backups
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  GET BY ID
  -------------------------------------------------------
  */

  async getById(req, res, next) {
    try {
      const backup =
        await backupsService.getById(
          req.params.id
        );

      return successResponse(
        res,
        backup
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  PROJECT BACKUPS
  -------------------------------------------------------
  */

  async getByProject(req, res, next) {
    try {
      const backups =
        await backupsService.getByProject(
          req.params.projectId
        );

      return successResponse(
        res,
        backups
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  RESTORE
  -------------------------------------------------------
  */

  async restore(req, res, next) {
    try {
      const backup =
        await backupsService.restore(
          req.params.id,
          req.user
        );

      return successResponse(
        res,
        backup,
        "Backup restored successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  DOWNLOAD
  -------------------------------------------------------
  */

  async download(req, res, next) {
    try {
      const file =
        await backupsService.download(
          req.params.id
        );

      return res.download(file);
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  DELETE
  -------------------------------------------------------
  */

  async delete(req, res, next) {
    try {
      await backupsService.delete(
        req.params.id
      );

      return successResponse(
        res,
        null,
        "Backup deleted successfully."
      );
    } catch (error) {
      next(error);
    }
  }
}

export default new BackupsController();