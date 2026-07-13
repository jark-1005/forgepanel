  import Project from "../../../models/Project.js";

  import serverRepository from "../../servers/repositories/server.repository.js";

  import sshPool from "../../../integrations/ssh/ssh.pool.js";

  import nginxManager from "../../../integrations/nginx/nginx.manager.js";

  import AppError from "../../../utils/AppError.js";

  import constants from "../constants/domains.constants.js";

  import domainsRepository from "../repositories/domains.repository.js";

  import domainsHelpers from "../helpers/domains.helpers.js";

  import domainHealthService from "./domain-health.service.js";

  import domainEvents, {
    DOMAIN_EVENTS,
  } from "../events/domains.events.js";
import {
  getDomainMetricOverview,
  getDomainMetricTimeline,
  getDomainMetricStatusDistribution,
  getDomainMetricTopPaths,
} from "./domain-metrics.service.js";
  const {
    DOMAIN_STATUS,
  } = constants;

  const domainLocks =
    new Map();

  class DomainsService {
    async _withDomainLock(
      key,
      operation
    ) {
      const lockKey =
        String(key);

      const previous =
        domainLocks.get(lockKey) ||
        Promise.resolve();

      let release;

      const current =
        new Promise(
          (resolve) => {
            release =
              resolve;
          }
        );

      domainLocks.set(
        lockKey,
        current
      );

      await previous.catch(
        () => {}
      );

      try {
        return await operation();
      } finally {
        release();

        if (
          domainLocks.get(
            lockKey
          ) === current
        ) {
          domainLocks.delete(
            lockKey
          );
        }
      }
    }

 async _getOwnedServer(
  serverId,
  user,
  {
    credentials = false,
  } = {}
) {
  domainsHelpers.assertObjectId(
    serverId,
    "serverId"
  );

  if (!user?._id) {
    throw new AppError(
      "Unauthorized.",
      401
    );
  }

  const server = credentials
    ? await serverRepository.findByIdWithCredentials(
        user.organizationId,
        user.workspaceId,
        serverId
      )
    : await serverRepository.findByOrganizationWorkspaceAndId(
        user.organizationId,
        user.workspaceId,
        serverId
      );

  if (!server) {
    throw new AppError(
      "Server not found.",
      404
    );
  }

  return server;
}

    async _getSSH(
      serverId,
      user
    ) {
      const server =
        await this._getOwnedServer(
          serverId,
          user,
          {
            credentials: true,
          }
        );

      const ssh =
        await sshPool.get(
          server
        );

      return {
        server,
        ssh,
      };
    }

    async _validateProject(
      projectId,
      serverId,
      user
    ) {
      if (!projectId) {
        return null;
      }

      domainsHelpers.assertObjectId(
        projectId,
        "projectId"
      );

      const project =
        await Project.findOne({
    _id: projectId,
    server: serverId,
    organization: user.organizationId,
    workspace: user.workspaceId,
    isDeleted: false,
});

      if (!project) {
        throw new AppError(
          "Project not found on this server.",
          404
        );
      }

  

      return project;
    }

    async _getOwnedDomain(
      domainId,
      user
    ) {
      domainsHelpers.assertObjectId(
        domainId,
        "domainId"
      );

      const domain =
        await domainsRepository.findById(
    user.organizationId,
    user.workspaceId,
    domainId
)

      if (!domain) {
        throw new AppError(
          "Domain not found.",
          404
        );
      }

      await this._getOwnedServer(
        domain.server,
        user
      );

      return domain;
    }

    async list(
      serverId,
      user
    ) {
      await this._getOwnedServer(
        serverId,
        user
      );

      return domainsRepository.list(
    user.organizationId,
    user.workspaceId,
    serverId
);
    }

    async get(
      domainId,
      user
    ) {
      return this._getOwnedDomain(
        domainId,
        user
      );
    }

  async create(
    serverId,
    payload,
    user
  ) {
    const normalizedDomain =
      domainsHelpers.normalizeDomain(
        payload.domain
      );

    const lockKey =
      `${serverId}:${normalizedDomain}`;

    return this._withDomainLock(
      lockKey,
      async () => {
        const {
          ssh,
        } =
          await this._getSSH(
            serverId,
            user
          );

        await this._validateProject(
          payload.projectId,
          serverId,
          user
        );

        const existing =
          await domainsRepository
            .findByServerAndDomain(
    user.organizationId,
    user.workspaceId,
    serverId,
    normalizedDomain
)

        if (existing) {
          throw new AppError(
            "Domain already exists on this server.",
            409
          );
        }

        const data =
          domainsHelpers
            .buildCreateData(
              serverId,
              {
                ...payload,

                domain:
                  normalizedDomain,
              }
            );
data.organization =
    user.organizationId;

data.workspace =
    user.workspaceId;

data.createdBy =
    user._id;
        const record =
          await domainsRepository.create(
            data
          );

        domainEvents.emit(
          DOMAIN_EVENTS.DOMAIN_CREATE_QUEUED,
          {
            serverId,

            domainId:
              record.id,

            domain:
              record.domain,

            actorType:
              "user",

            actor:
              user._id,

            previousState:
              null,

            newState: {
              status:
                record.status,
            },
          }
        );

      await domainsRepository.update(
    user.organizationId,
    user.workspaceId,
    record.id,
    {
        status: DOMAIN_STATUS.CONFIGURING,
        lastError: null,
    }
);

        domainEvents.emit(
          DOMAIN_EVENTS.DOMAIN_CONFIGURING,
          {
            serverId,

            domainId:
              record.id,

            domain:
              record.domain,

            actorType:
              "user",

            actor:
              user._id,

            previousState: {
              status:
                record.status,
            },

            newState: {
              status:
                DOMAIN_STATUS.CONFIGURING,
            },
          }
        );

        try {
          const runtime =
            await nginxManager
              .createSite(
                ssh,
                domainsHelpers
                  .toNginxSite(
                    record
                  )
              );

        const active =
    await domainsRepository.update(
        user.organizationId,
        user.workspaceId,
        record.id,
                {
                  nginxConfigPath:
                    runtime.configPath,

                  status:
                    DOMAIN_STATUS.ACTIVE,

                  lastError:
                    null,
                }
              );

          domainEvents.emit(
            DOMAIN_EVENTS.DOMAIN_CREATED,
            {
              serverId,

              domainId:
                active.id,

              domain:
                active.domain,

              actorType:
                "user",

              actor:
                user._id,

              previousState: {
                status:
                  DOMAIN_STATUS.CONFIGURING,
              },

              newState: {
                status:
                  active.status,
              },
            }
          );

          return active;
        } catch (error) {
        await domainsRepository.update(
    user.organizationId,
    user.workspaceId,
    record.id,
            {
              status:
                DOMAIN_STATUS.FAILED,

              lastError:
                error.message,
            }
          );

          domainEvents.emit(
            DOMAIN_EVENTS.DOMAIN_CREATE_FAILED,
            {
              serverId,

              domainId:
                record.id,

              domain:
                record.domain,

              actorType:
                "user",

              actor:
                user._id,

              previousState: {
                status:
                  DOMAIN_STATUS.CONFIGURING,
              },

              newState: {
                status:
                  DOMAIN_STATUS.FAILED,
              },

              reason:
                error.message,
            }
          );

          throw error;
        }
      }
    );
  }

  async update(
    domainId,
    payload,
    user
  ) {
    return this._withDomainLock(
      domainId,
      async () => {
        const domain =
          await this._getOwnedDomain(
            domainId,
            user
          );

        const {
          ssh,
        } =
          await this._getSSH(
            domain.server,
            user
          );

        const updates =
          domainsHelpers
            .buildUpdateData(
              payload
            );

        const oldDomain =
          domain.domain;

        const newDomain =
          updates.domain ??
          oldDomain;

        const isRename =
          newDomain !==
          oldDomain;

        /*
        |--------------------------------------------------------------------------
        | DOMAIN RENAME DUPLICATE CHECK
        |--------------------------------------------------------------------------
        */

        if (isRename) {
         const existing =
    await domainsRepository.findByServerAndDomain(
        user.organizationId,
        user.workspaceId,
        domain.server,
        newDomain
    );

          if (
            existing &&
            existing.id.toString() !==
              domain.id.toString()
          ) {
            throw new AppError(
              "Domain already exists on this server.",
              409
            );
          }
        }

        const candidate = {
          ...domain.toObject(),
          ...updates,

          domain:
            newDomain,
        };

        await domainsRepository.update(
           user.organizationId,
    user.workspaceId,
          domain.id,
          {
            status:
              DOMAIN_STATUS.CONFIGURING,

            lastError:
              null,
          }
        );

        /*
        |--------------------------------------------------------------------------
        | STANDARD SITE UPDATE
        |--------------------------------------------------------------------------
        */

        if (!isRename) {
          try {
            const runtime =
              await nginxManager
                .updateSite(
                  ssh,
                  domainsHelpers
                    .toNginxSite(
                      candidate
                    )
                );

           const updated =
    await domainsRepository.update(
        user.organizationId,
        user.workspaceId,
        domain.id,
                  {
                    ...updates,

                    nginxConfigPath:
                      runtime.configPath,

                    status:
                      DOMAIN_STATUS.ACTIVE,

                    lastError:
                      null,
                  }
                );

            domainEvents.emit(
              DOMAIN_EVENTS.DOMAIN_UPDATED,
              {
                serverId:
                  domain.server.toString(),

                domainId:
                  updated.id,

                domain:
                  updated.domain,
              }
            );

            return updated;
          } catch (error) {
            await domainsRepository.update(
               user.organizationId,
    user.workspaceId,
              domain.id,
              {
                status:
                  DOMAIN_STATUS.FAILED,

                lastError:
                  error.message,
              }
            );

            domainEvents.emit(
              DOMAIN_EVENTS.DOMAIN_UPDATE_FAILED,
              {
                serverId:
                  domain.server.toString(),

                domainId:
                  domain.id,

                domain:
                  domain.domain,

                reason:
                  error.message,
              }
            );

            throw error;
          }
        }

        /*
        |--------------------------------------------------------------------------
        | DOMAIN HOSTNAME RENAME
        |--------------------------------------------------------------------------
        |
        | Phase 1:
        | Create the new Nginx site.
        |
        | Phase 2:
        | Remove the old Nginx site.
        |
        | Phase 3:
        | Persist the hostname and reset DNS / SSL lifecycle state.
        |
        */

        let newSiteCreated =
          false;

        let oldSiteRemoved =
          false;

        try {
          const runtime =
            await nginxManager
              .createSite(
                ssh,
                domainsHelpers
                  .toNginxSite(
                    candidate
                  )
              );

          newSiteCreated =
            true;

          await nginxManager.removeSite(
            ssh,
            oldDomain
          );

          oldSiteRemoved =
            true;

          const updated =
    await domainsRepository.update(
        user.organizationId,
        user.workspaceId,
        domain.id,
                {
                  ...updates,

                  domain:
                    newDomain,

                  nginxConfigPath:
                    runtime.configPath,

                  /*
                  |--------------------------------------------------------------------------
                  | RESET DNS STATE
                  |--------------------------------------------------------------------------
                  */

                  dnsStatus:
                    "unchecked",

                  dnsVerified:
                    false,

                  dnsExpectedTarget:
                    null,

                  dnsResolvedAddresses:
                    [],

                  dnsCheckedAt:
                    null,

                  dnsVerifiedAt:
                    null,

                  dnsLastError:
                    null,

                  /*
                  |--------------------------------------------------------------------------
                  | RESET SSL STATE
                  |--------------------------------------------------------------------------
                  */

                  sslStatus:
                    "disabled",

                  sslEnabled:
                    false,

                  sslProvider:
                    "letsencrypt",

                  sslIssuer:
                    null,

                  sslCertificatePath:
                    null,

                  sslCertificateChainPath:
                    null,

                  sslPrivateKeyPath:
                    null,

                  sslFullChainPath:
                    null,

                  sslSerialNumber:
                    null,

                  sslIssuedAt:
                    null,

                  sslExpiresAt:
                    null,

                  sslRenewedAt:
                    null,

                  sslRevokedAt:
                    null,

                sslLastCheckedAt:
                    null,

                  sslLastAttemptAt:
                    null,

                  sslLastError:
                    null,

                  status:
                    DOMAIN_STATUS.ACTIVE,

                  lastError:
                    null,
                }
              );

          domainEvents.emit(
            DOMAIN_EVENTS.DOMAIN_UPDATED,
            {
              serverId:
                domain.server.toString(),

              domainId:
                updated.id,

              domain:
                updated.domain,

              previousDomain:
                oldDomain,

              renamed:
                true,
            }
          );

          return updated;
        } catch (error) {
          /*
          |--------------------------------------------------------------------------
          | RENAME ROLLBACK
          |--------------------------------------------------------------------------
          */

          if (
            newSiteCreated
          ) {
            try {
              await nginxManager
                .removeSite(
                  ssh,
                  newDomain
                );
            } catch (
              cleanupError
            ) {
              console.error(
                "[DOMAIN RENAME NEW SITE CLEANUP FAILED]",
                {
                  domainId:
                    domain.id,

                  domain:
                    newDomain,

                  error:
                    cleanupError.message,
                }
              );
            }
          }

          if (
            oldSiteRemoved
          ) {
            try {
              const oldSite = {
                ...domain.toObject(),

                domain:
                  oldDomain,
              };

              const oldExists =
                await nginxManager
                  .siteExists(
                    ssh,
                    oldDomain
                  );

              if (!oldExists) {
                await nginxManager
                  .createSite(
                    ssh,
                    domainsHelpers
                      .toNginxSite(
                        oldSite
                      )
                  );
              }
            } catch (
              rollbackError
            ) {
              console.error(
                "[DOMAIN RENAME OLD SITE RESTORE FAILED]",
                {
                  domainId:
                    domain.id,

                  domain:
                    oldDomain,

                  error:
                    rollbackError.message,
                }
              );
            }
          }

          await domainsRepository.update(
             user.organizationId,
    user.workspaceId,
            domain.id,
            {
              status:
                DOMAIN_STATUS.FAILED,

              lastError:
                error.message,
            }
          );

          domainEvents.emit(
            DOMAIN_EVENTS.DOMAIN_UPDATE_FAILED,
            {
              serverId:
                domain.server.toString(),

              domainId:
                domain.id,

              domain:
                oldDomain,

              attemptedDomain:
                newDomain,

              reason:
                error.message,
            }
          );

          throw error;
        }
      }
    );
  }
  async enable(
    domainId,
    user
  ) {
    return this._withDomainLock(
      domainId,
      async () => {
        const domain =
          await this._getOwnedDomain(
            domainId,
            user
          );

        const {
          ssh,
        } =
          await this._getSSH(
            domain.server,
            user
          );

        await nginxManager.enableSite(
          ssh,
          domain.domain
        );

        const updated =
          await domainsRepository.update(
             user.organizationId,
    user.workspaceId,
            domain.id,
            {
              status:
                DOMAIN_STATUS.ACTIVE,

              lastError:
                null,
            }
          );

        domainEvents.emit(
          DOMAIN_EVENTS.DOMAIN_ENABLED,
          {
            serverId:
              domain.server.toString(),

            domainId:
              domain.id,

            domain:
              domain.domain,

            actorType:
              "user",

            actor:
              user._id,

            previousState: {
              status:
                domain.status,
            },

            newState: {
              status:
                updated.status,
            },
          }
        );

        return updated;
      }
    );
  }

  async disable(
    domainId,
    user
  ) {
    return this._withDomainLock(
      domainId,
      async () => {
        const domain =
          await this._getOwnedDomain(
            domainId,
            user
          );

        const {
          ssh,
        } =
          await this._getSSH(
            domain.server,
            user
          );

        await nginxManager.disableSite(
          ssh,
          domain.domain
        );

        const updated =
          await domainsRepository.update(
             user.organizationId,
    user.workspaceId,
            domain.id,
            {
              status:
                DOMAIN_STATUS.DISABLED,

              lastError:
                null,
            }
          );

        domainEvents.emit(
          DOMAIN_EVENTS.DOMAIN_DISABLED,
          {
            serverId:
              domain.server.toString(),

            domainId:
              domain.id,

            domain:
              domain.domain,

            actorType:
              "user",

            actor:
              user._id,

            previousState: {
              status:
                domain.status,
            },

            newState: {
              status:
                updated.status,
            },
          }
        );

        return updated;
      }
    );
  }

  async remove(
    domainId,
    user
  ) {
    return this._withDomainLock(
      domainId,
      async () => {
        const domain =
          await this._getOwnedDomain(
            domainId,
            user
          );

        const {
          ssh,
        } =
          await this._getSSH(
            domain.server,
            user
          );

        await domainsRepository.update(
           user.organizationId,
    user.workspaceId,
          domain.id,
          {
            status:
              DOMAIN_STATUS.REMOVING,

            lastError:
              null,
          }
        );

        domainEvents.emit(
          DOMAIN_EVENTS.DOMAIN_REMOVING,
          {
            serverId:
              domain.server.toString(),

            domainId:
              domain.id,

            domain:
              domain.domain,

            actorType:
              "user",

            actor:
              user._id,

            previousState: {
              status:
                domain.status,
            },

            newState: {
              status:
                DOMAIN_STATUS.REMOVING,
            },
          }
        );

        try {
          await nginxManager.removeSite(
            ssh,
            domain.domain
          );

          await domainsRepository.delete(
            user.organizationId,
    user.workspaceId,
            domain.id
          );

          domainEvents.emit(
            DOMAIN_EVENTS.DOMAIN_REMOVED,
            {
              serverId:
                domain.server.toString(),

              domainId:
                domain.id,

              domain:
                domain.domain,

              actorType:
                "user",

              actor:
                user._id,

              previousState: {
                status:
                  DOMAIN_STATUS.REMOVING,
              },

              newState:
                null,
            }
          );

          return domain;
        } catch (error) {
          await domainsRepository.update(
             user.organizationId,
    user.workspaceId,
            domain.id,
            {
              status:
                DOMAIN_STATUS.FAILED,

              lastError:
                error.message,
            }
          );

          domainEvents.emit(
            DOMAIN_EVENTS.DOMAIN_REMOVE_FAILED,
            {
              serverId:
                domain.server.toString(),

              domainId:
                domain.id,

              domain:
                domain.domain,

              actorType:
                "user",

              actor:
                user._id,

              previousState: {
                status:
                  DOMAIN_STATUS.REMOVING,
              },

              newState: {
                status:
                  DOMAIN_STATUS.FAILED,

                lastError:
                  error.message,
              },

              reason:
                error.message,
            }
          );

          throw error;
        }
      }
    );
  }


  async retry(
    domainId,
    user
  ) {
    return this._withDomainLock(
      domainId,
      async () => {
        const domain =
          await this._getOwnedDomain(
            domainId,
            user
          );

        if (
          domain.status !==
          DOMAIN_STATUS.FAILED
        ) {
          throw new AppError(
            "Only failed domains can be retried.",
            409
          );
        }

        const {
          ssh,
        } =
          await this._getSSH(
            domain.server,
            user
          );

        domainEvents.emit(
          DOMAIN_EVENTS.DOMAIN_RETRYING,
          {
            serverId:
              domain.server.toString(),

            domainId:
              domain.id,

            domain:
              domain.domain,

            actorType:
              "user",

            actor:
              user._id,

            previousState: {
              status:
                domain.status,

              lastError:
                domain.lastError,
            },

            newState: {
              status:
                DOMAIN_STATUS.CONFIGURING,

              lastError:
                null,
            },
          }
        );

        await domainsRepository.update(
           user.organizationId,
    user.workspaceId,
          domain.id,
          {
            status:
              DOMAIN_STATUS.CONFIGURING,

            lastError:
              null,
          }
        );

        try {
          const nginxSite =
            domainsHelpers.toNginxSite(
              domain
            );

          const exists =
            await nginxManager.siteExists(
              ssh,
              domain.domain
            );

          let runtime;

          if (exists) {
            runtime =
              await nginxManager.updateSite(
                ssh,
                nginxSite
              );
          } else {
            runtime =
              await nginxManager.createSite(
                ssh,
                nginxSite
              );
          }

          const active =
            await domainsRepository.update(
               user.organizationId,
    user.workspaceId,
              domain.id,
              {
                nginxConfigPath:
                  runtime.configPath,

                status:
                  DOMAIN_STATUS.ACTIVE,

                lastError:
                  null,
              }
            );

          domainEvents.emit(
            DOMAIN_EVENTS.DOMAIN_RETRIED,
            {
              serverId:
                domain.server.toString(),

              domainId:
                active.id,

              domain:
                active.domain,

              actorType:
                "user",

              actor:
                user._id,

              previousState: {
                status:
                  domain.status,

                lastError:
                  domain.lastError,
              },

              newState: {
                status:
                  active.status,

                lastError:
                  active.lastError,

                nginxConfigPath:
                  active.nginxConfigPath,
              },
            }
          );

          return active;
        } catch (error) {
          await domainsRepository.update(
             user.organizationId,
    user.workspaceId,
            domain.id,
            {
              status:
                DOMAIN_STATUS.FAILED,

              lastError:
                error.message,
            }
          );

          domainEvents.emit(
            DOMAIN_EVENTS.DOMAIN_RETRY_FAILED,
            {
              serverId:
                domain.server.toString(),

              domainId:
                domain.id,

              domain:
                domain.domain,

              actorType:
                "user",

              actor:
                user._id,

              previousState: {
                status:
                  domain.status,

                lastError:
                  domain.lastError,
              },

              newState: {
                status:
                  DOMAIN_STATUS.FAILED,

                lastError:
                  error.message,
              },

              reason:
                error.message,
            }
          );

          throw error;
        }
      }
    );
  }
    async testConfig(
      domainId,
      user
    ) {
      const domain =
        await this._getOwnedDomain(
          domainId,
          user
        );

      const {
        ssh,
      } =
        await this._getSSH(
          domain.server,
          user
        );

      const result =
        await nginxManager.testConfig(
          ssh
        );

      domainEvents.emit(
        DOMAIN_EVENTS.DOMAIN_CONFIG_TESTED,
        {
          serverId:
            domain.server.toString(),

          domainId:
            domain.id,

          domain:
            domain.domain,

          success:
            result.success,
        }
      );

      return result;
    }

    async readConfig(
      domainId,
      user
    ) {
      const domain =
        await this._getOwnedDomain(
          domainId,
          user
        );

      const {
        ssh,
      } =
        await this._getSSH(
          domain.server,
          user
        );

      const config =
        await nginxManager.readSite(
          ssh,
          domain.domain
        );

      return {
        domain:
          domain.domain,

        config,
      };
    }

    async runtimeStatus(
      domainId,
      user
    ) {
      const domain =
        await this._getOwnedDomain(
          domainId,
          user
        );

      const {
        ssh,
      } =
        await this._getSSH(
          domain.server,
          user
        );

      const exists =
        await nginxManager.siteExists(
          ssh,
          domain.domain
        );

      const enabledPath =
        nginxManager.getEnabledPath(
          domain.domain
        );

      const enabledResult =
        await ssh.exec(
          `sudo test -L '${enabledPath}'`
        );

      const nginx =
        await nginxManager.testConfig(
          ssh
        );

      return {
        domainId:
          domain.id,

        domain:
          domain.domain,

        databaseStatus:
          domain.status,

        configExists:
          exists,

        enabled:
          enabledResult.success,

        nginxValid:
          nginx.success,

        nginxError:
          nginx.success
            ? null
            : nginx.stderr,
      };
    }
  
  async checkHealth(
    domainId,
    user
  ) {
    const domain =
      await this._getOwnedDomain(
        domainId,
        user
      );

    return this._withDomainLock(
      domain.id,
      async () => {
       const freshDomain =
    await domainsRepository.findById(
        user.organizationId,
        user.workspaceId,
        domain.id
    );
            

        if (!freshDomain) {
          throw new AppError(
            "Domain not found.",
            404
          );
        }

        return domainHealthService.check(
          freshDomain,
          {
            actorType:
              "user",

            actor:
              user._id,

            source:
              "manual-health-check",
          }
        );
      }
    );
  }

    async repairRuntime(
      domainId,
      user
    ) {
      const domain =
        await this._getOwnedDomain(
          domainId,
          user
        );

      return this._withDomainLock(
        domain.id,
        async () => {
         const current =
    await domainsRepository.findById(
        user.organizationId,
        user.workspaceId,
        domain.id
    );

          if (!current) {
            throw new AppError(
              "Domain not found.",
              404
            );
          }

          if (
            current.status !==
              DOMAIN_STATUS.ACTIVE &&
            current.status !==
              DOMAIN_STATUS.DISABLED
          ) {
            throw new AppError(
              "Only active or disabled domains can be runtime repaired.",
              409
            );
          }

          const {
            ssh,
          } =
            await this._getSSH(
              current.server,
              user
            );

  domainEvents.emit(
    DOMAIN_EVENTS.DOMAIN_REPAIRING,
    {
      serverId:
        current.server.toString(),

      domainId:
        current.id,

      domain:
        current.domain,

      actorType:
        "user",

      actor:
        user._id,

      previousState: {
        runtimeHealthStatus:
          current.runtimeHealthStatus,

        runtimeDriftDetected:
          current.runtimeDriftDetected,

        runtimeConfigExists:
          current.runtimeConfigExists,

        runtimeEnabled:
          current.runtimeEnabled,

        runtimeConfigReadable:
          current.runtimeConfigReadable,

        runtimeNginxValid:
          current.runtimeNginxValid,
      },

      metadata: {
        repairSource:
          "manual",
      },
    }
  );

          await domainsRepository.update(
    user.organizationId,
    user.workspaceId,
    current.id,
            {
              runtimeLastRepairAttemptAt:
                new Date(),

              runtimeHealthLastError:
                null,
            }
          );

          try {
            const nginxSite =
              domainsHelpers.toNginxSite(
                current
              );

            const runtime =
              await nginxManager.inspectSite(
                ssh,
                current.domain
              );

            let repairedRuntime =
              runtime;

            if (!runtime.configExists) {
              repairedRuntime =
                await nginxManager.createSite(
                  ssh,
                  nginxSite
                );
            } else {
              repairedRuntime =
                await nginxManager.updateSite(
                  ssh,
                  nginxSite
                );
            }

            if (
              current.status ===
              DOMAIN_STATUS.ACTIVE
            ) {
              await nginxManager.enableSite(
                ssh,
                current.domain
              );
            }

            if (
              current.status ===
              DOMAIN_STATUS.DISABLED
            ) {
              await nginxManager.disableSite(
                ssh,
                current.domain
              );
            }

            const repairedAt =
              new Date();
await domainsRepository.update(
    user.organizationId,
    user.workspaceId,
    current.id,
              {
                nginxConfigPath:
                  repairedRuntime.configPath ||
                  current.nginxConfigPath,

                runtimeLastRepairedAt:
                  repairedAt,

                runtimeHealthLastError:
                  null,
              }
            );

          const freshDomain =
    await domainsRepository.findById(
        user.organizationId,
        user.workspaceId,
        current.id
    );

          const health =
    await domainHealthService.check(
      freshDomain,
      {
        actorType:
          "user",

        actor:
          user._id,

        source:
          "runtime-repair-verification",

        metadata: {
          repairSource:
            "manual",
        },
      }
    );

            if (
              health.classification.status !==
              constants
                .DOMAIN_RUNTIME_HEALTH_STATUS
                .HEALTHY
            ) {
              throw new AppError(
                health.classification.reason ||
                  "Runtime repair completed but health verification failed.",
                500
              );
            }

  domainEvents.emit(
    DOMAIN_EVENTS.DOMAIN_REPAIRED,
    {
      serverId:
        current.server.toString(),

      domainId:
        current.id,

      domain:
        current.domain,

      actorType:
        "user",

      actor:
        user._id,

      previousState: {
        runtimeHealthStatus:
          current.runtimeHealthStatus,

        runtimeDriftDetected:
          current.runtimeDriftDetected,

        runtimeConfigExists:
          current.runtimeConfigExists,

        runtimeEnabled:
          current.runtimeEnabled,

        runtimeConfigReadable:
          current.runtimeConfigReadable,

        runtimeNginxValid:
          current.runtimeNginxValid,
      },

      newState: {
        runtimeHealthStatus:
          health.domain
            .runtimeHealthStatus,

        runtimeDriftDetected:
          health.domain
            .runtimeDriftDetected,

        runtimeConfigExists:
          health.domain
            .runtimeConfigExists,

        runtimeEnabled:
          health.domain
            .runtimeEnabled,

        runtimeConfigReadable:
          health.domain
            .runtimeConfigReadable,

        runtimeNginxValid:
          health.domain
            .runtimeNginxValid,
      },

      metadata: {
        repairSource:
          "manual",

        repairedAt,
      },
    }
  );

            return health;
          } catch (error) {
            await domainsRepository.update(
    user.organizationId,
    user.workspaceId,
    current.id,
              {
                runtimeHealthLastError:
                  error.message,
              }
            );

    domainEvents.emit(
    DOMAIN_EVENTS.DOMAIN_REPAIR_FAILED,
    {
      serverId:
        current.server.toString(),

      domainId:
        current.id,

      domain:
        current.domain,

      actorType:
        "user",

      actor:
        user._id,

      previousState: {
        runtimeHealthStatus:
          current.runtimeHealthStatus,

        runtimeDriftDetected:
          current.runtimeDriftDetected,

        runtimeConfigExists:
          current.runtimeConfigExists,

        runtimeEnabled:
          current.runtimeEnabled,

        runtimeConfigReadable:
          current.runtimeConfigReadable,

        runtimeNginxValid:
          current.runtimeNginxValid,
      },

      reason:
        error.message,

      metadata: {
        repairSource:
          "manual",
      },
    }
  );

            throw error;
          }
        }
      );
    }

  /*
  |--------------------------------------------------------------------------
  | DOMAIN TRAFFIC METRICS OVERVIEW
  |--------------------------------------------------------------------------
  */

  async metrics(
    domainId,
    query,
    user
  ) {
    const domain =
      await this._getOwnedDomain(
        domainId,
        user
      );

    return getDomainMetricOverview({
      serverId:
        domain.server,

      domainId:
        domain.id,

      interval:
        query.interval,

      from:
        query.from,

      to:
        query.to,
    });
  }

  /*
  |--------------------------------------------------------------------------
  | DOMAIN TRAFFIC METRICS TIMELINE
  |--------------------------------------------------------------------------
  */

  async metricsTimeline(
    domainId,
    query,
    user
  ) {
    const domain =
      await this._getOwnedDomain(
        domainId,
        user
      );

    return getDomainMetricTimeline({
      serverId:
        domain.server,

      domainId:
        domain.id,

      interval:
        query.interval,

      from:
        query.from,

      to:
        query.to,
    });
  }

  /*
  |--------------------------------------------------------------------------
  | DOMAIN TRAFFIC STATUS DISTRIBUTION
  |--------------------------------------------------------------------------
  */

  async metricsStatus(
    domainId,
    query,
    user
  ) {
    const domain =
      await this._getOwnedDomain(
        domainId,
        user
      );

    return getDomainMetricStatusDistribution({
      serverId:
        domain.server,

      domainId:
        domain.id,

      interval:
        query.interval,

      from:
        query.from,

      to:
        query.to,
    });
  }

  /*
  |--------------------------------------------------------------------------
  | DOMAIN TOP TRAFFIC PATHS
  |--------------------------------------------------------------------------
  */

  async metricsPaths(
    domainId,
    query,
    user
  ) {
    const domain =
      await this._getOwnedDomain(
        domainId,
        user
      );

    return getDomainMetricTopPaths({
      serverId:
        domain.server,

      domainId:
        domain.id,

      interval:
        query.interval,

      from:
        query.from,

      to:
        query.to,

      limit:
        query.limit,
    });
  }



 
 
 
  }

  export default new DomainsService();