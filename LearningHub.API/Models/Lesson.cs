using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace LearningHub.API.Models;

public partial class Lesson
{
    [Key]
    public int LessonId { get; set; }

    public int CourseId { get; set; }

    [StringLength(255)]
    public string Title { get; set; } = null!;

    public string? Content { get; set; }

    [StringLength(500)]
    public string? VideoUrl { get; set; }

    [StringLength(500)]
    public string? AttachmentUrl { get; set; }

    public int? Duration { get; set; }

    public int? SortOrder { get; set; }

    public DateTime? CreatedAt { get; set; }

    [ForeignKey("CourseId")]
    [InverseProperty("Lessons")]
    public virtual Course Course { get; set; } = null!;

    [InverseProperty("Lesson")]
    public virtual ICollection<LearningProgress> LearningProgresses { get; set; } = new List<LearningProgress>();
}
