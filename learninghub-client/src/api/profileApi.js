
import axiosClient from "./axiosClient";

const profileApi = {
    getProfile: () => {
        return axiosClient.get("/Auth/me");
    },

    updateProfile: (data) => {
        return axiosClient.put("/Users/profile", data);
    },

    changePassword: (data) => {
        return axiosClient.put("/Users/change-password", data);
    },

    uploadAvatar: (file) => {
        const formData = new FormData();
        formData.append("avatar", file);

        // Không tự đặt Content-Type
        return axiosClient.post("/Users/avatar", formData);
    },

    removeAvatar: () => {
        return axiosClient.delete("/Users/avatar");
    }
};

export default profileApi;
