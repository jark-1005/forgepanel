import projectRuntimeService from "./project-runtime.service.js";

import sshManager from "../../../integrations/ssh/ssh.manager.js";

import { PROJECT_HEALTH_CONFIG } from "../config/project-health.config.js";

import {
  PROJECT_HEALTH_STATUS,
  PROJECT_HEALTH_DIAGNOSIS,
} from "../constants/project-health.constants.js";

import {
  parseHealthCheckResult,
} from "../parsers/project-health.parser.js";

/* -------------------------------------------------------
 * PROJECT HEALTH SERVICE
 * ----------------------------------------------------- */

class ProjectHealthService {
  /* -------------------------------------------------------
   * BUILD HEALTH CHECK URL
   * ----------------------------------------------------- */

  buildHealthCheckUrl(
    configuredPort,
    configuredHealthCheckUrl
  ) {
    const port =
      Number.parseInt(configuredPort, 10);

    if (
      !Number.isInteger(port) ||
      port < 1 ||
      port > 65535
    ) {
      return null;
    }

    const rawHealthCheckUrl =
      typeof configuredHealthCheckUrl === "string"
        ? configuredHealthCheckUrl.trim()
        : "";

    let healthPath =
      PROJECT_HEALTH_CONFIG.DEFAULT_HEALTH_PATH;

    if (rawHealthCheckUrl) {
      try {
        if (
          /^https?:\/\//i.test(
            rawHealthCheckUrl
          )
        ) {
          const parsedUrl =
            new URL(rawHealthCheckUrl);

          healthPath =
            `${parsedUrl.pathname}${parsedUrl.search}`;
        } else {
          healthPath =
            rawHealthCheckUrl;
        }
      } catch {
        return null;
      }
    }

    if (!healthPath.startsWith("/")) {
      healthPath = `/${healthPath}`;
    }

    try {
      return new URL(
        `http://${PROJECT_HEALTH_CONFIG.HEALTH_CHECK_HOST}:${port}${healthPath}`
      ).toString();
    } catch {
      return null;
    }
  }

  /* -------------------------------------------------------
   * BUILD CURL COMMAND
   * ----------------------------------------------------- */

    /* -------------------------------------------------------
   * BUILD CURL COMMAND
   * ----------------------------------------------------- */

  buildCurlCommand(healthCheckUrl) {
    const encodedUrl =
      Buffer.from(
        healthCheckUrl,
        "utf8"
      ).toString("base64");

    const timeoutSeconds = Math.max(
      1,
      Math.ceil(
        PROJECT_HEALTH_CONFIG
          .REQUEST_TIMEOUT_MS / 1000
      )
    );

    const curlCommand = [
      "curl",
      "--silent",
      "--show-error",
      "--output /dev/null",
      "--write-out '%{http_code}|%{time_total}'",
      `--max-time ${timeoutSeconds}`,
      '"$HEALTH_URL"',
    ].join(" ");

    return [
      `HEALTH_URL=$(printf '%s' '${encodedUrl}' | base64 -d)`,
      `RESULT=$(${curlCommand} 2>&1)`,
      "EXIT_CODE=$?",
      `printf '\\n__FORGEPANEL_HEALTH__|%s|%s\\n' "$EXIT_CODE" "$RESULT"`,
    ].join("; ");
  }

  /* -------------------------------------------------------
   * PARSE REMOTE HEALTH OUTPUT
   * ----------------------------------------------------- */

  parseRemoteHealthOutput(output) {
    const normalizedOutput =
      typeof output === "string"
        ? output.trim()
        : "";

    const marker =
      "__FORGEPANEL_HEALTH__|";

    const markerIndex =
      normalizedOutput.lastIndexOf(marker);

    if (markerIndex === -1) {
      return {
        requestFailed: true,
      };
    }

    const healthResult =
      normalizedOutput
        .slice(
          markerIndex + marker.length
        )
        .trim();

    const separatorIndex =
      healthResult.indexOf("|");

    if (separatorIndex === -1) {
      return {
        requestFailed: true,
      };
    }

    const exitCode =
      Number.parseInt(
        healthResult
          .slice(0, separatorIndex)
          .trim(),
        10
      );

    const result =
      healthResult
        .slice(separatorIndex + 1)
        .trim();

    if (!Number.isInteger(exitCode)) {
      return {
        requestFailed: true,
      };
    }

    if (exitCode !== 0) {
      return {
        timedOut: exitCode === 28,

        connectionRefused:
          exitCode === 7,

        requestFailed:
          exitCode !== 28 &&
          exitCode !== 7,
      };
    }

    const [
      httpStatusRaw,
      responseTimeSecondsRaw,
    ] = result.split("|");

    const httpStatus =
      Number.parseInt(
        httpStatusRaw,
        10
      );

    const responseTimeSeconds =
      Number(
        responseTimeSecondsRaw
      );

    if (
      !Number.isInteger(httpStatus) ||
      !Number.isFinite(
        responseTimeSeconds
      )
    ) {
      return {
        requestFailed: true,
      };
    }

    return {
      httpStatus,

      responseTimeMs:
        Math.round(
          responseTimeSeconds * 1000
        ),
    };
  }

  /* -------------------------------------------------------
   * BUILD BASE HEALTH SNAPSHOT
   * ----------------------------------------------------- */

  buildBaseHealthSnapshot(runtime) {
    return {
      processStatus:
        runtime.status,

      processManager:
        runtime.processManager,

      processName:
        runtime.processName,

      pid:
        runtime.pid,

      configuredPort:
        runtime.port,

      portListening:
        runtime.portListening,

      healthCheckUrl: null,

      httpStatus: null,

      responseTimeMs: null,

      checkedAt:
        new Date().toISOString(),
    };
  }

  /* -------------------------------------------------------
   * GET PROJECT HEALTH
   * ----------------------------------------------------- */

  async getHealth(
    projectId,
    currentUser
  ) {
    const {
      project,
      server,
    } =
      await projectRuntimeService
        .getRuntimeContext(
          projectId,
          currentUser
        );

    const runtime =
      await projectRuntimeService
        .buildRuntimeSnapshot(
          project,
          server
        );

    const baseHealth =
      this.buildBaseHealthSnapshot(
        runtime
      );

    if (
      runtime.status !== "online"
    ) {
      return {
        status:
          PROJECT_HEALTH_STATUS
            .PROCESS_DOWN,

        diagnosis:
          PROJECT_HEALTH_DIAGNOSIS
            .PROCESS_DOWN,

        ...baseHealth,
      };
    }

    if (!runtime.portListening) {
      return {
        status:
          PROJECT_HEALTH_STATUS
            .PORT_CLOSED,

        diagnosis:
          PROJECT_HEALTH_DIAGNOSIS
            .PORT_CLOSED,

        ...baseHealth,
      };
    }

    const healthCheckUrl =
      this.buildHealthCheckUrl(
        runtime.port,
        project.healthCheckUrl
      );

    if (!healthCheckUrl) {
      const diagnosis =
        parseHealthCheckResult({
          invalidHealthUrl: true,
        });

      return {
        ...diagnosis,

        ...baseHealth,

        healthCheckUrl: null,
      };
    }

    const command =
      this.buildCurlCommand(
        healthCheckUrl
      );

    let result;

    try {
      result =
        await sshManager.execute(
          server,
          command
        );
    } catch {
      const diagnosis =
        parseHealthCheckResult({
          requestFailed: true,
        });

      return {
        ...diagnosis,

        ...baseHealth,

        healthCheckUrl,
      };
    }

    const remoteOutput = [
      result?.stdout || "",
      result?.stderr || "",
    ]
      .filter(Boolean)
      .join("\n");

    const healthResult =
      this.parseRemoteHealthOutput(
        remoteOutput
      );

    const diagnosis =
      parseHealthCheckResult(
        healthResult
      );

    return {
      ...diagnosis,

      ...baseHealth,

      healthCheckUrl,

      httpStatus:
        healthResult.httpStatus ??
        null,

      responseTimeMs:
        healthResult.responseTimeMs ??
        null,
    };
  }
}

export default new ProjectHealthService();