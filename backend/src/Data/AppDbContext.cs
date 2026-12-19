using kind_closet.Models.Entities;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<ExchangePoint> ExchangePoints => Set<ExchangePoint>();
    public DbSet<Listing> Listings => Set<Listing>();
    public DbSet<ListingImage> ListingImages => Set<ListingImage>();
    public DbSet<Transfer> Transfers => Set<Transfer>();
    public DbSet<ChatThread> ChatThreads => Set<ChatThread>();
    public DbSet<ChatMessage> ChatMessages => Set<ChatMessage>();
    public DbSet<Favorite> Favorites => Set<Favorite>();
    public DbSet<Review> Reviews => Set<Review>();
    public DbSet<Complaint> Complaints => Set<Complaint>();
    public DbSet<Article> Articles => Set<Article>();
    public DbSet<PointTransaction> PointTransactions => Set<PointTransaction>();
    public DbSet<ExchangePointCategory> ExchangePointCategories => Set<ExchangePointCategory>();
    public DbSet<PointStaff> PointStaff => Set<PointStaff>();
    public DbSet<VolunteerShift> VolunteerShifts => Set<VolunteerShift>();
    public DbSet<PointInventoryOperation> PointInventoryOperations => Set<PointInventoryOperation>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<PartnerClient> PartnerClients => Set<PartnerClient>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Включение расширения pg_trgm для полнотекстового поиска в PostgreSQL
        modelBuilder.HasPostgresExtension("pg_trgm");

        // User
        modelBuilder.Entity<User>(e =>
        {
            e.HasKey(u => u.Id);
            e.HasIndex(u => u.Email).IsUnique();
            e.HasIndex(u => u.Phone).IsUnique();
            e.HasIndex(u => new { u.OAuthProvider, u.OAuthId });
            e.Property(u => u.Rating).HasPrecision(3, 2);
            e.Property(u => u.SavedKgTotal).HasPrecision(10, 2);
            e.Property(u => u.SavedCo2Total).HasPrecision(10, 2);
            e.HasQueryFilter(u => !u.IsDeleted);
            e.Property<uint>("RowVersion").IsRowVersion();
        });

        // Category (самоссылающаяся иерархия)
        modelBuilder.Entity<Category>(e =>
        {
            e.HasKey(c => c.Id);
            e.HasIndex(c => c.Slug).IsUnique();
            e.Property(c => c.DefaultWeightKg).HasPrecision(8, 3);
            e.Property(c => c.Co2PerKgFactor).HasPrecision(8, 3);

            e.HasOne(c => c.Parent)
                .WithMany(c => c.SubCategories)
                .HasForeignKey(c => c.ParentId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // ExchangePoint
        modelBuilder.Entity<ExchangePoint>(e =>
        {
            e.HasKey(p => p.Id);
            e.HasIndex(p => new { p.City, p.Status });
            e.Property(p => p.WorkingHoursJson).HasColumnType("jsonb");
            e.Property(p => p.ContactsJson).HasColumnType("jsonb");

            e.HasOne(p => p.Organizer)
                .WithMany(u => u.ManagedPoints)
                .HasForeignKey(p => p.OrganizerId)
                .OnDelete(DeleteBehavior.Restrict);
            
            e.HasIndex(p => new { p.PartnerClientId, p.ExternalId })
                .IsUnique()
                .HasFilter("\"PartnerClientId\" IS NOT NULL AND \"ExternalId\" IS NOT NULL");

            e.HasOne(p => p.PartnerClient)
                .WithMany(pc => pc.ExchangePoints)
                .HasForeignKey(p => p.PartnerClientId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // Listing
        modelBuilder.Entity<Listing>(e =>
        {
            e.HasKey(l => l.Id);
            e.HasIndex(l => new { l.Status, l.City, l.CategoryId, l.ExchangeFormat });
            e.HasIndex(l => l.CreatedAt);
            e.Property<uint>("RowVersion").IsRowVersion();

            e.HasOne(l => l.Author)
                .WithMany(u => u.Listings)
                .HasForeignKey(l => l.AuthorId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(l => l.Category)
                .WithMany(c => c.Listings)
                .HasForeignKey(l => l.CategoryId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(l => l.ExchangePoint)
                .WithMany(p => p.Listings)
                .HasForeignKey(l => l.ExchangePointId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // ListingImage
        modelBuilder.Entity<ListingImage>(e =>
        {
            e.HasKey(img => img.Id);
            e.HasOne(img => img.Listing)
                .WithMany(l => l.Images)
                .HasForeignKey(img => img.ListingId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // Transfer
        modelBuilder.Entity<Transfer>(e =>
        {
            e.HasKey(t => t.Id);
            e.HasIndex(t => new { t.ListingId, t.Status });
            e.Property(t => t.CalculatedWeightKg).HasPrecision(8, 3);
            e.Property(t => t.CalculatedCo2Kg).HasPrecision(8, 3);
            e.Property<uint>("RowVersion").IsRowVersion();

            e.HasOne(t => t.Listing)
                .WithMany(l => l.Transfers)
                .HasForeignKey(t => t.ListingId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(t => t.Giver)
                .WithMany(u => u.GivenTransfers)
                .HasForeignKey(t => t.GiverId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(t => t.Receiver)
                .WithMany(u => u.ReceivedTransfers)
                .HasForeignKey(t => t.ReceiverId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(t => t.ExchangePoint)
                .WithMany()
                .HasForeignKey(t => t.ExchangePointId)
                .OnDelete(DeleteBehavior.SetNull);
        });
        
        // ChatThread
        modelBuilder.Entity<ChatThread>(e =>
        {
            e.HasKey(t => t.Id);
            e.HasOne(t => t.Buyer).WithMany().HasForeignKey(t => t.BuyerId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(t => t.Seller).WithMany().HasForeignKey(t => t.SellerId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(t => t.Listing).WithMany().HasForeignKey(t => t.ListingId).OnDelete(DeleteBehavior.Cascade);
        });

        // ChatMessage
        modelBuilder.Entity<ChatMessage>(e =>
        {
            e.HasKey(m => m.Id);
            e.HasOne(m => m.Thread).WithMany(t => t.Messages).HasForeignKey(m => m.ThreadId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(m => m.Sender).WithMany().HasForeignKey(m => m.SenderId).OnDelete(DeleteBehavior.Restrict);
        });

        // Favorite (составной первичный ключ)
        modelBuilder.Entity<Favorite>(e =>
        {
            e.HasKey(f => new { f.UserId, f.EntityType, f.EntityId });
            e.HasOne(f => f.User).WithMany().HasForeignKey(f => f.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        // Review
        modelBuilder.Entity<Review>(e =>
        {
            e.HasKey(r => r.Id);
            e.HasIndex(r => r.TransferId).IsUnique(); // Один отзыв на одну сделку
            e.HasOne(r => r.Author).WithMany().HasForeignKey(r => r.AuthorId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(r => r.TargetUser).WithMany().HasForeignKey(r => r.TargetUserId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(r => r.Transfer).WithMany().HasForeignKey(r => r.TransferId).OnDelete(DeleteBehavior.Cascade);
        });

        // Complaint
        modelBuilder.Entity<Complaint>(entity =>
        {
            entity.HasKey(c => c.Id);
            entity.HasOne(c => c.Reporter).WithMany().HasForeignKey(c => c.ReporterId).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(c => c.Listing).WithMany().HasForeignKey(c => c.ListingId).OnDelete(DeleteBehavior.SetNull);
            
            entity.HasOne(c => c.Moderator)
                .WithMany()
                .HasForeignKey(c => c.ModeratorId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // Article
        modelBuilder.Entity<Article>(e =>
        {
            e.HasKey(a => a.Id);
            e.HasIndex(a => a.Slug).IsUnique();
        });
        
        // PointTransaction
        modelBuilder.Entity<PointTransaction>(entity =>
        {
            entity.HasKey(pt => pt.Id);

            entity.HasIndex(pt => new { pt.UserId, pt.CreatedAt });

            entity.HasOne(pt => pt.User)
                .WithMany(u => u.PointTransactions)
                .HasForeignKey(pt => pt.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(pt => pt.Transfer)
                .WithMany()
                .HasForeignKey(pt => pt.TransferId)
                .OnDelete(DeleteBehavior.SetNull);
            entity.HasOne(pt => pt.PointOperation)
                .WithMany()
                .HasForeignKey(pt => pt.PointOperationId)
                .OnDelete(DeleteBehavior.SetNull);
        });
        
        // ExchangePointCategory
        modelBuilder.Entity<ExchangePointCategory>(entity =>
        {
            entity.HasKey(epc => new { epc.ExchangePointId, epc.CategoryId });

            entity.HasOne(epc => epc.ExchangePoint)
                .WithMany(ep => ep.PointCategories)
                .HasForeignKey(epc => epc.ExchangePointId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(epc => epc.Category)
                .WithMany()
                .HasForeignKey(epc => epc.CategoryId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // PointStaff
        modelBuilder.Entity<PointStaff>(entity =>
        {
            entity.HasKey(ps => new { ps.ExchangePointId, ps.UserId });

            entity.HasIndex(ps => ps.UserId);

            entity.HasOne(ps => ps.ExchangePoint)
                .WithMany(ep => ep.Staff)
                .HasForeignKey(ps => ps.ExchangePointId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(ps => ps.User)
                .WithMany()
                .HasForeignKey(ps => ps.UserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // VolunteerShift
        modelBuilder.Entity<VolunteerShift>(entity =>
        {
            entity.HasKey(vs => vs.Id);

            entity.HasIndex(vs => new { vs.ExchangePointId, vs.StartsAt });

            entity.HasOne(vs => vs.ExchangePoint)
                .WithMany(ep => ep.Shifts)
                .HasForeignKey(vs => vs.ExchangePointId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(vs => vs.Volunteer)
                .WithMany()
                .HasForeignKey(vs => vs.VolunteerId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // PointInventoryOperation
        modelBuilder.Entity<PointInventoryOperation>(entity =>
        {
            entity.HasKey(op => op.Id);

            entity.HasIndex(op => new { op.ExchangePointId, op.CreatedAt });

            entity.Property(op => op.WeightKg).HasPrecision(10, 3);

            entity.HasOne(op => op.ExchangePoint)
                .WithMany(ep => ep.InventoryOperations)
                .HasForeignKey(op => op.ExchangePointId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(op => op.Operator)
                .WithMany()
                .HasForeignKey(op => op.OperatorId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(op => op.ClientUser)
                .WithMany()
                .HasForeignKey(op => op.ClientUserId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(op => op.Category)
                .WithMany()
                .HasForeignKey(op => op.CategoryId)
                .OnDelete(DeleteBehavior.Restrict);
        });
        
        modelBuilder.Entity<AuditLog>(entity =>
        {
            entity.HasKey(a => a.Id);
            entity.HasIndex(a => a.CreatedAt);
            entity.HasIndex(a => new { a.EntityName, a.EntityId });
            entity.HasIndex(a => a.UserId);
        });
        
        // PartnerClient
        modelBuilder.Entity<PartnerClient>(entity =>
        {
            entity.HasKey(pc => pc.Id);
            entity.HasIndex(pc => pc.ApiKeyHash).IsUnique();
            entity.HasIndex(pc => pc.OwnerUserId);

            entity.HasOne(pc => pc.OwnerUser)
                .WithMany()
                .HasForeignKey(pc => pc.OwnerUserId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}