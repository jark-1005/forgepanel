import AppError from "../../utils/AppError.js";

const SITES_AVAILABLE = "/etc/nginx/sites-available";
const SITES_ENABLED = "/etc/nginx/sites-enabled";
const FORGEPANEL_METRICS_LOG =
  "/var/log/nginx/forgepanel-access.log";
const NGINX_ERROR_LOG =
  "/var/log/nginx/error.log";
const FORGEPANEL_METRICS_CONFIG =
  "/etc/nginx/conf.d/forgepanel-metrics.conf";
const DOMAIN_REGEX =
  /^(?=.{1,253}$)(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;

const PATH_REGEX = /^\/[a-zA-Z0-9_./~-]{1,254}$/;

function assertDomain(domain) {
  if (typeof domain !== "string" || !DOMAIN_REGEX.test(domain)) {
    throw new AppError("Invalid domain for Nginx operation.", 400);
  }

  return domain.toLowerCase();
}

function assertPath(path) {
  if (typeof path !== "string" || !PATH_REGEX.test(path)) {
    throw new AppError("Invalid server path.", 400);
  }

  return path;
}

function assertPort(port) {
  const parsed = Number(port);

  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new AppError("Invalid proxy port.", 400);
  }

  return parsed;
}

function shellQuote(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`;
}


function assertLogReadLines(
  lines
) {
  const parsed =
    Number(lines);

  if (
    !Number.isInteger(parsed) ||
    parsed < 1 ||
    parsed > 5000
  ) {
    throw new AppError(
      "Invalid Nginx log read line count.",
      400
    );
  }

  return parsed;
}

class NginxManager {
  getAvailablePath(domain) {
    const safeDomain = assertDomain(domain);
    return `${SITES_AVAILABLE}/${safeDomain}.conf`;
  }

  getEnabledPath(domain) {
    const safeDomain = assertDomain(domain);
    return `${SITES_ENABLED}/${safeDomain}.conf`;
  }

  buildConfig({
    domain,
    mode,
    documentRoot = null,
    proxyHost = "127.0.0.1",
    proxyPort = null,
    redirectTo = null,
  }) {
    const safeDomain = assertDomain(domain);

    if (mode === "proxy") {
      const safePort = assertPort(proxyPort);

      if (proxyHost !== "127.0.0.1" && proxyHost !== "localhost") {
        throw new AppError("Only local proxy hosts are currently allowed.", 400);
      }

      return `server {
    listen 80;
    listen [::]:80;

    server_name ${safeDomain};

    location / {
        proxy_pass http://${proxyHost}:${safePort};

        proxy_http_version 1.1;

        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        proxy_read_timeout 300;
        proxy_connect_timeout 60;
        proxy_send_timeout 300;
    }
}
`;
    }

    if (mode === "static") {
      const safeRoot = assertPath(documentRoot);

      return `server {
    listen 80;
    listen [::]:80;

    server_name ${safeDomain};

    root ${safeRoot};
    index index.html index.htm;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
`;
    }

    if (mode === "redirect") {
      const target = new URL(redirectTo);

      if (!["http:", "https:"].includes(target.protocol)) {
        throw new AppError("Invalid redirect protocol.", 400);
      }

      return `server {
    listen 80;
    listen [::]:80;

    server_name ${safeDomain};

    return 301 ${target.toString()};
}
`;
    }

    throw new AppError(`Unsupported Nginx site mode: ${mode}`, 400);
  }

  async testConfig(ssh) {
    const result = await ssh.exec("sudo nginx -t");

    return {
      success: result.success,
      stdout: result.stdout,
      stderr: result.stderr,
      code: result.code,
    };
  }

  async reload(ssh) {
    const result = await ssh.exec("sudo systemctl reload nginx");

    if (!result.success) {
      throw new AppError(
        result.stderr || "Failed to reload Nginx.",
        500
      );
    }

    return result;
  }

  async siteExists(ssh, domain) {
    const path = this.getAvailablePath(domain);

    const result = await ssh.exec(
      `sudo test -f ${shellQuote(path)}`
    );

    return result.success;
  }

  async inspectSite(
  ssh,
  domain
) {
  const safeDomain =
    assertDomain(
      domain
    );

  const availablePath =
    this.getAvailablePath(
      safeDomain
    );

  const enabledPath =
    this.getEnabledPath(
      safeDomain
    );

  const [
    configResult,
    enabledResult,
    configReadResult,
    nginxResult,
  ] =
    await Promise.all([
      ssh.exec(
        `sudo test -f ${shellQuote(
          availablePath
        )}`
      ),

      ssh.exec(
        `sudo test -L ${shellQuote(
          enabledPath
        )}`
      ),

      ssh.exec(
        `sudo cat ${shellQuote(
          availablePath
        )}`
      ),

      this.testConfig(
        ssh
      ),
    ]);

  const configExists =
    configResult.success;

  const enabled =
    enabledResult.success;

  const config =
    configReadResult.success
      ? configReadResult.stdout
      : null;

  return {
    domain:
      safeDomain,

    availablePath,

    enabledPath,

    configExists,

    enabled,

    config,

    configReadable:
      configReadResult.success,

    nginxValid:
      nginxResult.success,

    nginxError:
      nginxResult.success
        ? null
        : (
            nginxResult.stderr ||
            nginxResult.stdout ||
            "Nginx configuration test failed."
          ),
  };
}

  async readSite(ssh, domain) {
    const path = this.getAvailablePath(domain);

    const result = await ssh.exec(
      `sudo cat ${shellQuote(path)}`
    );

    if (!result.success) {
      throw new AppError(
        result.stderr || "Unable to read Nginx site configuration.",
        404
      );
    }

    return result.stdout;
  }

  async createSite(ssh, site) {
    const domain = assertDomain(site.domain);
    const availablePath = this.getAvailablePath(domain);
    const enabledPath = this.getEnabledPath(domain);

    const config = this.buildConfig(site);

    const encoded = Buffer.from(config, "utf8").toString("base64");

    const tempPath =
      `/tmp/forgepanel-nginx-${domain}-${Date.now()}.conf`;

    const backupPath =
      `/tmp/forgepanel-nginx-backup-${domain}-${Date.now()}.conf`;

    const exists = await this.siteExists(ssh, domain);

    if (exists) {
      throw new AppError(
        `Nginx configuration already exists for ${domain}.`,
        409
      );
    }

    const writeResult = await ssh.exec(
      `echo ${shellQuote(encoded)} | base64 -d | sudo tee ${shellQuote(
        tempPath
      )} >/dev/null`
    );

    if (!writeResult.success) {
      throw new AppError(
        writeResult.stderr || "Unable to write temporary Nginx config.",
        500
      );
    }

    try {
      const installResult = await ssh.exec(
        [
          `sudo cp ${shellQuote(tempPath)} ${shellQuote(availablePath)}`,
          `sudo ln -sfn ${shellQuote(availablePath)} ${shellQuote(enabledPath)}`,
        ].join(" && ")
      );

      if (!installResult.success) {
        throw new AppError(
          installResult.stderr || "Unable to install Nginx configuration.",
          500
        );
      }

      const test = await this.testConfig(ssh);

      if (!test.success) {
        await ssh.exec(
          [
            `sudo rm -f ${shellQuote(enabledPath)}`,
            `sudo rm -f ${shellQuote(availablePath)}`,
          ].join(" && ")
        );

        throw new AppError(
          test.stderr || "Nginx configuration test failed.",
          500
        );
      }

      await this.reload(ssh);

      return {
        domain,
        configPath: availablePath,
        enabledPath,
      };
    } finally {
      await ssh.exec(
        `sudo rm -f ${shellQuote(tempPath)} ${shellQuote(backupPath)}`
      );
    }
  }

  async updateSite(ssh, site) {
    const domain = assertDomain(site.domain);

    const availablePath = this.getAvailablePath(domain);
    const enabledPath = this.getEnabledPath(domain);

    const config = this.buildConfig(site);

    const encoded = Buffer.from(config, "utf8").toString("base64");

    const tempPath =
      `/tmp/forgepanel-nginx-${domain}-${Date.now()}.conf`;

    const backupPath =
      `/tmp/forgepanel-nginx-backup-${domain}-${Date.now()}.conf`;

    const exists = await this.siteExists(ssh, domain);

    if (!exists) {
      throw new AppError(
        `Nginx configuration does not exist for ${domain}.`,
        404
      );
    }

    const backupResult = await ssh.exec(
      `sudo cp ${shellQuote(availablePath)} ${shellQuote(backupPath)}`
    );

    if (!backupResult.success) {
      throw new AppError(
        backupResult.stderr || "Unable to create Nginx safety copy.",
        500
      );
    }

    const writeResult = await ssh.exec(
      `echo ${shellQuote(encoded)} | base64 -d | sudo tee ${shellQuote(
        tempPath
      )} >/dev/null`
    );

    if (!writeResult.success) {
      await ssh.exec(`sudo rm -f ${shellQuote(backupPath)}`);

      throw new AppError(
        writeResult.stderr || "Unable to write temporary Nginx config.",
        500
      );
    }

    try {
      const moveResult = await ssh.exec(
        `sudo mv ${shellQuote(tempPath)} ${shellQuote(availablePath)}`
      );

      if (!moveResult.success) {
        throw new AppError(
          moveResult.stderr || "Unable to replace Nginx configuration.",
          500
        );
      }

      await ssh.exec(
        `sudo ln -sfn ${shellQuote(availablePath)} ${shellQuote(enabledPath)}`
      );

      const test = await this.testConfig(ssh);

    if (!test.success) {
  throw new AppError(
    test.stderr ||
      "Nginx configuration test failed.",
    500
  );
}

      await this.reload(ssh);

      return {
        domain,
        configPath: availablePath,
        enabledPath,
      };
 } catch (error) {
  const restore = await ssh.exec(
    `sudo cp ${shellQuote(backupPath)} ${shellQuote(availablePath)}`
  );

  if (restore.success) {
    await this.testConfig(
      ssh
    );

    await this.reload(
      ssh
    );
  }

  throw error;
} finally {
      await ssh.exec(
        `sudo rm -f ${shellQuote(tempPath)} ${shellQuote(backupPath)}`
      );
    }
  }

  async removeSite(ssh, domain) {
    const safeDomain = assertDomain(domain);

    const availablePath = this.getAvailablePath(safeDomain);
    const enabledPath = this.getEnabledPath(safeDomain);

    const backupPath =
      `/tmp/forgepanel-nginx-remove-${safeDomain}-${Date.now()}.conf`;

    const exists = await this.siteExists(ssh, safeDomain);

    if (!exists) {
      return {
        domain: safeDomain,
        removed: false,
        reason: "not_found",
      };
    }

    const backup = await ssh.exec(
      `sudo cp ${shellQuote(availablePath)} ${shellQuote(backupPath)}`
    );

    if (!backup.success) {
      throw new AppError(
        backup.stderr || "Unable to create Nginx safety copy.",
        500
      );
    }

    try {
      const remove = await ssh.exec(
        [
          `sudo rm -f ${shellQuote(enabledPath)}`,
          `sudo rm -f ${shellQuote(availablePath)}`,
        ].join(" && ")
      );

      if (!remove.success) {
        throw new AppError(
          remove.stderr || "Unable to remove Nginx site.",
          500
        );
      }

      const test = await this.testConfig(ssh);

      if (!test.success) {
        await ssh.exec(
          `sudo cp ${shellQuote(backupPath)} ${shellQuote(availablePath)}`
        );

        await ssh.exec(
          `sudo ln -sfn ${shellQuote(availablePath)} ${shellQuote(enabledPath)}`
        );

        throw new AppError(
          test.stderr || "Nginx test failed after site removal.",
          500
        );
      }

      await this.reload(ssh);

      return {
        domain: safeDomain,
        removed: true,
      };
    } catch (error) {
      const restore = await ssh.exec(
        `sudo cp ${shellQuote(backupPath)} ${shellQuote(availablePath)}`
      );

      if (restore.success) {
        await ssh.exec(
          `sudo ln -sfn ${shellQuote(availablePath)} ${shellQuote(enabledPath)}`
        );

        await this.testConfig(ssh);
        await this.reload(ssh);
      }

      throw error;
    } finally {
      await ssh.exec(`sudo rm -f ${shellQuote(backupPath)}`);
    }
  }

  async enableSite(ssh, domain) {
    const safeDomain = assertDomain(domain);

    const availablePath = this.getAvailablePath(safeDomain);
    const enabledPath = this.getEnabledPath(safeDomain);

    const result = await ssh.exec(
      `sudo ln -sfn ${shellQuote(availablePath)} ${shellQuote(enabledPath)}`
    );

    if (!result.success) {
      throw new AppError(
        result.stderr || "Unable to enable Nginx site.",
        500
      );
    }

    const test = await this.testConfig(ssh);

    if (!test.success) {
      await ssh.exec(`sudo rm -f ${shellQuote(enabledPath)}`);

      throw new AppError(
        test.stderr || "Nginx configuration test failed.",
        500
      );
    }

    await this.reload(ssh);

    return {
      domain: safeDomain,
      enabled: true,
    };
  }

  async disableSite(ssh, domain) {
    const safeDomain = assertDomain(domain);
    const enabledPath = this.getEnabledPath(safeDomain);

    const result = await ssh.exec(
      `sudo rm -f ${shellQuote(enabledPath)}`
    );

    if (!result.success) {
      throw new AppError(
        result.stderr || "Unable to disable Nginx site.",
        500
      );
    }

    const test = await this.testConfig(ssh);

    if (!test.success) {
      throw new AppError(
        test.stderr || "Nginx configuration test failed.",
        500
      );
    }

    await this.reload(ssh);

    return {
      domain: safeDomain,
      enabled: false,
    };
  }

  /*
  |--------------------------------------------------------------------------
  | FORGEPANEL METRICS LOG PATH
  |--------------------------------------------------------------------------
  */

  getMetricsLogPath() {
    return FORGEPANEL_METRICS_LOG;
  }

  /*
  |--------------------------------------------------------------------------
  | BUILD FORGEPANEL METRICS LOG CONFIG
  |--------------------------------------------------------------------------
  |
  | Dedicated machine-readable Nginx log format.
  |
  | Format:
  |
  | time | host | method | uri | status | bytes | request time
  |
  */

  buildMetricsLogConfig() {
    return `log_format forgepanel_metrics '$time_iso8601|$host|$request_method|$uri|$status|$body_bytes_sent|$request_time';

access_log ${FORGEPANEL_METRICS_LOG} forgepanel_metrics;
`;
  }

  /*
  |--------------------------------------------------------------------------
  | INSTALL FORGEPANEL METRICS LOG CONFIG
  |--------------------------------------------------------------------------
  |
  | Installs the global ForgePanel metrics access-log configuration.
  |
  | Existing configuration is backed up before replacement.
  |
  */

  async installMetricsLogConfig(ssh) {
    const config =
      this.buildMetricsLogConfig();

    const encoded = Buffer.from(
      config,
      "utf8"
    ).toString("base64");

    const tempPath =
      `/tmp/forgepanel-metrics-${Date.now()}.conf`;

    const backupPath =
      `/tmp/forgepanel-metrics-backup-${Date.now()}.conf`;

    const existsResult =
      await ssh.exec(
        `sudo test -f ${shellQuote(
          FORGEPANEL_METRICS_CONFIG
        )}`
      );

    const exists =
      existsResult.success;

    if (exists) {
      const backupResult =
        await ssh.exec(
          `sudo cp ${shellQuote(
            FORGEPANEL_METRICS_CONFIG
          )} ${shellQuote(
            backupPath
          )}`
        );

      if (!backupResult.success) {
        throw new AppError(
          backupResult.stderr ||
            "Unable to create ForgePanel metrics Nginx config backup.",
          500
        );
      }
    }

    const writeResult =
      await ssh.exec(
        `echo ${shellQuote(
          encoded
        )} | base64 -d | sudo tee ${shellQuote(
          tempPath
        )} >/dev/null`
      );

    if (!writeResult.success) {
      await ssh.exec(
        `sudo rm -f ${shellQuote(
          backupPath
        )}`
      );

      throw new AppError(
        writeResult.stderr ||
          "Unable to write ForgePanel metrics Nginx config.",
        500
      );
    }

    try {
      const installResult =
        await ssh.exec(
          `sudo mv ${shellQuote(
            tempPath
          )} ${shellQuote(
            FORGEPANEL_METRICS_CONFIG
          )}`
        );

      if (!installResult.success) {
        throw new AppError(
          installResult.stderr ||
            "Unable to install ForgePanel metrics Nginx config.",
          500
        );
      }

      const test =
        await this.testConfig(ssh);

      if (!test.success) {
        if (exists) {
          await ssh.exec(
            `sudo cp ${shellQuote(
              backupPath
            )} ${shellQuote(
              FORGEPANEL_METRICS_CONFIG
            )}`
          );
        } else {
          await ssh.exec(
            `sudo rm -f ${shellQuote(
              FORGEPANEL_METRICS_CONFIG
            )}`
          );
        }

        throw new AppError(
          test.stderr ||
            test.stdout ||
            "ForgePanel metrics Nginx configuration test failed.",
          500
        );
      }

      await this.reload(ssh);

      return {
        installed: true,
        configPath:
          FORGEPANEL_METRICS_CONFIG,
        logPath:
          FORGEPANEL_METRICS_LOG,
      };
    } catch (error) {
      if (exists) {
        const restoreResult =
          await ssh.exec(
            `sudo cp ${shellQuote(
              backupPath
            )} ${shellQuote(
              FORGEPANEL_METRICS_CONFIG
            )}`
          );

        if (restoreResult.success) {
          await this.testConfig(ssh);
          await this.reload(ssh);
        }
      }

      throw error;
    } finally {
      await ssh.exec(
        [
          `sudo rm -f ${shellQuote(
            tempPath
          )}`,
          `sudo rm -f ${shellQuote(
            backupPath
          )}`,
        ].join(" && ")
      );
    }
  }

  /*
  |--------------------------------------------------------------------------
  | INSPECT FORGEPANEL METRICS LOG
  |--------------------------------------------------------------------------
  |
  | Returns the remote Nginx metrics log identity.
  |
  | inode is required for rotation detection.
  |
  */

  async inspectMetricsLog(ssh) {
    const result =
      await ssh.exec(
        `sudo stat -c '%i|%s' ${shellQuote(
          FORGEPANEL_METRICS_LOG
        )}`
      );

    if (!result.success) {
      return {
        exists: false,
        inode: null,
        size: 0,
      };
    }

    const output =
      result.stdout.trim();

    const [
      rawInode,
      rawSize,
    ] = output.split("|");

    const inode =
      Number(rawInode);

    const size =
      Number(rawSize);

    if (
      !Number.isSafeInteger(inode) ||
      inode < 0 ||
      !Number.isSafeInteger(size) ||
      size < 0
    ) {
      throw new AppError(
        "Invalid ForgePanel metrics log metadata.",
        500
      );
    }

    return {
      exists: true,
      inode,
      size,
    };
  }

  /*
  |--------------------------------------------------------------------------
  | READ FORGEPANEL METRICS LOG CHUNK
  |--------------------------------------------------------------------------
  |
  | Reads an exact remote byte range.
  |
  | `dd` operates on bytes and prevents loading the entire Nginx access log
  | into ForgePanel memory.
  |
  */

  async readMetricsLogChunk(
    ssh,
    {
      offset,
      length,
    }
  ) {
    const safeOffset =
      Number(offset);

    const safeLength =
      Number(length);

    if (
      !Number.isSafeInteger(
        safeOffset
      ) ||
      safeOffset < 0
    ) {
      throw new AppError(
        "Invalid metrics log offset.",
        400
      );
    }

    if (
      !Number.isSafeInteger(
        safeLength
      ) ||
      safeLength <= 0
    ) {
      throw new AppError(
        "Invalid metrics log read length.",
        400
      );
    }

    const result =
      await ssh.exec(
        [
          "sudo dd",
          `if=${shellQuote(
            FORGEPANEL_METRICS_LOG
          )}`,
          "bs=1",
          `skip=${safeOffset}`,
          `count=${safeLength}`,
          "status=none",
          "| base64 -w0",
        ].join(" ")
      );

    if (!result.success) {
      throw new AppError(
        result.stderr ||
          "Unable to read ForgePanel metrics access log.",
        500
      );
    }

    const encoded =
      result.stdout.trim();

    if (!encoded) {
      return {
        bytesRead: 0,
        content: "",
      };
    }

    let buffer;

    try {
      buffer = Buffer.from(
        encoded,
        "base64"
      );
    } catch {
      throw new AppError(
        "Unable to decode ForgePanel metrics access log chunk.",
        500
      );
    }

    if (
      buffer.length >
      safeLength
    ) {
      throw new AppError(
        "ForgePanel metrics log read exceeded requested length.",
        500
      );
    }

    return {
      bytesRead:
        buffer.length,

      content:
        buffer.toString("utf8"),
    };
  }
  /*
  |--------------------------------------------------------------------------
  | READ FORGEPANEL ACCESS LOG
  |--------------------------------------------------------------------------
  |
  | Reads only a bounded recent window from the dedicated ForgePanel
  | machine-readable Nginx access log.
  |
  | The caller controls only the number of lines.
  |
  | The log path is ForgePanel-owned and cannot be supplied externally.
  |
  */

  async readAccessLogs(
    ssh,
    lines = 2000
  ) {
    const safeLines =
      assertLogReadLines(
        lines
      );

    const result =
      await ssh.exec(
        [
          "sudo tail",
          `-n ${safeLines}`,
          shellQuote(
            FORGEPANEL_METRICS_LOG
          ),
        ].join(" ")
      );

    if (!result.success) {
      throw new AppError(
        result.stderr ||
          "Unable to read ForgePanel Nginx access log.",
        500
      );
    }

    return result.stdout || "";
  }

  /*
  |--------------------------------------------------------------------------
  | READ NGINX ERROR LOG
  |--------------------------------------------------------------------------
  |
  | Reads only a bounded recent window from the fixed Nginx error log.
  |
  | Arbitrary file paths are never accepted.
  |
  */

  async readErrorLogs(
    ssh,
    lines = 2000
  ) {
    const safeLines =
      assertLogReadLines(
        lines
      );

    const result =
      await ssh.exec(
        [
          "sudo tail",
          `-n ${safeLines}`,
          shellQuote(
            NGINX_ERROR_LOG
          ),
        ].join(" ")
      );

    if (!result.success) {
      throw new AppError(
        result.stderr ||
          "Unable to read Nginx error log.",
        500
      );
    }

    return result.stdout || "";
  }
  /*
  |--------------------------------------------------------------------------
  | INSPECT FORGEPANEL METRICS CONFIG
  |--------------------------------------------------------------------------
  */

  async inspectMetricsLogConfig(ssh) {
    const result =
      await ssh.exec(
        `sudo cat ${shellQuote(
          FORGEPANEL_METRICS_CONFIG
        )}`
      );

    return {
      exists:
        result.success,

      config:
        result.success
          ? result.stdout
          : null,

      configPath:
        FORGEPANEL_METRICS_CONFIG,

      logPath:
        FORGEPANEL_METRICS_LOG,
    };
  }



}

export default new NginxManager();