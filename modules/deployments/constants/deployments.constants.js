const DEPLOYMENT_CONSTANTS = {
  CURRENT_SWITCH_TRANSACTION: {
    readConcern: {
      level: "snapshot",
    },

    writeConcern: {
      w: "majority",
    },

    readPreference:
      "primary",
  },
};

export default DEPLOYMENT_CONSTANTS;