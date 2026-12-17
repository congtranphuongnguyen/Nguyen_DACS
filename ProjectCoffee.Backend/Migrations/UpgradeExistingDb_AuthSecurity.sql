-- Idempotent upgrade script for existing ProjectCoffeeDB databases (adds Auth security columns & EF migration baseline)

IF OBJECT_ID(N'[__EFMigrationsHistory]') IS NULL
BEGIN
    CREATE TABLE [__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;

IF COL_LENGTH('dbo.Users', 'FailedLoginAttempts') IS NULL
    ALTER TABLE [dbo].[Users] ADD [FailedLoginAttempts] int NOT NULL CONSTRAINT [DF_Users_FailedLoginAttempts] DEFAULT 0;

IF COL_LENGTH('dbo.Users', 'LockoutEnd') IS NULL
    ALTER TABLE [dbo].[Users] ADD [LockoutEnd] datetime2 NULL;

IF COL_LENGTH('dbo.Users', 'CreatedAt') IS NULL
    ALTER TABLE [dbo].[Users] ADD [CreatedAt] datetime2 NOT NULL CONSTRAINT [DF_Users_CreatedAt] DEFAULT (GETUTCDATE());

-- Ensure Role has default 'user' and is non-null
UPDATE [dbo].[Users] SET [Role] = N'user' WHERE [Role] IS NULL OR LTRIM(RTRIM([Role])) = N'';
ALTER TABLE [dbo].[Users] ALTER COLUMN [Role] nvarchar(20) NOT NULL;
IF NOT EXISTS (
    SELECT 1 FROM sys.default_constraints dc
    JOIN sys.columns c ON dc.parent_object_id = c.object_id AND dc.parent_column_id = c.column_id
    WHERE dc.parent_object_id = OBJECT_ID('dbo.Users') AND c.name = 'Role'
)
    ALTER TABLE [dbo].[Users] ADD CONSTRAINT [DF_Users_Role] DEFAULT N'user' FOR [Role];

-- Ensure Email is non-null and unique
IF NOT EXISTS (SELECT 1 FROM [dbo].[Users] WHERE [Email] IS NULL)
BEGIN
    ALTER TABLE [dbo].[Users] ALTER COLUMN [Email] nvarchar(255) NOT NULL;
END;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Users_Email' AND object_id = OBJECT_ID('dbo.Users'))
    CREATE UNIQUE INDEX [IX_Users_Email] ON [dbo].[Users] ([Email]);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Users_Username' AND object_id = OBJECT_ID('dbo.Users'))
    CREATE UNIQUE INDEX [IX_Users_Username] ON [dbo].[Users] ([Username]);

IF NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'20261127012924_InitialSecuritySchema')
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261127012924_InitialSecuritySchema', N'8.0.0');

