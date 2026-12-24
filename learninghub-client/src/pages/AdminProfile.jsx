
import { useEffect, useState } from "react";
import profileApi from "../api/profileApi";
import "../styles/profile.css";

const API_ORIGIN = "https://localhost:7011";
const ADMIN_AVATAR_KEY = "learninghub_avatar_admin";

function getAvatarUrl(path) {
    if (!path) return "";

    const value = String(path).trim();

    if (!value) return "";

    if (/^(https?:|data:|blob:)/i.test(value)) {
        return value;
    }

    const cleanPath = value
        .replace(/\\/g, "/")
        .replace(/^\/+/, "")
        .replace(/^wwwroot\//i, "");

    return `${API_ORIGIN}/${cleanPath}`;
}

function getAvatarStorageKey(user) {
    const identity =
        user?.userId ??
        user?.UserId ??
        user?.id ??
        user?.Id ??
        user?.email ??
        user?.Email;

    return identity
        ? `learninghub_avatar_${identity}`
        : null;
}

// Lưu avatar và thông báo cho Navbar
function saveAvatarForNavbar(user, avatarPath) {
    const key = getAvatarStorageKey(user);
    const avatarUrl = getAvatarUrl(avatarPath);

    try {
        if (avatarUrl) {
            localStorage.setItem(
                ADMIN_AVATAR_KEY,
                avatarUrl
            );

            if (key) {
                localStorage.setItem(key, avatarUrl);
            }
        } else {
            localStorage.removeItem(ADMIN_AVATAR_KEY);

            if (key) {
                localStorage.removeItem(key);
            }
        }

        // Phát sự kiện cập nhật Navbar
        window.dispatchEvent(
            new CustomEvent("avatarUpdated", {
                detail: {
                    avatar: avatarUrl,
                    userId:
                        user?.userId ??
                        user?.UserId ??
                        user?.id ??
                        user?.Id
                }
            })
        );
    } catch (error) {
        console.error("Không thể lưu avatar:", error);
    }

    return avatarUrl;
}

// Xử lý dữ liệu trả về từ API
function getProfileData(response) {
    const result = response?.data ?? response;

    return (
        result?.user ??
        result?.data?.user ??
        result?.data ??
        result
    );
}

export default function AdminProfile() {

    const [profile, setProfile] = useState(null);
    const [fullName, setFullName] = useState("");
    const [avatar, setAvatar] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [changing, setChanging] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const [password, setPassword] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
    });

    // =====================================
    // LẤY THÔNG TIN ADMIN
    // =====================================
    useEffect(() => {
        let mounted = true;

        async function loadProfile() {
            try {
                const response = await profileApi.getProfile();
                const data = getProfileData(response);

                if (!mounted) return;

                const currentAvatar =
                    data?.avatar ??
                    data?.Avatar ??
                    "";

                setProfile(data);
                setFullName(
                    data?.fullName ??
                    data?.FullName ??
                    ""
                );
                setAvatar(currentAvatar);

                // Đồng bộ avatar từ Server vào localStorage
                saveAvatarForNavbar(data, currentAvatar);

            } catch (err) {
                if (!mounted) return;

                setError(
                    err.response?.data?.message ||
                    "Không thể tải thông tin tài khoản Admin."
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

    // =====================================
    // THÔNG BÁO AVATAR ĐÃ THAY ĐỔI
    // =====================================
    function notifyAvatarUpdated(newAvatar) {
        saveAvatarForNavbar(profile, newAvatar);
    }

    // =====================================
    // UPLOAD AVATAR
    // =====================================
    async function handleAvatarChange(e) {
        const file = e.target.files?.[0];

        if (!file) return;

        if (
            !["image/jpeg", "image/png", "image/webp"]
                .includes(file.type)
        ) {
            setError("Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP.");
            e.target.value = "";
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            setError("Ảnh đại diện không được vượt quá 2 MB.");
            e.target.value = "";
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const response = await profileApi.uploadAvatar(file);
            const data = getProfileData(response);

            const newAvatar =
                data?.avatar ??
                data?.Avatar ??
                "";

            if (!newAvatar) {
                throw new Error(
                    "Máy chủ không trả về đường dẫn ảnh."
                );
            }

            setAvatar(newAvatar);

            setProfile(prev => ({
                ...(prev || {}),
                avatar: newAvatar
            }));

            // Lưu avatar và cập nhật Navbar
            notifyAvatarUpdated(newAvatar);

            setSuccess(
                "Cập nhật ảnh đại diện thành công!"
            );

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

    // =====================================
    // XÓA AVATAR
    // =====================================
    async function handleRemoveAvatar() {
        if (
            !window.confirm(
                "Bạn có chắc muốn xóa ảnh đại diện?"
            )
        ) {
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            await profileApi.removeAvatar();

            setAvatar("");

            setProfile(prev => ({
                ...prev,
                avatar: null
            }));

            notifyAvatarUpdated(null);

            setSuccess(
                "Đã xóa ảnh đại diện thành công!"
            );

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Không thể xóa ảnh đại diện."
            );
        } finally {
            setSaving(false);
        }
    }

    // =====================================
    // CẬP NHẬT THÔNG TIN CÁ NHÂN
    // =====================================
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

            const response = await profileApi.getProfile();
            const data = getProfileData(response);

            const updatedAvatar =
                data?.avatar ??
                data?.Avatar ??
                avatar;

            setProfile(prev => ({
                ...(prev || {}),
                ...(data || {}),
                avatar: updatedAvatar
            }));

            setFullName(
                data?.fullName ??
                data?.FullName ??
                fullName.trim()
            );

            setAvatar(updatedAvatar);

            notifyAvatarUpdated(updatedAvatar);

            setSuccess(
                "Cập nhật thông tin Admin thành công!"
            );

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Cập nhật thông tin thất bại."
            );
        } finally {
            setSaving(false);
        }
    }

    // =====================================
    // NHẬP MẬT KHẨU
    // =====================================
    function handlePasswordInput(e) {
        const { name, value } = e.target;

        setPassword(prev => ({
            ...prev,
            [name]: value
        }));
    }

    // =====================================
    // ĐỔI MẬT KHẨU
    // =====================================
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
            setError(
                "Mật khẩu mới phải có ít nhất 6 ký tự."
            );
            return;
        }

        if (
            password.newPassword !==
            password.confirmPassword
        ) {
            setError("Mật khẩu xác nhận không khớp.");
            return;
        }

        if (
            password.currentPassword ===
            password.newPassword
        ) {
            setError(
                "Mật khẩu mới phải khác mật khẩu hiện tại."
            );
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

            setSuccess(
                "Đổi mật khẩu Admin thành công!"
            );

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Đổi mật khẩu thất bại."
            );
        } finally {
            setChanging(false);
        }
    }

    // =====================================
    // LOADING
    // =====================================
    if (loading) {
        return (
            <div className="text-center py-5">
                <div className="spinner-border text-primary"></div>
                <p className="mt-3">
                    Đang tải thông tin Admin...
                </p>
            </div>
        );
    }

    // =====================================
    // GIAO DIỆN
    // =====================================
    return (
        <div className="profile-page">

            {/* Tiêu đề */}
            <div className="profile-banner">
                <i className="bi bi-shield-lock"></i>

                <h2>Tài khoản quản trị viên</h2>

                <p>
                    Quản lý thông tin cá nhân và bảo mật
                    tài khoản quản trị LearningHub.
                </p>
            </div>

            {/* Thông báo thành công */}
            {success && (
                <div className="alert alert-success">
                    <i className="bi bi-check-circle me-2"></i>
                    {success}
                </div>
            )}

            {/* Thông báo lỗi */}
            {error && (
                <div className="alert alert-danger">
                    <i className="bi bi-exclamation-circle me-2"></i>
                    {error}
                </div>
            )}

            {!profile ? (
                <div className="alert alert-warning">
                    Không có thông tin tài khoản Admin.
                </div>
            ) : (

                <div className="profile-grid">

                    {/* CỘT TRÁI */}
                    <div>

                        <div className="profile-card profile-summary">

                            {/* Avatar */}
                            <div className="profile-avatar-wrapper">

                                <div className="profile-avatar">

                                    {avatar ? (
                                        <img
                                            src={getAvatarUrl(avatar)}
                                            alt="Ảnh Admin"
                                            className="profile-avatar-image"
                                        />
                                    ) : (
                                        <i className="bi bi-person-fill"></i>
                                    )}

                                </div>

                                <label
                                    htmlFor="adminAvatarInput"
                                    className="avatar-camera"
                                >
                                    <i className="bi bi-camera-fill"></i>
                                </label>

                                <input
                                    type="file"
                                    id="adminAvatarInput"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleAvatarChange}
                                    hidden
                                    disabled={saving}
                                />

                            </div>

                            {/* Nút avatar */}
                            <div className="avatar-actions">

                                <label
                                    htmlFor="adminAvatarInput"
                                    className="btn btn-outline-primary btn-sm"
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

                            <h3>
                                {profile.fullName ??
                                 profile.FullName ??
                                 fullName}
                            </h3>

                            <p>
                                {profile.email ??
                                 profile.Email ??
                                 ""}
                            </p>

                            <span className="profile-role">
                                <i className="bi bi-shield-check me-2"></i>
                                Quản trị viên
                            </span>

                            <hr />

                            <div className="profile-info-row">
                                <span>Mã tài khoản</span>

                                <strong>
                                    #
                                    {profile.userId ??
                                     profile.UserId ??
                                     profile.id ??
                                     "--"}
                                </strong>
                            </div>

                            <div className="profile-info-row">
                                <span>Vai trò</span>

                                <strong>
                                    {profile.roleName ??
                                     profile.RoleName ??
                                     profile.role ??
                                     "Admin"}
                                </strong>
                            </div>

                            <div className="profile-info-row">
                                <span>Trạng thái</span>

                                <span className={
                                    profile.isActive === false ||
                                    profile.IsActive === false
                                        ? "text-danger"
                                        : "text-success"
                                }>
                                    <i className="bi bi-check-circle me-1"></i>

                                    {profile.isActive === false ||
                                     profile.IsActive === false
                                        ? "Đã khóa"
                                        : "Đang hoạt động"}
                                </span>
                            </div>

                        </div>

                        <div className="profile-card mt-3">

                            <h5>
                                <i className="bi bi-shield-check me-2"></i>
                                Bảo mật tài khoản quản trị
                            </h5>

                            <p className="text-muted">
                                Không chia sẻ mật khẩu quản trị.
                                Sử dụng mật khẩu mạnh và đăng xuất
                                sau khi hoàn tất công việc quản lý.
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
                                        onChange={e =>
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
                                        value={
                                            profile.email ??
                                            profile.Email ??
                                            ""
                                        }
                                        disabled
                                    />

                                    <small className="text-muted">
                                        Email đăng nhập không thể thay đổi.
                                    </small>

                                </div>

                                <div className="mb-3">

                                    <label className="form-label">
                                        Vai trò
                                    </label>

                                    <input
                                        className="form-control"
                                        value="Quản trị viên (Admin)"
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
                                        type={
                                            showPassword
                                                ? "text"
                                                : "password"
                                        }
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
                                        type={
                                            showPassword
                                                ? "text"
                                                : "password"
                                        }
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
                                        type={
                                            showPassword
                                                ? "text"
                                                : "password"
                                        }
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
                                        id="showAdminPassword"
                                        checked={showPassword}
                                        onChange={e =>
                                            setShowPassword(
                                                e.target.checked
                                            )
                                        }
                                    />

                                    <label
                                        className="form-check-label"
                                        htmlFor="showAdminPassword"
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
