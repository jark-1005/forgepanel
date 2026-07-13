organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
    index: true,
},

user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
},

role: {
    type: String,
    enum: [
        "owner",
        "admin",
        "developer",
        "viewer",
    ],
    default: "developer",
},

status: {
    type: String,
    enum: [
        "pending",
        "active",
        "removed",
    ],
    default: "active",
},


organizationMemberSchema.index(
{
    organization:1,
    user:1
},
{
    unique:true
});