import 'dotenv/config';
import { prisma, disconnectDatabase } from '../src/database/prisma.js';
import { seedForumDemoPosts } from '../src/modules/forum/forum.seed.js';
import { seedKnowledgeContent } from '../src/modules/knowledge/knowledge.seed.js';
import { seedLumeContent } from '../src/modules/lume/lume.seed.js';
import { seedReminderContents } from '../src/modules/reminders/reminders.seed.js';
import { seedThreatsData } from '../src/modules/threats/threats.seed.js';
import { seedEducationContent } from '../src/modules/tracks/tracks.seed.js';
import {
  generateRecoveryKey,
  hashPassword,
  hashRecoveryKey,
} from '../src/shared/utils/crypto.js';

const DEMO_PARTICIPANT_AVATAR = 'demo.participante';
const DEMO_PARTICIPANT_PASS = 'AuraDemo2026!';

const DEMO_ANALYST_AVATAR = 'demo.analista';
const DEMO_ANALYST_PASS = 'AuraAnalista2026!';

async function resetUserWorkspace(userId: string): Promise<void> {
  await prisma.$transaction([
    prisma.forumModerationEvent.deleteMany({ where: { userId } }),
    prisma.forumReport.deleteMany({ where: { reporterId: userId } }),
    prisma.forumComment.deleteMany({ where: { authorId: userId } }),
    prisma.forumPost.deleteMany({ where: { authorId: userId } }),
    prisma.userReminderLog.deleteMany({ where: { userId } }),
    prisma.userReminderPreference.deleteMany({ where: { userId } }),
    prisma.safetyCheck.deleteMany({ where: { userId } }),
    prisma.behavioralAssessment.deleteMany({ where: { userId } }),
    prisma.behavioralEvent.deleteMany({ where: { userId } }),
    prisma.behavioralConsent.deleteMany({ where: { userId } }),
    prisma.agentMessage.deleteMany({
      where: { conversation: { userId } },
    }),
    prisma.agentConversation.deleteMany({ where: { userId } }),
    prisma.userHierarchyHistory.deleteMany({ where: { userId } }),
    prisma.userKnowledgeBadge.deleteMany({ where: { userId } }),
    prisma.userPillQuizAttempt.deleteMany({ where: { userId } }),
    prisma.userPillRead.deleteMany({ where: { userId } }),
    prisma.userPointLedger.deleteMany({ where: { userId } }),
    prisma.session.deleteMany({ where: { userId } }),
  ]);
}

async function ensureDemoAccount(options: {
  avatarName: string;
  password: string;
  role: 'participant' | 'analyst';
  hideFromRanking: boolean;
}) {
  const passwordHash = await hashPassword(options.password);
  const recoveryKey = generateRecoveryKey();
  const recoveryKeyHash = await hashRecoveryKey(recoveryKey);

  const existing = await prisma.user.findUnique({
    where: { avatarName: options.avatarName },
    select: { id: true },
  });

  if (existing) {
    await resetUserWorkspace(existing.id);
    await prisma.user.update({
      where: { id: existing.id },
      data: {
        passwordHash,
        recoveryKeyHash,
        role: options.role,
      },
    });
    await prisma.userPreferences.upsert({
      where: { userId: existing.id },
      create: {
        userId: existing.id,
        hideFromRanking: options.hideFromRanking,
      },
      update: {
        themeMode: 'light',
        fontSize: 'medium',
        contrastMode: 'normal',
        reducedMotion: false,
        lineSpacing: 'normal',
        letterSpacing: 'normal',
        paragraphSpacing: 'normal',
        simplifiedLanguage: false,
        captionsEnabled: false,
        screenReaderOptimized: false,
        keyboardNavigation: false,
        enhancedFocus: false,
        hideFromRanking: options.hideFromRanking,
      },
    });
    return { id: existing.id, avatarName: options.avatarName, role: options.role };
  }

  const created = await prisma.user.create({
    data: {
      avatarName: options.avatarName,
      passwordHash,
      recoveryKeyHash,
      role: options.role,
      preferences: {
        create: {
          hideFromRanking: options.hideFromRanking,
        },
      },
    },
    select: { id: true, avatarName: true, role: true },
  });

  return created;
}

async function main(): Promise<void> {
  await seedLumeContent(prisma);
  const knowledge = await seedKnowledgeContent(prisma);
  const education = await seedEducationContent(prisma);
  await seedThreatsData(prisma);
  await seedReminderContents(prisma);
  await seedForumDemoPosts(prisma);

  const participant = await ensureDemoAccount({
    avatarName: DEMO_PARTICIPANT_AVATAR,
    password: DEMO_PARTICIPANT_PASS,
    role: 'participant',
    hideFromRanking: false,
  });

  const analyst = await ensureDemoAccount({
    avatarName: DEMO_ANALYST_AVATAR,
    password: DEMO_ANALYST_PASS,
    role: 'analyst',
    hideFromRanking: true,
  });

  console.log(
    JSON.stringify({
      ok: true,
      knowledge,
      education,
      demoAccountsReady: [
        { avatarName: participant.avatarName, role: participant.role },
        { avatarName: analyst.avatarName, role: analyst.role },
      ],
    })
  );
}

main()
  .catch((error) => {
    console.error('Erro ao preparar ambiente de demonstração:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
