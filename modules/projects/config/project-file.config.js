const ONE_MEGABYTE = 1024 * 1024;

export const projectFileConfig = Object.freeze({
  maxPathLength: 1024,
  maxReadBytes: ONE_MEGABYTE,
  maxWriteBytes: ONE_MEGABYTE,
  commandTimeoutMs: 10000,
});
