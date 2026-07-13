import deploymentRepository from "../repositories/deployments.repository.js";

import AppError from "../../../utils/AppError.js";

class DeploymentSocketService {
  /*
  -------------------------------------------------------
  AUTHORIZE DEPLOYMENT ACCESS
  -------------------------------------------------------
  */

  async authorize(
    deploymentId,
    currentUser
  ) {
    if (!currentUser?._id) {
      throw new AppError(
        "Socket authentication is required.",
        401
      );
    }

    const deployment =
      await deploymentRepository.findById(
        deploymentId
      );

    if (!deployment) {
      throw new AppError(
        "Deployment not found.",
        404
      );
    }

    /*
    -------------------------------------------------------
    OWNER CHECK
    -------------------------------------------------------

    Change this when ForgePanel team/member
    authorization is added.

    For now deployment creator must match user.
    -------------------------------------------------------
    */

    const triggeredById =
      deployment.triggeredBy?._id ||
      deployment.triggeredBy;

    if (
      triggeredById.toString() !==
      currentUser._id.toString()
    ) {
      throw new AppError(
        "You do not have access to this deployment.",
        403
      );
    }

    return deployment;
  }
}

export default new DeploymentSocketService();