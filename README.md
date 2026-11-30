# JOYA COLONIAL — Sistema de Gestión Comercial y Distribución ERP

Sistema ERP completo desarrollado para **Innova Group C.A.** / Ron Joya Colonial.

## 🚀 Arquitectura del Proyecto

- **Frontend:** Next.js 16 (App Router, Tailwind CSS, Lucide Icons, TypeScript).
- **Backend:** NestJS 11, Prisma ORM, PostgreSQL (con Supabase/Docker), JWT Auth.
- **Base de Datos:** PostgreSQL con soporte de respaldo SQL (`backend/prisma/backup_joya.sql`).

---

## 📂 Estructura de Carpetas

```text
JOYA/
├── backend/                   # API REST con NestJS y Prisma ORM
│   ├── prisma/
│   │   ├── schema.prisma      # Modelo relacional completo
│   │   ├── seed.ts            # Seed de datos iniciales
│   │   └── backup_joya.sql    # Volcado / Respaldo actual de la BD
│   ├── src/                   # Módulos: auth, customers, delivery-notes, orders, etc.
│   └── .env.example           # Plantilla de variables de entorno backend
├── frontend/                  # Aplicación Web Next.js 16
│   ├── src/
│   │   ├── app/               # Vistas por rol (Dueño, Supervisor, Vendedor, etc.)
│   │   ├── components/        # Componentes UI reutilizables
│   │   └── lib/               # Clientes de API y utilidades
│   └── .env.example           # Plantilla de variables de entorno frontend
├── docker-compose.yml         # Contenedor de base de datos PostgreSQL
└── README.md
```

---

## ⚙️ Pasos para Levantar el Proyecto (Instrucciones para York / Caracas)

### 1. Requisitos Previos
- **Node.js** >= 20.x
- **Docker & Docker Compose** (para la base de datos) o **PostgreSQL 16+** instalado localmente.
- **Git**

---

### 2. Base de Datos

Puedes levantar PostgreSQL con Docker:
```bash
docker compose up -d
```
O usar tu propia base de datos PostgreSQL creando la BD `joya_colonial` o `postgres`.

Para restaurar todos los datos reales y pruebas:
```bash
# Ejemplo restaurando el dump SQL incluido:
# Con Docker:
docker exec -i joya-colonial-db psql -U joya_admin -d joya_colonial < backend/prisma/backup_joya.sql
```

---

### 3. Configurar Backend

```bash
cd backend
npm install

# Copiar el archivo de variables:
cp .env.example .env
# (Ajustar DATABASE_URL en .env con tus credenciales de PostgreSQL)

# Generar cliente de Prisma:
npx prisma generate

# Si no usas el dump SQL y quieres crear tablas + datos iniciales:
# npx prisma db push
# npx prisma db seed

# Iniciar servidor backend en modo desarrollo:
npm run start:dev
```
Backend corriendo en: `http://localhost:3001`

---

### 4. Configurar Frontend

```bash
cd ../frontend
npm install

# Copiar el archivo de entorno:
cp .env.example .env.local

# Iniciar frontend en modo desarrollo:
npm run dev
```
Frontend disponible en: `http://localhost:3000`

---

## 👥 Módulos y Roles

1. **Dueño de la Marca (`/dueno`):** Resumen ejecutivo en tiempo real, KPIs financieros, balance de ventas, cobranzas e indicadores de mercaderistas.
2. **Supervisor de Ventas (`/supervisor`):** Aprobación de pedidos, flujo comercial, administración de cartera de clientes, metas y reportes.
3. **Vendedores (`/vendedor`):** Toma de pedidos, catálogo de clientes con GPS, cuentas por cobrar, notas de entrega e historial.
4. **Mercadeo / Trade (`/mercadeo`):** Seguimiento de material POP en puntos de venta, registro de visitas con geolocalización y fotos.
5. **Almacén / Despacho (`/almacen`):** Control de inventario físico por botellas y cajas, recepción y salida de mercancía.
6. **Administrador (`/admin`):** Gestión de usuarios, roles, listas de precios y configuración del sistema.

---

## 🔒 Variables de Entorno

### Backend (`backend/.env`):
- `DATABASE_URL`: Cadena de conexión a PostgreSQL.
- `JWT_SECRET`: Clave para tokens JWT de autenticación.
- `JWT_REFRESH_SECRET`: Clave para refresco de tokens.
- `PORT`: Puerto del backend (default `3001`).
- `UPLOAD_DIR`: Directorio de subida de fotos/archivos (`./uploads`).
- `FRONTEND_URL`: URL del frontend permitido para CORS (`http://localhost:3000`).

### Frontend (`frontend/.env.local`):
- `NEXT_PUBLIC_API_URL`: Prefijo de API (`/api` usa proxy hacia el backend).
