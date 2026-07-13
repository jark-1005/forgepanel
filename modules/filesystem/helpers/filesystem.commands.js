/*
-------------------------------------------------------
SHELL ARGUMENT ESCAPING
-------------------------------------------------------
*/

function escapeShellArg(value) {
  if (
    typeof value !== "string" ||
    value.length === 0
  ) {
    throw new TypeError(
      "Shell argument must be a non-empty string."
    );
  }

  return `'${value.replace(
    /'/g,
    `'\\''`
  )}'`;
}

/*
-------------------------------------------------------
FILESYSTEM COMMANDS
-------------------------------------------------------
*/

export const commands = {
  search(directory, keyword) {
    return [
      "find",
      escapeShellArg(directory),
      "-iname",
      escapeShellArg(
        `*${keyword}*`
      ),
    ].join(" ");
  },

  deleteRecursive(path) {
    return [
      "rm",
      "-rf",
      "--",
      escapeShellArg(path),
    ].join(" ");
  },

  copy(source, destination) {
    return [
      "cp",
      "-r",
      "--",
      escapeShellArg(source),
      escapeShellArg(destination),
    ].join(" ");
  },

  move(source, destination) {
    return [
      "mv",
      "--",
      escapeShellArg(source),
      escapeShellArg(destination),
    ].join(" ");
  },

  zip(source, archive) {
    return [
      "zip",
      "-r",
      "--",
      escapeShellArg(archive),
      escapeShellArg(source),
    ].join(" ");
  },

  unzip(archive, destination) {
    return [
      "unzip",
      "-o",
      "--",
      escapeShellArg(archive),
      "-d",
      escapeShellArg(destination),
    ].join(" ");
  },

  tail(path) {
    return [
      "tail",
      "-n",
      "100",
      "-f",
      "--",
      escapeShellArg(path),
    ].join(" ");
  },
};

export {
  escapeShellArg,
};