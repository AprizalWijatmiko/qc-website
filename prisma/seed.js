const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  console.log("Start seeding...");

  // Create admin user
  const hashedAdminPassword = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      password: hashedAdminPassword,
      role: "ADMIN",
    },
  });

  // Create regular user
  const hashedUserPassword = await bcrypt.hash("user123", 10);
  const user = await prisma.user.upsert({
    where: { email: "user@example.com" },
    update: {},
    create: {
      email: "user@example.com",
      password: hashedUserPassword,
      role: "USER",
    },
  });

  // Create sample products
  const product1 = await prisma.product.upsert({
    where: { code: "QC001" },
    update: {},
    create: {
      code: "QC001",
      name: "Sample Product 1",
      category: "Electronics",
      quantity: 100,
      reservedQty: 0,
      description: "This is a sample electronics product for testing",
      createdBy: admin.id,
    },
  });

  const product2 = await prisma.product.upsert({
    where: { code: "QC002" },
    update: {},
    create: {
      code: "QC002",
      name: "Sample Product 2",
      category: "Accessories",
      quantity: 50,
      reservedQty: 0,
      description: "This is a sample accessories product for testing",
      createdBy: admin.id,
    },
  });

  const product3 = await prisma.product.upsert({
    where: { code: "QC003" },
    update: {},
    create: {
      code: "QC003",
      name: "Sample Product 3",
      category: "Tools",
      quantity: 25,
      reservedQty: 0,
      description: "This is a sample tools product for testing",
      createdBy: admin.id,
    },
  });

  console.log("Seeding completed!");
  console.log("Users created:");
  console.log("- Admin: admin@example.com / admin123");
  console.log("- User: user@example.com / user123");
  console.log("Products created:");
  console.log("- Sample Product 1 (Electronics) - 100 units");
  console.log("- Sample Product 2 (Accessories) - 50 units");
  console.log("- Sample Product 3 (Tools) - 25 units");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
