
import { useEffect, useState } from "react";
import profileApi from "../api/profileApi";
import "../styles/profile.css";
import Swal from "sweetalert2";

// Địa chỉ Backend
const API_ORIGIN = "https://localhost:7011";

// Chuyển đường dẫn ảnh Backend thành URL đầy đủ
function getAvatarUrl(path) {
    if (!path) return "";

    const value = String(path).trim();
    if (!value) return "";

    if (/^(https?:|data:|blob:)/i.test(value)) {
        return value;
    }

    return `${API_ORIGIN}/${value.replace(/^\/+/, "")}`;
}

// Lấy dữ liệu hồ sơ từ response
function getProfileData(response) {
    const result = response?.data ?? response;
    return result?.user ?? result?.data?.user ?? result?.data ?? result;
}

export default function StudentProfile() {
    const [profile, setProfile] = useState(null);
    const [fullName, setFullName] = useState("");
    const [avatar, setAvatar] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [changing, setChanging] = useState(false);

    const [success, setSuccess] = useState("");
    const [error, setError] = useState("");

    const [password, setPassword] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
    });

    const [showPassword, setShowPassword] = useState(false);

    // 1. Tải thông tin tài khoản
    useEffect(() => {
        let mounted = true;

        async function loadProfile() {
            try {
                const response = await profileApi.getProfile();
                const data = getProfileData(response);

                if (!mounted) return;

                setProfile(data);
                setFullName(data?.fullName ?? "");
                setAvatar(data?.avatar ?? "");

            } catch (err) {
                if (!mounted) return;

                setError(
                    err.response?.data?.message ||
                    "Không thể tải thông tin tài khoản."
                );
            } finally {
                if (mounted) {
                    setLoading(false);
                }
            }
        }

        loadProfile();

        return () => {
            mounted = false;
        };
    }, []);

    // Cập nhật ảnh đại diện trên toàn giao diện
    function notifyAvatarUpdated(newAvatar) {
        window.dispatchEvent(
            new CustomEvent("avatarUpdated", {
                detail: {
                    avatar: newAvatar
                }
            })
        );
    }

    // 2. Upload ảnh đại diện
    async function handleAvatarChange(e) {
        const file = e.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            setError("Chỉ chấp nhận JPG, PNG hoặc WEBP.");
            e.target.value = "";
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            setError("Ảnh không được vượt quá 2 MB.");
            e.target.value = "";
            return;
        }

        try {
            setError("");
            setSuccess("");
            setSaving(true);

            const response = await profileApi.uploadAvatar(file);
            const data = getProfileData(response);

            if (!data?.avatar) {
                throw new Error("Backend không trả về đường dẫn ảnh.");
            }

            // Lưu đường dẫn Backend trả về
            setAvatar(data.avatar);

            setProfile(prev => ({
                ...prev,
                avatar: data.avatar
            }));

            notifyAvatarUpdated(data.avatar);

            setSuccess("Cập nhật ảnh đại diện thành công!");

            Swal.fire({
                title: "Thành công!",
                text: "Ảnh đại diện đã được cập nhật.",
                icon: "success",
                timer: 1800,
                showConfirmButton: false
            });

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Không thể cập nhật ảnh đại diện."
            );
        } finally {
            setSaving(false);
            e.target.value = "";
        }
    }

    // 3. Xóa ảnh đại diện trên Backend
    async function handleRemoveAvatar() {
        const result = await Swal.fire({
            title: "Xóa ảnh đại diện?",
            text: "Bạn có chắc chắn muốn xóa ảnh hiện tại không?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#dc3545",
            cancelButtonColor: "#64748b",
            confirmButtonText: "Xóa ảnh",
            cancelButtonText: "Hủy bỏ",
            reverseButtons: true
        });

        if (!result.isConfirmed) return;

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            // Gọi API xóa ảnh thật trên Backend
            await profileApi.removeAvatar();

            setAvatar("");

            setProfile(prev => ({
                ...prev,
                avatar: null
            }));

            notifyAvatarUpdated(null);

            setSuccess("Đã xóa ảnh đại diện thành công.");

            await Swal.fire({
                title: "Thành công!",
                text: "Ảnh đại diện đã được xóa.",
                icon: "success",
                confirmButtonColor: "#2563eb"
            });

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Không thể xóa ảnh đại diện."
            );
        } finally {
            setSaving(false);
        }
    }

    // 4. Cập nhật thông tin cá nhân
    async function handleUpdate(e) {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (!fullName.trim()) {
            setError("Họ tên không được để trống.");
            return;
        }

        if (fullName.trim().length > 100) {
            setError("Họ tên không được vượt quá 100 ký tự.");
            return;
        }

        try {
            setSaving(true);

            await profileApi.updateProfile({
                fullName: fullName.trim()
            });

            // Tải lại thông tin mới nhất. Nếu API chưa trả avatar,
            // giữ ảnh hiện tại thay vì làm giao diện quay về ảnh mặc định.
            const response = await profileApi.getProfile();
            const data = getProfileData(response);
            const updatedAvatar = data?.avatar || avatar;

            setProfile(prev => ({
                ...(prev || {}),
                ...(data || {}),
                avatar: updatedAvatar
            }));
            setFullName(data?.fullName || fullName.trim());
            setAvatar(updatedAvatar);
            notifyAvatarUpdated(updatedAvatar);

            setSuccess("Cập nhật thông tin thành công!");

            Swal.fire({
                title: "Thành công!",
                text: "Thông tin cá nhân đã được cập nhật.",
                icon: "success",
                timer: 1800,
                showConfirmButton: false
            });

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Cập nhật thông tin thất bại."
            );
        } finally {
            setSaving(false);
        }
    }

    // 5. Nhập thông tin mật khẩu
    function handlePasswordInput(e) {
        const { name, value } = e.target;

        setPassword(prev => ({
            ...prev,
            [name]: value
        }));
    }

    // 6. Đổi mật khẩu
    async function handleChangePassword(e) {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (
            !password.currentPassword ||
            !password.newPassword ||
            !password.confirmPassword
        ) {
            setError("Vui lòng nhập đầy đủ mật khẩu.");
            return;
        }

        if (password.newPassword.length < 6) {
            setError("Mật khẩu mới phải có ít nhất 6 ký tự.");
            return;
        }

        if (password.newPassword !== password.confirmPassword) {
            setError("Mật khẩu xác nhận không khớp.");
            return;
        }

        if (password.currentPassword === password.newPassword) {
            setError("Mật khẩu mới phải khác mật khẩu hiện tại.");
            return;
        }

        try {
            setChanging(true);

            await profileApi.changePassword({
                currentPassword: password.currentPassword,
                newPassword: password.newPassword
            });

            setPassword({
                currentPassword: "",
                newPassword: "",
                confirmPassword: ""
            });

            setSuccess("Đổi mật khẩu thành công!");

            Swal.fire({
                title: "Thành công!",
                text: "Mật khẩu đã được thay đổi.",
                icon: "success",
                confirmButtonColor: "#2563eb"
            });

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Đổi mật khẩu thất bại."
            );
        } finally {
            setChanging(false);
        }
    }

    // 7. Màn hình đang tải
    if (loading) {
        return (
            <div className="text-center py-5">
                <div className="spinner-border text-primary"></div>
                <p className="mt-3">Đang tải thông tin...</p>
            </div>
        );
    }

    // 8. Giao diện hồ sơ
    return (
        <div className="profile-page">

            <div className="profile-banner">
                <i className="bi bi-person-gear"></i>

                <h2>Tài khoản cá nhân</h2>

                <p>
                    Quản lý thông tin cá nhân và bảo mật
                    tài khoản LearningHub.
                </p>
            </div>

            {success && (
                <div className="alert alert-success">
                    <i className="bi bi-check-circle me-2"></i>
                    {success}
                </div>
            )}

            {error && (
                <div className="alert alert-danger">
                    <i className="bi bi-exclamation-circle me-2"></i>
                    {error}
                </div>
            )}

            {!profile ? (
                <div className="alert alert-warning">
                    Không có thông tin tài khoản.
                </div>
            ) : (

                <div className="profile-grid">

                    {/* CỘT TRÁI */}
                    <div>

                        <div className="profile-card profile-summary">

                            {/* Ảnh đại diện */}
                            <div className="profile-avatar-wrapper">

                                <div className="profile-avatar">

                                    {avatar ? (
                                        <img
                                            src={getAvatarUrl(avatar)}
                                            alt="Ảnh đại diện"
                                            className="profile-avatar-image"
                                            onError={() => {
                                                console.error(
                                                    "Không thể tải ảnh:",
                                                    getAvatarUrl(avatar)
                                                );
                                            }}
                                        />
                                    ) : (
                                        <i className="bi bi-person-fill"></i>
                                    )}

                                </div>

                                <label
                                    htmlFor="avatarInput"
                                    className="avatar-camera"
                                    title="Thay đổi ảnh đại diện"
                                >
                                    <i className="bi bi-camera-fill"></i>
                                </label>

                                <input
                                    type="file"
                                    id="avatarInput"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleAvatarChange}
                                    hidden
                                    disabled={saving}
                                />

                            </div>

                            {/* Nút ảnh */}
                            <div className="avatar-actions">

                                <label
                                    htmlFor="avatarInput"
                                    className="btn btn-outline-primary btn-sm"
                                    style={{
                                        pointerEvents: saving ? "none" : "auto",
                                        opacity: saving ? 0.6 : 1
                                    }}
                                >
                                    <i className="bi bi-camera me-1"></i>
                                    Đổi ảnh đại diện
                                </label>

                                {avatar && (
                                    <button
                                        type="button"
                                        className="btn btn-outline-danger btn-sm"
                                        onClick={handleRemoveAvatar}
                                        disabled={saving}
                                    >
                                        <i className="bi bi-trash me-1"></i>
                                        Xóa ảnh
                                    </button>
                                )}

                            </div>

                            <p className="avatar-note">
                                JPG, PNG, WEBP - Tối đa 2 MB
                            </p>

                            <h3>{profile.fullName}</h3>

                            <p>{profile.email}</p>

                            <span className="profile-role">
                                <i className="bi bi-mortarboard me-2"></i>
                                Sinh viên
                            </span>

                            <hr />

                            <div className="profile-info-row">
                                <span>Mã tài khoản</span>
                                <strong>
                                    #{profile.userId ?? profile.id ?? "--"}
                                </strong>
                            </div>

                            <div className="profile-info-row">
                                <span>Vai trò</span>
                                <strong>
                                    {profile.roleName ??
                                        profile.role ??
                                        "Student"}
                                </strong>
                            </div>

                            <div className="profile-info-row">
                                <span>Trạng thái</span>

                                <span className={
                                    profile.isActive === false
                                        ? "text-danger"
                                        : "text-success"
                                }>
                                    <i className="bi bi-check-circle me-1"></i>
                                    {profile.isActive === false
                                        ? "Đã khóa"
                                        : "Đang hoạt động"}
                                </span>
                            </div>

                        </div>

                        <div className="profile-card mt-3">

                            <h5>
                                <i className="bi bi-shield-check me-2"></i>
                                Bảo mật tài khoản
                            </h5>

                            <p className="text-muted">
                                Không chia sẻ mật khẩu cho người khác.
                                Sử dụng mật khẩu mạnh để bảo vệ
                                tài khoản của bạn.
                            </p>

                        </div>

                    </div>

                    {/* CỘT PHẢI */}
                    <div>

                        {/* Thông tin cá nhân */}
                        <div className="profile-card">

                            <h5>
                                <i className="bi bi-person-vcard me-2"></i>
                                Thông tin cá nhân
                            </h5>

                            <form onSubmit={handleUpdate}>

                                <div className="mb-3">

                                    <label className="form-label">
                                        Họ và tên
                                    </label>

                                    <input
                                        type="text"
                                        className="form-control"
                                        value={fullName}
                                        maxLength={100}
                                        onChange={(e) =>
                                            setFullName(e.target.value)
                                        }
                                        required
                                    />

                                </div>

                                <div className="mb-3">

                                    <label className="form-label">
                                        Địa chỉ email
                                    </label>

                                    <input
                                        type="email"
                                        className="form-control"
                                        value={profile.email ?? ""}
                                        disabled
                                    />

                                    <small className="text-muted">
                                        Email đăng nhập không thể thay đổi
                                        tại đây.
                                    </small>

                                </div>

                                <div className="mb-3">

                                    <label className="form-label">
                                        Vai trò
                                    </label>

                                    <input
                                        className="form-control"
                                        value="Sinh viên"
                                        disabled
                                    />

                                </div>

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={saving}
                                >
                                    <i className="bi bi-floppy me-2"></i>

                                    {saving
                                        ? "Đang lưu..."
                                        : "Lưu thay đổi"}
                                </button>

                            </form>

                        </div>

                        {/* Đổi mật khẩu */}
                        <div className="profile-card mt-3">

                            <h5>
                                <i className="bi bi-lock me-2"></i>
                                Đổi mật khẩu
                            </h5>

                            <form onSubmit={handleChangePassword}>

                                <div className="mb-3">

                                    <label className="form-label">
                                        Mật khẩu hiện tại
                                    </label>

                                    <input
                                        type={showPassword ? "text" : "password"}
                                        name="currentPassword"
                                        className="form-control"
                                        placeholder="Nhập mật khẩu hiện tại"
                                        value={password.currentPassword}
                                        onChange={handlePasswordInput}
                                        autoComplete="current-password"
                                        required
                                    />

                                </div>

                                <div className="mb-3">

                                    <label className="form-label">
                                        Mật khẩu mới
                                    </label>

                                    <input
                                        type={showPassword ? "text" : "password"}
                                        name="newPassword"
                                        className="form-control"
                                        placeholder="Nhập mật khẩu mới"
                                        value={password.newPassword}
                                        onChange={handlePasswordInput}
                                        autoComplete="new-password"
                                        required
                                    />

                                </div>

                                <div className="mb-3">

                                    <label className="form-label">
                                        Xác nhận mật khẩu mới
                                    </label>

                                    <input
                                        type={showPassword ? "text" : "password"}
                                        name="confirmPassword"
                                        className="form-control"
                                        placeholder="Nhập lại mật khẩu mới"
                                        value={password.confirmPassword}
                                        onChange={handlePasswordInput}
                                        autoComplete="new-password"
                                        required
                                    />

                                </div>

                                <div className="form-check mb-3">

                                    <input
                                        type="checkbox"
                                        className="form-check-input"
                                        id="showProfilePassword"
                                        checked={showPassword}
                                        onChange={(e) =>
                                            setShowPassword(e.target.checked)
                                        }
                                    />

                                    <label
                                        className="form-check-label"
                                        htmlFor="showProfilePassword"
                                    >
                                        Hiển thị mật khẩu
                                    </label>

                                </div>

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={changing}
                                >
                                    <i className="bi bi-key me-2"></i>

                                    {changing
                                        ? "Đang xử lý..."
                                        : "Đổi mật khẩu"}
                                </button>

                            </form>

                        </div>

                    </div>

                </div>
            )}

        </div>
    );
}
