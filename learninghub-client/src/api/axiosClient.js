
import axios from "axios";

const axiosClient = axios.create({
    baseURL: "https://localhost:7011/api",
    timeout: 30000,
    headers: {
        Accept: "application/json"
    }
});

// Tự động đính kèm JWT
axiosClient.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        // Xử lý FormData khi upload ảnh
        if (config.data instanceof FormData) {
            if (typeof config.headers.delete === "function") {
                config.headers.delete("Content-Type");
            } else {
                delete config.headers["Content-Type"];
                delete config.headers["content-type"];
            }
        } else if (config.data) {
            config.headers["Content-Type"] = "application/json";
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// Xử lý phản hồi từ Backend
axiosClient.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
        }

        return Promise.reject(error);
    }
);
export default axiosClient;
