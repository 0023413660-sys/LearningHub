using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace LearningHub.API.Models;

public partial class Rating
{
    [Key]
    public int RatingId { get; set; }

    public int UserId { get; set; }

    public int? DocumentId { get; set; }

    public int? CourseId { get; set; }

    public int Stars { get; set; }

    public string? Review { get; set; }

    public DateTime? CreatedAt { get; set; }

    [ForeignKey("CourseId")]
    [InverseProperty("Ratings")]
    public virtual Course? Course { get; set; }

    [ForeignKey("DocumentId")]
    [InverseProperty("Ratings")]
    public virtual Document? Document { get; set; }

    [ForeignKey("UserId")]
    [InverseProperty("Ratings")]
    public virtual User User { get; set; } = null!;
}
