using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace LearningHub.API.Models;

public partial class Document
{
    [Key]
    public int DocumentId { get; set; }

    [StringLength(255)]
    public string Title { get; set; } = null!;

    public string? Description { get; set; }

    [StringLength(500)]
    public string FilePath { get; set; } = null!;

    [StringLength(50)]
    public string? FileType { get; set; }

    public long? FileSize { get; set; }

    public int SubjectId { get; set; }

    public int CategoryId { get; set; }

    public int UserId { get; set; }

    public int? DownloadCount { get; set; }

    public int? ViewCount { get; set; }

    [StringLength(30)]
    public string? Status { get; set; }

    public DateTime? CreatedAt { get; set; }

    [ForeignKey("CategoryId")]
    [InverseProperty("Documents")]
    public virtual Category Category { get; set; } = null!;

    [InverseProperty("Document")]
    public virtual ICollection<Comment> Comments { get; set; } = new List<Comment>();

    [InverseProperty("Document")]
    public virtual ICollection<Download> Downloads { get; set; } = new List<Download>();

    [InverseProperty("Document")]
    public virtual ICollection<Favorite> Favorites { get; set; } = new List<Favorite>();

    [InverseProperty("Document")]
    public virtual ICollection<Rating> Ratings { get; set; } = new List<Rating>();

    [InverseProperty("Document")]
    public virtual ICollection<Report> Reports { get; set; } = new List<Report>();

    [ForeignKey("SubjectId")]
    [InverseProperty("Documents")]
    public virtual Subject Subject { get; set; } = null!;

    [ForeignKey("UserId")]
    [InverseProperty("Documents")]
    public virtual User User { get; set; } = null!;
}
