using Microsoft.EntityFrameworkCore;
using ProjectCoffee.Backend.Models;

namespace ProjectCoffee.Backend.Data
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }

        public DbSet<Product> Products { get; set; }
        public DbSet<Category> Categories { get; set; }
        public DbSet<Order> Orders { get; set; }
        public DbSet<FlavorJournal> FlavorJournal { get; set; }
        public DbSet<User> Users { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);
            
            // Product Mapping
            modelBuilder.Entity<Product>(entity =>
            {
                entity.ToTable("Products");
                entity.HasKey(p => p.ProductId);
                entity.Property(p => p.Price).HasColumnType("decimal(18,2)");
            });

            // Order Mapping
            modelBuilder.Entity<Order>(entity =>
            {
                entity.ToTable("Orders");
                entity.HasKey(o => o.Id);
                entity.Property(o => o.Id).HasColumnName("OrderId");
                entity.Property(o => o.Total).HasColumnName("TotalAmount").HasColumnType("decimal(18,2)");
                entity.Property(o => o.CreatedAt).HasColumnName("OrderDate");
            });

            // User Mapping
            modelBuilder.Entity<User>(entity =>
            {
                entity.ToTable("Users");
                entity.HasKey(u => u.Id);
                entity.Property(u => u.Id).HasColumnName("UserId");
                entity.Property(u => u.Name).HasColumnName("FullName");
            });

            // FlavorJournal Mapping
            modelBuilder.Entity<FlavorJournal>(entity =>
            {
                entity.ToTable("FlavorJournal");
                entity.HasKey(j => j.Id);
                entity.Property(j => j.Id).HasColumnName("JournalId");
            });
        }
    }
}
