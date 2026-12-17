BEGIN TRANSACTION;
GO

ALTER TABLE [Orders] ADD [UserId] int NULL;
GO

INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
VALUES (N'20261127013441_AddOrderUserId', N'8.0.0');
GO

COMMIT;
GO

