import mongoose from "mongoose";

const domainActivitySchema = new mongoose.Schema(
  {
    /*
    |--------------------------------------------------------------------------
    | RESOURCE REFERENCES
    |--------------------------------------------------------------------------
    |
    | Activity history belongs to a Domain and Server.
    |
    | The domain reference may later point to a removed Domain document.
    | `domainName` preserves the human-readable domain identity.
    |
    */

    server: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Server",
      required: true,
      index: true,
    },

    domain: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Domain",
      required: true,
      index: true,
    },

    domainName: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    /*
    |--------------------------------------------------------------------------
    | ACTIVITY ACTION
    |--------------------------------------------------------------------------
    |
    | Machine-readable domain operation identifier.
    |
    | Examples:
    |
    | domain.created
    | domain.updated
    | domain.renamed
    | domain.drift_detected
    | domain.repaired
    |
    | Action ownership and supported values are maintained by the
    | Domain Activity constants/service layer.
    |
    */

    action: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },

    /*
    |--------------------------------------------------------------------------
    | ACTIVITY STATUS
    |--------------------------------------------------------------------------
    |
    | Represents the result/severity of the activity record.
    |
    */

    status: {
      type: String,
      enum: [
        "processing",
        "success",
        "warning",
        "failed",
      ],
      required: true,
      index: true,
    },

    /*
    |--------------------------------------------------------------------------
    | ACTOR
    |--------------------------------------------------------------------------
    |
    | Identifies who or what caused the operation.
    |
    | user   -> authenticated ForgePanel user
    | system -> ForgePanel internal system
    | worker -> background worker
    | api    -> API initiated operation
    |
    | `actor` is intentionally nullable for system and worker operations.
    |
    */

    actorType: {
      type: String,
      enum: [
        "user",
        "system",
        "worker",
        "api",
      ],
      required: true,
      index: true,
    },

    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

    /*
    |--------------------------------------------------------------------------
    | STATE SNAPSHOTS
    |--------------------------------------------------------------------------
    |
    | Immutable before/after snapshots related to the operation.
    |
    | These are intentionally Mixed objects because activity snapshots may
    | contain Domain, DNS, SSL, or runtime-health fields depending on action.
    |
    | Activity history MUST NEVER use these values to mutate Domain state.
    |
    */

    previousState: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    newState: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    /*
    |--------------------------------------------------------------------------
    | ACTIVITY CONTEXT
    |--------------------------------------------------------------------------
    |
    | `reason` contains a human-readable explanation for warnings/failures.
    |
    | `metadata` contains machine-readable operation context.
    |
    | Examples:
    |
    | {
    |   source: "domain-health-worker"
    | }
    |
    | {
    |   repairSource: "manual"
    | }
    |
    */

    reason: {
      type: String,
      default: null,
      trim: true,
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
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
| DOMAIN ACTIVITY TIMELINE INDEX
|--------------------------------------------------------------------------
|
| Used by:
|
| GET /api/domains/domain/:domainId/activity
|
| Supports newest-first domain activity pagination.
|
*/

domainActivitySchema.index({
  domain: 1,
  createdAt: -1,
});

/*
|--------------------------------------------------------------------------
| SERVER ACTIVITY QUERY INDEX
|--------------------------------------------------------------------------
|
| Supports server-scoped domain activity history.
|
*/

domainActivitySchema.index({
  server: 1,
  createdAt: -1,
});

/*
|--------------------------------------------------------------------------
| DOMAIN ACTION FILTER INDEX
|--------------------------------------------------------------------------
|
| Supports filtering a domain timeline by activity action.
|
*/

domainActivitySchema.index({
  domain: 1,
  action: 1,
  createdAt: -1,
});

/*
|--------------------------------------------------------------------------
| DOMAIN STATUS FILTER INDEX
|--------------------------------------------------------------------------
|
| Supports filtering a domain timeline by activity status.
|
*/

domainActivitySchema.index({
  domain: 1,
  status: 1,
  createdAt: -1,
});

/*
|--------------------------------------------------------------------------
| DOMAIN ACTOR TYPE FILTER INDEX
|--------------------------------------------------------------------------
|
| Supports filtering user/system/worker/API activity.
|
*/

domainActivitySchema.index({
  domain: 1,
  actorType: 1,
  createdAt: -1,
});

/*
|--------------------------------------------------------------------------
| GLOBAL DOMAIN ACTIVITY INDEX
|--------------------------------------------------------------------------
|
| Supports the future ForgePanel global Activity module.
|
*/

domainActivitySchema.index({
  createdAt: -1,
});

export default mongoose.model(
  "DomainActivity",
  domainActivitySchema
);