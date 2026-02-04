"use client";

import { Button } from "@/components/ui/button";
import { signIn } from "@/lib/auth-client";
import { Linkedin } from "lucide-react";

export function LinkedInConnectButton({ text = "Connect" }: { text?: string }) {
    const handleConnect = async () => {
        await signIn.social({
            provider: "linkedin",
            callbackURL: window.location.origin + "/settings",
        });
    };

    return (
        <Button 
            size="sm" 
            onClick={handleConnect}
            className="bg-blue-600 hover:bg-blue-700 text-white gap-2"
        >
            <Linkedin className="w-4 h-4" />
            {text}
        </Button>
    );
}
