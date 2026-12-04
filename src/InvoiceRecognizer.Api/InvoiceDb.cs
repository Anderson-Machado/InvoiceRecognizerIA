using System.Globalization;
using Microsoft.Data.SqlClient;

namespace InvoiceRecognizer.Api;

public sealed record ModelVersion(
    int Id,
    string Name,
    string Folder,
    string Status,
    double? Accuracy,
    string CreatedAt);

public sealed class InvoiceDb
{
    private readonly string _connectionString;
    private readonly string _databaseName;
    private readonly string _repoRoot;

    public InvoiceDb(string connectionString, string repoRoot)
    {
        var builder = new SqlConnectionStringBuilder(connectionString);
        if (string.IsNullOrWhiteSpace(builder.InitialCatalog))
        {
            throw new InvalidOperationException("Connection string InvoiceRecognizer has no database name.");
        }

        _databaseName = builder.InitialCatalog;
        _connectionString = builder.ConnectionString;
        _repoRoot = repoRoot;
    }

    public void EnsureCreated()
    {
        CreateDatabase();
        CreateTables();
    }

    public ModelVersion? GetPublishedVersion()
    {
        using var connection = Open();
        using var command = connection.CreateCommand();
        command.CommandText = """
            SELECT id, name, folder, status, accuracy, created_at
            FROM dbo.versions
            WHERE status = N'published'
            """;

        using var reader = command.ExecuteReader();
        return reader.Read() ? ReadVersion(reader) : null;
    }

    public void ArchivePublished()
    {
        using var connection = Open();
        using var transaction = connection.BeginTransaction();
        ArchivePublished(connection, transaction);
        transaction.Commit();
    }

    public void PublishVersion(string name, string folder, double? accuracy)
    {
        using var connection = Open();
        using var transaction = connection.BeginTransaction();
        ArchivePublished(connection, transaction);

        using (var insert = connection.CreateCommand())
        {
            insert.Transaction = transaction;
            insert.CommandText = """
                INSERT INTO dbo.versions (name, folder, status, accuracy, created_at)
                VALUES (@name, @folder, N'published', @accuracy, @createdAt)
                """;
            insert.Parameters.Add(new SqlParameter("@name", System.Data.SqlDbType.NVarChar, 32) { Value = name });
            insert.Parameters.Add(new SqlParameter("@folder", System.Data.SqlDbType.NVarChar, 260) { Value = folder });
            insert.Parameters.Add(new SqlParameter("@accuracy", System.Data.SqlDbType.Float)
            {
                Value = accuracy.HasValue ? accuracy.Value : DBNull.Value
            });
            insert.Parameters.Add(new SqlParameter("@createdAt", System.Data.SqlDbType.DateTimeOffset)
            {
                Value = DateTimeOffset.UtcNow
            });
            insert.ExecuteNonQuery();
        }

        transaction.Commit();

        var models = Path.Combine(_repoRoot, "models");
        Directory.CreateDirectory(models);
        File.WriteAllText(Path.Combine(models, "published.txt"), folder);
    }

    public IReadOnlyList<ModelVersion> ListVersions()
    {
        using var connection = Open();
        using var command = connection.CreateCommand();
        command.CommandText = """
            SELECT id, name, folder, status, accuracy, created_at
            FROM dbo.versions
            ORDER BY created_at DESC, id DESC
            """;

        var versions = new List<ModelVersion>();
        using var reader = command.ExecuteReader();
        while (reader.Read())
        {
            versions.Add(ReadVersion(reader));
        }

        return versions;
    }

    private void CreateDatabase()
    {
        var master = new SqlConnectionStringBuilder(_connectionString)
        {
            InitialCatalog = "master"
        };

        using var connection = new SqlConnection(master.ConnectionString);
        connection.Open();
        using var command = connection.CreateCommand();
        command.CommandText = """
            IF NOT EXISTS (SELECT 1 FROM sys.databases WHERE name = @name)
            BEGIN
                DECLARE @sql nvarchar(max) = N'CREATE DATABASE ' + QUOTENAME(@name);
                EXEC(@sql);
            END
            """;
        command.Parameters.Add(new SqlParameter("@name", System.Data.SqlDbType.NVarChar, 128) { Value = _databaseName });
        command.ExecuteNonQuery();
    }

    private void CreateTables()
    {
        using var connection = Open();
        using var command = connection.CreateCommand();
        command.CommandText = """
            IF OBJECT_ID(N'dbo.versions', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.versions (
                    id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
                    name NVARCHAR(32) NOT NULL,
                    folder NVARCHAR(260) NOT NULL,
                    status NVARCHAR(20) NOT NULL,
                    accuracy FLOAT NULL,
                    created_at DATETIMEOFFSET NOT NULL,
                    CONSTRAINT CK_versions_status CHECK (status IN (N'published', N'archived'))
                );

                CREATE UNIQUE INDEX UX_versions_one_published
                    ON dbo.versions(status)
                    WHERE status = N'published';
            END

            IF OBJECT_ID(N'dbo.invoices', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.invoices (
                    id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
                    file_path NVARCHAR(260) NOT NULL,
                    version_id INT NULL,
                    ocr_text NVARCHAR(MAX) NULL,
                    json NVARCHAR(MAX) NOT NULL,
                    created_at DATETIMEOFFSET NOT NULL
                );
            END

            IF OBJECT_ID(N'dbo.products', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.products (
                    id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
                    invoice_id INT NOT NULL,
                    code NVARCHAR(64) NOT NULL,
                    description NVARCHAR(400) NOT NULL,
                    quantity FLOAT NOT NULL,
                    amount FLOAT NOT NULL,
                    created_at DATETIMEOFFSET NOT NULL
                );
            END

            IF OBJECT_ID(N'dbo.corrections', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.corrections (
                    id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
                    invoice_id INT NOT NULL,
                    json NVARCHAR(MAX) NOT NULL,
                    created_at DATETIMEOFFSET NOT NULL
                );
            END
            """;
        command.ExecuteNonQuery();
    }

    private static void ArchivePublished(SqlConnection connection, SqlTransaction transaction)
    {
        using var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = """
            UPDATE dbo.versions
            SET status = N'archived'
            WHERE status = N'published'
            """;
        command.ExecuteNonQuery();
    }

    private SqlConnection Open()
    {
        var connection = new SqlConnection(_connectionString);
        connection.Open();
        return connection;
    }

    private static ModelVersion ReadVersion(SqlDataReader reader)
    {
        double? accuracy = reader.IsDBNull(4) ? null : reader.GetDouble(4);
        var createdAt = reader.GetDateTimeOffset(5)
            .ToUniversalTime()
            .ToString("yyyy-MM-dd'T'HH:mm:ss.fff'Z'", CultureInfo.InvariantCulture);

        return new ModelVersion(
            reader.GetInt32(0),
            reader.GetString(1),
            reader.GetString(2),
            reader.GetString(3),
            accuracy,
            createdAt);
    }
}
