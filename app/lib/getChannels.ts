import { parseM3U } from "./parseM3U";

export interface Channel {
  name: string;
  url: string;
  logo?: string;
  group?: string;
}

export interface ChannelsResponse {
  total: number;
  skip: number;
  limit: number;
  currentPage: number;
  totalPages: number;
  hasMore: boolean;
  data: Channel[];
}

interface GetChannelsOptions {
  page?: number;
  limit?: number;

  query?: string;
}

export default async function getChannels({
  page = 1,
  limit = 20,
  query,
}: GetChannelsOptions = {}): Promise<ChannelsResponse> {
  try {
    const response = await fetch(process.env.IPTV_URL!, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch playlist: ${response.status}`);
    }

    const content = await response.text();
    let channels = parseM3U(content);

    // Filter before pagination so totals are accurate
    if (query?.trim()) {
      const q = query.trim().toLowerCase();
      channels = channels.filter(
        (ch) =>
          ch.name.toLowerCase().includes(q) ||
          ch.group?.toLowerCase().includes(q),
      );
    }

    const skip = (page - 1) * limit;

    return {
      total: channels.length,
      skip,
      limit,
      currentPage: page,
      totalPages: Math.ceil(channels.length / limit),
      hasMore: skip + limit < channels.length,
      data: channels.slice(skip, skip + limit),
    };
  } catch (error) {
    console.error("getChannels error:", error);
    return {
      total: 0,
      skip: 0,
      limit,
      currentPage: 1,
      totalPages: 0,
      hasMore: false,
      data: [],
    };
  }
}
