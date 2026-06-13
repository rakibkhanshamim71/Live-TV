import getChannels from "../lib/getChannels";
import Channel from "./Channel";
import Pagination from "./Pagintaion";

interface Props {
  searchParams: Promise<{
    page?: string;
    limit?: string;
    query?: string;
    category?: string;
  }>;
}

export default async function Channels({ searchParams }: Props) {
  // ✅ Await searchParams — required in Next.js 15+
  const resolvedParams = await searchParams;
  const query = resolvedParams?.query ?? "";
  const page = Number(resolvedParams?.page ?? 1);
  const limit = 20;

  const channels = await getChannels({ page, limit, query });

  return (
    <div className="px-2 mt-6 lg:px-8 py-8 space-y-10">
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold">Live Channels</h2>
            <span className="live-badge text-xs">
              <span className="live-dot" />
              ON AIR
            </span>
          </div>
          <button className="text-xs font-semibold text-red-500">
            All Channels →
          </button>
        </div>

        {channels.data.length === 0 ? (
          <div className="text-center text-gray-500 py-20">
            No channels available. Please check back later.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {channels.data.map((channel) => (
              <Channel key={channel.url} {...channel} />
            ))}
          </div>
        )}
      </section>

      <Pagination
        currentPage={channels.currentPage}
        total={channels.total}
        limit={channels.limit}
      />
    </div>
  );
}
