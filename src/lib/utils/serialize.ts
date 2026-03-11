import { Prisma } from "@prisma/client";

/**
 * Recursively converts Prisma Decimal objects to numbers and Date objects to strings/dates.
 */
export function serialize<T>(data: T): T {
    if (data === null || data === undefined) {
        return data;
    }

    // Handle Arrays
    if (Array.isArray(data)) {
        return data.map((item) => serialize(item)) as unknown as T;
    }

    // Handle Primitives and Booleans
    if (typeof data !== "object") {
        return data;
    }

    // Handle Dates
    if (data instanceof Date) {
        return data as unknown as T;
    }

    // Handle Prisma Decimal (instanceof check and duck typing)
    if (data instanceof Prisma.Decimal || (data as any).d !== undefined && (data as any).s !== undefined && (data as any).e !== undefined) {
        return Number(data) as unknown as T;
    }

    // Handle Objects
    const result: any = {};
    for (const key in data) {
        if (Object.prototype.hasOwnProperty.call(data, key)) {
            result[key] = serialize(data[key]);
        }
    }

    return result;
}
