// prisma/seed.ts
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  console.log("Seed: creando license A-I con topics y preguntas...");

  const license = await prisma.license.upsert({
    where: { code: "A-I" },
    update: {},
    create: {
      code: "A-I",
      name: "Licencia A-I",
      description: "Licencia A-I - vehículos livianos",
    },
  });

  const topics = ["Señales", "Normas", "Documentos"].map((name) => ({ name }));

  for (const t of topics) {
    const topic = await prisma.topic.create({
      data: {
        name: t.name,
        licenseId: license.id,
      },
    });

    // crear 5 preguntas de ejemplo por topic
    for (let i = 1; i <= 5; i++) {
      const q = await prisma.question.create({
        data: {
          text: `${t.name} - Pregunta de ejemplo ${i}`,
          topicId: topic.id,
        },
      });

      await prisma.option.createMany({
        data: [
          { text: "Opción A", isCorrect: i % 4 === 0, questionId: q.id },
          { text: "Opción B", isCorrect: i % 4 === 1, questionId: q.id },
          { text: "Opción C", isCorrect: i % 4 === 2, questionId: q.id },
          { text: "Opción D", isCorrect: i % 4 === 3, questionId: q.id },
        ],
      });
    }
  }

  // crear admin
  const admin = await prisma.user.upsert({
    where: { accessCode: "ADMIN001" },
    update: {},
    create: {
      name: "Admin",
      accessCode: "ADMIN001",
      isAdmin: true,
    },
  });

  console.log("Seed completado. Admin accessCode:", admin.accessCode);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
