const WEBHOOK_CONSTANTS = {
  PROVIDERS: {
    GITHUB: "github",
    GITLAB: "gitlab",
    BITBUCKET: "bitbucket",
  },

  EVENTS: {
    PUSH: "push",
  },

  HEADERS: {
    GITHUB_EVENT:
      "x-github-event",

    GITHUB_SIGNATURE:
      "x-hub-signature-256",

    GITHUB_DELIVERY:
      "x-github-delivery",

    GITLAB_EVENT:
      "x-gitlab-event",

    GITLAB_TOKEN:
      "x-gitlab-token",

    GITLAB_EVENT_UUID:
      "x-gitlab-event-uuid",

    BITBUCKET_EVENT:
      "x-event-key",

    BITBUCKET_REQUEST_UUID:
      "x-request-uuid",
  },
};

export default WEBHOOK_CONSTANTS;