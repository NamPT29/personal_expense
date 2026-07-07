import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

// Quản lý instance Prisma Client singleton để tối ưu kết nối và tương thích với Prisma 7 + MySQL (thông qua mariadb adapter)
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

let prismaInstance: PrismaClient;

// Prisma MariaDB adapter nhận chuỗi connection bắt đầu bằng mariadb://
const connectionString = process.env.DATABASE_URL?.replace("mysql://", "mariadb://") || "";

if (process.env.NODE_ENV === "production") {
  const adapter = new PrismaMariaDb(connectionString);
  prismaInstance = new PrismaClient({ adapter });
} else {
  if (!globalForPrisma.prisma) {
    const adapter = new PrismaMariaDb(connectionString);
    globalForPrisma.prisma = new PrismaClient({
      adapter,
      log: ["query", "error", "warn"],
    });
  }
  prismaInstance = globalForPrisma.prisma;
}

export const prisma = prismaInstance;
