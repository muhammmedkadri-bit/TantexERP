import prisma from "../src/lib/prisma";
import fs from "fs";
import path from "path";

async function applyTriggers() {
    const triggersSqlPath = path.join(process.cwd(), "prisma/migrations/triggers.sql");
    const sql = fs.readFileSync(triggersSqlPath, "utf8");

    try {
        // Split the SQL by segments if needed, but Prisma $executeRaw can take a whole script 
        // depending on the database. PostgreSQL usually handles multiple statements.
        // However, it's safer to execute separately if possible, but triggers.sql is small.
        await prisma.$executeRawUnsafe(sql);
        console.log("✅ Triggers applied successfully.");
    } catch (error) {
        console.error("❌ Error applying triggers:", error);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

applyTriggers();
