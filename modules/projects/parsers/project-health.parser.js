import { PROJECT_HEALTH_CONFIG } from "../config/project-health.config.js";
import {
  PROJECT_HEALTH_STATUS,
  PROJECT_HEALTH_DIAGNOSIS,
  PROJECT_HEALTH_FAILURE_CODE,
} from "../constants/project-health.constants.js";

const parseHealthCheckResult = ({
  httpStatus = null,
  responseTimeMs = null,
  timedOut = false,
  connectionRefused = false,
  invalidHealthUrl = false,
  requestFailed = false,
} = {}) => {
  if (invalidHealthUrl) {
    return {
      status: PROJECT_HEALTH_STATUS.HEALTH_CHECK_FAILED,
      diagnosis: PROJECT_HEALTH_DIAGNOSIS.HEALTH_CHECK_FAILED,
      failureCode: PROJECT_HEALTH_FAILURE_CODE.INVALID_HEALTH_URL,
    };
  }

  if (timedOut) {
    return {
      status: PROJECT_HEALTH_STATUS.HEALTH_CHECK_FAILED,
      diagnosis: PROJECT_HEALTH_DIAGNOSIS.HEALTH_CHECK_FAILED,
      failureCode: PROJECT_HEALTH_FAILURE_CODE.REQUEST_TIMEOUT,
    };
  }

  if (connectionRefused) {
    return {
      status: PROJECT_HEALTH_STATUS.HEALTH_CHECK_FAILED,
      diagnosis: PROJECT_HEALTH_DIAGNOSIS.HEALTH_CHECK_FAILED,
      failureCode: PROJECT_HEALTH_FAILURE_CODE.CONNECTION_REFUSED,
    };
  }

  if (requestFailed) {
    return {
      status: PROJECT_HEALTH_STATUS.HEALTH_CHECK_FAILED,
      diagnosis: PROJECT_HEALTH_DIAGNOSIS.HEALTH_CHECK_FAILED,
      failureCode: PROJECT_HEALTH_FAILURE_CODE.REQUEST_FAILED,
    };
  }

  const normalizedHttpStatus = Number(httpStatus);
  const normalizedResponseTimeMs = Number(responseTimeMs);

  const hasValidHttpStatus =
    Number.isInteger(normalizedHttpStatus) &&
    normalizedHttpStatus >= 100 &&
    normalizedHttpStatus <= 599;

  if (!hasValidHttpStatus) {
    return {
      status: PROJECT_HEALTH_STATUS.HEALTH_CHECK_FAILED,
      diagnosis: PROJECT_HEALTH_DIAGNOSIS.HEALTH_CHECK_FAILED,
      failureCode: PROJECT_HEALTH_FAILURE_CODE.REQUEST_FAILED,
    };
  }

  const isSuccessfulStatus =
    normalizedHttpStatus >= PROJECT_HEALTH_CONFIG.SUCCESS_STATUS_MIN &&
    normalizedHttpStatus <= PROJECT_HEALTH_CONFIG.SUCCESS_STATUS_MAX;

  if (!isSuccessfulStatus) {
    return {
      status: PROJECT_HEALTH_STATUS.HEALTH_CHECK_FAILED,
      diagnosis: PROJECT_HEALTH_DIAGNOSIS.HEALTH_CHECK_FAILED,
      failureCode: PROJECT_HEALTH_FAILURE_CODE.HTTP_ERROR,
    };
  }

  const hasValidResponseTime =
    Number.isFinite(normalizedResponseTimeMs) &&
    normalizedResponseTimeMs >= 0;

  if (!hasValidResponseTime) {
    return {
      status: PROJECT_HEALTH_STATUS.HEALTH_CHECK_FAILED,
      diagnosis: PROJECT_HEALTH_DIAGNOSIS.HEALTH_CHECK_FAILED,
      failureCode: PROJECT_HEALTH_FAILURE_CODE.REQUEST_FAILED,
    };
  }

  if (
    normalizedResponseTimeMs >
    PROJECT_HEALTH_CONFIG.DEGRADED_RESPONSE_TIME_MS
  ) {
    return {
      status: PROJECT_HEALTH_STATUS.DEGRADED,
      diagnosis: PROJECT_HEALTH_DIAGNOSIS.DEGRADED,
      failureCode: null,
    };
  }

  return {
    status: PROJECT_HEALTH_STATUS.HEALTHY,
    diagnosis: PROJECT_HEALTH_DIAGNOSIS.HEALTHY,
    failureCode: null,
  };
};

export { parseHealthCheckResult };