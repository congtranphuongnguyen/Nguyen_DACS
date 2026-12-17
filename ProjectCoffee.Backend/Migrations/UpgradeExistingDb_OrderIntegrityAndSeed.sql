-- Idempotent upgrade & seed script for existing ProjectCoffeeDB databases (Part 3: Order Integrity & Shop Catalog Seed)

IF COL_LENGTH('dbo.Products', 'Label') IS NULL
    ALTER TABLE [dbo].[Products] ADD [Label] nvarchar(100) NULL;

IF COL_LENGTH('dbo.Products', 'Region') IS NULL
    ALTER TABLE [dbo].[Products] ADD [Region] nvarchar(100) NULL;

IF COL_LENGTH('dbo.Products', 'RoastLevel') IS NULL
    ALTER TABLE [dbo].[Products] ADD [RoastLevel] nvarchar(60) NULL;

IF COL_LENGTH('dbo.Orders', 'DiscountAmount') IS NULL
    ALTER TABLE [dbo].[Orders] ADD [DiscountAmount] decimal(18,2) NOT NULL CONSTRAINT [DF_Orders_DiscountAmount] DEFAULT 0.0;

IF COL_LENGTH('dbo.Orders', 'PaymentMethod') IS NULL
    ALTER TABLE [dbo].[Orders] ADD [PaymentMethod] nvarchar(30) NULL;

IF COL_LENGTH('dbo.Orders', 'ShippingAddress') IS NULL
    ALTER TABLE [dbo].[Orders] ADD [ShippingAddress] nvarchar(500) NULL;

IF COL_LENGTH('dbo.Orders', 'ShippingFee') IS NULL
    ALTER TABLE [dbo].[Orders] ADD [ShippingFee] decimal(18,2) NOT NULL CONSTRAINT [DF_Orders_ShippingFee] DEFAULT 0.0;

IF COL_LENGTH('dbo.Orders', 'Subtotal') IS NULL
    ALTER TABLE [dbo].[Orders] ADD [Subtotal] decimal(18,2) NOT NULL CONSTRAINT [DF_Orders_Subtotal] DEFAULT 0.0;

IF COL_LENGTH('dbo.Orders', 'TaxAmount') IS NULL
    ALTER TABLE [dbo].[Orders] ADD [TaxAmount] decimal(18,2) NOT NULL CONSTRAINT [DF_Orders_TaxAmount] DEFAULT 0.0;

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

-- Seed Toppings idempotently (includes legacy customization names)
IF NOT EXISTS (SELECT 1 FROM [dbo].[Toppings] WHERE [ToppingName] = N'Kem muối')
    INSERT INTO [dbo].[Toppings] ([ToppingName], [Price]) VALUES (N'Kem muối', 15000.00);

IF NOT EXISTS (SELECT 1 FROM [dbo].[Toppings] WHERE [ToppingName] = N'Trân châu')
    INSERT INTO [dbo].[Toppings] ([ToppingName], [Price]) VALUES (N'Trân châu', 10000.00);

-- Seed Shop Categories idempotently
IF NOT EXISTS (SELECT 1 FROM [dbo].[Categories] WHERE [CategoryName] = N'Coffee Beans')
    INSERT INTO [dbo].[Categories] ([CategoryName], [Description]) VALUES (N'Coffee Beans', N'Cà phê hạt rang mộc nguyên bản và phối trộn');

IF NOT EXISTS (SELECT 1 FROM [dbo].[Categories] WHERE [CategoryName] = N'Brewing Gear')
    INSERT INTO [dbo].[Categories] ([CategoryName], [Description]) VALUES (N'Brewing Gear', N'Dụng cụ pha chế thủ công');

DECLARE @BeansCatId INT = (SELECT TOP 1 [CategoryId] FROM [dbo].[Categories] WHERE [CategoryName] = N'Coffee Beans');
DECLARE @GearCatId INT = (SELECT TOP 1 [CategoryId] FROM [dbo].[Categories] WHERE [CategoryName] = N'Brewing Gear');

-- Seed Coffee Beans from products.js idempotently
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

-- Seed Brewing Gear from products.js idempotently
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

-- Update existing pastries metadata if missing
UPDATE [dbo].[Products] SET [Label] = COALESCE([Label], N'House Special') WHERE [ProductName] = N'Butter Croissant';
UPDATE [dbo].[Products] SET [Label] = COALESCE([Label], N'Best Seller') WHERE [ProductName] = N'Chocolate Muffin';

IF NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'20261127014649_AddOrderIntegrityAndProductMetadata')
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261127014649_AddOrderIntegrityAndProductMetadata', N'8.0.0');
