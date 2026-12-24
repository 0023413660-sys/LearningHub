using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace LearningHub.API.Models;

public partial class Report
{
    [Key]
    public int ReportId { get; set; }

    public int UserId { get; set; }

    public int? DocumentId { get; set; }

    public int? CourseId { get; set; }

    public int? CommentId { get; set; }

    public string Reason { get; set; } = null!;

    [StringLength(30)]
    public string Status { get; set; } = null!;

    public DateTime? CreatedAt { get; set; }

    [ForeignKey("CommentId")]
    [InverseProperty("Reports")]
    public virtual Comment? Comment { get; set; }

    [ForeignKey("CourseId")]
    [InverseProperty("Reports")]
    public virtual Course? Course { get; set; }

    [ForeignKey("DocumentId")]
    [InverseProperty("Reports")]
    public virtual Document? Document { get; set; }

    [ForeignKey("UserId")]
    [InverseProperty("Reports")]
    public virtual User User { get; set; } = null!;
}
