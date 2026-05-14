import "../styles/globals.css";
import type { Metadata } from "next";
import { Toaster } from "sonner";

import { ClientWrapper, Providers, ProvidersStore } from "../providers";
import { WebSocketProvider } from "../context/WebSocketContext";
import { ChatProvider } from "@/src/context/ChatContext";
import { ConfirmProvider } from "@/src/context/ConfirmContext";
import ChatFloatingPanel from "@/src/component/chat/ChatFloatingPanel";


export const metadata: Metadata = {
  title: "Edufy",
  description: "Premium fashion collection with elegant designs and superior quality",
};

const RootLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <html
      lang="en"
      suppressHydrationWarning
    >
      <body className="font-sans antialiased">
        <Providers>
          <ProvidersStore>
            <WebSocketProvider>
              <ChatProvider>
                <ConfirmProvider>
                  <ClientWrapper>
                    {children}
                    <ChatFloatingPanel />
                    <Toaster richColors position="top-center" />
                  </ClientWrapper>
                </ConfirmProvider>
              </ChatProvider>
            </WebSocketProvider>
          </ProvidersStore>
        </Providers>
      </body>
    </html>
  );
};

export default RootLayout;
