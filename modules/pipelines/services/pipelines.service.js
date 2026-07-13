// pipelines.service.js

import serverRepository from "../../servers/repositories/server.repository.js";
import sshPool from "../../../integrations/ssh/ssh.pool.js";
import AppError from "../../../utils/AppError.js";
import constants from "../constants/pipelines.constants.js";
import pipelinesRepository from "../repositories/pipelines.repository.js";
import { pipelineEvents, PIPELINE_EVENTS } from "../sockets/pipelines.socket.js";

const { RUN_STATUS, DEFAULT_BRANCH, MAX_RUN_HISTORY } = constants;

class PipelinesService {
  async getSSH(serverId) {
    const server = await serverRepository.findById(serverId);

    if (!server) {
      throw new AppError("Server not found.", 404);
    }

    const ssh = await sshPool.get(server);

    return { server, ssh };
  }

  // ---- Pipeline CRUD --------------------------------------------------

  async create(serverId, { name, repoUrl, branch, deployPath, commands }) {
    return pipelinesRepository.createPipeline({
      serverId,
      name,
      repoUrl,
      branch: branch || DEFAULT_BRANCH,
      deployPath,
      commands,
    });
  }

  async list(serverId) {
    return pipelinesRepository.listPipelines(serverId);
  }

  async get(pipelineId) {
    const pipeline = await pipelinesRepository.findPipelineById(pipelineId);

    if (!pipeline) {
      throw new AppError("Pipeline not found.", 404);
    }

    return pipeline;
  }

  async update(pipelineId, updates) {
    const pipeline = await pipelinesRepository.updatePipeline(pipelineId, updates);

    if (!pipeline) {
      throw new AppError("Pipeline not found.", 404);
    }

    return pipeline;
  }

  async delete(pipelineId) {
    const pipeline = await pipelinesRepository.deletePipeline(pipelineId);

    if (!pipeline) {
      throw new AppError("Pipeline not found.", 404);
    }

    return pipeline;
  }

  // ---- Runs -------------------------------------------------------------

  /**
   * Executes a pipeline's commands in order over SSH against its server,
   * persisting a log entry per command and emitting real-time events as
   * it goes. Stops on the first failed command.
   */
  async run(pipelineId, triggeredBy = "manual") {
    const pipeline = await this.get(pipelineId);
    const { ssh } = await this.getSSH(pipeline.serverId);

    const run = await pipelinesRepository.createRun({
      pipelineId,
      serverId: pipeline.serverId,
      status: RUN_STATUS.QUEUED,
      triggeredBy,
    });

    pipelineEvents.emit(PIPELINE_EVENTS.RUN_QUEUED, {
      pipelineId,
      runId: run.id,
    });

    await pipelinesRepository.finishRun(run.id, { status: RUN_STATUS.RUNNING, finishedAt: null });
    pipelineEvents.emit(PIPELINE_EVENTS.RUN_STARTED, {
      pipelineId,
      runId: run.id,
    });

    for (const command of pipeline.commands) {
      const fullCommand = `cd ${pipeline.deployPath} && ${command}`;
      const result = await ssh.exec(fullCommand);

      const logEntry = {
        command,
        stdout: result.stdout,
        stderr: result.stderr,
        success: result.success,
        ranAt: new Date(),
      };

      await pipelinesRepository.appendRunLog(run.id, logEntry);
      pipelineEvents.emit(PIPELINE_EVENTS.RUN_LOG, {
        pipelineId,
        runId: run.id,
        log: logEntry,
      });

      if (!result.success) {
        await pipelinesRepository.finishRun(run.id, { status: RUN_STATUS.FAILED });
        pipelineEvents.emit(PIPELINE_EVENTS.RUN_FAILED, {
          pipelineId,
          runId: run.id,
          failedCommand: command,
        });

        throw new AppError(
          result.stderr || `Pipeline failed on command: ${command}`,
          500
        );
      }
    }

    const finished = await pipelinesRepository.finishRun(run.id, { status: RUN_STATUS.SUCCESS });
    pipelineEvents.emit(PIPELINE_EVENTS.RUN_SUCCEEDED, {
      pipelineId,
      runId: run.id,
    });

    return finished;
  }

  async listRuns(pipelineId, limit = MAX_RUN_HISTORY) {
    // Ensure the pipeline exists so a bad pipelineId 404s cleanly.
    await this.get(pipelineId);

    return pipelinesRepository.listRuns(pipelineId, limit);
  }

  async getRun(runId) {
    const run = await pipelinesRepository.findRunById(runId);

    if (!run) {
      throw new AppError("Pipeline run not found.", 404);
    }

    return run;
  }
}

export default new PipelinesService();
