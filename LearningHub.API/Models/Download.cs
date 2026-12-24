using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace LearningHub.API.Models;

public partial class Download
{
    [Key]
    public int DownloadId { get; set; }

    public int UserId { get; set; }

    public int DocumentId { get; set; }

    public DateTime? DownloadedAt { get; set; }

    [ForeignKey("DocumentId")]
    [InverseProperty("Downloads")]
    public virtual Document Document { get; set; } = null!;

    [ForeignKey("UserId")]
    [InverseProperty("Downloads")]
    public virtual User User { get; set; } = null!;
}
