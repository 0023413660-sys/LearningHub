using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace LearningHub.API.Models;

[Index("SubjectName", Name = "UQ__Subjects__4C5A7D5587E30A1F", IsUnique = true)]
public partial class Subject
{
    [Key]
    public int SubjectId { get; set; }

    [StringLength(150)]
    public string SubjectName { get; set; } = null!;

    public string? Description { get; set; }

    [InverseProperty("Subject")]
    public virtual ICollection<Course> Courses { get; set; } = new List<Course>();

    [InverseProperty("Subject")]
    public virtual ICollection<Document> Documents { get; set; } = new List<Document>();
}
