using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(
        AppDbContext db,
        IConfiguration config,
        bool isDevelopment,
        CancellationToken ct = default)
    {
        await SeedCategoriesAsync(db, ct);
        await SeedArticlesAsync(db, ct);

        var seedDemo = isDevelopment || config.GetValue<bool>("Seeding:EnableDemoData");
        if (!seedDemo) return;

        var defaultPassword = config["Seeding:DefaultPassword"];
        if (string.IsNullOrWhiteSpace(defaultPassword))
        {
            if (!isDevelopment) return;
            defaultPassword = "KindCloset123!";
        }

        var organizer = await SeedUsersAsync(db, defaultPassword, ct);
        await SeedExchangePointsAsync(db, organizer.Id, ct);

        if (!await db.ExchangePointCategories.AnyAsync(ct))
        {
            var points = await db.ExchangePoints.ToListAsync(ct);
            var validCategoryIds = (await db.Categories.Select(c => c.Id).ToListAsync(ct)).ToHashSet();
            foreach (var point in points)
            {
                foreach (var catId in point.AcceptedCategoryIds.Distinct().Where(validCategoryIds.Contains))
                {
                    db.ExchangePointCategories.Add(new ExchangePointCategory
                    {
                        ExchangePointId = point.Id,
                        CategoryId = catId
                    });
                }
            }
            await db.SaveChangesAsync(ct);
        }
    }

    private static async Task SeedCategoriesAsync(AppDbContext db, CancellationToken ct)
    {
        if (await db.Categories.AnyAsync(ct)) return;

        var outerwear = new Category { Name = "Верхняя одежда", Slug = "outerwear", DefaultWeightKg = 1.40m, Co2PerKgFactor = 15.0m };
        var casual = new Category { Name = "Повседневная одежда", Slug = "casual", DefaultWeightKg = 0.50m, Co2PerKgFactor = 14.5m };
        var shoes = new Category { Name = "Обувь", Slug = "shoes", DefaultWeightKg = 0.90m, Co2PerKgFactor = 13.0m };
        var kids = new Category { Name = "Детские вещи", Slug = "kids", DefaultWeightKg = 0.35m, Co2PerKgFactor = 14.0m };
        var homeTextile = new Category { Name = "Домашний текстиль", Slug = "home-textile", DefaultWeightKg = 1.10m, Co2PerKgFactor = 12.5m };
        var accessories = new Category { Name = "Аксессуары и сумки", Slug = "accessories", DefaultWeightKg = 0.40m, Co2PerKgFactor = 11.0m };

        db.Categories.AddRange(outerwear, casual, shoes, kids, homeTextile, accessories);
        await db.SaveChangesAsync(ct);

        var subCategories = new List<Category>
        {
            new() { ParentId = outerwear.Id, Name = "Куртки и пуховики", Slug = "jackets", DefaultWeightKg = 1.20m, Co2PerKgFactor = 15.5m },
            new() { ParentId = outerwear.Id, Name = "Пальто и плащи", Slug = "coats", DefaultWeightKg = 1.60m, Co2PerKgFactor = 16.0m },
            new() { ParentId = casual.Id, Name = "Джинсы и брюки", Slug = "jeans-pants", DefaultWeightKg = 0.70m, Co2PerKgFactor = 16.5m },
            new() { ParentId = casual.Id, Name = "Свитеры и худи", Slug = "sweaters", DefaultWeightKg = 0.60m, Co2PerKgFactor = 15.0m },
            new() { ParentId = casual.Id, Name = "Футболки и рубашки", Slug = "tshirts-shirts", DefaultWeightKg = 0.25m, Co2PerKgFactor = 14.0m },
            new() { ParentId = casual.Id, Name = "Платья и юбки", Slug = "dresses-skirts", DefaultWeightKg = 0.45m, Co2PerKgFactor = 14.5m },
            new() { ParentId = shoes.Id, Name = "Кроссовки и кеды", Slug = "sneakers", DefaultWeightKg = 0.85m, Co2PerKgFactor = 13.5m },
            new() { ParentId = shoes.Id, Name = "Зимняя и демисезонная обувь", Slug = "boots", DefaultWeightKg = 1.25m, Co2PerKgFactor = 14.0m },
            new() { ParentId = kids.Id, Name = "Одежда для малышей (0–3 года)", Slug = "baby-clothes", DefaultWeightKg = 0.20m, Co2PerKgFactor = 13.5m },
            new() { ParentId = kids.Id, Name = "Школьная и подростковая одежда", Slug = "school-clothes", DefaultWeightKg = 0.45m, Co2PerKgFactor = 14.0m }
        };

        db.Categories.AddRange(subCategories);
        await db.SaveChangesAsync(ct);
    }

    private static async Task<User> SeedUsersAsync(AppDbContext db, string defaultPassword, CancellationToken ct)
    {
        var existingOrganizer = await db.Users.FirstOrDefaultAsync(u => u.Email == "organizer@kindcloset.ru", ct);
        if (existingOrganizer is not null) return existingOrganizer;

        var passwordHash = BCrypt.Net.BCrypt.EnhancedHashPassword(defaultPassword);

        var organizer = new User
        {
            Email = "organizer@kindcloset.ru",
            IsEmailConfirmed = true,
            PasswordHash = passwordHash,
            Name = "Анна Организатор",
            City = "Москва",
            Role = UserRole.Organizer,
            PointsBalance = 100
        };

        var users = new List<User>
        {
            new() { Email = "admin@kindcloset.ru", IsEmailConfirmed = true, PasswordHash = passwordHash, Name = "Администратор KindCloset", City = "Москва", Role = UserRole.Admin, PointsBalance = 500 },
            new() { Email = "moderator@kindcloset.ru", IsEmailConfirmed = true, PasswordHash = passwordHash, Name = "Мария Модератор", City = "Москва", Role = UserRole.Moderator, PointsBalance = 100 },
            organizer,
            new() { Email = "volunteer@kindcloset.ru", IsEmailConfirmed = true, PasswordHash = passwordHash, Name = "Дмитрий Волонтёр", City = "Москва", Role = UserRole.Volunteer, PointsBalance = 150 },
            new() { Email = "partner@kindcloset.ru", IsEmailConfirmed = true, PasswordHash = passwordHash, Name = "ЭкоПартнёр Сеть", City = "Санкт-Петербург", Role = UserRole.Partner, PointsBalance = 0 },
            new() { Email = "user@kindcloset.ru", IsEmailConfirmed = true, PasswordHash = passwordHash, Name = "Алексей Участник", City = "Москва", Role = UserRole.User, PointsBalance = 50 }
        };

        db.Users.AddRange(users);
        await db.SaveChangesAsync(ct);

        return organizer;
    }

    private static async Task SeedExchangePointsAsync(AppDbContext db, Guid organizerId, CancellationToken ct)
    {
        if (await db.ExchangePoints.AnyAsync(ct)) return;

        var categoryIds = await db.Categories.Select(c => c.Id).ToArrayAsync(ct);
        var firstHalf = categoryIds.Take(Math.Max(1, categoryIds.Length / 2)).ToArray();

        var points = new List<ExchangePoint>
        {
            new() { OrganizerId = organizerId, Title = "Добрый Шкаф — Центр (Тверская)", City = "Москва", Address = "ул. Тверская, д. 12, стр. 2", Latitude = 55.7641, Longitude = 37.6054, WorkingHoursJson = "{\"mon-fri\":\"10:00-20:00\",\"sat-sun\":\"11:00-18:00\"}", ContactsJson = "{\"phone\":\"+74951000001\",\"telegram\":\"@kc_tverskaya\"}", SupportedFormats = [ExchangeFormat.Free, ExchangeFormat.Points, ExchangeFormat.Charity], AcceptedCategoryIds = categoryIds, Status = PointStatus.Active, IsPartner = false },
            new() { OrganizerId = organizerId, Title = "ЭкоПункт Сокольники", City = "Москва", Address = "ул. Русаковская, д. 24", Latitude = 55.7893, Longitude = 37.6798, WorkingHoursJson = "{\"mon-sat\":\"09:00-19:00\",\"sun\":\"выходной\"}", ContactsJson = "{\"phone\":\"+74951000002\"}", SupportedFormats = [ExchangeFormat.Free, ExchangeFormat.Charity], AcceptedCategoryIds = categoryIds, Status = PointStatus.Active, IsPartner = false },
            new() { OrganizerId = organizerId, Title = "Своп-пространство Хлебозавод", City = "Москва", Address = "ул. Новодмитровская, д. 1, стр. 17", Latitude = 55.8065, Longitude = 37.5844, WorkingHoursJson = "{\"tue-sun\":\"12:00-21:00\"}", ContactsJson = "{\"phone\":\"+74951000003\",\"telegram\":\"@kc_hlebozavod\"}", SupportedFormats = [ExchangeFormat.Free, ExchangeFormat.Points], AcceptedCategoryIds = firstHalf, Status = PointStatus.Active, IsPartner = true },
            new() { OrganizerId = organizerId, Title = "Благотворительный склад Юго-Запад", City = "Москва", Address = "Ленинский проспект, д. 101", Latitude = 55.6675, Longitude = 37.5152, WorkingHoursJson = "{\"mon-fri\":\"10:00-19:00\"}", ContactsJson = "{\"phone\":\"+74951000004\"}", SupportedFormats = [ExchangeFormat.Charity, ExchangeFormat.Free], AcceptedCategoryIds = categoryIds, Status = PointStatus.Active, IsPartner = false },
            new() { OrganizerId = organizerId, Title = "Пункт приёма ВДНХ", City = "Москва", Address = "проспект Мира, д. 119, пав. 28", Latitude = 55.8298, Longitude = 37.6331, WorkingHoursJson = "{\"daily\":\"10:00-20:00\"}", ContactsJson = "{\"phone\":\"+74951000005\"}", SupportedFormats = [ExchangeFormat.Free, ExchangeFormat.Points, ExchangeFormat.Charity], AcceptedCategoryIds = categoryIds, Status = PointStatus.Active, IsPartner = true },
            new() { OrganizerId = organizerId, Title = "Добрый Шкаф — Невский", City = "Санкт-Петербург", Address = "Невский проспект, д. 88", Latitude = 59.9325, Longitude = 30.3522, WorkingHoursJson = "{\"mon-sun\":\"11:00-20:00\"}", ContactsJson = "{\"phone\":\"+78121000006\",\"telegram\":\"@kc_spb_nevsky\"}", SupportedFormats = [ExchangeFormat.Free, ExchangeFormat.Points], AcceptedCategoryIds = categoryIds, Status = PointStatus.Active, IsPartner = false },
            new() { OrganizerId = organizerId, Title = "Эко-точка Петроградка", City = "Санкт-Петербург", Address = "Большой проспект П.С., д. 54", Latitude = 59.9612, Longitude = 30.3069, WorkingHoursJson = "{\"tue-sat\":\"11:00-19:00\"}", ContactsJson = "{\"phone\":\"+78121000007\"}", SupportedFormats = [ExchangeFormat.Charity, ExchangeFormat.Free], AcceptedCategoryIds = firstHalf, Status = PointStatus.Active, IsPartner = true },
            new() { OrganizerId = organizerId, Title = "Севкабель ЭкоОбмен", City = "Санкт-Петербург", Address = "Кожевенная линия, д. 40", Latitude = 59.9242, Longitude = 30.2414, WorkingHoursJson = "{\"wed-sun\":\"12:00-21:00\"}", ContactsJson = "{\"phone\":\"+78121000008\"}", SupportedFormats = [ExchangeFormat.Free, ExchangeFormat.Points, ExchangeFormat.Charity], AcceptedCategoryIds = categoryIds, Status = PointStatus.Active, IsPartner = true },
            new() { OrganizerId = organizerId, Title = "Центр помощи семьям — Казань", City = "Казань", Address = "ул. Баумана, д. 44", Latitude = 55.7903, Longitude = 49.1144, WorkingHoursJson = "{\"mon-fri\":\"09:00-18:00\",\"sat\":\"10:00-16:00\"}", ContactsJson = "{\"phone\":\"+78431000009\"}", SupportedFormats = [ExchangeFormat.Charity, ExchangeFormat.Free], AcceptedCategoryIds = categoryIds, Status = PointStatus.Active, IsPartner = false },
            new() { OrganizerId = organizerId, Title = "Добрый Шкаф — Екатеринбург", City = "Екатеринбург", Address = "проспект Ленина, д. 50", Latitude = 56.8389, Longitude = 60.6057, WorkingHoursJson = "{\"mon-sat\":\"10:00-19:00\"}", ContactsJson = "{\"phone\":\"+73431000010\"}", SupportedFormats = [ExchangeFormat.Free, ExchangeFormat.Points, ExchangeFormat.Charity], AcceptedCategoryIds = categoryIds, Status = PointStatus.Active, IsPartner = true }
        };

        db.ExchangePoints.AddRange(points);
        await db.SaveChangesAsync(ct);
    }

    private static async Task SeedArticlesAsync(AppDbContext db, CancellationToken ct)
    {
        if (await db.Set<Article>().AnyAsync(ct)) return;

        var now = DateTime.UtcNow;
        var articles = new List<Article>
        {
            new() { Title = "Как подготовить одежду к передаче или обмену", Slug = "how-to-prepare-clothes", CategoryTag = "Гид", IsPublished = true, PublishedAt = now.AddDays(-10), ContentMarkdown = "# Подготовка вещей\n\nПеред передачей постирайте вещи, проверьте молнии и пуговицы и сложите в чистый пакет." },
            new() { Title = "Сколько CO2 экономит одна переданная куртка", Slug = "co2-saved-by-jacket", CategoryTag = "Экология", IsPublished = true, PublishedAt = now.AddDays(-9), ContentMarkdown = "# Углеродный след текстиля\n\nПроизводство новой одежды требует тысячи литров воды и до 15–20 кг CO2 на килограмм ткани." },
            new() { Title = "Как работает система баллов в KindCloset", Slug = "points-system-guide", CategoryTag = "Платформа", IsPublished = true, PublishedAt = now.AddDays(-8), ContentMarkdown = "# Внутренние баллы\n\nЗа каждую подтверждённую передачу отдающий получает баллы, которые можно обменять на другие вещи." },
            new() { Title = "Что принимают на переработку, а что — на благотворительность", Slug = "recycling-vs-charity", CategoryTag = "Сортировка", IsPublished = true, PublishedAt = now.AddDays(-7), ContentMarkdown = "# Разделение потоков\n\nВещи в хорошем состоянии передаются людям напрямую, а изношенный натуральный текстиль идёт в переработку." },
            new() { Title = "Капсульный гардероб без лишних покупок", Slug = "capsule-wardrobe-basics", CategoryTag = "Осознанность", IsPublished = true, PublishedAt = now.AddDays(-6), ContentMarkdown = "# Основы капсулы\n\n15–20 сочетаемых вещей закрывают 90% повседневных образов и сокращают импульсивные покупки." },
            new() { Title = "Правила безопасных встреч при обмене вещами", Slug = "safe-exchange-rules", CategoryTag = "Безопасность", IsPublished = true, PublishedAt = now.AddDays(-5), ContentMarkdown = "# Безопасность сделок\n\nВыбирайте людные места или официальные пункты обмена на карте и подтверждайте передачу в приложении." },
            new() { Title = "Как продлить жизнь шерстяным и трикотажным вещам", Slug = "wool-and-knitwear-care", CategoryTag = "Уход", IsPublished = true, PublishedAt = now.AddDays(-4), ContentMarkdown = "# Уход за трикотажем\n\nСтирайте шерсть при 30°C, сушите горизонтально и храните в сложенном виде, чтобы избежать растяжения." },
            new() { Title = "Как стать волонтёром пункта обмена", Slug = "become-a-volunteer", CategoryTag = "Сообщество", IsPublished = true, PublishedAt = now.AddDays(-3), ContentMarkdown = "# Волонтёрство\n\nВолонтёры помогают принимать и сортировать вещи на пунктах обмена и получать бонусные баллы." },
            new() { Title = "Детская одежда: почему шеринг — лучший выбор", Slug = "kids-clothes-sharing", CategoryTag = "Семья", IsPublished = true, PublishedAt = now.AddDays(-2), ContentMarkdown = "# Детский гардероб\n\nДети вырастают из вещей за 3–6 месяцев — передача вещей по кругу экономит бюджет и ресурсы планеты." },
            new() { Title = "Как сделать удачные фото для объявления", Slug = "great-listing-photos", CategoryTag = "Гид", IsPublished = true, PublishedAt = now.AddDays(-1), ContentMarkdown = "# Фотографируем вещи\n\nСнимайте при дневном свете на однотонном фоне и показывайте крупным планом бирку и возможные нюансы." }
        };

        db.Set<Article>().AddRange(articles);
        await db.SaveChangesAsync(ct);
    }
}