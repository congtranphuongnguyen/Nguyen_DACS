IF OBJECT_ID(N'[__EFMigrationsHistory]') IS NULL
BEGIN
    CREATE TABLE [__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;
GO

BEGIN TRANSACTION;
GO

CREATE TABLE [Categories] (
    [CategoryId] int NOT NULL IDENTITY,
    [CategoryName] nvarchar(max) NOT NULL,
    [Description] nvarchar(max) NULL,
    CONSTRAINT [PK_Categories] PRIMARY KEY ([CategoryId])
);
GO

CREATE TABLE [FlavorJournal] (
    [JournalId] int NOT NULL IDENTITY,
    [UserEmail] nvarchar(max) NOT NULL,
    [ProductId] int NOT NULL,
    [OrderId] int NULL,
    [Rating] int NOT NULL,
    [Note] nvarchar(max) NULL,
    [CreatedAt] datetime2 NOT NULL,
    CONSTRAINT [PK_FlavorJournal] PRIMARY KEY ([JournalId])
);
GO

CREATE TABLE [Orders] (
    [OrderId] int NOT NULL IDENTITY,
    [OrderNumber] nvarchar(max) NOT NULL,
    [UserEmail] nvarchar(max) NOT NULL,
    [Items] nvarchar(max) NOT NULL,
    [TotalAmount] decimal(18,2) NOT NULL,
    [Topping] nvarchar(max) NULL,
    [Sugar] nvarchar(max) NULL,
    [Ice] nvarchar(max) NULL,
    [OrderDate] datetime2 NOT NULL,
    [Status] nvarchar(max) NOT NULL,
    CONSTRAINT [PK_Orders] PRIMARY KEY ([OrderId])
);
GO

CREATE TABLE [Users] (
    [UserId] int NOT NULL IDENTITY,
    [Username] nvarchar(100) NOT NULL,
    [PasswordHash] nvarchar(max) NOT NULL,
    [Email] nvarchar(255) NOT NULL,
    [FullName] nvarchar(150) NOT NULL,
    [Phone] nvarchar(30) NULL,
    [Address] nvarchar(500) NULL,
    [Role] nvarchar(20) NOT NULL DEFAULT N'user',
    [Points] int NOT NULL,
    [TotalOrders] int NOT NULL,
    [IsCoffeeLover] bit NOT NULL,
    [FailedLoginAttempts] int NOT NULL DEFAULT 0,
    [LockoutEnd] datetime2 NULL,
    [CreatedAt] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
    CONSTRAINT [PK_Users] PRIMARY KEY ([UserId])
);
GO

CREATE TABLE [Products] (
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
    CONSTRAINT [PK_Products] PRIMARY KEY ([ProductId]),
    CONSTRAINT [FK_Products_Categories_CategoryId] FOREIGN KEY ([CategoryId]) REFERENCES [Categories] ([CategoryId])
);
GO

CREATE INDEX [IX_Products_CategoryId] ON [Products] ([CategoryId]);
GO

CREATE UNIQUE INDEX [IX_Users_Email] ON [Users] ([Email]);
GO

CREATE UNIQUE INDEX [IX_Users_Username] ON [Users] ([Username]);
GO

INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
VALUES (N'20261127012924_InitialSecuritySchema', N'8.0.0');
GO

COMMIT;
GO

