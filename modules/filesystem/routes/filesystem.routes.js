import { Router } from "express";

import filesystemController from "../controllers/filesystem.controller.js";

import auth from "../../../middleware/auth.js";
import validate from "../../../middleware/validate.js";
import upload from "../../../middleware/upload.js";

import {
  listSchema,
  statSchema,
  readSchema,
  writeSchema,
  mkdirSchema,
  renameSchema,
  deleteSchema,
  deleteRecursiveSchema,
  chmodSchema,
  uploadSchema,
  downloadSchema,
  searchSchema,
  copySchema,
  moveSchema,
  zipSchema,
  unzipSchema,
  previewSchema,
  historySchema,
} from "../validators/filesystem.validator.js";

const router = Router();

/*
-------------------------------------------------------
LIST DIRECTORY
-------------------------------------------------------
*/

router.get(
  "/:serverId/list",
  auth,
  validate(listSchema),
  filesystemController.list
);

/*
-------------------------------------------------------
FILE INFO
-------------------------------------------------------
*/

router.get(
  "/:serverId/stat",
  auth,
  validate(statSchema),
  filesystemController.stat
);

/*
-------------------------------------------------------
READ FILE
-------------------------------------------------------
*/

router.get(
  "/:serverId/read",
  auth,
  validate(readSchema),
  filesystemController.read
);

/*
-------------------------------------------------------
WRITE FILE
-------------------------------------------------------
*/

router.post(
  "/:serverId/write",
  auth,
  validate(writeSchema),
  filesystemController.write
);

/*
-------------------------------------------------------
CREATE DIRECTORY
-------------------------------------------------------
*/

router.post(
  "/:serverId/mkdir",
  auth,
  validate(mkdirSchema),
  filesystemController.mkdir
);

/*
-------------------------------------------------------
UPLOAD
-------------------------------------------------------
*/

router.post(
  "/:serverId/upload",
  auth,
  upload.single("file"),
  validate(uploadSchema),
  filesystemController.upload
);

/*
-------------------------------------------------------
DOWNLOAD
-------------------------------------------------------
*/

router.get(
  "/:serverId/download",
  auth,
  validate(downloadSchema),
  filesystemController.download
);

/*
-------------------------------------------------------
RENAME
-------------------------------------------------------
*/

router.put(
  "/:serverId/rename",
  auth,
  validate(renameSchema),
  filesystemController.rename
);

/*
-------------------------------------------------------
DELETE FILE
-------------------------------------------------------
*/

router.delete(
  "/:serverId/delete",
  auth,
  validate(deleteSchema),
  filesystemController.delete
);

/*
-------------------------------------------------------
DELETE RECURSIVE
-------------------------------------------------------
*/

router.delete(
  "/:serverId/delete-recursive",
  auth,
  validate(deleteRecursiveSchema),
  filesystemController.deleteRecursive
);

/*
-------------------------------------------------------
CHMOD
-------------------------------------------------------
*/

router.patch(
  "/:serverId/chmod",
  auth,
  validate(chmodSchema),
  filesystemController.chmod
);

/*
-------------------------------------------------------
SEARCH
-------------------------------------------------------
*/

router.get(
  "/:serverId/search",
  auth,
  validate(searchSchema),
  filesystemController.search
);

/*
-------------------------------------------------------
COPY
-------------------------------------------------------
*/

router.post(
  "/:serverId/copy",
  auth,
  validate(copySchema),
  filesystemController.copy
);

/*
-------------------------------------------------------
MOVE
-------------------------------------------------------
*/

router.post(
  "/:serverId/move",
  auth,
  validate(moveSchema),
  filesystemController.move
);

/*
-------------------------------------------------------
ZIP
-------------------------------------------------------
*/

router.post(
  "/:serverId/zip",
  auth,
  validate(zipSchema),
  filesystemController.zip
);

/*
-------------------------------------------------------
UNZIP
-------------------------------------------------------
*/

router.post(
  "/:serverId/unzip",
  auth,
  validate(unzipSchema),
  filesystemController.unzip
);

/*
-------------------------------------------------------
PREVIEW
-------------------------------------------------------
*/

router.get(
  "/:serverId/preview",
  auth,
  validate(previewSchema),
  filesystemController.preview
);
/*
-------------------------------------------------------
OPERATION HISTORY
-------------------------------------------------------
*/

router.get(
  "/:serverId/history",
  auth,
  validate(historySchema),
  filesystemController.history
);
export default router;