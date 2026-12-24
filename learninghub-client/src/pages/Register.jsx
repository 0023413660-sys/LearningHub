import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../contexts/useAuth";
import "../styles/auth.css";

export default function Register() {
    const { register } = useAuth();
    const navigate = useNavigate();

    const [form, setForm] = useState({
        fullName: "",
        email: "",
        password: "",
        confirmPassword: "",
    });

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!form.fullName.trim()) {
            setError("Họ tên không được để trống.");
            return;
        }

        if (form.password.length < 6) {
            setError("Mật khẩu phải có ít nhất 6 ký tự.");
            return;
        }

        if (form.password !== form.confirmPassword) {
            setError("Mật khẩu xác nhận không khớp.");
            return;
        }

        setLoading(true);

        try {
            await register(form);

            alert("Đăng ký tài khoản thành công!");
            navigate("/login", { replace: true });
        } catch (err) {
            const data = err.response?.data;

            setError(
                data?.message ||
                (data?.errors
                    ? Object.values(data.errors).flat().join(" ")
                    : "Đăng ký thất bại. Vui lòng thử lại.")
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
                        Bắt đầu hành trình
                        <br />
                        học tập của bạn.
                    </h1>

                    <p>
                        Tham gia LearningHub để khám phá
                        kiến thức và phát triển kỹ năng.
                    </p>

                    <div className="auth-feature">
                        <i className="bi bi-check-circle-fill"></i>
                        Đăng ký tài khoản miễn phí
                    </div>

                    <div className="auth-feature">
                        <i className="bi bi-check-circle-fill"></i>
                        Chia sẻ tài liệu học tập
                    </div>

                    <div className="auth-feature">
                        <i className="bi bi-check-circle-fill"></i>
                        Theo dõi tiến độ học tập
                    </div>
                </div>

                <small>© LearningHub 2026</small>
            </div>

            <div className="auth-form-section">
                <div className="auth-form">
                    <h2>Tạo tài khoản</h2>

                    <p className="text-secondary mb-4">
                        Đăng ký để tham gia LearningHub.
                    </p>

                    {error && (
                        <div className="alert alert-danger">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        <div className="mb-3">
                            <label className="form-label">
                                Họ và tên
                            </label>

                            <input
                                type="text"
                                name="fullName"
                                className="form-control"
                                placeholder="Nhập họ và tên"
                                value={form.fullName}
                                onChange={handleChange}
                                maxLength={100}
                                required
                            />
                        </div>

                        <div className="mb-3">
                            <label className="form-label">
                                Email
                            </label>

                            <input
                                type="email"
                                name="email"
                                className="form-control"
                                placeholder="Nhập địa chỉ email"
                                value={form.email}
                                onChange={handleChange}
                                maxLength={150}
                                required
                            />
                        </div>

                        <div className="mb-3">
                            <label className="form-label">
                                Mật khẩu
                            </label>

                            <div className="input-group">
                                <input
                                    type={
                                        showPassword
                                            ? "text"
                                            : "password"
                                    }
                                    name="password"
                                    className="form-control"
                                    placeholder="Nhập mật khẩu"
                                    value={form.password}
                                    onChange={handleChange}
                                    autoComplete="new-password"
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

                        <div className="mb-4">
                            <label className="form-label">
                                Xác nhận mật khẩu
                            </label>

                            <input
                                type={
                                    showPassword
                                        ? "text"
                                        : "password"
                                }
                                name="confirmPassword"
                                className="form-control"
                                placeholder="Nhập lại mật khẩu"
                                value={form.confirmPassword}
                                onChange={handleChange}
                                autoComplete="new-password"
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary w-100 auth-button"
                            disabled={loading}
                        >
                            {loading
                                ? "Đang đăng ký..."
                                : "Đăng ký tài khoản"}
                        </button>
                    </form>

                    <p className="text-center mt-4">
                        Đã có tài khoản?{" "}
                        <Link to="/login">
                            Đăng nhập ngay
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}