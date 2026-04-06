import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { ArrowRight, MessageCircle, Calendar, Users, Briefcase, Star, Heart, User, Infinity as InfinityIcon } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import {
  useGetContact,
  useCreateInteraction,
  getGetContactQueryKey,
  getListContactsQueryKey,
} from "@workspace/api-client-react";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

const createInteractionSchema = z.object({
  notes: z.string().optional(),
  date: z.string().optional()
});

const relationshipConfig = {
  family: { icon: Heart, label: "عائلة", color: "bg-rose-100 text-rose-700 border-rose-200" },
  friend: { icon: Users, label: "صديق", color: "bg-blue-100 text-blue-700 border-blue-200" },
  colleague: { icon: Briefcase, label: "زميل عمل", color: "bg-slate-100 text-slate-700 border-slate-200" },
  mentor: { icon: Star, label: "مرشد", color: "bg-amber-100 text-amber-700 border-amber-200" },
  partner: { icon: User, label: "شريك", color: "bg-purple-100 text-purple-700 border-purple-200" },
  other: { icon: InfinityIcon, label: "أخرى", color: "bg-gray-100 text-gray-700 border-gray-200" },
};

export default function RelationshipDetail() {
  const params = useParams();
  const id = Number(params.id);
  const [isAddInteractionOpen, setIsAddInteractionOpen] = useState(false);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: contact, isLoading } = useGetContact(id, {
    query: { enabled: !!id, queryKey: getGetContactQueryKey(id) }
  });

  const createInteraction = useCreateInteraction({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetContactQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getListContactsQueryKey() });
        setIsAddInteractionOpen(false);
        interactionForm.reset();
        toast({ title: "تم تسجيل التواصل بنجاح" });
      }
    }
  });

  const interactionForm = useForm<z.infer<typeof createInteractionSchema>>({
    resolver: zodResolver(createInteractionSchema),
    defaultValues: {
      notes: "",
      date: new Date().toISOString()
    }
  });

  function onSubmitInteraction(values: z.infer<typeof createInteractionSchema>) {
    createInteraction.mutate({ 
      data: {
        contactId: id,
        ...values
      } 
    });
  }

  function logContactToday() {
    createInteraction.mutate({ 
      data: {
        contactId: id,
        date: new Date().toISOString(),
        notes: "تم التواصل اليوم"
      } 
    });
  }

  if (isLoading) {
    return (
      <div className="flex flex-col min-h-screen pb-24 p-6">
        <Skeleton className="h-12 w-12 rounded-full mb-6" />
        <Skeleton className="h-10 w-2/3 mb-2" />
        <Skeleton className="h-6 w-1/3 mb-8" />
        <Skeleton className="h-64 w-full rounded-[20px]" />
      </div>
    );
  }

  if (!contact) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center">
        <h2 className="text-xl font-bold mb-2">جهة الاتصال غير موجودة</h2>
        <Link href="/relationships">
          <Button variant="outline" className="mt-4 rounded-xl">العودة للعلاقات</Button>
        </Link>
      </div>
    );
  }

  const conf = relationshipConfig[contact.relationshipType as keyof typeof relationshipConfig] || relationshipConfig.other;
  const Icon = conf.icon;

  return (
    <div className="flex flex-col min-h-screen pb-24">
      {/* Header */}
      <div className={`pt-12 px-6 pb-6 text-white rounded-b-[40px] shadow-sm relative overflow-hidden bg-rose-500`}>
        <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
        
        <div className="relative z-10">
          <Link href="/relationships">
            <button className="w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center backdrop-blur-md mb-6 transition-colors">
              <ArrowRight className="w-5 h-5 text-white" />
            </button>
          </Link>
          
          <div className="flex items-center gap-4 mb-4">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center bg-white/20 backdrop-blur-md text-white`}>
              <Icon className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-3xl font-bold mb-1">{contact.name}</h1>
              <div className="flex items-center gap-2">
                <span className="text-xs bg-white/20 px-2 py-0.5 rounded-md backdrop-blur-sm">{conf.label}</span>
              </div>
            </div>
          </div>
          
          <div className="flex gap-2 mt-6">
            <Button 
              className="flex-1 rounded-xl bg-white text-rose-600 hover:bg-white/90"
              onClick={logContactToday}
              disabled={createInteraction.isPending}
            >
              <MessageCircle className="w-4 h-4 ml-2" />
              تواصلت معه اليوم
            </Button>
            <Button 
              variant="outline"
              className="rounded-xl border-white/30 text-white hover:bg-white/10 backdrop-blur-md px-4"
              onClick={() => setIsAddInteractionOpen(true)}
            >
              ملاحظة
            </Button>
          </div>
        </div>
      </div>

      <div className="px-6 mt-6 flex-1 space-y-6">
        {(contact.phone || contact.notes || contact.reminderDays) && (
          <div className="ios-card p-5 space-y-4">
            <h3 className="font-medium text-sm text-muted-foreground">تفاصيل</h3>
            
            {contact.phone && (
              <div>
                <p className="text-xs text-muted-foreground mb-1">رقم الهاتف</p>
                <p className="text-sm font-medium" dir="ltr">{contact.phone}</p>
              </div>
            )}
            
            {contact.reminderDays && contact.reminderDays > 0 && (
              <div>
                <p className="text-xs text-muted-foreground mb-1">تذكير بالتواصل</p>
                <p className="text-sm font-medium">كل {contact.reminderDays} يوم</p>
              </div>
            )}
            
            {contact.notes && (
              <div>
                <p className="text-xs text-muted-foreground mb-1">ملاحظات</p>
                <p className="text-sm">{contact.notes}</p>
              </div>
            )}
          </div>
        )}

        <div>
          <h3 className="font-semibold text-lg mb-4">سجل التواصل</h3>
          
          {contact.interactions?.length === 0 ? (
            <div className="text-center py-8 px-4 ios-card">
              <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-3">
                <Calendar className="w-6 h-6 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground text-sm">لم يتم تسجيل أي تواصل بعد</p>
            </div>
          ) : (
            <div className="space-y-4 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
              <AnimatePresence mode="popLayout">
                {contact.interactions?.map((interaction, index) => (
                  <motion.div
                    key={interaction.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active"
                  >
                    <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-background bg-rose-100 text-rose-600 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                      <MessageCircle className="w-4 h-4" />
                    </div>
                    <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] ios-card p-4">
                      <div className="flex items-center justify-between mb-1">
                        <time className="text-xs font-medium text-rose-600">
                          {format(new Date(interaction.date), 'dd MMM yyyy', { locale: ar })}
                        </time>
                      </div>
                      {interaction.notes && (
                        <p className="text-sm text-muted-foreground mt-2">{interaction.notes}</p>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      {/* Add Interaction Sheet */}
      <Sheet open={isAddInteractionOpen} onOpenChange={setIsAddInteractionOpen}>
        <SheetContent side="bottom" className="rounded-t-[32px] px-6 pt-8 pb-12">
          <SheetHeader className="mb-6 text-right">
            <SheetTitle className="text-2xl font-bold">تسجيل تواصل</SheetTitle>
          </SheetHeader>
          
          <Form {...interactionForm}>
            <form onSubmit={interactionForm.handleSubmit(onSubmitInteraction)} className="space-y-5">
              <FormField
                control={interactionForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>تفاصيل التواصل (اختياري)</FormLabel>
                    <FormControl>
                      <Textarea placeholder="عن ماذا تحدثتم؟" className="rounded-xl bg-muted/50 border-transparent resize-none h-24" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="pt-4">
                <Button type="submit" className="w-full rounded-xl h-12 text-base font-medium shadow-md shadow-rose-500/20 bg-rose-500 hover:bg-rose-600 text-white" disabled={createInteraction.isPending}>
                  {createInteraction.isPending ? "جاري التسجيل..." : "حفظ"}
                </Button>
              </div>
            </form>
          </Form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
