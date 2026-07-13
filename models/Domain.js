import mongoose from "mongoose";

const domainSchema = new mongoose.Schema(
  {
    server: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Server",
      required: true,
      index: true,
    },

    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      default: null,
      index: true,
    },
 createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
},

updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null,
},

    domain: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    type: {
      type: String,
      enum: [
        "primary",
        "addon",
        "subdomain",
        "alias",
      ],
      default: "addon",
      index: true,
    },

    mode: {
      type: String,
      enum: [
        "static",
        "proxy",
        "redirect",
      ],
      required: true,
      default: "proxy",
      index: true,
    },

    documentRoot: {
      type: String,
      default: null,
    },

    proxyHost: {
      type: String,
      default: "127.0.0.1",
    },

    proxyPort: {
      type: Number,
      min: 1,
      max: 65535,
      default: null,
    },

    redirectTo: {
      type: String,
      default: null,
      trim: true,
    },

    isPrimary: {
      type: Boolean,
      default: false,
    },

    nginxConfigPath: {
      type: String,
      default: null,
    },

    /*
    |--------------------------------------------------------------------------
    | DNS STATE
    |--------------------------------------------------------------------------
    |
    | DNS state is independent from Domain/Nginx runtime state.
    |
    */

    dnsStatus: {
      type: String,
      enum: [
        "unchecked",
        "checking",
        "correct",
        "incorrect_target",
        "not_resolved",
        "check_failed",
      ],
      default: "unchecked",
      index: true,
    },

    dnsVerified: {
      type: Boolean,
      default: false,
    },

    dnsExpectedTarget: {
      type: String,
      default: null,
      trim: true,
    },
organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: false,
    default: null,
    index: true,
},
workspace: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Workspace",
    required: false,
    default: null,
    index: true,
},
    dnsResolvedAddresses: {
      type: [String],
      default: [],
    },

    dnsCheckedAt: {
      type: Date,
      default: null,
    },

    dnsVerifiedAt: {
      type: Date,
      default: null,
    },

    dnsLastError: {
      type: String,
      default: null,
    },

    /*
    |--------------------------------------------------------------------------
    | SSL / ACME STATE
    |--------------------------------------------------------------------------
    |
    | SSL state is independent from Domain/Nginx runtime state.
    |
    | Example:
    |
    | status    = active
    | dnsStatus = incorrect_target
    | sslStatus = blocked_waiting_for_dns
    |
    | SSL failure MUST NEVER mutate `status`.
    |
    */

    sslStatus: {
      type: String,
      enum: [
        "disabled",
        "pending",
        "checking_dns",
        "blocked_waiting_for_dns",
        "issuing",
        "active",
        "renewing",
        "revoking",
        "expired",
        "failed",
      ],
      default: "disabled",
      index: true,
    },

    sslEnabled: {
      type: Boolean,
      default: false,
    },

    sslProvider: {
      type: String,
      enum: [
        "letsencrypt",
        "custom",
      ],
      default: "letsencrypt",
    },

    sslIssuer: {
      type: String,
      default: null,
      trim: true,
    },

    sslCertificatePath: {
      type: String,
      default: null,
      trim: true,
    },

    sslCertificateChainPath: {
      type: String,
      default: null,
      trim: true,
    },

    sslPrivateKeyPath: {
      type: String,
      default: null,
      trim: true,
    },

    sslFullChainPath: {
      type: String,
      default: null,
      trim: true,
    },

    sslSerialNumber: {
      type: String,
      default: null,
      trim: true,
    },

    sslIssuedAt: {
      type: Date,
      default: null,
    },

    sslExpiresAt: {
      type: Date,
      default: null,
      index: true,
    },

    sslRenewedAt: {
      type: Date,
      default: null,
    },

    sslRevokedAt: {
      type: Date,
      default: null,
    },

    sslLastCheckedAt: {
      type: Date,
      default: null,
    },

    sslLastAttemptAt: {
      type: Date,
      default: null,
    },

    sslLastError: {
      type: String,
      default: null,
    },

    /*
    |--------------------------------------------------------------------------
    | DOMAIN / NGINX RUNTIME STATE
    |--------------------------------------------------------------------------
    |
    | DNS and SSL modules MUST NEVER write to these fields.
    |
    */

    status: {
      type: String,
      enum: [
        "pending",
        "configuring",
        "active",
        "disabled",
        "failed",
        "removing",
      ],
      default: "pending",
      index: true,
    },

    lastError: {
      type: String,
      default: null,
    },




        /*
    |--------------------------------------------------------------------------
    | DOMAIN RUNTIME HEALTH / RECONCILIATION STATE
    |--------------------------------------------------------------------------
    |
    | Observed Nginx runtime health.
    |
    | This state is maintained by the Domain Health Worker.
    |
    | IMPORTANT:
    |
    | - Health checks MUST NOT mutate `status`.
    | - DNS and SSL modules MUST NOT write these fields.
    | - Runtime repair must use the Domain runtime lock.
    |
    */

    runtimeHealthStatus: {
      type: String,
      enum: [
        "unchecked",
        "checking",
        "healthy",
        "degraded",
        "drifted",
        "failed",
      ],
      default: "unchecked",
      index: true,
    },

    runtimeDriftDetected: {
      type: Boolean,
      default: false,
      index: true,
    },

    runtimeConfigExists: {
      type: Boolean,
      default: null,
    },

    runtimeEnabled: {
      type: Boolean,
      default: null,
    },

    runtimeConfigReadable: {
      type: Boolean,
      default: null,
    },

    runtimeNginxValid: {
      type: Boolean,
      default: null,
    },

    runtimeObservedConfigPath: {
      type: String,
      default: null,
      trim: true,
    },

    runtimeHealthCheckedAt: {
      type: Date,
      default: null,
    },

    runtimeHealthyAt: {
      type: Date,
      default: null,
    },

    runtimeDriftDetectedAt: {
      type: Date,
      default: null,
    },

    runtimeLastRepairAttemptAt: {
      type: Date,
      default: null,
    },

    runtimeLastRepairedAt: {
      type: Date,
      default: null,
    },

    runtimeHealthLastError: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

/*
|--------------------------------------------------------------------------
| UNIQUE DOMAIN PER SERVER
|--------------------------------------------------------------------------
*/

domainSchema.index(
{
    organization: 1,
    workspace: 1,
    server: 1,
    domain: 1,
},
{
    unique: true,
});
/*
|--------------------------------------------------------------------------
| DOMAIN RUNTIME QUERY INDEX
|--------------------------------------------------------------------------
*/

domainSchema.index({
  server: 1,
  status: 1,
});

/*
|--------------------------------------------------------------------------
| DNS QUERY INDEX
|--------------------------------------------------------------------------
*/

domainSchema.index({
  server: 1,
  dnsStatus: 1,
});

/*
|--------------------------------------------------------------------------
| DNS CHECK SCHEDULING INDEX
|--------------------------------------------------------------------------
*/

domainSchema.index({
  dnsStatus: 1,
  dnsCheckedAt: 1,
});

/*
|--------------------------------------------------------------------------
| SSL SERVER QUERY INDEX
|--------------------------------------------------------------------------
|
| Used by:
|
| GET  /api/ssl/server/:serverId
| POST /api/ssl/server/:serverId/renew-all
|
*/

domainSchema.index({
  server: 1,
  sslStatus: 1,
});

/*
|--------------------------------------------------------------------------
| SSL RENEWAL SCHEDULING INDEX
|--------------------------------------------------------------------------
|
| Later the background certificate worker can efficiently find:
|
| sslStatus = active
| sslExpiresAt <= renewal threshold
|
*/

domainSchema.index({
  sslStatus: 1,
  sslExpiresAt: 1,
});

/*
|--------------------------------------------------------------------------
| SSL PROVIDER QUERY INDEX
|--------------------------------------------------------------------------
*/

domainSchema.index({
  sslProvider: 1,
  sslStatus: 1,
});


domainSchema.index({
    organization: 1,
    workspace: 1,
});

domainSchema.index({
    organization: 1,
    workspace: 1,
    project: 1,
});

domainSchema.index({
    organization: 1,
    workspace: 1,
    server: 1,
});
/*
|--------------------------------------------------------------------------
| DOMAIN RUNTIME HEALTH QUERY INDEX
|--------------------------------------------------------------------------
*/

domainSchema.index({
  server: 1,
  runtimeHealthStatus: 1,
});

/*
|--------------------------------------------------------------------------
| DOMAIN RUNTIME HEALTH SCHEDULING INDEX
|--------------------------------------------------------------------------
*/

domainSchema.index({
  runtimeHealthStatus: 1,
  runtimeHealthCheckedAt: 1,
});

/*
|--------------------------------------------------------------------------
| DOMAIN RUNTIME DRIFT QUERY INDEX
|--------------------------------------------------------------------------
*/

domainSchema.index({
  runtimeDriftDetected: 1,
  runtimeHealthCheckedAt: 1,
});


domainSchema.index({
  workspace: 1,
});

domainSchema.index({
  workspace: 1,
  status: 1,
});

domainSchema.index({
  workspace: 1,
  server: 1,
});
export default mongoose.model(
  "Domain",
  domainSchema
);