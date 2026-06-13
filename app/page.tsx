import Channels from "./components/Channels";
import Player from "./components/Player";

export default function page({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; query: string }>;
}) {
  return (
    <div className="min-w-full">
      <Player />
      <Channels searchParams={searchParams} />
    </div>
  );
}
