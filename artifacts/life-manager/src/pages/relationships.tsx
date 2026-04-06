import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Plus, Users, ArrowRight, Phone, Calendar, Heart, User, Briefcase, Star, Infinity as InfinityIcon } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format, differenceInDays } from "date-fns";
import { ar } from "date-fns/locale";

import {
  useListContacts,
  useCreateContact,
  getListContactsQueryKey,
} from "@workspace/api-client-react";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

const createContactSchema = z.object({
  name: z.string().min(2, "الاسم مطلوب"),
  relationshipType: z.enum(["family", "friend", "colleague", "mentor", "partner", "other"]),
  phone: z.string().optional(),
  notes: z.string().optional(),
  reminderDays: z.coerce.number().optional()
});

const relationshipConfig = {
  family: { icon: Heart, label: "عائلة", color: "bg-rose-100 text-rose-700 border-rose-200" },
  friend: { icon: Users, label: "صديق", color: "bg-blue-100 text-blue-700 border-blue-200" },
  colleague: { icon: Briefcase, label: "زميل عمل", color: "bg-slate-100 text-slate-700 border-slate-200" },
  mentor: { icon: Star, label: "مرشد", color: "bg-amber-100 text-amber-700 border-amber-200" },
  partner: { icon: User, label: "شريك", color: "bg-purple-100 text-purple-700 border-purple-200" },
  other: { icon: InfinityIcon, label: "أخرى", color: "bg-gray-100 text-gray-700 border-gray-200" },
};

export default function Relationships() {
  const [isAddSheetOpen, setIsAddSheetOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: contacts, isLoading: contactsLoading } = useListContacts({
    query: { queryKey: getListContactsQueryKey() }
  });

  const createContact = useCreateContact({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListContactsQueryKey() });
        setIsAddSheetOpen(false);
        addForm.reset();
        toast({ title: "تم إضافة جهة الاتصال بنجاح" });
      }
    }
  });

  const addForm = useForm<z.infer<typeof createContactSchema>>({
    resolver: zodResolver(createContactSchema),
    defaultValues: {
      name: "",
      relationshipType: "friend",
      phone: "",
      notes: "",
      reminderDays: 30
    }
  });

  function onSubmitAdd(values: z.infer<typeof createContactSchema>) {
    createContact.mutate({ data: values });
  }

  return (
    <div className="flex flex-col min-h-screen pb-24">
      {/* Header */}
      <div className="pt-12 px-6 pb-6 bg-rose-500 text-white rounded-b-[40px] shadow-sm relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
        <div className="flex items-center justify-between relative z-10">
          <div>
            <h1 className="text-3xl font-bold mb-1">العلاقات</h1>
            <p className="text-rose-100 text-sm">حافظ على تواصلك مع من يهمك أمرهم</p>
          </div>
          <Button 
            size="icon" 
            className="rounded-full bg-white/20 hover:bg-white/30 text-white backdrop-blur-md border-0"
            onClick={() => setIsAddSheetOpen(true)}
          >
            <Plus className="w-5 h-5" />
          </Button>
        </div>

        <div className="mt-6 flex items-center justify-between bg-white/10 rounded-2xl p-4 backdrop-blur-sm relative z-10">
          <div>
            <p className="text-xs text-rose-100 mb-1">جهات الاتصال</p>
            <div className="text-2xl font-bold">{contactsLoading ? <Skeleton className="h-8 w-12 bg-white/20" /> : contacts?.length || 0}</div>
          </div>
          <Users className="w-8 h-8 text-rose-200 opacity-50" />
        </div>
      </div>

      <div className="px-6 mt-6 flex-1 space-y-4">
        {contactsLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-24 w-full rounded-[20px]" />
            <Skeleton className="h-24 w-full rounded-[20px]" />
          </div>
        ) : contacts?.length === 0 ? (
          <div className="text-center py-12 px-4">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground mb-2">لا توجد جهات اتصال</h3>
            <p className="text-muted-foreground text-sm">أضف الأشخاص المهمين في حياتك للبقاء على تواصل دائم</p>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            <div className="grid grid-cols-1 gap-3">
              {contacts?.map((contact) => {
                const conf = relationshipConfig[contact.relationshipType as keyof typeof relationshipConfig] || relationshipConfig.other;
                const Icon = conf.icon;
                
                // Check if needs reminder
                let needsReminder = false;
                if (contact.reminderDays && contact.reminderDays > 0) {
                  const lastContact = contact.lastContactedAt ? new Date(contact.lastContactedAt) : new Date(contact.createdAt);
                  const daysSince = differenceInDays(new Date(), lastContact);
                  needsReminder = daysSince >= contact.reminderDays;
                }

                return (
                  <motion.div
                    key={contact.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                  >
                    <Link href={`/relationships/${contact.id}`} className="block">
                      <div className={`ios-card p-4 flex items-center gap-4 transition-all duration-300 ${needsReminder ? 'ring-2 ring-rose-300 ring-offset-2' : ''}`}>
                        <div className={`w-12 h-12 rounded-full shrink-0 flex items-center justify-center ${conf.color}`}>
                          <Icon className="w-6 h-6" />
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-base truncate">{contact.name}</h3>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-md">{conf.label}</span>
                            {contact.lastContactedAt && (
                              <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {format(new Date(contact.lastContactedAt), 'dd MMM', { locale: ar })}
                              </span>
                            )}
                          </div>
                        </div>

                        {needsReminder && (
                          <div className="w-3 h-3 bg-rose-500 rounded-full animate-pulse" />
                        )}
                        
                        <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </AnimatePresence>
        )}
      </div>

      {/* Add Contact Sheet */}
      <Sheet open={isAddSheetOpen} onOpenChange={setIsAddSheetOpen}>
        <SheetContent side="bottom" className="rounded-t-[32px] h-[85vh] sm:h-auto sm:max-h-[90vh] overflow-y-auto px-6 pt-8 pb-12">
          <SheetHeader className="mb-6 text-right">
            <SheetTitle className="text-2xl font-bold">إضافة جهة اتصال</SheetTitle>
          </SheetHeader>
          
          <Form {...addForm}>
            <form onSubmit={addForm.handleSubmit(onSubmitAdd)} className="space-y-5">
              <FormField
                control={addForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>الاسم</FormLabel>
                    <FormControl>
                      <Input placeholder="اسم الشخص" className="rounded-xl bg-muted/50 border-transparent h-12" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={addForm.control}
                  name="relationshipType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>العلاقة</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="rounded-xl bg-muted/50 border-transparent h-12" dir="rtl">
                            <SelectValue placeholder="اختر العلاقة" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent dir="rtl">
                          {Object.entries(relationshipConfig).map(([key, conf]) => (
                            <SelectItem key={key} value={key}>
                              <div className="flex items-center gap-2">
                                <conf.icon className="w-4 h-4 text-muted-foreground" />
                                <span>{conf.label}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={addForm.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>رقم الهاتف (اختياري)</FormLabel>
                      <FormControl>
                        <Input type="tel" className="rounded-xl bg-muted/50 border-transparent h-12" dir="ltr" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={addForm.control}
                name="reminderDays"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>تذكير بالتواصل كل (أيام)</FormLabel>
                    <FormControl>
                      <Input type="number" min="0" placeholder="0 لإلغاء التذكير" className="rounded-xl bg-muted/50 border-transparent h-12" dir="ltr" {...field} />
                    </FormControl>
                    <p className="text-[10px] text-muted-foreground mt-1">اتركها 0 إذا لم تكن تريد تذكيراً</p>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={addForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ملاحظات (اختياري)</FormLabel>
                    <FormControl>
                      <Textarea placeholder="معلومات تهمك عن هذا الشخص..." className="rounded-xl bg-muted/50 border-transparent resize-none h-20" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="pt-4 pb-8">
                <Button type="submit" className="w-full rounded-xl h-12 text-base font-medium shadow-md shadow-rose-500/20 bg-rose-500 hover:bg-rose-600 text-white" disabled={createContact.isPending}>
                  {createContact.isPending ? "جاري الإضافة..." : "حفظ"}
                </Button>
              </div>
            </form>
          </Form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
