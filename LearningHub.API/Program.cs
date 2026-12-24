
using LearningHub.API.Data;
using LearningHub.API.Middleware;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using System.Security.Claims;
using System.Text;
using System.Threading.RateLimiting;
using System.IO;

var builder = WebApplication.CreateBuilder(args);

// ==========================================
// 1. CẤU HÌNH WWWROOT
// ==========================================

var webRootPath = Path.Combine(
    builder.Environment.ContentRootPath,
    "wwwroot"
);

// Tạo thư mục wwwroot nếu chưa tồn tại
Directory.CreateDirectory(webRootPath);

// Cấu hình thư mục chứa file tĩnh
builder.WebHost.UseWebRoot(webRootPath);

// Tạo thư mục avatar
var avatarFolder = Path.Combine(
    webRootPath,
    "uploads",
    "avatars"
);

Directory.CreateDirectory(avatarFolder);

// ==========================================
// 2. CONTROLLERS
// ==========================================

builder.Services.AddControllers();

// ==========================================
// 3. DATABASE SQL SERVER
// ==========================================

builder.Services.AddDbContext<LearningHubContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection")
    )
);

// ==========================================
// 4. JWT AUTHENTICATION
// ==========================================

var jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("Chưa cấu hình Jwt:Key");

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme =
        JwtBearerDefaults.AuthenticationScheme;

    options.DefaultChallengeScheme =
        JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,

        ValidIssuer = builder.Configuration["Jwt:Issuer"],
        ValidAudience = builder.Configuration["Jwt:Audience"],

        IssuerSigningKey = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(jwtKey)
        ),

        ClockSkew = TimeSpan.Zero
    };

    options.Events = new JwtBearerEvents
    {
        OnTokenValidated = async context =>
        {
            var userIdClaim = context.Principal?
                .FindFirstValue(ClaimTypes.NameIdentifier);

            var tokenRole = context.Principal?
                .FindFirstValue(ClaimTypes.Role);

            if (!int.TryParse(userIdClaim, out int userId))
            {
                context.Fail("Token không hợp lệ");
                return;
            }

            var db = context.HttpContext.RequestServices
                .GetRequiredService<LearningHubContext>();

            var user = await db.Users
                .AsNoTracking()
                .Include(u => u.Role)
                .FirstOrDefaultAsync(u => u.UserId == userId);

            if (user == null)
            {
                context.Fail("Tài khoản không tồn tại");
                return;
            }

            if (!user.IsActive)
            {
                context.Fail("Tài khoản đã bị khóa");
                return;
            }

            if (user.Role == null ||
                string.IsNullOrWhiteSpace(tokenRole) ||
                user.Role.RoleName != tokenRole)
            {
                context.Fail(
                    "Quyền người dùng đã thay đổi. Vui lòng đăng nhập lại"
                );
                return;
            }
        }
    };
});

// ==========================================
// 5. AUTHORIZATION
// ==========================================

builder.Services.AddAuthorization();

// ==========================================
// 6. SWAGGER
// ==========================================

builder.Services.AddEndpointsApiExplorer();

builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "LearningHub API",
        Version = "v1",
        Description = "API website chia sẻ tài liệu và khóa học"
    });

    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Nhập JWT Token để xác thực"
    });

    options.AddSecurityRequirement(
        new OpenApiSecurityRequirement
        {
            {
                new OpenApiSecurityScheme
                {
                    Reference = new OpenApiReference
                    {
                        Type = ReferenceType.SecurityScheme,
                        Id = "Bearer"
                    }
                },
                Array.Empty<string>()
            }
        }
    );
});

// ==========================================
// 7. CORS
// ==========================================

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReact", policy =>
    {
        policy.WithOrigins(
                "http://localhost:3000",
                "http://localhost:5173"
            )
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

// ==========================================
// 8. RATE LIMITING
// ==========================================

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode =
        StatusCodes.Status429TooManyRequests;

    options.GlobalLimiter =
        PartitionedRateLimiter.Create<HttpContext, string>(
            context =>
            {
                var userId = context.User
                    .FindFirst(ClaimTypes.NameIdentifier)?.Value;

                var ip = context.Connection
                    .RemoteIpAddress?.ToString() ?? "unknown";

                var key = userId != null
                    ? $"user:{userId}"
                    : $"ip:{ip}";

                return RateLimitPartition.GetFixedWindowLimiter(
                    key,
                    _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 120,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0,
                        AutoReplenishment = true
                    }
                );
            }
        );

    options.AddPolicy("AuthLimit", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString()
                ?? "unknown",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
                AutoReplenishment = true
            }
        )
    );

    options.OnRejected = async (context, token) =>
    {
        await context.HttpContext.Response.WriteAsJsonAsync(
            new
            {
                statusCode = 429,
                message = "Bạn gửi quá nhiều yêu cầu. Vui lòng thử lại sau."
            },
            cancellationToken: token
        );
    };
});

// ==========================================
// 9. BUILD APPLICATION
// ==========================================

var app = builder.Build();

// ==========================================
// 10. ERROR HANDLING
// ==========================================

app.UseMiddleware<ExceptionMiddleware>();

// ==========================================
// 11. SWAGGER
// ==========================================

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// ==========================================
// 12. HTTPS
// ==========================================

app.UseHttpsRedirection();

// ==========================================
// 13. STATIC FILES
// ==========================================

// Phục vụ ảnh từ đúng thư mục wwwroot
app.UseStaticFiles();

// ==========================================
// 14. ROUTING
// ==========================================

app.UseRouting();

// ==========================================
// 15. CORS
// ==========================================

app.UseCors("AllowReact");

// ==========================================
// 16. AUTHENTICATION
// ==========================================

app.UseAuthentication();

// ==========================================
// 17. RATE LIMITING
// ==========================================

app.UseRateLimiter();

// ==========================================
// 18. AUTHORIZATION
// ==========================================

app.UseAuthorization();

// ==========================================
// 19. CONTROLLERS
// ==========================================

app.MapControllers();

// ==========================================
// 20. RUN
// ==========================================

app.Run();
