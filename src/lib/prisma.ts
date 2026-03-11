import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

const prismaClientSingleton = () => {
  let connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL || "";

  // If using Prisma Dev daemon, the URL might start with prisma+postgres://
  // the pg library needs a standard postgres:// or postgresql:// prefix.
  if (connectionString.startsWith("prisma+postgres://")) {
    // Extract the actual database URL from the api_key if possible, 
    // or just fallback to the direct URL. 
    // For simplicity in this environment, we'll try to use DIRECT_URL first.
    console.log("Prisma Proxy detected, ensuring standard connection for pg adapter...");
  }

  const pool = new Pool({ connectionString: connectionString.replace("prisma+postgres://", "postgres://") });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
};

declare global {
  var prismaGlobal: undefined | ReturnType<typeof prismaClientSingleton>;
}

const prisma = globalThis.prismaGlobal ?? prismaClientSingleton();

export const db = prisma;
export default prisma;

if (process.env.NODE_ENV !== "production") globalThis.prismaGlobal = prisma;
