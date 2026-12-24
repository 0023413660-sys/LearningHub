using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace LearningHub.API.Models;

[Table("LearningProgress")]
[Index("UserId", "LessonId", Name = "UQ__Learning__0C8086801FFA0AAF", IsUnique = true)]
public partial class LearningProgress
{
    [Key]
    public int ProgressId { get; set; }

    public int UserId { get; set; }

    public int LessonId { get; set; }

    public bool IsCompleted { get; set; }

    public DateTime? CompletedAt { get; set; }

    public DateTime? LastWatchedAt { get; set; }

    [ForeignKey("LessonId")]
    [InverseProperty("LearningProgresses")]
    public virtual Lesson Lesson { get; set; } = null!;

    [ForeignKey("UserId")]
    [InverseProperty("LearningProgresses")]
    public virtual User User { get; set; } = null!;
}
