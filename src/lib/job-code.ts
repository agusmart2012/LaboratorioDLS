import { prisma } from "./prisma";

export async function generateJobCode(): Promise<string> {
  const last = await prisma.job.findFirst({
    orderBy: { createdAt: "desc" },
    select: { code: true },
  });

  let next = 1;
  if (last?.code) {
    const match = last.code.match(/(\d+)$/);
    if (match) next = parseInt(match[1], 10) + 1;
  }

  return `LAB-${String(next).padStart(4, "0")}`;
}
