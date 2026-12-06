import 'dotenv/config';
import { prisma, disconnectDatabase } from '../src/database/prisma.js';
import { seedForumDemoPosts } from '../src/modules/forum/forum.seed.js';
import { seedKnowledgeContent } from '../src/modules/knowledge/knowledge.seed.js';
import { seedLumeContent } from '../src/modules/lume/lume.seed.js';
import { seedReminderContents } from '../src/modules/reminders/reminders.seed.js';
import { seedThreatsData } from '../src/modules/threats/threats.seed.js';
import { seedEducationContent } from '../src/modules/tracks/tracks.seed.js';

async function main(): Promise<void> {
  const lumeSummary = await seedLumeContent(prisma);
  const knowledgeSummary = await seedKnowledgeContent(prisma);
  const educationSummary = await seedEducationContent(prisma);
  await seedThreatsData(prisma);
  await seedReminderContents(prisma);
  await seedForumDemoPosts(prisma);

  console.log(
    'Seed completo executado com sucesso:',
    JSON.stringify({
      lume: lumeSummary,
      knowledge: knowledgeSummary,
      education: educationSummary,
      prompt3ModulesSeeded: true,
    })
  );
}

main()
  .catch((error) => {
    console.error('Erro ao executar seed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
