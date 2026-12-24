using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace LearningHub.API.Models;

public partial class Favorite
{
    [Key]
    public int FavoriteId { get; set; }

    public int UserId { get; set; }

    public int? DocumentId { get; set; }

    public int? CourseId { get; set; }

    public DateTime? CreatedAt { get; set; }

    [ForeignKey("CourseId")]
    [InverseProperty("Favorites")]
    public virtual Course? Course { get; set; }

    [ForeignKey("DocumentId")]
    [InverseProperty("Favorites")]
    public virtual Document? Document { get; set; }

    [ForeignKey("UserId")]
    [InverseProperty("Favorites")]
    public virtual User User { get; set; } = null!;
}
