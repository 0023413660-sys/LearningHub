\# 🎓 LearningHub



Website chia sẻ tài liệu học tập và khóa học trực tuyến.



\## 👨‍💻 Tác giả



\- Sinh viên: Huỳnh Nhật Duy

\- MSSV: 0023413660

\- Đề tài: Website chia sẻ tài liệu học tập và khóa học trực tuyến



\## 🚀 Công nghệ sử dụng



\- Frontend: ReactJS, Vite, Bootstrap, Axios.

\- Backend: ASP.NET Core Web API, C#.

\- Database: Microsoft SQL Server.

\- ORM: Entity Framework Core.

\- Authentication: JWT, BCrypt.

\- API Testing: Swagger.



\## 📚 Chức năng sinh viên



\- Đăng ký, đăng nhập và quản lý tài khoản.

\- Tìm kiếm, đăng tải và tải xuống tài liệu.

\- Đăng ký khóa học trực tuyến.

\- Xem bài giảng và theo dõi tiến độ học tập.

\- Bình luận, đánh giá và lưu yêu thích.

\- Tin nhắn, thông báo và báo cáo vi phạm.



\## 🛠️ Chức năng quản trị viên



\- Quản lý người dùng.

\- Quản lý và xét duyệt tài liệu.

\- Quản lý môn học, danh mục và khóa học.

\- Quản lý bài giảng.

\- Quản lý bình luận và báo cáo vi phạm.

\- Thống kê hệ thống.

\- Nhập và xuất dữ liệu Excel.



\## 📂 Cấu trúc dự án



\- LearningHub.API: Mã nguồn Backend.

\- learninghub-client: Mã nguồn Frontend.

\- LearningHub.sln: Visual Studio Solution.

\- LearningHub\_Schema.sql: Cấu trúc cơ sở dữ liệu.

\- LearningHub\_Seed.sql: Dữ liệu khởi tạo.



\## ⚙️ Hướng dẫn cài đặt



\### 1. Tải mã nguồn



```bash

git clone https://github.com/0023413660-sys/LearningHub.git

cd LearningHub

```



\### 2. Cài đặt cơ sở dữ liệu



Mở SQL Server Management Studio.



Trên SQL Server 2025, chạy lần lượt hai file:



1\. LearningHub\_Schema.sql

2\. LearningHub\_Seed.sql



Chạy trên môi trường mới, chưa có database LearningHub.



\### 3. Khởi chạy Backend



Mở LearningHub.sln bằng Visual Studio.



Tạo file appsettings.Development.json trong LearningHub.API

và cấu hình:



```json

{

&#x20; "ConnectionStrings": {

&#x20;   "DefaultConnection": "Server=localhost;Database=LearningHub;Trusted\_Connection=True;TrustServerCertificate=True;"

&#x20; },

&#x20; "Jwt": {

&#x20;   "Key": "THAY\_BANG\_KHOA\_BI\_MAT\_NGAU\_NHIEN",

&#x20;   "Issuer": "LearningHub",

&#x20;   "Audience": "LearningHub"

&#x20; }

}

```



Thay tên SQL Server phù hợp với máy và sử dụng khóa JWT

ngẫu nhiên có độ dài phù hợp, tối thiểu 32 byte cho HS256.



Chạy Backend bằng profile HTTPS trong Visual Studio

và kiểm tra API bằng Swagger.



\### 4. Khởi chạy Frontend



```bash

cd learninghub-client

npm install

npm run dev

```



Truy cập: http://localhost:5173



Kiểm tra địa chỉ API trong mã nguồn Frontend để khớp

với cổng Backend đang chạy.



\### 5. Tài khoản và dữ liệu



Đăng ký tài khoản sinh viên mới để trải nghiệm hệ thống.

Tài khoản quản trị cần được thiết lập riêng trong môi trường cài đặt.



Dữ liệu cá nhân, mật khẩu, khóa JWT và các tệp tải lên

không được công khai trong repository.



\## 🎯 Mục tiêu đề tài



Xây dựng môi trường học tập trực tuyến giúp sinh viên

chia sẻ kiến thức, tiếp cận tài liệu và quản lý quá trình

học tập hiệu quả.



\## 📌 Trạng thái



Dự án niên luận phục vụ mục đích học tập và nghiên cứu.

