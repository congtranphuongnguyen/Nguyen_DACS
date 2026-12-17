-- Idempotent Docker initialization script for ProjectCoffeeDB
IF DB_ID(N'ProjectCoffeeDB') IS NULL
BEGIN
    CREATE DATABASE [ProjectCoffeeDB];
END;
GO

USE [ProjectCoffeeDB];
GO

IF OBJECT_ID(N'[__EFMigrationsHistory]', N'U') IS NULL
BEGIN
    CREATE TABLE [__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;
GO

IF OBJECT_ID(N'[dbo].[Categories]', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[Categories] (
        [CategoryId] int NOT NULL IDENTITY,
        [CategoryName] nvarchar(max) NOT NULL,
        [Description] nvarchar(max) NULL,
        CONSTRAINT [PK_Categories] PRIMARY KEY ([CategoryId])
    );
END;
GO

IF OBJECT_ID(N'[dbo].[Users]', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[Users] (
        [UserId] int NOT NULL IDENTITY,
        [Username] nvarchar(100) NOT NULL,
        [PasswordHash] nvarchar(max) NOT NULL,
        [Email] nvarchar(255) NOT NULL,
        [FullName] nvarchar(150) NOT NULL,
        [Phone] nvarchar(30) NULL,
        [Address] nvarchar(500) NULL,
        [Role] nvarchar(20) NOT NULL DEFAULT N'user',
        [Points] int NOT NULL DEFAULT 0,
        [TotalOrders] int NOT NULL DEFAULT 0,
        [IsCoffeeLover] bit NOT NULL DEFAULT 0,
        [FailedLoginAttempts] int NOT NULL DEFAULT 0,
        [LockoutEnd] datetime2 NULL,
        [CreatedAt] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
        CONSTRAINT [PK_Users] PRIMARY KEY ([UserId])
    );
    CREATE UNIQUE INDEX [IX_Users_Email] ON [dbo].[Users] ([Email]);
    CREATE UNIQUE INDEX [IX_Users_Username] ON [dbo].[Users] ([Username]);
END;
GO

IF OBJECT_ID(N'[dbo].[Products]', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[Products] (
        [ProductId] int NOT NULL IDENTITY,
        [ProductName] nvarchar(max) NOT NULL,
        [CategoryId] int NULL,
        [Price] decimal(18,2) NOT NULL,
        [Description] nvarchar(max) NULL,
        [ImageURL] nvarchar(max) NULL,
        [RoastDate] datetime2 NULL,
        [StockQuantity] int NULL,
        [IsSingleOrigin] bit NULL,
        [IsHidden] bit NULL,
        [IsSecret] bit NULL,
        [IsSoldOut] bit NULL,
        [RoastLevel] nvarchar(60) NULL,
        [Region] nvarchar(100) NULL,
        [Label] nvarchar(100) NULL,
        CONSTRAINT [PK_Products] PRIMARY KEY ([ProductId]),
        CONSTRAINT [FK_Products_Categories_CategoryId] FOREIGN KEY ([CategoryId]) REFERENCES [dbo].[Categories] ([CategoryId])
    );
    CREATE INDEX [IX_Products_CategoryId] ON [dbo].[Products] ([CategoryId]);
END;
GO

IF OBJECT_ID(N'[dbo].[Orders]', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[Orders] (
        [OrderId] int NOT NULL IDENTITY,
        [UserId] int NULL,
        [OrderNumber] nvarchar(max) NOT NULL,
        [UserEmail] nvarchar(max) NOT NULL,
        [Items] nvarchar(max) NOT NULL,
        [TotalAmount] decimal(18,2) NOT NULL,
        [Subtotal] decimal(18,2) NOT NULL DEFAULT 0.0,
        [DiscountAmount] decimal(18,2) NOT NULL DEFAULT 0.0,
        [ShippingFee] decimal(18,2) NOT NULL DEFAULT 0.0,
        [TaxAmount] decimal(18,2) NOT NULL DEFAULT 0.0,
        [ShippingAddress] nvarchar(500) NULL,
        [PaymentMethod] nvarchar(30) NULL,
        [Topping] nvarchar(max) NULL,
        [Sugar] nvarchar(max) NULL,
        [Ice] nvarchar(max) NULL,
        [OrderDate] datetime2 NOT NULL,
        [Status] nvarchar(max) NOT NULL,
        CONSTRAINT [PK_Orders] PRIMARY KEY ([OrderId])
    );
END;
GO

IF OBJECT_ID(N'[dbo].[OrderDetails]', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[OrderDetails] (
        [OrderDetailId] int NOT NULL IDENTITY,
        [OrderId] int NOT NULL,
        [ProductId] int NOT NULL,
        [Quantity] int NOT NULL,
        [UnitPrice] decimal(18,2) NOT NULL,
        CONSTRAINT [PK_OrderDetails] PRIMARY KEY ([OrderDetailId])
    );
END;
GO

IF OBJECT_ID(N'[dbo].[Toppings]', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[Toppings] (
        [ToppingId] int NOT NULL IDENTITY,
        [ToppingName] nvarchar(100) NOT NULL,
        [Price] decimal(18,2) NOT NULL,
        CONSTRAINT [PK_Toppings] PRIMARY KEY ([ToppingId])
    );
END;
GO

IF OBJECT_ID(N'[dbo].[FlavorJournal]', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[FlavorJournal] (
        [JournalId] int NOT NULL IDENTITY,
        [UserEmail] nvarchar(max) NOT NULL,
        [ProductId] int NOT NULL,
        [OrderId] int NULL,
        [Rating] int NOT NULL,
        [Note] nvarchar(max) NULL,
        [CreatedAt] datetime2 NOT NULL,
        CONSTRAINT [PK_FlavorJournal] PRIMARY KEY ([JournalId])
    );
END;
GO

-- Record EF Core migrations
IF NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'20261127012924_InitialSecuritySchema')
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion]) VALUES (N'20261127012924_InitialSecuritySchema', N'8.0.0');
IF NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'20261127013441_AddOrderUserId')
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion]) VALUES (N'20261127013441_AddOrderUserId', N'8.0.0');
IF NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'20261127014649_AddOrderIntegrityAndProductMetadata')
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion]) VALUES (N'20261127014649_AddOrderIntegrityAndProductMetadata', N'8.0.0');
GO

-- Seed Toppings
IF NOT EXISTS (SELECT 1 FROM [dbo].[Toppings] WHERE [ToppingName] = N'Trân châu trắng')
    INSERT INTO [dbo].[Toppings] ([ToppingName], [Price]) VALUES (N'Trân châu trắng', 10000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Toppings] WHERE [ToppingName] = N'Trân châu đen')
    INSERT INTO [dbo].[Toppings] ([ToppingName], [Price]) VALUES (N'Trân châu đen', 10000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Toppings] WHERE [ToppingName] = N'Thạch phô mai')
    INSERT INTO [dbo].[Toppings] ([ToppingName], [Price]) VALUES (N'Thạch phô mai', 15000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Toppings] WHERE [ToppingName] = N'Kem Macchiato')
    INSERT INTO [dbo].[Toppings] ([ToppingName], [Price]) VALUES (N'Kem Macchiato', 15000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Toppings] WHERE [ToppingName] = N'Đào miếng')
    INSERT INTO [dbo].[Toppings] ([ToppingName], [Price]) VALUES (N'Đào miếng', 15000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Toppings] WHERE [ToppingName] = N'Kem muối')
    INSERT INTO [dbo].[Toppings] ([ToppingName], [Price]) VALUES (N'Kem muối', 15000.00);
IF NOT EXISTS (SELECT 1 FROM [dbo].[Toppings] WHERE [ToppingName] = N'Trân châu')
    INSERT INTO [dbo].[Toppings] ([ToppingName], [Price]) VALUES (N'Trân châu', 10000.00);
GO

-- Seed Categories
IF NOT EXISTS (SELECT 1 FROM [dbo].[Categories] WHERE [CategoryName] = N'Hot Classics')
    INSERT INTO [dbo].[Categories] ([CategoryName], [Description]) VALUES (N'Hot Classics', N'Cà phê pha máy và nguyên bản');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Categories] WHERE [CategoryName] = N'Cold Alchemy')
    INSERT INTO [dbo].[Categories] ([CategoryName], [Description]) VALUES (N'Cold Alchemy', N'Cà phê ủ lạnh và các công thức biến tấu');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Categories] WHERE [CategoryName] = N'Bakery & Pastries')
    INSERT INTO [dbo].[Categories] ([CategoryName], [Description]) VALUES (N'Bakery & Pastries', N'Bánh ngọt và món ăn nhẹ');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Categories] WHERE [CategoryName] = N'Trà & Trà Sữa')
    INSERT INTO [dbo].[Categories] ([CategoryName], [Description]) VALUES (N'Trà & Trà Sữa', N'Các loại trà, trà sữa và matcha thơm ngon');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Categories] WHERE [CategoryName] = N'Coffee Beans')
    INSERT INTO [dbo].[Categories] ([CategoryName], [Description]) VALUES (N'Coffee Beans', N'Cà phê hạt rang mộc nguyên bản và phối trộn');
IF NOT EXISTS (SELECT 1 FROM [dbo].[Categories] WHERE [CategoryName] = N'Brewing Gear')
    INSERT INTO [dbo].[Categories] ([CategoryName], [Description]) VALUES (N'Brewing Gear', N'Dụng cụ pha chế thủ công');
GO

DECLARE @HotCatId INT = (SELECT TOP 1 [CategoryId] FROM [dbo].[Categories] WHERE [CategoryName] = N'Hot Classics');
DECLARE @ColdCatId INT = (SELECT TOP 1 [CategoryId] FROM [dbo].[Categories] WHERE [CategoryName] = N'Cold Alchemy');
DECLARE @BakeryCatId INT = (SELECT TOP 1 [CategoryId] FROM [dbo].[Categories] WHERE [CategoryName] = N'Bakery & Pastries');
DECLARE @TeaCatId INT = (SELECT TOP 1 [CategoryId] FROM [dbo].[Categories] WHERE [CategoryName] = N'Trà & Trà Sữa');
DECLARE @BeansCatId INT = (SELECT TOP 1 [CategoryId] FROM [dbo].[Categories] WHERE [CategoryName] = N'Coffee Beans');
DECLARE @GearCatId INT = (SELECT TOP 1 [CategoryId] FROM [dbo].[Categories] WHERE [CategoryName] = N'Brewing Gear');

-- Seed Drinks & Pastries
IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'Espresso Đen Đá')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut])
    VALUES (N'Espresso Đen Đá', @HotCatId, 32000.00, N'Chiết xuất espresso đậm đặc, nền tảng của mọi phép thuật.', N'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?q=80&w=600', 0, 0, 0, 0);

IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'Espresso Sữa Đá')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut])
    VALUES (N'Espresso Sữa Đá', @HotCatId, 45000.00, N'Hạt cà phê đặc sản với nốt hương cam chanh và hoa cỏ tươi sáng.', N'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=600', 1, 0, 0, 0);

IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'Bạc Xỉu')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut])
    VALUES (N'Bạc Xỉu', @HotCatId, 39000.00, N'Sự kết hợp hoàn hảo giữa sữa đặc và lớp espresso sánh mịn.', N'https://images.unsplash.com/photo-1534778101976-62847782c213?q=80&w=600', 0, 0, 0, 0);

IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'Cold Brew Cam Sả')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut])
    VALUES (N'Cold Brew Cam Sả', @ColdCatId, 55000.00, N'Cà phê ủ lạnh 24h kết hợp cùng cam tươi nguyên tép và sả.', N'https://images.unsplash.com/photo-1517701604599-bb29b565090c?q=80&w=600', 0, 0, 0, 0);

IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'Cold Brew')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut])
    VALUES (N'Cold Brew', @ColdCatId, 65000.00, N'Cold Brew sục khí Nitơ tạo lớp bọt mịn như bia đen.', N'https://images.unsplash.com/photo-1517701604599-bb29b565090c?q=80&w=600', 0, 0, 0, 0);

IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'The Philosopher''s Stone Latte')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut])
    VALUES (N'The Philosopher''s Stone Latte', @ColdCatId, 85000.00, N'Đặc quyền bí mật của Coffee Lover. Tinh hoa giả kim thuật hội tụ trong một ly Latte.', N'https://images.unsplash.com/photo-1534778101976-62847782c213?q=80&w=600', 0, 0, 1, 0);

IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'Cà phê sữa')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut])
    VALUES (N'Cà phê sữa', @HotCatId, 35000.00, N'Cà phê sữa đá truyền thống, đậm đà khó cưỡng.', N'https://images.unsplash.com/photo-1534778101976-62847782c213?q=80&w=600', 0, 0, 0, 0);

IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'Cà phê đen')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut])
    VALUES (N'Cà phê đen', @HotCatId, 20000.00, N'Cà phê đen hương đậm vị, đánh thức ngày mới.', N'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?q=80&w=600', 0, 0, 0, 0);

IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'Matcha Latte')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut])
    VALUES (N'Matcha Latte', @TeaCatId, 35000.00, N'Trà xanh matcha thanh mát kết hợp cùng sữa tươi.', N'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?q=80&w=600', 0, 0, 0, 0);

IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'Butter Croissant')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut], [Label])
    VALUES (N'Butter Croissant', @BakeryCatId, 30000.00, N'Bánh sừng bò nướng bơ thơm lừng, lớp vỏ giòn rụm ruột mềm.', N'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&q=80&w=600', 0, 0, 0, 0, N'House Special');

IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'Chocolate Muffin')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut], [Label])
    VALUES (N'Chocolate Muffin', @BakeryCatId, 35000.00, N'Bánh muffin socola đậm vị, xốp mềm với hạt choco chip tan chảy.', N'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&q=80&w=600', 0, 0, 0, 0, N'Best Seller');

-- Seed Coffee Beans & Brewing Gear
IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'Ethiopia Yirgacheffe')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [RoastDate], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut], [RoastLevel], [Region], [Label])
    VALUES (N'Ethiopia Yirgacheffe', @BeansCatId, 150000.00, N'Jasmine, Peach, Tea', N'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=600', '2026-05-03', 1, 0, 0, 0, N'Light Roast', N'Africa', N'Light Roast');

IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'Morning Mist')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [RoastDate], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut], [RoastLevel], [Region], [Label])
    VALUES (N'Morning Mist', @BeansCatId, 120000.00, N'Jasmine, Citrus Zest, Honey', N'https://images.unsplash.com/photo-1511920170033-f8396924c348?q=80&w=600', '2026-05-02', 0, 0, 0, 0, N'Medium Roast', N'Ethiopia & Colombia Blend', N'Balanced & Ethereal');

IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'Midnight Velvet')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [RoastDate], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut], [RoastLevel], [Region], [Label])
    VALUES (N'Midnight Velvet', @BeansCatId, 130000.00, N'Sumatran Mandheling & Brazilian Santos.', N'https://images.unsplash.com/photo-1497515114629-f71d768fd07c?q=80&w=600', '2026-04-30', 0, 0, 0, 0, N'Dark Roast', N'Sumatran & Brazilian Santos', N'Rich & Woody');

IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'Golden Hour')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [RoastDate], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut], [RoastLevel], [Region], [Label])
    VALUES (N'Golden Hour', @BeansCatId, 140000.00, N'Guatemalan Antigua & Kenya AA.', N'https://images.pexels.com/photos/1235688/pexels-photo-1235688.jpeg?auto=compress&cs=tinysrgb&w=600', '2026-05-01', 0, 0, 0, 0, N'Medium Roast', N'Guatemalan & Kenya', N'Bright & Vibrant');

IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'Wild Geisha')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [RoastDate], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut], [RoastLevel], [Region], [Label])
    VALUES (N'Wild Geisha', @BeansCatId, 250000.00, N'Bergamot, Dried Apricot', N'https://images.pexels.com/photos/1233528/pexels-photo-1233528.jpeg?auto=compress&cs=tinysrgb&w=600', '2026-05-04', 1, 0, 0, 0, N'Light Roast', N'Americas - Panama Chiriqui', N'Rare Find');

IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'The Obsidian')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [RoastDate], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut], [RoastLevel], [Region], [Label])
    VALUES (N'The Obsidian', @BeansCatId, 180000.00, N'Intense, Smoky, Bold', N'https://images.pexels.com/photos/2396220/pexels-photo-2396220.jpeg?auto=compress&cs=tinysrgb&w=600', '2026-04-28', 0, 0, 0, 0, N'Very Dark Roast', N'Americas & Malabar', N'Darkest Roast');

IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'Sumatra Mandheling')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [RoastDate], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut], [RoastLevel], [Region], [Label])
    VALUES (N'Sumatra Mandheling', @BeansCatId, 160000.00, N'Earthy, Cedar, Spice', N'https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=600', '2026-05-02', 1, 0, 0, 0, N'Dark Roast', N'Asia & Pacific', N'Dark Roast');

IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'Aureum Kettle')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut], [RoastLevel], [Region], [Label])
    VALUES (N'Aureum Kettle', @GearCatId, 2200000.00, N'Copper-layered precision gooseneck kettle.', N'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?q=80&w=600', 0, 0, 0, 0, N'N/A', N'N/A', N'Manual Pour');

IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'Obsidian Grinder')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut], [RoastLevel], [Region], [Label])
    VALUES (N'Obsidian Grinder', @GearCatId, 4500000.00, N'Hand-forged titanium burrs for precision grinding.', N'https://images.unsplash.com/photo-1512568400610-62da28bc8a13?q=80&w=600', 0, 0, 0, 0, N'N/A', N'N/A', N'Titanium Burrs');

IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'Terra Mug Set')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut], [RoastLevel], [Region], [Label])
    VALUES (N'Terra Mug Set', @GearCatId, 450000.00, N'Hand-crafted ceramic mugs for the perfect ritual.', N'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?q=80&w=600', 0, 0, 0, 0, N'N/A', N'N/A', N'Ceramic');

IF NOT EXISTS (SELECT 1 FROM [dbo].[Products] WHERE [ProductName] = N'Prism Dripper')
    INSERT INTO [dbo].[Products] ([ProductName], [CategoryId], [Price], [Description], [ImageURL], [IsSingleOrigin], [IsHidden], [IsSecret], [IsSoldOut], [RoastLevel], [Region], [Label])
    VALUES (N'Prism Dripper', @GearCatId, 850000.00, N'High-clarity borosilicate glass dripper.', N'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=600', 0, 0, 0, 0, N'N/A', N'N/A', N'Glass');
GO

