import { revalidateTag } from "next/cache";
import { handleRevalidateRequest } from "@/lib/revalidate-handler";

export async function POST(request: Request) {
  return handleRevalidateRequest(request, {
    secret: process.env.REVALIDATE_SECRET,
    revalidateTagFn: (tag, profile) => revalidateTag(tag, profile),
  });
}
