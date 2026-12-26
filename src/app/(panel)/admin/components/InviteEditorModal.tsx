"use client";

import { useState, useActionState } from "react";
import { UserPlus, Mail, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { createUser } from "@/actions/users";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type ActionResponse } from "@/db/types";

export default function InviteEditorModal() {
    const [open, setOpen] = useState(false);

    const inviteAction = async (_prevState: ActionResponse | null, formData: FormData): Promise<ActionResponse | null> => {
        formData.append('role', 'editor');
        try {
            const res = await createUser(formData);
            if (res.success) {
                toast.success("Invitation Transmitted", {
                    description: "Secure protocol initiated. Setup instructions delivered to candidate."
                });
                setOpen(false);
            } else {
                toast.error("Operation Failed", {
                    description: res.error || "Failed to secure invitation link."
                });
            }
            return res;
        } catch (err) {
            console.error("Invite editor error:", err);
            const errRes = { success: false, error: "Critical failure during invitation protocol." };
            toast.error("Operation Failed", {
                description: errRes.error
            });
            return errRes;
        }
    };

    const [, formAction, isPending] = useActionState(inviteAction, null);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm" variant="outline" className="h-8 rounded-lg font-semibold border-primary/20 text-primary hover:bg-primary hover:text-white transition-all cursor-pointer">
                    Invite Editor
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md bg-card rounded-xl border-border/60 shadow-xl p-0 overflow-hidden">
                <div className="bg-primary/5 p-5 border-b border-border/40">
                    <div className="flex items-center gap-3">
                        <div className="size-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                            <UserPlus className="w-5 h-5" />
                        </div>
                        <div>
                            <DialogHeader className="text-left space-y-0.5">
                                <DialogTitle className="panel-section-title m-0">Invite Editor</DialogTitle>
                                <DialogDescription className="panel-meta m-0">
                                    Add a new member to the editorial board.
                                </DialogDescription>
                            </DialogHeader>
                        </div>
                    </div>
                </div>

                <form action={formAction} className="p-5 space-y-4">
                    <div className="space-y-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="fullName" className="panel-label uppercase">Full Name</Label>
                            <div className="relative">
                                <UserPlus className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
                                <Input
                                    id="fullName"
                                    name="fullName"
                                    placeholder="Dr. Alexander Thorne"
                                    required
                                    disabled={isPending}
                                    className="h-9 pl-9 rounded-lg"
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="email" className="panel-label uppercase">Email Address</Label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
                                <Input
                                    id="email"
                                    name="email"
                                    type="email"
                                    placeholder="thorne@ijitest.org"
                                    required
                                    disabled={isPending}
                                    className="h-9 pl-9 rounded-lg"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="pt-2 flex flex-col gap-2">
                        <Button
                            type="submit"
                            disabled={isPending}
                            className="h-9 w-full btn-primary font-semibold rounded-lg shadow-sm cursor-pointer"
                        >
                            {isPending ? (
                                <>Sending Invite <Loader2 className="ml-2 w-4 h-4 animate-spin" /></>
                            ) : (
                                <>Send Invitation <ShieldCheck className="ml-2 w-4 h-4" /></>
                            )}
                        </Button>
                        <p className="panel-meta text-center m-0">
                            The recipient will receive a setup link via email.
                        </p>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
