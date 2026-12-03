import ConnectionsScreen from "@/components/features/vocabulary/connections/ConnectionsScreen";

export default async function Connections({ params }: { params: Promise<{ wordId: string }> }) {
  const { wordId } = await params;
  return <ConnectionsScreen wordId={wordId} />;
}
