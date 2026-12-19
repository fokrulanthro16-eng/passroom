import { Suspense } from "react";
import { RoomClient } from "@/components/RoomClient";

interface RoomPageProps {
  params: Promise<{ code: string }>;
}

export default async function RoomPage({ params }: RoomPageProps) {
  const { code } = await params;

  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#F7F6F2] flex items-center justify-center text-[14px] text-[#63625E]">
          Opening room...
        </div>
      }
    >
      <RoomClient code={code} />
    </Suspense>
  );
}
