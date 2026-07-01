import User from "../../models/User.js";
import Session from "../../models/Session.js";

class AuthRepository {

    async countUsers() {
        return User.countDocuments();
    }

    async findByEmail(email) {
        return User.findOne({ email }).select("+password");
    }

    async findById(id) {
        return User.findById(id);
    }

    async createUser(data) {
        return User.create(data);
    }

    async updateUser(id, data) {
        return User.findByIdAndUpdate(
            id,
            data,
            {
                new: true,
            }
        );
    }

    async createSession(data) {
        return Session.create(data);
    }

    async deleteSession(refreshToken) {
        return Session.deleteOne({
            refreshToken,
        });
    }

}

export default new AuthRepository();