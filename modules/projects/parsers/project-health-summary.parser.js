import {
  PROJECT_HEALTH_FAILED_STATUSES,
  PROJECT_HEALTH_STATUSES,
  PROJECT_HEALTH_TRANSITIONS,
} from "../constants/project-health-monitor.constants.js";

const isHealthyStatus = (status) =>
  status === PROJECT_HEALTH_STATUSES.HEALTHY;

const isFailedStatus = (status) =>
  PROJECT_HEALTH_FAILED_STATUSES.includes(
    status
  );

const calculateFailureStreak = (records) => {
  let failureStreak = 0;

  for (
    let index = records.length - 1;
    index >= 0;
    index -= 1
  ) {
    if (
      !isFailedStatus(
        records[index].status
      )
    ) {
      break;
    }

    failureStreak += 1;
  }

  return failureStreak;
};

const calculateAverageResponseTime = (
  records
) => {
  const responseTimes =
    records
      .map(
        (record) =>
          record.responseTimeMs
      )
      .filter(
        (responseTimeMs) =>
          Number.isFinite(
            responseTimeMs
          ) &&
          responseTimeMs >= 0
      );

  if (responseTimes.length === 0) {
    return 0;
  }

  const totalResponseTime =
    responseTimes.reduce(
      (
        total,
        responseTimeMs
      ) =>
        total + responseTimeMs,
      0
    );

  return Math.round(
    totalResponseTime /
      responseTimes.length
  );
};

const findLastTransitionAt = (
  records,
  transition
) => {
  for (
    let index = records.length - 1;
    index >= 0;
    index -= 1
  ) {
    if (
      records[index].transition ===
      transition
    ) {
      return records[index].checkedAt;
    }
  }

  return null;
};

const parseProjectHealthSummary = (
  records = []
) => {
  if (records.length === 0) {
    return {
      currentStatus: null,
      totalChecks: 0,
      healthyChecks: 0,
      failedChecks: 0,
      availabilityPercent: 0,
      averageResponseTimeMs: 0,
      failureStreak: 0,
      lastFailureAt: null,
      lastRecoveryAt: null,
    };
  }

  const totalChecks =
    records.length;

  const healthyChecks =
    records.filter(
      (record) =>
        isHealthyStatus(
          record.status
        )
    ).length;

  const failedChecks =
    records.filter(
      (record) =>
        isFailedStatus(
          record.status
        )
    ).length;

  const availabilityPercent =
    Number(
      (
        (
          healthyChecks /
          totalChecks
        ) *
        100
      ).toFixed(2)
    );

  const latestRecord =
    records[
      records.length - 1
    ];

  const lastFailureRecord =
    [...records]
      .reverse()
      .find(
        (record) =>
          isFailedStatus(
            record.status
          )
      );

  return {
    currentStatus:
      latestRecord.status,

    totalChecks,

    healthyChecks,

    failedChecks,

    availabilityPercent,

    averageResponseTimeMs:
      calculateAverageResponseTime(
        records
      ),

    failureStreak:
      calculateFailureStreak(
        records
      ),

    lastFailureAt:
      lastFailureRecord?.checkedAt ??
      null,

    lastRecoveryAt:
      findLastTransitionAt(
        records,
        PROJECT_HEALTH_TRANSITIONS
          .RECOVERY_DETECTED
      ),
  };
};

export default parseProjectHealthSummary;