import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../contexts/useAuth";
import "../styles/auth.css";

export default function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const user = await login(email, password);

            if (user.role === "Admin") {
                navigate("/admin", { replace: true });
            } else {
                navigate("/student", { replace: true });
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Không thể đăng nhập. Vui lòng kiểm tra kết nối."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-banner">
                <div className="auth-brand">
                    <i className="bi bi-mortarboard-fill"></i>
                    LearningHub
                </div>

                <div className="auth-banner-content">
                    <h1>
                        Học tập hôm nay,
                        <br />
                        thành công ngày mai.
                    </h1>

                    <p>
                        Khám phá kho tài liệu và khóa học
                        trực tuyến dành cho sinh viên.
                    </p>

                    <div className="auth-feature">
                        <i className="bi bi-check-circle-fill"></i>
                        Kho tài liệu đa dạng
                    </div>

                    <div className="auth-feature">
                        <i className="bi bi-check-circle-fill"></i>
                        Khóa học trực tuyến
                    </div>

                    <div className="auth-feature">
                        <i className="bi bi-check-circle-fill"></i>
                        Kết nối cộng đồng sinh viên
                    </div>
                </div>

                <small>© LearningHub 2026</small>
            </div>

            <div className="auth-form-section">
                <div className="auth-form">
                    <h2>Chào mừng trở lại!</h2>

                    <p className="text-secondary mb-4">
                        Đăng nhập để tiếp tục học tập.
                    </p>

                    {error && (
                        <div className="alert alert-danger">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        <div className="mb-3">
                            <label className="form-label">
                                Email
                            </label>

                            <div className="input-group">
                                <span className="input-group-text">
                                    <i className="bi bi-envelope"></i>
                                </span>

                                <input
                                    type="email"
                                    className="form-control"
                                    placeholder="Nhập địa chỉ email"
                                    value={email}
                                    onChange={(e) =>
                                        setEmail(e.target.value)
                                    }
                                    autoComplete="email"
                                    required
                                />
                            </div>
                        </div>

                        <div className="mb-4">
                            <label className="form-label">
                                Mật khẩu
                            </label>

                            <div className="input-group">
                                <span className="input-group-text">
                                    <i className="bi bi-lock"></i>
                                </span>

                                <input
                                    type={
                                        showPassword
                                            ? "text"
                                            : "password"
                                    }
                                    className="form-control"
                                    placeholder="Nhập mật khẩu"
                                    value={password}
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
                                    autoComplete="current-password"
                                    required
                                />

                                <button
                                    type="button"
                                    className="btn btn-outline-secondary"
                                    aria-label={
                                        showPassword
                                            ? "Ẩn mật khẩu"
                                            : "Hiện mật khẩu"
                                    }
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                >
                                    <i className={
                                        showPassword
                                            ? "bi bi-eye-slash"
                                            : "bi bi-eye"
                                    }></i>
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary w-100 auth-button"
                            disabled={loading}
                        >
                            {loading
                                ? "Đang đăng nhập..."
                                : "Đăng nhập"}
                        </button>
                    </form>

                    <p className="text-center mt-4">
                        Chưa có tài khoản?{" "}
                        <Link to="/register">
                            Đăng ký ngay
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}