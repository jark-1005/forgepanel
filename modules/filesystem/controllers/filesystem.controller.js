import filesystemService from "../services/filesystem.service.js";

import {
  successResponse,
} from "../../../utils/response.js";
import { unlink } from "node:fs/promises";

import AppError from "../../../utils/AppError.js";

class FileSystemController {
  /*
  -------------------------------------------------------
  LIST DIRECTORY
  -------------------------------------------------------
  */

  async list(req, res, next) {
    try {
      const files =
        await filesystemService.list(
          req.params.serverId,
          req.validated.path
        );

      return successResponse(
        res,
        files,
        "Directory loaded successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  FILE DETAILS
  -------------------------------------------------------
  */

  async stat(req, res, next) {
    try {
      const stat =
        await filesystemService.stat(
          req.params.serverId,
          req.validated.path
        );

      return successResponse(
        res,
        stat,
        "File information loaded."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  READ FILE
  -------------------------------------------------------
  */

  async read(req, res, next) {
    try {
      const content =
        await filesystemService.read(
          req.params.serverId,
          req.validated.path
        );

      return successResponse(
        res,
        content,
        "File loaded successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  WRITE FILE
  -------------------------------------------------------
  */

  async write(req, res, next) {
    try {
      const {
        path,
        content,
      } = req.validated;

      const result =
        await filesystemService.write(
          req.params.serverId,
          path,
          content
        );

      return successResponse(
        res,
        result,
        "File saved successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  CREATE DIRECTORY
  -------------------------------------------------------
  */

  async mkdir(req, res, next) {
    try {
      const result =
        await filesystemService.mkdir(
          req.params.serverId,
          req.validated.path
        );

      return successResponse(
        res,
        result,
        "Folder created successfully.",
        201
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  RENAME
  -------------------------------------------------------
  */

  async rename(req, res, next) {
    try {
      const {
        oldPath,
        newPath,
      } = req.validated;

      const result =
        await filesystemService.rename(
          req.params.serverId,
          oldPath,
          newPath
        );

      return successResponse(
        res,
        result,
        "Renamed successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  DELETE FILE
  -------------------------------------------------------
  */

  async delete(req, res, next) {
    try {
      const result =
        await filesystemService.delete(
          req.params.serverId,
          req.validated.path
        );

      return successResponse(
        res,
        result,
        "File deleted successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  DELETE RECURSIVE
  -------------------------------------------------------
  */

  async deleteRecursive(
    req,
    res,
    next
  ) {
    try {
      const result =
        await filesystemService.deleteRecursive(
          req.params.serverId,
          req.validated.path
        );

      return successResponse(
        res,
        result,
        "Path deleted successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  CHMOD
  -------------------------------------------------------
  */

  async chmod(req, res, next) {
    try {
      const {
        path,
        mode,
      } = req.validated;

      const normalizedMode =
        typeof mode === "string"
          ? Number.parseInt(mode, 8)
          : mode;

      const result =
        await filesystemService.chmod(
          req.params.serverId,
          path,
          normalizedMode
        );

      return successResponse(
        res,
        result,
        "Permissions updated successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  UPLOAD
  -------------------------------------------------------
  */

async upload(req, res, next) {
  let temporaryFile = null;

  try {
    if (!req.file?.path) {
      throw new AppError(
        "Upload file is required.",
        400
      );
    }

    temporaryFile = req.file.path;

    const result =
      await filesystemService.upload(
        req.params.serverId,
        temporaryFile,
        req.validated.remotePath
      );

    return successResponse(
      res,
      result,
      "Upload completed successfully."
    );
  } catch (error) {
    next(error);
  } finally {
    if (temporaryFile) {
      try {
        await unlink(temporaryFile);
      } catch (cleanupError) {
        console.error(
          "Failed to remove temporary upload:",
          cleanupError.message
        );
      }
    }
  }
}

  /*
  -------------------------------------------------------
  DOWNLOAD
  -------------------------------------------------------
  */

  async download(req, res, next) {
    try {
      const {
        remotePath,
        localPath,
      } = req.validated;

      const result =
        await filesystemService.download(
          req.params.serverId,
          remotePath,
          localPath
        );

      return successResponse(
        res,
        result,
        "Download completed successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  SEARCH
  -------------------------------------------------------
  */

  async search(req, res, next) {
    try {
      const {
        directory,
        keyword,
      } = req.validated;

      const files =
        await filesystemService.search(
          req.params.serverId,
          directory,
          keyword
        );

      return successResponse(
        res,
        files,
        "Search completed successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  COPY
  -------------------------------------------------------
  */

  async copy(req, res, next) {
    try {
      const {
        source,
        destination,
      } = req.validated;

      const result =
        await filesystemService.copy(
          req.params.serverId,
          source,
          destination
        );

      return successResponse(
        res,
        result,
        "Copied successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  MOVE
  -------------------------------------------------------
  */

  async move(req, res, next) {
    try {
      const {
        source,
        destination,
      } = req.validated;

      const result =
        await filesystemService.move(
          req.params.serverId,
          source,
          destination
        );

      return successResponse(
        res,
        result,
        "Moved successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  ZIP
  -------------------------------------------------------
  */

  async zip(req, res, next) {
    try {
      const {
        source,
        archive,
      } = req.validated;

      const result =
        await filesystemService.zip(
          req.params.serverId,
          source,
          archive
        );

      return successResponse(
        res,
        result,
        "Archive created successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  UNZIP
  -------------------------------------------------------
  */

  async unzip(req, res, next) {
    try {
      const {
        archive,
        destination,
      } = req.validated;

      const result =
        await filesystemService.unzip(
          req.params.serverId,
          archive,
          destination
        );

      return successResponse(
        res,
        result,
        "Archive extracted successfully."
      );
    } catch (error) {
      next(error);
    }
  }

  /*
  -------------------------------------------------------
  PREVIEW
  -------------------------------------------------------
  */

  async preview(req, res, next) {
    try {
      const preview =
        await filesystemService.preview(
          req.params.serverId,
          req.validated.path
        );

      return successResponse(
        res,
        preview,
        "Preview loaded successfully."
      );
    } catch (error) {
      next(error);
    }
  }

/*
  -------------------------------------------------------
  OPERATION HISTORY
  -------------------------------------------------------
  */

  async history(
    req,
    res,
    next
  ) {
    try {
      const history =
        await filesystemService.history(
          req.params.serverId,
          req.validated.limit
        );

      return successResponse(
        res,
        history,
        "Filesystem operation history loaded successfully."
      );
    } catch (error) {
      next(error);
    }
  }


}

export default new FileSystemController();