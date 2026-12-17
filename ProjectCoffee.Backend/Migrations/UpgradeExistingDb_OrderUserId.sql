-- Idempotent upgrade script for existing ProjectCoffeeDB databases (records AddOrderUserId migration)

IF COL_LENGTH('dbo.Orders', 'UserId') IS NULL
    ALTER TABLE [dbo].[Orders] ADD [UserId] int NULL;

IF NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'20261127013441_AddOrderUserId')
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261127013441_AddOrderUserId', N'8.0.0');

