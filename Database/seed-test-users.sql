-- ============================================================================
-- SEEDER: Usuarios de prueba (Admin, Staff, Cliente)
-- Motor objetivo: SQL Server 2019+ / Azure SQL Database
-- Requiere: script.sql ya ejecutado (tablas Roles y Usuarios creadas).
--
-- PasswordHash generado con BCrypt.Net-Next 4.2.0 (mismo algoritmo que
-- Backend/Backend/Services/AuthService.cs) para que el login real funcione
-- tal cual con estas credenciales. NO usar en producción: solo entorno
-- local/dev/pruebas.
--
-- Credenciales de prueba:
--   Admin:   admin@smashzone.test   / Admin123!
--   Staff:   staff@smashzone.test   / Staff123!
--   Cliente: cliente@smashzone.test / Cliente123!
-- ============================================================================

USE SmashZoneDB;
GO

DECLARE @IdRolAdmin INT = (SELECT Id FROM Roles WHERE Nombre = 'Admin');
DECLARE @IdRolStaff INT = (SELECT Id FROM Roles WHERE Nombre = 'Staff');
DECLARE @IdRolCliente INT = (SELECT Id FROM Roles WHERE Nombre = 'Cliente');

IF @IdRolAdmin IS NULL OR @IdRolStaff IS NULL OR @IdRolCliente IS NULL
BEGIN
    RAISERROR('Faltan roles base (Admin/Staff/Cliente). Ejecuta primero script.sql.', 16, 1);
    RETURN;
END

-- 1) ADMIN de prueba — admin@smashzone.test / Admin123!
IF NOT EXISTS (SELECT 1 FROM Usuarios WHERE Email = 'admin@smashzone.test')
BEGIN
    INSERT INTO Usuarios (Id, IdRol, Nombre, Apellido, Email, PasswordHash, Telefono, DocumentoIdentidad, Activo, FechaRegistro)
    VALUES (
        NEWID(), @IdRolAdmin, 'Admin', 'DePrueba', 'admin@smashzone.test',
        '$2a$11$maEmgbgX5lR9BbzQbbUlF.rLp3lrClspHwgUSwbGfB1FOAdp9NTJe',
        '999000001', NULL, 1, GETUTCDATE()
    );
END

-- 2) STAFF de prueba — staff@smashzone.test / Staff123!
IF NOT EXISTS (SELECT 1 FROM Usuarios WHERE Email = 'staff@smashzone.test')
BEGIN
    INSERT INTO Usuarios (Id, IdRol, Nombre, Apellido, Email, PasswordHash, Telefono, DocumentoIdentidad, Activo, FechaRegistro)
    VALUES (
        NEWID(), @IdRolStaff, 'Staff', 'DePrueba', 'staff@smashzone.test',
        '$2a$11$TcvneTmsBJYpA4Kg6t9ki.FV.AC0RlMGHvew3httt2fylkCPzdv82',
        '999000002', NULL, 1, GETUTCDATE()
    );
END

-- 3) CLIENTE de prueba — cliente@smashzone.test / Cliente123!
IF NOT EXISTS (SELECT 1 FROM Usuarios WHERE Email = 'cliente@smashzone.test')
BEGIN
    INSERT INTO Usuarios (Id, IdRol, Nombre, Apellido, Email, PasswordHash, Telefono, DocumentoIdentidad, Activo, FechaRegistro)
    VALUES (
        NEWID(), @IdRolCliente, 'Cliente', 'DePrueba', 'cliente@smashzone.test',
        '$2a$11$BvHr7X.BxBz8UJ.CUHgrIO9FU18uCUOQLgbN0kG709XwfSwOq4sru',
        '999000003', NULL, 1, GETUTCDATE()
    );
END

GO
