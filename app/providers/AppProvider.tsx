"use client";

import { createContext, useContext, useState, ReactNode } from "react";

export interface Channel {
  name: string;
  url: string;
  logo?: string;
  group?: string;
}

interface AppContextType {
  channel: Channel;
  setChannel: React.Dispatch<React.SetStateAction<Channel>>;
}

const AppContext = createContext<AppContextType | null>(null);

interface AppProviderProps {
  children: ReactNode;
}

export default function AppProvider({ children }: AppProviderProps) {
  const [channel, setChannel] = useState<Channel>({
    name: "",
    url: "",
    logo: "",
    group: "",
  });

  return (
    <AppContext.Provider
      value={{
        channel,
        setChannel,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error("useAppContext must be used inside AppProvider");
  }

  return context;
}
