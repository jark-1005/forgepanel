class MonitoringParser {
  /*
  -------------------------------------------------------
  CPU
  -------------------------------------------------------
  */

  parseCPU(output) {
    try {
      const match = output.match(
        /(\d+\.\d+)\s*id/
      );

      if (!match) {
        return 0;
      }

      return Number(
        (100 - parseFloat(match[1])).toFixed(2)
      );
    } catch {
      return 0;
    }
  }

  /*
  -------------------------------------------------------
  MEMORY
  -------------------------------------------------------
  */

  parseMemory(output) {
    try {
      const line = output
        .split("\n")
        .find((l) => l.startsWith("Mem:"));

      if (!line) {
        return {};
      }

      const values = line
        .trim()
        .split(/\s+/);

      return {
        memoryTotal: Number(values[1]),

        memoryUsed: Number(values[2]),

        memoryFree: Number(values[3]),
      };
    } catch {
      return {};
    }
  }

  /*
  -------------------------------------------------------
  SWAP
  -------------------------------------------------------
  */

  parseSwap(output) {
    try {
      const line = output
        .split("\n")
        .find((l) => l.startsWith("Swap:"));

      if (!line) {
        return {};
      }

      const values = line
        .trim()
        .split(/\s+/);

      return {
        swapTotal: Number(values[1]),

        swapUsed: Number(values[2]),

        swapFree: Number(values[3]),
      };
    } catch {
      return {};
    }
  }

  /*
  -------------------------------------------------------
  DISK
  -------------------------------------------------------
  */

parseDisk(output) {
  const lines =
    output
      .trim()
      .split("\n")
      .filter(Boolean);

  if (
    lines.length < 2
  ) {
    return {
      diskTotal:
        0,

      diskUsed:
        0,

      diskFree:
        0,

      diskUsage:
        0,
    };
  }

  const columns =
    lines[
      lines.length - 1
    ]
      .trim()
      .split(/\s+/);

  const [
    ,
    total,
    used,
    available,
    usage,
  ] = columns;

  const parseSizeToMb =
    (value) => {
      if (!value) {
        return 0;
      }

      const match =
        String(value)
          .trim()
          .match(
            /^([\d.]+)([KMGTPE]?)$/i
          );

      if (!match) {
        return 0;
      }

      const amount =
        Number(
          match[1]
        );

      const unit =
        match[2]
          .toUpperCase();

      const multipliers = {
        "":
          1 / 1024 / 1024,

        K:
          1 / 1024,

        M:
          1,

        G:
          1024,

        T:
          1024 * 1024,

        P:
          1024 *
          1024 *
          1024,

        E:
          1024 *
          1024 *
          1024 *
          1024,
      };

      return Math.round(
        amount *
        (
          multipliers[
            unit
          ] ??
          0
        )
      );
    };

  return {
    diskTotal:
      parseSizeToMb(
        total
      ),

    diskUsed:
      parseSizeToMb(
        used
      ),

    diskFree:
      parseSizeToMb(
        available
      ),

    diskUsage:
      Number(
        String(
          usage ??
          "0"
        ).replace(
          "%",
          ""
        )
      ) ||
      0,
  };
}

  /*
  -------------------------------------------------------
  NETWORK
  -------------------------------------------------------
  */

  parseNetwork(output) {
    try {
      const lines =
        output.split("\n");

      let networkIn = 0;

      let networkOut = 0;

      for (const line of lines) {
        if (
          line.includes("eth") ||
          line.includes("ens") ||
          line.includes("enp")
        ) {
          const parts =
            line.trim().split(/\s+/);

          networkIn += Number(
            parts[1] || 0
          );

          networkOut += Number(
            parts[9] || 0
          );
        }
      }

      return {
        networkIn,

        networkOut,
      };
    } catch {
      return {};
    }
  }

  /*
  -------------------------------------------------------
  UPTIME
  -------------------------------------------------------
  */

  parseUptime(output) {
    try {
      return Number(
        output.split(" ")[0]
      );
    } catch {
      return 0;
    }
  }
}

export default new MonitoringParser();