BEGIN TRANSACTION;
GO

ALTER TABLE [Products] ADD [Label] nvarchar(100) NULL;
GO

ALTER TABLE [Products] ADD [Region] nvarchar(100) NULL;
GO

ALTER TABLE [Products] ADD [RoastLevel] nvarchar(60) NULL;
GO

ALTER TABLE [Orders] ADD [DiscountAmount] decimal(18,2) NOT NULL DEFAULT 0.0;
GO

ALTER TABLE [Orders] ADD [PaymentMethod] nvarchar(30) NULL;
GO

ALTER TABLE [Orders] ADD [ShippingAddress] nvarchar(500) NULL;
GO

ALTER TABLE [Orders] ADD [ShippingFee] decimal(18,2) NOT NULL DEFAULT 0.0;
GO

ALTER TABLE [Orders] ADD [Subtotal] decimal(18,2) NOT NULL DEFAULT 0.0;
GO

ALTER TABLE [Orders] ADD [TaxAmount] decimal(18,2) NOT NULL DEFAULT 0.0;
GO

CREATE TABLE [OrderDetails] (
    [OrderDetailId] int NOT NULL IDENTITY,
    [OrderId] int NOT NULL,
    [ProductId] int NOT NULL,
    [Quantity] int NOT NULL,
    [UnitPrice] decimal(18,2) NOT NULL,
    CONSTRAINT [PK_OrderDetails] PRIMARY KEY ([OrderDetailId])
);
GO

CREATE TABLE [Toppings] (
    [ToppingId] int NOT NULL IDENTITY,
    [ToppingName] nvarchar(100) NOT NULL,
    [Price] decimal(18,2) NOT NULL,
    CONSTRAINT [PK_Toppings] PRIMARY KEY ([ToppingId])
);
GO

INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
VALUES (N'20261127014649_AddOrderIntegrityAndProductMetadata', N'8.0.0');
GO

COMMIT;
GO

