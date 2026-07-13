const FILESYSTEM_EVENTS = {
  UPLOAD:
    "filesystem:upload",

  UPLOAD_PROGRESS:
    "filesystem:upload-progress",

  UPLOAD_COMPLETE:
    "filesystem:upload-complete",

  DOWNLOAD:
    "filesystem:download",

  DOWNLOAD_PROGRESS:
    "filesystem:download-progress",

  DOWNLOAD_COMPLETE:
    "filesystem:download-complete",

  TAIL:
    "filesystem:tail",

  TAIL_DATA:
    "filesystem:tail-data",

  TAIL_ERROR:
    "filesystem:tail-error",

  TAIL_STARTED:
    "filesystem:tail-started",

  TAIL_STOP:
    "filesystem:tail-stop",

  TAIL_STOPPED:
    "filesystem:tail-stopped",

  TAIL_COMPLETE:
    "filesystem:tail-complete",

  ERROR:
    "filesystem:error",
};

export default FILESYSTEM_EVENTS;