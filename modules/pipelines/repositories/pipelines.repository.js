// pipelines.repository.js

import { randomUUID } from "node:crypto";

/**
 * Persists Pipeline definitions and PipelineRun history.
 *
 * Expects optional Mongoose-style models at ../models/pipeline.model.js and
 * ../models/pipelineRun.model.js exposing `create`/`find`/`findById`/
 * `findByIdAndUpdate`/`findByIdAndDelete`. If those models don't exist yet
 * in your app, this repository transparently falls back to an in-memory
 * store so the module keeps working (e.g. in tests or before models are added).
 */

let Pipeline = null;
let PipelineRun = null;

try {
  ({ default: Pipeline } = await import("../models/pipeline.model.js"));
} catch {
  Pipeline = null;
}

try {
  ({ default: PipelineRun } = await import("../models/pipelineRun.model.js"));
} catch {
  PipelineRun = null;
}

const pipelineStore = new Map();
const runStore = new Map();

class PipelinesRepository {
  // ---- Pipeline definitions ----------------------------------------

  async createPipeline({ serverId, name, repoUrl, branch, deployPath, commands }) {
    const doc = {
      serverId,
      name,
      repoUrl,
      branch,
      deployPath,
      commands,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    if (Pipeline) {
      return Pipeline.create(doc);
    }

    const id = randomUUID();
    const record = { id, ...doc };
    pipelineStore.set(id, record);
    return record;
  }

  async listPipelines(serverId) {
    if (Pipeline) {
      return Pipeline.find({ serverId }).sort({ createdAt: -1 });
    }

    return [...pipelineStore.values()]
      .filter((p) => p.serverId === serverId)
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  async findPipelineById(pipelineId) {
    if (Pipeline) {
      return Pipeline.findById(pipelineId);
    }

    return pipelineStore.get(pipelineId) || null;
  }

  async updatePipeline(pipelineId, updates) {
    const patch = { ...updates, updatedAt: new Date() };

    if (Pipeline) {
      return Pipeline.findByIdAndUpdate(pipelineId, patch, { new: true });
    }

    const existing = pipelineStore.get(pipelineId);
    if (!existing) return null;

    const updated = { ...existing, ...patch };
    pipelineStore.set(pipelineId, updated);
    return updated;
  }

  async deletePipeline(pipelineId) {
    if (Pipeline) {
      return Pipeline.findByIdAndDelete(pipelineId);
    }

    const existing = pipelineStore.get(pipelineId) || null;
    pipelineStore.delete(pipelineId);
    return existing;
  }

  // ---- Pipeline runs --------------------------------------------------

  async createRun({ pipelineId, serverId, status, triggeredBy }) {
    const doc = {
      pipelineId,
      serverId,
      status,
      logs: [],
      triggeredBy,
      startedAt: new Date(),
      finishedAt: null,
    };

    if (PipelineRun) {
      return PipelineRun.create(doc);
    }

    const id = randomUUID();
    const record = { id, ...doc };
    runStore.set(id, record);
    return record;
  }

  async appendRunLog(runId, logEntry) {
    if (PipelineRun) {
      return PipelineRun.findByIdAndUpdate(
        runId,
        { $push: { logs: logEntry } },
        { new: true }
      );
    }

    const run = runStore.get(runId);
    if (!run) return null;

    run.logs.push(logEntry);
    return run;
  }

  async finishRun(runId, { status, finishedAt = new Date() }) {
    if (PipelineRun) {
      return PipelineRun.findByIdAndUpdate(runId, { status, finishedAt }, { new: true });
    }

    const run = runStore.get(runId);
    if (!run) return null;

    run.status = status;
    run.finishedAt = finishedAt;
    return run;
  }

  async findRunById(runId) {
    if (PipelineRun) {
      return PipelineRun.findById(runId);
    }

    return runStore.get(runId) || null;
  }

  async listRuns(pipelineId, limit) {
    if (PipelineRun) {
      return PipelineRun.find({ pipelineId }).sort({ startedAt: -1 }).limit(limit);
    }

    return [...runStore.values()]
      .filter((r) => r.pipelineId === pipelineId)
      .sort((a, b) => b.startedAt - a.startedAt)
      .slice(0, limit);
  }
}

export default new PipelinesRepository();
