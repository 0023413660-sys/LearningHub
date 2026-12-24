using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using LearningHub.API.Data;
using LearningHub.API.Models;

namespace LearningHub.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class CategoriesController : ControllerBase
    {
        private readonly LearningHubContext _context;

        public CategoriesController(LearningHubContext context)
        {
            _context = context;
        }

        // 1. Lấy danh sách danh mục
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var categories = await _context.Categories
                .AsNoTracking()
                .Select(c => new
                {
                    c.CategoryId,
                    c.CategoryName,
                    c.Description
                })
                .ToListAsync();

            return Ok(categories);
        }

        // 2. Lấy danh mục theo ID
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var category = await _context.Categories
                .Where(c => c.CategoryId == id)
                .Select(c => new
                {
                    c.CategoryId,
                    c.CategoryName,
                    c.Description
                })
                .FirstOrDefaultAsync();

            if (category == null)
                return NotFound(new
                {
                    message = "Không tìm thấy danh mục"
                });

            return Ok(category);
        }

        // 3. Tìm kiếm danh mục
        [HttpGet("search")]
        public async Task<IActionResult> Search(
            [FromQuery] string keyword = "")
        {
            var categories = await _context.Categories
                .Where(c => c.CategoryName.Contains(keyword))
                .Select(c => new
                {
                    c.CategoryId,
                    c.CategoryName,
                    c.Description
                })
                .ToListAsync();

            return Ok(categories);
        }

        // 4. Thêm danh mục
        [HttpPost]
        public async Task<IActionResult> Create(
            CategoryRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.CategoryName))
                return BadRequest(new
                {
                    message = "Tên danh mục không được để trống"
                });

            string name = request.CategoryName.Trim();

            bool exists = await _context.Categories
                .AnyAsync(c => c.CategoryName == name);

            if (exists)
                return Conflict(new
                {
                    message = "Danh mục đã tồn tại"
                });

            var category = new Category
            {
                CategoryName = name,
                Description = request.Description
            };

            _context.Categories.Add(category);
            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetById),
                new { id = category.CategoryId },
                new
                {
                    category.CategoryId,
                    category.CategoryName,
                    category.Description
                });
        }

        // 5. Cập nhật danh mục
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(
            int id, CategoryRequest request)
        {
            var category = await _context.Categories
                .FindAsync(id);

            if (category == null)
                return NotFound(new
                {
                    message = "Không tìm thấy danh mục"
                });

            if (string.IsNullOrWhiteSpace(request.CategoryName))
                return BadRequest(new
                {
                    message = "Tên danh mục không được để trống"
                });

            string name = request.CategoryName.Trim();

            bool exists = await _context.Categories
                .AnyAsync(c => c.CategoryName == name
                    && c.CategoryId != id);

            if (exists)
                return Conflict(new
                {
                    message = "Tên danh mục đã tồn tại"
                });

            category.CategoryName = name;
            category.Description = request.Description;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Cập nhật danh mục thành công"
            });
        }

        // 6. Xóa danh mục
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            var category = await _context.Categories
                .FindAsync(id);

            if (category == null)
                return NotFound(new
                {
                    message = "Không tìm thấy danh mục"
                });

            bool hasDocuments = await _context.Documents
                .AnyAsync(d => d.CategoryId == id);

            if (hasDocuments)
                return Conflict(new
                {
                    message = "Không thể xóa danh mục đang chứa tài liệu"
                });

            _context.Categories.Remove(category);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Xóa danh mục thành công"
            });
        }
    }

    public class CategoryRequest
    {
        public string CategoryName { get; set; } = "";
        public string? Description { get; set; }
    }
}