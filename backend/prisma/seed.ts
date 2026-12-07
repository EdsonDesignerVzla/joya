import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Joya Colonial database...');

  // 1. Departments
  const departmentsData = [
    { code: 'VENTAS', name: 'Departamento de Ventas', description: 'Fuerza de ventas y supervisión comercial' },
    { code: 'INFORMATICA', name: 'Departamento de Informática', description: 'Administración Master y sistemas' },
    { code: 'MERCADEO', name: 'Departamento de Mercadeo', description: 'Presencia de marca y material POP' },
    { code: 'ALMACEN', name: 'Departamento de Almacén', description: 'Control de inventario, catálogo y despachos' },
    { code: 'DIRECCION_GENERAL', name: 'Dirección General', description: 'Presidencia y análisis ejecutivo' },
  ];

  const deptMap: Record<string, string> = {};
  for (const d of departmentsData) {
    const dept = await prisma.department.upsert({
      where: { code: d.code },
      update: { name: d.name, description: d.description },
      create: d,
    });
    deptMap[d.code] = dept.id;
  }

  // 2. Permissions
  const permissionsData = [
    { code: 'customers.read', name: 'Consultar clientes', module: 'clientes' },
    { code: 'customers.create', name: 'Crear clientes', module: 'clientes' },
    { code: 'customers.edit', name: 'Editar clientes', module: 'clientes' },
    { code: 'customers.delete', name: 'Dar de baja clientes', module: 'clientes' },
    { code: 'customers.assign_seller', name: 'Asignar vendedores a clientes', module: 'clientes' },
    { code: 'customers.credit_config', name: 'Configurar días de crédito', module: 'clientes' },
    { code: 'notes.read', name: 'Consultar notas de entrega', module: 'ventas' },
    { code: 'notes.create', name: 'Generar notas de entrega', module: 'ventas' },
    { code: 'notes.cancel', name: 'Anular notas de entrega', module: 'ventas' },
    { code: 'payments.read', name: 'Consultar cobranzas y CxC', module: 'cobranzas' },
    { code: 'payments.create', name: 'Registrar pagos y abonos', module: 'cobranzas' },
    { code: 'prices.read', name: 'Consultar lista de precios', module: 'precios' },
    { code: 'prices.edit', name: 'Modificar lista de precios', module: 'precios' },
    { code: 'products.read', name: 'Consultar catálogo y fichas técnicas', module: 'productos' },
    { code: 'products.manage', name: 'Administrar catálogo, fotos y fichas', module: 'productos' },
    { code: 'inventory.read', name: 'Consultar inventario y movimientos', module: 'inventario' },
    { code: 'inventory.entry', name: 'Registrar entradas y devoluciones', module: 'inventario' },
    { code: 'inventory.open_box', name: 'Abrir cajas en inventario', module: 'inventario' },
    { code: 'inventory.adjust', name: 'Realizar ajustes de inventario', module: 'inventario' },
    { code: 'marketing.read', name: 'Consultar presencia de marca y POP', module: 'mercadeo' },
    { code: 'marketing.write', name: 'Registrar visitas, POP y fotos', module: 'mercadeo' },
    { code: 'reports.read', name: 'Consultar y exportar reportes', module: 'reportes' },
    { code: 'intelligence.read', name: 'Consultar Joya Intelligence', module: 'inteligencia' },
    { code: 'users.manage', name: 'Administrar usuarios, roles y permisos', module: 'seguridad' },
    { code: 'audit.read', name: 'Consultar bitácora de auditoría', module: 'auditoria' },
    { code: 'settings.manage', name: 'Configuración general del sistema', module: 'configuracion' },
  ];

  const permMap: Record<string, string> = {};
  for (const p of permissionsData) {
    const perm = await prisma.permission.upsert({
      where: { code: p.code },
      update: { name: p.name, module: p.module },
      create: p,
    });
    permMap[p.code] = perm.id;
  }

  // 3. Roles & RolePermissions
  const rolesConfig: Array<{
    code: string;
    name: string;
    dept: string;
    description: string;
    perms: string[];
  }> = [
    {
      code: 'VENDEDOR',
      name: 'Vendedor',
      dept: 'VENTAS',
      description: 'Fuerza de ventas en campo (móvil)',
      perms: [
        'customers.read',
        'customers.create',
        'customers.edit',
        'customers.delete',
        'notes.read',
        'notes.create',
        'payments.read',
        'payments.create',
        'prices.read',
        'products.read',
        'inventory.read',
      ],
    },
    {
      code: 'SUPERVISOR',
      name: 'Supervisor de Ventas',
      dept: 'VENTAS',
      description: 'Supervisión comercial, precios y créditos',
      perms: [
        'customers.read',
        'customers.create',
        'customers.edit',
        'customers.delete',
        'customers.delete',
        'customers.assign_seller',
        'customers.credit_config',
        'notes.read',
        'notes.create',
        'notes.cancel',
        'payments.read',
        'payments.create',
        'prices.read',
        'prices.edit',
        'products.read',
        'inventory.read',
        'reports.read',
      ],
    },
    {
      code: 'ADMIN_MASTER',
      name: 'Administrador Master',
      dept: 'INFORMATICA',
      description: 'Acceso administrativo global al sistema',
      perms: permissionsData.map((p) => p.code),
    },
    {
      code: 'MERCADERISTA',
      name: 'Mercaderista',
      dept: 'MERCADEO',
      description: 'Presencia de marca y material POP (sin acceso financiero)',
      perms: ['customers.read', 'marketing.read', 'marketing.write'],
    },
    {
      code: 'ALMACEN',
      name: 'Encargado de Almacén',
      dept: 'ALMACEN',
      description: 'Control de inventario, catálogo y fichas técnicas',
      perms: [
        'products.read',
        'products.manage',
        'inventory.read',
        'inventory.entry',
        'inventory.open_box',
        'inventory.adjust',
        'reports.read',
      ],
    },
    {
      code: 'DUENO',
      name: 'Dueño de la Marca',
      dept: 'DIRECCION_GENERAL',
      description: 'Dirección General — perfil exclusivamente de consulta',
      perms: [
        'customers.read',
        'notes.read',
        'payments.read',
        'prices.read',
        'products.read',
        'inventory.read',
        'marketing.read',
        'reports.read',
        'intelligence.read',
      ],
    },
  ];

  const roleMap: Record<string, string> = {};
  for (const r of rolesConfig) {
    const role = await prisma.role.upsert({
      where: { code: r.code },
      update: { name: r.name, description: r.description, departmentId: deptMap[r.dept] },
      create: {
        code: r.code,
        name: r.name,
        description: r.description,
        departmentId: deptMap[r.dept],
      },
    });
    roleMap[r.code] = role.id;

    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.createMany({
      data: r.perms.map((pCode) => ({
        roleId: role.id,
        permissionId: permMap[pCode],
      })),
    });
  }

  // 4. Default Users (one per role for immediate operation)
  const defaultPasswordHash = await bcrypt.hash('Joya2026*', 10);
  const usersData = [
    {
      username: 'admin',
      email: 'admin@innovagroup.com',
      fullName: 'Administrador Master',
      roleCode: 'ADMIN_MASTER',
      deptCode: 'INFORMATICA',
    },
    {
      username: 'vendedor1',
      email: 'carlos.perez@innovagroup.com',
      fullName: 'Carlos Pérez',
      roleCode: 'VENDEDOR',
      deptCode: 'VENTAS',
    },
    {
      username: 'supervisor',
      email: 'ana.torres@innovagroup.com',
      fullName: 'Ana Torres',
      roleCode: 'SUPERVISOR',
      deptCode: 'VENTAS',
    },
    {
      username: 'almacen',
      email: 'luis.martinez@innovagroup.com',
      fullName: 'Luis Martínez',
      roleCode: 'ALMACEN',
      deptCode: 'ALMACEN',
    },
    {
      username: 'mercadeo',
      email: 'sofia.ramirez@innovagroup.com',
      fullName: 'Sofía Ramírez',
      roleCode: 'MERCADERISTA',
      deptCode: 'MERCADEO',
    },
    {
      username: 'dueno',
      email: 'andres.lopez@innovagroup.com',
      fullName: 'Andrés López',
      roleCode: 'DUENO',
      deptCode: 'DIRECCION_GENERAL',
    },
  ];

  for (const u of usersData) {
    await prisma.user.upsert({
      where: { username: u.username },
      update: {},
      create: {
        username: u.username,
        email: u.email,
        fullName: u.fullName,
        passwordHash: defaultPasswordHash,
        departmentId: deptMap[u.deptCode],
        roleId: roleMap[u.roleCode],
        isActive: true,
      },
    });
  }

  // 5. Exactly 4 initial products (Rule #4, #5, #6)
  const initialProducts = [
    {
      sku: 'JC-CAJA-ANEJO',
      name: 'Caja de Ron Añejo (6 botellas)',
      brand: 'Joya Colonial',
      rumType: 'Ron Añejo',
      presentation: 'CAJA',
      netContentMl: 700,
      bottlesPerBox: 6,
      description: 'Caja de Ron Añejo Joya Colonial (6 botellas de 700 ml)',
      isInitial: true,
      defaultWholesale: 120.0,
      defaultRetail: 135.0,
    },
    {
      sku: 'JC-CAJA-ULTRA',
      name: 'Caja de Ron Ultra Añejo (4 botellas)',
      brand: 'Joya Colonial',
      rumType: 'Ron Ultra Añejo',
      presentation: 'CAJA',
      netContentMl: 700,
      bottlesPerBox: 4,
      description: 'Caja de Ron Ultra Añejo Joya Colonial (4 botellas de 700 ml)',
      isInitial: true,
      defaultWholesale: 160.0,
      defaultRetail: 180.0,
    },
    {
      sku: 'JC-BOT-ANEJO',
      name: 'Botella de Ron Añejo',
      brand: 'Joya Colonial',
      rumType: 'Ron Añejo',
      presentation: 'BOTELLA',
      netContentMl: 700,
      bottlesPerBox: 1,
      description: 'Botella individual de Ron Añejo Joya Colonial (700 ml)',
      isInitial: true,
      defaultWholesale: 22.0,
      defaultRetail: 25.0,
    },
    {
      sku: 'JC-BOT-ULTRA',
      name: 'Botella de Ron Ultra Añejo',
      brand: 'Joya Colonial',
      rumType: 'Ron Ultra Añejo',
      presentation: 'BOTELLA',
      netContentMl: 700,
      bottlesPerBox: 1,
      description: 'Botella individual de Ron Ultra Añejo Joya Colonial (700 ml)',
      isInitial: true,
      defaultWholesale: 42.0,
      defaultRetail: 48.0,
    },
  ];

  for (const prod of initialProducts) {
    const created = await prisma.product.upsert({
      where: { sku: prod.sku },
      update: {},
      create: {
        sku: prod.sku,
        name: prod.name,
        brand: prod.brand,
        rumType: prod.rumType,
        presentation: prod.presentation,
        netContentMl: prod.netContentMl,
        bottlesPerBox: prod.bottlesPerBox,
        description: prod.description,
        isInitial: prod.isInitial,
        isActive: true,
      },
    });

    // Empty technical sheet (no invented data!)
    await prisma.productTechnicalSheet.upsert({
      where: { productId: created.id },
      update: {},
      create: {
        productId: created.id,
        commercialName: prod.name,
        brand: prod.brand,
        rumType: prod.rumType,
        presentation: prod.presentation === 'CAJA' ? `Caja (${prod.bottlesPerBox} botellas)` : 'Botella individual',
        netContent: `${prod.netContentMl} ml`,
        bottlesPerBox: String(prod.bottlesPerBox),
        sku: prod.sku,
      },
    });

    // Inventory row
    await prisma.inventory.upsert({
      where: { productId: created.id },
      update: {},
      create: {
        productId: created.id,
        boxes: 0,
        looseBottles: 0,
        totalEquivalentBottles: 0,
        minStockAlert: prod.presentation === 'CAJA' ? 24 : 12,
      },
    });

    // Active price list if none exists
    const existingPrice = await prisma.priceList.findFirst({
      where: { productId: created.id, isActive: true },
    });
    if (!existingPrice) {
      await prisma.priceList.create({
        data: {
          productId: created.id,
          wholesalePrice: prod.defaultWholesale,
          retailPrice: prod.defaultRetail,
          currency: 'USD',
          reason: 'Precio inicial de referencia del sistema',
          isActive: true,
        },
      });
    }
  }

  // 6. Marketing POP Materials
  const popMaterials = [
    { code: 'HABLADORES', name: 'Habladores', description: 'Material POP de mostrador o mesa' },
    { code: 'BANDERINES', name: 'Banderines', description: 'Banderines colgantes de marca' },
    { code: 'PANTALLAS', name: 'Pantallas', description: 'Pantallas digitales o luminosas' },
    { code: 'ROMPETRAFICOS', name: 'Rompetráficos', description: 'Exhibidores de piso o pasillo' },
    { code: 'CENEFAS', name: 'Cenefas', description: 'Tiras de anaquel para exhibición' },
    { code: 'GLORIFICADORES', name: 'Glorificadores', description: 'Bases iluminadas o destacadas para botellas' },
    { code: 'EXHIBIDORES', name: 'Exhibidores', description: 'Muebles o racks exhibidores Joya Colonial' },
  ];

  for (const m of popMaterials) {
    await prisma.marketingMaterial.upsert({
      where: { code: m.code },
      update: { name: m.name, description: m.description },
      create: m,
    });
  }

  // 7. Company Settings (no invented RIF or fiscal address)
  await prisma.companySettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      companyName: 'Innova Group, C.A.',
      brandName: 'Joya Colonial',
      rif: '',
      fiscalAddress: '',
      phone: '',
      email: '',
      taxRatePercent: 0,
      noteCorrelativePrefix: 'ND-',
      nextNoteCorrelative: 1,
    },
  });

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
