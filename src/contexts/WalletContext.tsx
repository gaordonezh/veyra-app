import { createContext, useContext, useState, type ReactNode } from "react";

import type { Wallet } from "../types";

interface WalletContextValue {
  activeWallet: Wallet | null;
  selectWallet: (wallet: Wallet) => void;
  clearWallet: () => void;
}

const WalletContext = createContext<WalletContextValue | undefined>(undefined);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [activeWallet, setActiveWallet] = useState<Wallet | null>(null);

  function selectWallet(wallet: Wallet) {
    setActiveWallet(wallet);
  }

  function clearWallet() {
    setActiveWallet(null);
  }

  return (
    <WalletContext.Provider
      value={{
        activeWallet,
        selectWallet,
        clearWallet,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);

  if (!context) {
    throw new Error("useWallet debe utilizarse dentro de WalletProvider");
  }

  return context;
}
