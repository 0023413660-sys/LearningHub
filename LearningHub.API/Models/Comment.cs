using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace LearningHub.API.Models;

public partial class Comment
{
    [Key]
    public int CommentId { get; set; }

    public int UserId { get; set; }

    public int? DocumentId { get; set; }

    public int? CourseId { get; set; }

    public string Content { get; set; } = null!;

    public DateTime? CreatedAt { get; set; }

    public bool? IsVisible { get; set; }

    [ForeignKey("CourseId")]
    [InverseProperty("Comments")]
    public virtual Course? Course { get; set; }

    [ForeignKey("DocumentId")]
    [InverseProperty("Comments")]
    public virtual Document? Document { get; set; }

    [InverseProperty("Comment")]
    public virtual ICollection<Report> Reports { get; set; } = new List<Report>();

    [ForeignKey("UserId")]
    [InverseProperty("Comments")]
    public virtual User User { get; set; } = null!;
}
