const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  // Get admin user
  const adminUser = await prisma.user.findFirst({
    where: { role: "ADMIN" },
  });

  if (!adminUser) {
    console.log("No admin user found. Please create an admin user first.");
    return;
  }

  console.log("Found admin user:", adminUser.email);

  // Sample products
  const products = [
    {
      code: "QC001",
      name: "Widget A",
      category: "Electronics",
      quantity: 100,
      description: "High-quality electronic widget for testing purposes",
      userId: adminUser.id,
    },
    {
      code: "QC002",
      name: "Component B",
      category: "Hardware",
      quantity: 50,
      description: "Durable hardware component with excellent performance",
      userId: adminUser.id,
    },
    {
      code: "QC003",
      name: "Tool C",
      category: "Tools",
      quantity: 25,
      description: "Professional-grade tool for industrial applications",
      userId: adminUser.id,
    },
  ];

  console.log("Creating sample products...");

  for (const product of products) {
    try {
      const created = await prisma.product.create({
        data: product,
      });
      console.log("Created product:", created.name);
    } catch (error) {
      console.log("Product might already exist:", product.name);
    }
  }

  console.log("Seed completed!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
