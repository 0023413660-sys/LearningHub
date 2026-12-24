using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace LearningHub.API.Models;

public partial class Course
{
    [Key]
    public int CourseId { get; set; }

    [StringLength(255)]
    public string CourseName { get; set; } = null!;

    public string? Description { get; set; }

    [StringLength(500)]
    public string? Thumbnail { get; set; }

    public int SubjectId { get; set; }

    public int InstructorId { get; set; }

    [StringLength(30)]
    public string? Status { get; set; }

    public DateTime? CreatedAt { get; set; }

    [InverseProperty("Course")]
    public virtual ICollection<Comment> Comments { get; set; } = new List<Comment>();

    [InverseProperty("Course")]
    public virtual ICollection<Enrollment> Enrollments { get; set; } = new List<Enrollment>();

    [InverseProperty("Course")]
    public virtual ICollection<Favorite> Favorites { get; set; } = new List<Favorite>();

    [ForeignKey("InstructorId")]
    [InverseProperty("Courses")]
    public virtual User Instructor { get; set; } = null!;

    [InverseProperty("Course")]
    public virtual ICollection<Lesson> Lessons { get; set; } = new List<Lesson>();

    [InverseProperty("Course")]
    public virtual ICollection<Rating> Ratings { get; set; } = new List<Rating>();

    [InverseProperty("Course")]
    public virtual ICollection<Report> Reports { get; set; } = new List<Report>();

    [ForeignKey("SubjectId")]
    [InverseProperty("Courses")]
    public virtual Subject Subject { get; set; } = null!;
}
