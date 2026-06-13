"use client";
import { useAppContext } from "../providers/AppProvider";
import ReusableImage from "./ReusableImage";

interface Channel {
  name: string;
  url: string;
  logo?: string;
  group?: string;
}

export default function Channel({ name, group, logo, url }: Channel) {
  const { channel: appChannel, setChannel } = useAppContext();
  return (
    <div
      onClick={() => {
        setChannel({
          ...appChannel,
          name,
          group,
          logo,
          url,
        });
      }}
      className="group rounded-xl overflow-hidden border cursor-pointer bg-zinc-900 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
      style={{
        borderColor: "rgba(220,20,60,.25)",
      }}
    >
      <div className="relative h-37.5 overflow-hidden">
        {logo ? (
          <div className="h-full w-full transition-transform duration-500 group-hover:scale-110">
            <ReusableImage src={logo} alt={name} width={300} height={150} />
          </div>
        ) : (
          <div className="w-full h-full bg-zinc-800" />
        )}

        {/* Overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all duration-300" />

        {/* Live Badge */}
        <div className="absolute top-2 left-2 z-20">
          <span className="flex items-center gap-1 rounded-full bg-red-600 px-2 py-1 text-[10px] font-semibold text-white">
            <span className="h-2 w-2 rounded-full bg-white animate-pulse"></span>
            LIVE
          </span>
        </div>

        {/* Play Button */}
        <div className="absolute inset-0 z-20 flex items-center justify-center opacity-0 scale-75 transition-all duration-300 group-hover:opacity-100 group-hover:scale-100">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-600/90 backdrop-blur-sm shadow-lg">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="white">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
        </div>
      </div>

      <div className="p-3!">
        <h3 className="truncate text-sm font-semibold text-white">{name}</h3>

        {group && (
          <p className="mt-1 truncate text-xs text-zinc-400">{group}</p>
        )}
      </div>
    </div>
  );
}
