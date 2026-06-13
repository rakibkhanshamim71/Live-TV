interface Channel {
  name: string;
  url: string;
  logo?: string;
  group?: string;
}

export function parseM3U(content: string): Channel[] {
  const lines = content.split("\n");
  const channels: Channel[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (!line.startsWith("#EXTINF")) continue;

    const name = line.split(",").pop()?.trim() ?? "Unknown";

    const logoMatch = line.match(/tvg-logo="([^"]*)"/);
    const groupMatch = line.match(/group-title="([^"]*)"/);

    const url = lines[i + 1]?.trim();

    if (!url?.startsWith("http")) continue;

    channels.push({
      name,
      url,
      logo: logoMatch?.[1],
      group: groupMatch?.[1],
    });
  }

  return channels;
}
