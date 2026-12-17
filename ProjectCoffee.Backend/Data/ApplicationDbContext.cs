using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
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
        public DbSet<OrderDetail> OrderDetails { get; set; }
        public DbSet<Topping> Toppings { get; set; }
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
                entity.Property(o => o.UserId).HasColumnName("UserId");
                entity.Property(o => o.Total).HasColumnName("TotalAmount").HasColumnType("decimal(18,2)");
                entity.Property(o => o.Subtotal).HasColumnType("decimal(18,2)");
                entity.Property(o => o.DiscountAmount).HasColumnType("decimal(18,2)");
                entity.Property(o => o.ShippingFee).HasColumnType("decimal(18,2)");
                entity.Property(o => o.TaxAmount).HasColumnType("decimal(18,2)");
                var utcDateTimeConverter = new ValueConverter<DateTime, DateTime>(
                    v => v.Kind == DateTimeKind.Utc ? v : v.ToUniversalTime(),
                    v => DateTime.SpecifyKind(v, DateTimeKind.Utc));

                entity.Property(o => o.CreatedAt)
                    .HasColumnName("OrderDate")
                    .HasConversion(utcDateTimeConverter);
            });

            modelBuilder.Entity<OrderDetail>(entity =>
            {
                entity.ToTable("OrderDetails");
                entity.HasKey(d => d.OrderDetailId);
                entity.Property(d => d.UnitPrice).HasColumnType("decimal(18,2)");
            });

            modelBuilder.Entity<Topping>(entity =>
            {
                entity.ToTable("Toppings");
                entity.HasKey(t => t.ToppingId);
                entity.Property(t => t.Price).HasColumnType("decimal(18,2)");
            });

            // User Mapping
            modelBuilder.Entity<User>(entity =>
            {
                entity.ToTable("Users");
                entity.HasKey(u => u.Id);
                entity.Property(u => u.Id).HasColumnName("UserId");
                entity.Property(u => u.Name).HasColumnName("FullName").HasMaxLength(150).IsRequired();
                entity.Property(u => u.Username).HasMaxLength(100).IsRequired();
                entity.Property(u => u.Email).HasMaxLength(255).IsRequired();
                entity.Property(u => u.PasswordHash).IsRequired();
                entity.Property(u => u.Role).HasMaxLength(20).HasDefaultValue("user").IsRequired();
                entity.Property(u => u.FailedLoginAttempts).HasDefaultValue(0);
                entity.Property(u => u.CreatedAt).HasDefaultValueSql("GETUTCDATE()");
                entity.HasIndex(u => u.Email).IsUnique();
                entity.HasIndex(u => u.Username).IsUnique();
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
