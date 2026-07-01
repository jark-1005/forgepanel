const timestamp = () => new Date().toISOString();

const log = (type, message) => {
  console.log(`[${timestamp()}] [${type}] ${message}`);
};

export const logger = {
  info(message) {
    log("INFO", message);
  },

  success(message) {
    log("SUCCESS", message);
  },

  warn(message) {
    log("WARN", message);
  },

  error(message) {
    log("ERROR", message);
  },
};