import { NextResponse } from "next/server";
import { generateNextDocumentNumber, previewNextDocumentNumber } from "@/lib/actions/numbering";
import prisma from "@/lib/prisma";

export async function GET() {
    const before = await prisma.documentSetting.findUnique({ where: { type: "OFFER" } });
    const preview = await previewNextDocumentNumber("OFFER");
    const generated = await generateNextDocumentNumber("OFFER");
    const after = await prisma.documentSetting.findUnique({ where: { type: "OFFER" } });

    return NextResponse.json({
        before,
        preview,
        generated,
        after
    });
}
