import { useEffect, useState, useRef } from "react";

import useAuth from "../contexts/useAuth";
import messageApi from "../api/messageApi";
import "../styles/messages.css";

function getData(response) {
    return response?.data ?? response;
}

function getList(response, key) {

    const data = getData(response);

    return Array.isArray(data)
        ? data
        : data?.[key] ?? data?.items ?? [];
}

function getUserId(contact) {
    return Number(
        contact?.userId ??
        contact?.contactId ??
        contact?.id
    );
}

function getName(contact) {
    return contact?.fullName ||
        contact?.FullName ||
        contact?.userName ||
        contact?.name ||
        contact?.email ||
        contact?.Email ||
        "Thành viên LearningHub";
}

// Lấy đường dẫn ảnh đại diện từ dữ liệu API.
function getAvatar(person) {
    return (
        person?.avatar ||
        person?.Avatar ||
        person?.avatarUrl ||
        person?.AvatarUrl ||
        person?.profileImage ||
        person?.profilePicture ||
        person?.imageUrl ||
        person?.photoUrl ||
        person?.avatarPath ||
        ""
    );
}

// Hiển thị ảnh đại diện; nếu ảnh lỗi thì hiển thị chữ cái đầu.

function UserAvatar({ person, className = "contact-avatar" }) {
    const [failedImageUrl, setFailedImageUrl] = useState("");

    const avatar = getAvatar(person);

    // VITE_API_BASE_URL thường có dạng https://localhost:7011/api.
    // Ảnh tĩnh nằm trong wwwroot nên phải bỏ phần /api khỏi base URL.
    const apiBaseUrl =
        import.meta.env.VITE_API_BASE_URL || "https://localhost:7011/api";

    const apiOrigin = apiBaseUrl
        .replace(/\/+$/, "")
        .replace(/\/api$/i, "")
        .replace(/\/+$/, "");

    let imageUrl = "";

    if (avatar) {
        const avatarValue = String(avatar).trim();

        if (/^(https?:|data:image|blob:)/i.test(avatarValue)) {
            // Nếu API đã trả URL đầy đủ thì dùng nguyên URL.
            imageUrl = avatarValue;
        } else {
            const path = avatarValue
                .replace(/\\/g, "/")
                .replace(/^wwwroot\//i, "")
                .replace(/^api\//i, "")
                .replace(/^\/+/, "");

            imageUrl = `${apiOrigin}/${path}`;
        }
    }

    const showImage =
        Boolean(avatar && imageUrl && failedImageUrl !== imageUrl);

    return (
        <div className={className}>
            {showImage ? (
                <img
                    src={imageUrl}
                    alt={getName(person)}
                    onError={() => setFailedImageUrl(imageUrl)}
                    style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        borderRadius: "50%",
                        display: "block",
                    }}
                />
            ) : (
                getName(person).charAt(0).toUpperCase()
            )}
        </div>
    );
}


function getTime(message) {

    const date =
        message.sentAt ||
        message.createdAt ||
        message.sentDate;

    return date
        ? new Date(date).toLocaleString("vi-VN")
        : "";
}

export default function StudentMessages() {

    const { user } = useAuth();

    const [contacts, setContacts] = useState([]);
    const [messages, setMessages] = useState([]);

    const [selectedUser, setSelectedUser] = useState(null);

    const [keyword, setKeyword] = useState("");
    const [content, setContent] = useState("");

    const [unreadCount, setUnreadCount] = useState(0);

    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);

    const [error, setError] = useState("");

    const bottomRef = useRef(null);
    const requestRef = useRef(0);

    const currentUserId = Number(
        user?.userId ?? user?.id
    );

    const selectedId = selectedUser
        ? getUserId(selectedUser)
        : null;

    useEffect(() => {

        let active = true;

        async function loadContacts() {

            try {

                const [contactsRes, unreadRes] =
                    await Promise.all([

                        messageApi.getContacts(),

                        messageApi.getUnreadCount()

                    ]);

                if (!active) return;

                setContacts(
                    getList(contactsRes, "contacts")
                );

                const data = getData(unreadRes);

                setUnreadCount(
                    Number(
                        data?.unreadCount ??
                        data?.count ??
                        data ?? 0
                    ) || 0
                );

            } catch (err) {

                if (active) {
                    setError(
                        err.response?.data?.message ||
                        "Không thể tải danh sách người dùng."
                    );
                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }
        }

        loadContacts();

        const timer = setInterval(loadContacts, 5000);

        return () => {
            active = false;
            clearInterval(timer);
        };

    }, []);

    useEffect(() => {

        if (!selectedId) return;

        let active = true;

        async function loadConversation() {

            const requestId = ++requestRef.current;

            try {

                const response =
                    await messageApi.getConversation(
                        selectedId
                    );

                if (
                    !active ||
                    requestId !== requestRef.current
                ) return;

                const list = getList(response, "messages");

                const sorted = [...list].sort(
                    (a, b) =>
                        new Date(
                            a.sentAt || a.createdAt || 0
                        ) -
                        new Date(
                            b.sentAt || b.createdAt || 0
                        )
                );

                setMessages(sorted);

                const unread = sorted.filter(
                    item =>
                        Number(item.receiverId) ===
                        currentUserId &&
                        item.isRead === false
                );

                if (unread.length > 0) {

                    await Promise.allSettled(
                        unread.map(item =>
                            messageApi.markAsRead(
                                item.messageId
                            )
                        )
                    );

                    const unreadRes =
                        await messageApi.getUnreadCount();

                    if (active) {

                        const data = getData(unreadRes);

                        setUnreadCount(
                            Number(
                                data?.unreadCount ??
                                data?.count ??
                                data ?? 0
                            ) || 0
                        );

                    }
                }

            } catch (err) {

                if (active) {
                    setError(
                        err.response?.data?.message ||
                        "Không thể tải cuộc trò chuyện."
                    );
                }

            }
        }

        loadConversation();

        const timer = setInterval(
            loadConversation,
            5000
        );

        return () => {
            active = false;
            clearInterval(timer);
        };

    }, [selectedId, currentUserId]);

    useEffect(() => {

        bottomRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });

    }, [messages.length, selectedId]);

    const filteredContacts = contacts.filter(contact => {

        const search = keyword.trim().toLowerCase();

        return getUserId(contact) !== currentUserId &&
            (
                getName(contact)
                    .toLowerCase()
                    .includes(search) ||

                (contact.email || "")
                    .toLowerCase()
                    .includes(search)
            );

    });

    function handleSelect(contact) {

        if (sending) return;

        if (getUserId(contact) === selectedId) return;

        requestRef.current++;

        setSelectedUser(contact);
        setMessages([]);
        setContent("");
        setError("");

    }

    async function handleSend(event) {

        event.preventDefault();

        const text = content.trim();

        if (!selectedId || !text || sending) return;

        setSending(true);
        setError("");

        try {

            await messageApi.sendMessage(
                selectedId,
                text
            );

            setContent("");

            const requestId = ++requestRef.current;

            const response =
                await messageApi.getConversation(
                    selectedId
                );

            if (requestId === requestRef.current) {
                setMessages(
                    getList(response, "messages")
                );
            }

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Không thể gửi hoặc tải lại tin nhắn."
            );

        } finally {

            setSending(false);

        }
    }

    return (

        <div className="messages-page">

            {/* Banner */}

            <div className="messages-banner">

                <div>

                    <i className="bi bi-chat-dots banner-icon">
                    </i>

                    <h1>Tin nhắn</h1>

                    <p>
                        Kết nối, trao đổi và chia sẻ kiến thức
                        cùng cộng đồng LearningHub.
                    </p>

                </div>

                <div className="messages-unread">

                    <i className="bi bi-envelope"></i>

                    <strong>{unreadCount}</strong>

                    <span>Tin nhắn chưa đọc</span>

                </div>

            </div>

            {error && (

                <div className="alert alert-danger">

                    {error}

                    <button
                        type="button"
                        className="btn-close float-end"
                        onClick={() => setError("")}
                    ></button>

                </div>

            )}

            <div className="messages-container">

                {/* Danh sách người dùng */}

                <aside className="messages-contacts">

                    <div className="contacts-header">

                        <h5>

                            <i className="bi bi-people me-2">
                            </i>

                            Danh sách thành viên

                        </h5>

                        <div className="contacts-search">

                            <i className="bi bi-search"></i>

                            <input
                                type="text"
                                placeholder="Tìm kiếm thành viên..."
                                value={keyword}
                                onChange={e =>
                                    setKeyword(e.target.value)
                                }
                            />

                        </div>

                    </div>

                    <div className="contacts-list">

                        {loading ? (

                            <div className="contacts-empty">

                                <div className="spinner-border text-primary">
                                </div>

                                <p>Đang tải...</p>

                            </div>

                        ) : filteredContacts.length === 0 ? (

                            <div className="contacts-empty">

                                <i className="bi bi-person-x">
                                </i>

                                <p>Không tìm thấy thành viên</p>

                            </div>

                        ) : (

                            filteredContacts.map(contact => (

                                <button
                                    key={getUserId(contact)}
                                    type="button"
                                    disabled={sending}
                                    className={
                                        `contact-item ${
                                            selectedId ===
                                            getUserId(contact)
                                                ? "active"
                                                : ""
                                        }`
                                    }
                                    onClick={() =>
                                        handleSelect(contact)
                                    }
                                >

                                    <UserAvatar person={contact} className="contact-avatar" />

                                    <div className="contact-info">

                                        <strong>
                                            {getName(contact)}
                                        </strong>

                                        <small>
                                            {contact.email ||
                                                contact.roleName ||
                                                contact.role ||
                                                "Thành viên"}
                                        </small>

                                    </div>

                                    {Number(
                                        contact.unreadCount
                                    ) > 0 && (

                                        <span className="contact-unread">

                                            {contact.unreadCount}

                                        </span>

                                    )}

                                </button>

                            ))

                        )}

                    </div>

                </aside>

                {/* Khu vực hội thoại */}

                <section className="messages-chat">

                    {!selectedUser ? (

                        <div className="chat-welcome">

                            <div className="chat-welcome-icon">

                                <i className="bi bi-chat-dots">
                                </i>

                            </div>

                            <h3>Chào mừng đến với Tin nhắn</h3>

                            <p>
                                Chọn một thành viên để bắt đầu
                                cuộc trò chuyện.
                            </p>

                        </div>

                    ) : (

                        <>

                            <div className="chat-header">

                                <UserAvatar person={selectedUser} className="contact-avatar" />

                                <div>

                                    <h5>
                                        {getName(selectedUser)}
                                    </h5>

                                    <small>
                                        {selectedUser.email ||
                                            "Thành viên LearningHub"}
                                    </small>

                                </div>

                            </div>

                            <div className="chat-body">

                                {messages.length === 0 && (

                                    <div className="chat-empty">

                                        <i className="bi bi-chat-heart">
                                        </i>

                                        <p>
                                            Hãy gửi lời chào để
                                            bắt đầu trò chuyện!
                                        </p>

                                    </div>

                                )}

                                {messages.map((message, index) => {

                                    const isMine =
                                        Number(message.senderId) ===
                                        currentUserId;

                                    return (

                                        <div
                                            key={
                                                message.messageId ??
                                                index
                                            }
                                            className={
                                                `chat-message ${
                                                    isMine
                                                        ? "mine"
                                                        : "received"
                                                }`
                                            }
                                        >

                                            {!isMine && (

                                                <UserAvatar person={selectedUser} className="message-avatar" />

                                            )}

                                            <div className="message-content">

                                                <div className="message-bubble">

                                                    {message.content}

                                                </div>

                                                <small>

                                                    {getTime(message)}

                                                    {isMine && (

                                                        <i className={
                                                            `bi ${
                                                                message.isRead
                                                                    ? "bi-check-all"
                                                                    : "bi-check"
                                                            } ms-1`
                                                        }></i>

                                                    )}

                                                </small>

                                            </div>

                                        </div>

                                    );

                                })}

                                <div ref={bottomRef}></div>

                            </div>

                            <form
                                className="chat-form"
                                onSubmit={handleSend}
                            >

                                <input
                                    type="text"
                                    placeholder="Nhập tin nhắn..."
                                    value={content}
                                    maxLength={2000}
                                    onChange={e =>
                                        setContent(e.target.value)
                                    }
                                />

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={
                                        sending ||
                                        !content.trim()
                                    }
                                >

                                    <i className="bi bi-send-fill">
                                    </i>

                                    {sending
                                        ? "Đang gửi..."
                                        : "Gửi"}

                                </button>

                            </form>

                        </>

                    )}

                </section>

            </div>

        </div>

    );
}