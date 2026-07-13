import {
  PROJECT_FILE_REMOTE_TYPES,
  PROJECT_FILE_TYPES,
} from "../constants/project-file.constants.js";
import { joinProjectFileRelativePath } from "../utils/project-file-path.util.js";

const normalizeRemoteFileType = (remoteType) => {
  switch (remoteType) {
    case PROJECT_FILE_REMOTE_TYPES.FILE:
      return PROJECT_FILE_TYPES.FILE;

    case PROJECT_FILE_REMOTE_TYPES.DIRECTORY:
      return PROJECT_FILE_TYPES.DIRECTORY;

    case PROJECT_FILE_REMOTE_TYPES.SYMLINK:
      return PROJECT_FILE_TYPES.SYMLINK;

    default:
      return PROJECT_FILE_TYPES.UNKNOWN;
  }
};

const normalizeModifiedAt = (timestamp) => {
  const numericTimestamp = Number.parseFloat(timestamp);

  if (!Number.isFinite(numericTimestamp)) {
    return null;
  }

  return new Date(numericTimestamp * 1000).toISOString();
};

export const parseProjectFileRecords = (
  stdout,
  parentPath = ""
) => {
  if (typeof stdout !== "string" || stdout.length === 0) {
    return [];
  }

  const fields = stdout.split("\0");
  const records = [];

  for (let index = 0; index + 3 < fields.length; index += 4) {
    const remoteType = fields[index];
    const rawSize = fields[index + 1];
    const rawModifiedAt = fields[index + 2];
    const name = fields[index + 3];

    if (!name) {
      continue;
    }

    const parsedSize = Number.parseInt(rawSize, 10);

    records.push({
      name,
      path: joinProjectFileRelativePath(parentPath, name),
      type: normalizeRemoteFileType(remoteType),
      size: Number.isFinite(parsedSize) ? parsedSize : 0,
      modifiedAt: normalizeModifiedAt(rawModifiedAt),
    });
  }

  return records;
};
