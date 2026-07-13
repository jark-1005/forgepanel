
import domainsRepository from "../repositories/domains.repository.js";

import domainHealthService from "../services/domain-health.service.js";

import domainHealthConfig from "../config/domain-health.config.js";

class DomainHealthWorker {
  constructor() {
    this.running =
      false;

    this.scanPromise =
      null;
  }

  async _runWithConcurrency(
    items,
    concurrency,
    operation
  ) {
    let cursor =
      0;

    const worker = async () => {
      while (true) {
        const index =
          cursor++;

        if (
          index >= items.length
        ) {
          return;
        }

        await operation(
          items[index]
        );
      }
    };

    const workerCount =
      Math.min(
        concurrency,
        items.length
      );

    await Promise.all(
      Array.from(
        {
          length:
            workerCount,
        },
        () => worker()
      )
    );
  }

  async _scan() {
    const staleBefore =
      new Date(
        Date.now() -
          domainHealthConfig
            .staleAfterMs
      );

    const domains =
      await domainsRepository
        .findRuntimeHealthCandidates(
          staleBefore,
          domainHealthConfig
            .batchSize
        );

    if (!domains.length) {
      return {
        checked: 0,
      };
    }

    let checked =
      0;

    await this._runWithConcurrency(
      domains,
      domainHealthConfig
        .concurrency,
      async (domain) => {
        try {
          await domainHealthService.check(
  domain,
  {
    actorType:
      "worker",

    actor:
      null,

    source:
      "domain-health-worker",

    metadata: {
      source:
        "domain-health-worker",
    },
  }
);
        } catch (error) {
          console.error(
            "[DOMAIN HEALTH CHECK FAILED]",
            {
              domainId:
                domain.id,

              domain:
                domain.domain,

              error:
                error.message,
            }
          );
        } finally {
          checked += 1;
        }
      }
    );

    return {
      checked,
    };
  }

  async runOnce() {
    if (this.scanPromise) {
      return this.scanPromise;
    }

    this.scanPromise =
      this._scan()
        .finally(() => {
          this.scanPromise =
            null;
        });

    return this.scanPromise;
  }

  start() {
    if (
      this.running ||
      !domainHealthConfig.enabled
    ) {
      return;
    }

    this.running =
      true;

    const loop = async () => {
      if (!this.running) {
        return;
      }

      try {
        const result =
          await this.runOnce();

        if (
          result.checked > 0
        ) {
          console.log(
            "[DOMAIN HEALTH SCAN COMPLETE]",
            {
              checked:
                result.checked,
            }
          );
        }
      } catch (error) {
        console.error(
          "[DOMAIN HEALTH SCAN FAILED]",
          {
            error:
              error.message,
          }
        );
      }

      if (!this.running) {
        return;
      }

      this.timer =
        setTimeout(
          loop,
          domainHealthConfig
            .intervalMs
        );

      this.timer.unref?.();
    };

    loop();
  }

  stop() {
    this.running =
      false;

    if (this.timer) {
      clearTimeout(
        this.timer
      );

      this.timer =
        null;
    }
  }
}

export default new DomainHealthWorker();

