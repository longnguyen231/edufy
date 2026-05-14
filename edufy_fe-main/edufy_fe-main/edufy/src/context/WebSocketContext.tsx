"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
    ReactNode,
} from "react";
import { Client, IMessage, StompSubscription } from "@stomp/stompjs";
import { useAuth } from "@/src/hook/useAuth";

interface WebSocketContextType {
    connected: boolean;
    subscribe: <T>(
        topic: string,
        callback: (msg: T) => void
    ) => () => void;
    send: <T>(destination: string, body: T) => void;
    disconnect: () => void;
}

const WebSocketContext = createContext<WebSocketContextType | null>(null);
type ListenerEntry = {
    id: string;
    topic: string;
    handler: (message: IMessage) => void;
    subscription?: StompSubscription;
};
const generateListenerId = () => {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
};
export const WebSocketProvider = ({ children }: { children: ReactNode }) => {
    const { accessToken, user } = useAuth();
    const [connected, setConnected] = useState(false);
    const clientRef = useRef<Client | null>(null);
    const listenersRef = useRef<Map<string, ListenerEntry>>(new Map());
    const clearActiveSubscriptions = useCallback(() => {
        listenersRef.current.forEach((entry) => {
            entry.subscription?.unsubscribe();
            entry.subscription = undefined;
        });
    }, []);
    const disconnect = useCallback(() => {
        if (!clientRef.current) {
            setConnected(false);
            return;
        }
        clearActiveSubscriptions();
        clientRef.current.deactivate();
        clientRef.current = null;
        setConnected(false);
    }, [clearActiveSubscriptions]);
    const attachListener = useCallback((listenerId: string) => {
        const client = clientRef.current;
        const target = listenersRef.current.get(listenerId);
        if (!client || !client.connected || !target) {
            return;
        }
        target.subscription?.unsubscribe();
        target.subscription = client.subscribe(target.topic, target.handler);
    }, []);
    const resubscribeAll = useCallback(() => {
        const client = clientRef.current;
        if (!client || !client.connected) {
            return;
        }
        listenersRef.current.forEach((_, listenerId) => {
            attachListener(listenerId);
        });
    }, [attachListener]);

    useEffect(() => {
        if (typeof window === "undefined") {
            return;
        }
        if (!user || !accessToken) {
            disconnect();
            return;
        }

        const brokerURL = process.env.NEXT_PUBLIC_WS_URL;
        if (!brokerURL) {
            console.warn("Thiếu NEXT_PUBLIC_WS_URL nên không thể khởi tạo STOMP client.");
            return;
        }

        const client = new Client({
            brokerURL,
            connectHeaders: {
                Authorization: "Bearer " + accessToken,
            },
            reconnectDelay: 5000,
            debug: () => { },
        });

        client.onConnect = () => {
            console.log(`${user?.username ?? "Người dùng"} connected`);
            setConnected(true);
            resubscribeAll();
        };

        client.onDisconnect = () => {
            console.log(`${user?.username ?? "Người dùng"} disconnect`);
            clearActiveSubscriptions();
            setConnected(false);
        };

        client.onStompError = (frame) => {
            console.error("⚠️ STOMP error:", frame.headers["message"]);
            if (frame.headers["message"]?.includes("Unauthorized")) {
                disconnect();
            }
        };

        clientRef.current = client;
        client.activate();

        return () => {
            disconnect();
        };
    }, [user, accessToken, disconnect, resubscribeAll, clearActiveSubscriptions]);

    const subscribe = useCallback(<T,>(
        topic: string,
        callback: (msg: T) => void
    ): (() => void) => {
        const normalizedTopic = topic?.trim();
        if (!normalizedTopic) {
            console.warn("Không thể đăng ký STOMP subscription vì topic không hợp lệ.");
            return () => { };
        }

        const listenerId = generateListenerId();
        const handler = (message: IMessage) => {
            try {
                const parsed: T = JSON.parse(message.body);
                callback(parsed);
            } catch (error) {
                console.error("❌ Không thể parse tin nhắn WS:", message.body, error);
            }
        };

        listenersRef.current.set(listenerId, {
            id: listenerId,
            topic: normalizedTopic,
            handler,
        });

        attachListener(listenerId);

        return () => {
            const entry = listenersRef.current.get(listenerId);
            if (!entry) {
                return;
            }
            entry.subscription?.unsubscribe();
            listenersRef.current.delete(listenerId);
        };
    }, [attachListener]);
    const send = useCallback(<T,>(destination: string, body: T) => {
        const client = clientRef.current;
        if (!client || !client.connected) {
            console.warn("Không thể gửi tin nhắn vì STOMP chưa kết nối.");
            return;
        }
        client.publish({
            destination,
            body: JSON.stringify(body),
        });
    }, []);

    return (
        <WebSocketContext.Provider value={{ connected, subscribe, send, disconnect }}>
            {children}
        </WebSocketContext.Provider>
    );
};
export const useWebSocket = (): WebSocketContextType => {
    const ctx = useContext(WebSocketContext);
    if (!ctx)
        throw new Error("useWebSocket must be used inside <WebSocketProvider>");
    return ctx;
};
