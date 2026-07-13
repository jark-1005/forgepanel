import mongoose from "mongoose";

const sslOperationSchema =
  new mongoose.Schema(
    {
      /*
      |--------------------------------------------------------------------------
      | RELATIONSHIPS
      |--------------------------------------------------------------------------
      */

      server: {
        type:
          mongoose.Schema.Types.ObjectId,

        ref:
          "Server",

        required:
          true,

        index:
          true,
      },

      domain: {
        type:
          mongoose.Schema.Types.ObjectId,

        ref:
          "Domain",

        required:
          true,

        index:
          true,
      },

      user: {
        type:
          mongoose.Schema.Types.ObjectId,

        ref:
          "User",

        default:
          null,

        index:
          true,
      },

      /*
      |--------------------------------------------------------------------------
      | DOMAIN SNAPSHOT
      |--------------------------------------------------------------------------
      |
      | Keep the domain name even if the Domain document is later deleted.
      |
      */

      domainName: {
        type:
          String,

        required:
          true,

        lowercase:
          true,

        trim:
          true,
      },

      /*
      |--------------------------------------------------------------------------
      | OPERATION
      |--------------------------------------------------------------------------
      */

      operation: {
        type:
          String,

        enum: [
          "issue",
          "renew",
          "revoke",
        ],

        required:
          true,

        index:
          true,
      },

      /*
      |--------------------------------------------------------------------------
      | TRIGGER
      |--------------------------------------------------------------------------
      |
      | manual    -> user clicked issue / renew / revoke
      | auto      -> background SSL renewal worker
      | renew_all -> server renew-all operation
      |
      */

      trigger: {
        type:
          String,

        enum: [
          "manual",
          "auto",
          "renew_all",
        ],

        default:
          "manual",

        required:
          true,

        index:
          true,
      },

      /*
      |--------------------------------------------------------------------------
      | OPERATION STATUS
      |--------------------------------------------------------------------------
      */

      status: {
        type:
          String,

        enum: [
          "running",
          "succeeded",
          "blocked",
          "failed",
        ],

        default:
          "running",

        required:
          true,

        index:
          true,
      },

      /*
      |--------------------------------------------------------------------------
      | CERTIFICATE SNAPSHOT
      |--------------------------------------------------------------------------
      */

      previousSerialNumber: {
        type:
          String,

        default:
          null,

        trim:
          true,
      },

      resultingSerialNumber: {
        type:
          String,

        default:
          null,

        trim:
          true,
      },

      previousExpiresAt: {
        type:
          Date,

        default:
          null,
      },

      resultingExpiresAt: {
        type:
          Date,

        default:
          null,
      },

      /*
      |--------------------------------------------------------------------------
      | TIMING
      |--------------------------------------------------------------------------
      */

      startedAt: {
        type:
          Date,

        required:
          true,

        default:
          Date.now,

        index:
          true,
      },

      completedAt: {
        type:
          Date,

        default:
          null,
      },

      durationMs: {
        type:
          Number,

        min:
          0,

        default:
          null,
      },

      /*
      |--------------------------------------------------------------------------
      | ERROR
      |--------------------------------------------------------------------------
      */

      errorCode: {
        type:
          String,

        default:
          null,

        trim:
          true,
      },

      errorMessage: {
        type:
          String,

        default:
          null,

        trim:
          true,
      },
    },
    {
      timestamps:
        true,

      versionKey:
        false,
    }
  );

/*
|--------------------------------------------------------------------------
| DOMAIN HISTORY QUERY
|--------------------------------------------------------------------------
|
| GET /api/ssl/domain/:domainId/history
|
*/

sslOperationSchema.index({
  domain:
    1,

  startedAt:
    -1,
});

/*
|--------------------------------------------------------------------------
| SERVER SSL OPERATION QUERY
|--------------------------------------------------------------------------
*/

sslOperationSchema.index({
  server:
    1,

  startedAt:
    -1,
});

/*
|--------------------------------------------------------------------------
| OPERATION STATUS QUERY
|--------------------------------------------------------------------------
*/

sslOperationSchema.index({
  status:
    1,

  startedAt:
    -1,
});

/*
|--------------------------------------------------------------------------
| AUTO RENEW AUDIT QUERY
|--------------------------------------------------------------------------
*/

sslOperationSchema.index({
  trigger:
    1,

  operation:
    1,

  startedAt:
    -1,
});

export default mongoose.model(
  "SslOperation",
  sslOperationSchema
);