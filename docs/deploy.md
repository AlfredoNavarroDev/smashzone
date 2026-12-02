# Despliegue

**Plataforma: Microsoft Azure** (planes gratuitos). Desplegado el 30/11/2026.

| Pieza | Servicio Azure | Plan | URL / nombre |
|---|---|---|---|
| Frontend (React) | Static Web Apps | Free | https://wonderful-pebble-00939cc1e.3.azurestaticapps.net |
| Backend (.NET 10) | App Service (Linux) | F1 Free | https://smashzone-api-5647.azurewebsites.net |
| Base de datos | Azure SQL Database (serverless) | Oferta gratuita, `AutoPause` al agotar el límite | `smashzone-sql-32178` / `SmashZoneDB` (Brazil South) |

Todo vive en el grupo de recursos `rg-smashzone`. Las contraseñas y secretos
**no** están en el repo: viven solo en la configuración del App Service.

> **Plan gratuito:** el backend y la base se "duermen" si no se usan. La
> primera petición después de un rato puede tardar 20–60 s (el backend
> reintenta la conexión mientras la base despierta). Antes de una demo, abrir
> `https://smashzone-api-5647.azurewebsites.net/api/salas` un par de minutos
> antes.

## Configuración del Backend (App Service → Variables de entorno)

`appsettings.json` no lleva secretos; en Azure se configuran así
(`__` equivale a `:` en .NET):

| Nombre | Valor |
|---|---|
| Cadena de conexión `SmashZoneDB` (tipo SQLAzure) | `Server=tcp:<servidor>.database.windows.net,1433;Initial Catalog=SmashZoneDB;User ID=...;Password=...;Encrypt=True;Connection Timeout=90;` |
| `JwtSettings__Secret` | Cadena aleatoria de 32+ caracteres |
| `SeedAdmin__Email` / `SeedAdmin__Password` | Cuenta administradora inicial (la crea `AdminSeeder` al arrancar) |
| `Cors__Origins__0` | URL del frontend (Static Web Apps) |
| `Cors__Origins__1` | `http://localhost:5173` |
| `CulqiSettings__SecretKey` | Llave secreta de prueba de Culqi (`sk_test_...`) |
| `ASPNETCORE_ENVIRONMENT` | `Production` |

## Configuración del Frontend (variables de build de Vite)

| Variable | Valor en producción |
|---|---|
| `VITE_API_URL` | `https://smashzone-api-5647.azurewebsites.net` (con o sin `/api`) |
| `VITE_ENABLE_MOCK` | Sin definir o `false`: siempre usa el backend real |
| `VITE_CULQI_PUBLIC_KEY` | Llave pública de prueba de Culqi (`pk_test_...`), en `Frontend/.env.production.local` |

`Frontend/public/staticwebapp.config.json` hace que rutas como `/login` o
`/admin` funcionen al recargar la página.

## Base de datos

`Database/script.sql` es solo para una base nueva: **elimina y recrea**
`SmashZoneDB`. Carga roles, estados, métodos de pago y catálogo, sin usuarios,
reservas ni pagos de muestra. No ejecutarlo sobre una base con datos que se
deban conservar.

En Azure SQL **no** se ejecutan sus primeras líneas (`USE master`,
`DROP/CREATE DATABASE`): la base ya existe y `CREATE DATABASE` crearía una
base de pago. Se ejecuta desde la línea siguiente a `USE SmashZoneDB; GO`:

```powershell
sqlcmd -S tcp:<servidor>.database.windows.net,1433 -d SmashZoneDB -U <usuario> -P <password> -C -f 65001 -i script-sin-cabecera.sql
```

`-f 65001` es necesario para que los acentos se guarden bien.

## Cómo volver a publicar

**Backend** (desde la raíz del repo):

```powershell
dotnet publish Backend/Backend/Backend.csproj -c Release -o publish-api
cd publish-api; tar.exe -a -c -f ../publish-api.zip *; cd ..
az webapp deploy -g rg-smashzone -n smashzone-api-5647 --src-path publish-api.zip --type zip
```

Usar `tar` y no `Compress-Archive`: en Windows PowerShell 5.1 el zip queda
con rutas `\` que el App Service Linux rechaza.

**Frontend:**

```powershell
cd Frontend
$env:VITE_API_URL = "https://smashzone-api-5647.azurewebsites.net"
npm run build
$env:SWA_CLI_DEPLOYMENT_TOKEN = az staticwebapp secrets list -n smashzone-web -g rg-smashzone --query "properties.apiKey" -o tsv
npx @azure/static-web-apps-cli deploy ./dist --env production
```

## Checklist

- [x] Plataforma elegida: Azure.
- [x] Esquema y catálogos inicializados en Azure SQL.
- [x] `SeedAdmin__Email` y `SeedAdmin__Password` configurados en el Backend.
- [x] `JwtSettings__Secret` real generado.
- [x] CORS configurado para el dominio del frontend.
- [x] `VITE_API_URL` apuntando al backend desplegado.
- [x] Llaves de prueba de Culqi (`sk_test_` en backend, `pk_test_` en frontend).
