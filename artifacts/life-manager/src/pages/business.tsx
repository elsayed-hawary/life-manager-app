import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Plus, Briefcase, TrendingUp, TrendingDown, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import {
  useListProjects,
  useCreateProject,
  getListProjectsQueryKey,
  ProjectStatus,
} from "@workspace/api-client-react";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

const createProjectSchema = z.object({
  name: z.string().min(2, "اسم المشروع مطلوب"),
  description: z.string().optional(),
  status: z.enum(["active", "paused", "completed"]).default("active")
});

const statusConfig = {
  active: { label: "نشط", color: "bg-emerald-100 text-emerald-700" },
  paused: { label: "مؤقت", color: "bg-amber-100 text-amber-700" },
  completed: { label: "مكتمل", color: "bg-blue-100 text-blue-700" },
};

export default function Business() {
  const [isAddSheetOpen, setIsAddSheetOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: projects, isLoading: projectsLoading } = useListProjects({
    query: { queryKey: getListProjectsQueryKey() }
  });

  const createProject = useCreateProject({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProjectsQueryKey() });
        setIsAddSheetOpen(false);
        addForm.reset();
        toast({ title: "تم إضافة المشروع بنجاح" });
      }
    }
  });

  const addForm = useForm<z.infer<typeof createProjectSchema>>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      name: "",
      description: "",
      status: "active"
    }
  });

  function onSubmitAdd(values: z.infer<typeof createProjectSchema>) {
    createProject.mutate({ data: values });
  }

  const totalProfit = projects?.reduce((acc, curr) => acc + curr.profit, 0) || 0;

  return (
    <div className="flex flex-col min-h-screen pb-24">
      {/* Header */}
      <div className="pt-12 px-6 pb-6 bg-slate-900 text-white rounded-b-[40px] shadow-sm relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none" />
        <div className="flex items-center justify-between relative z-10">
          <div>
            <h1 className="text-3xl font-bold mb-1">الأعمال والاستثمار</h1>
            <p className="text-slate-300 text-sm">تتبع مشاريعك واستثماراتك</p>
          </div>
          <Button 
            size="icon" 
            className="rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border-0"
            onClick={() => setIsAddSheetOpen(true)}
          >
            <Plus className="w-5 h-5" />
          </Button>
        </div>

        {/* Global Stats */}
        <div className="mt-8 relative z-10">
          <div className="bg-white/10 rounded-2xl p-5 backdrop-blur-sm">
            <p className="text-xs text-slate-300 mb-1">إجمالي الأرباح</p>
            <div className="flex items-center gap-2">
              <span className="text-3xl font-bold" dir="ltr">${projectsLoading ? <Skeleton className="h-8 w-24 bg-white/20 inline-block" /> : totalProfit.toLocaleString()}</span>
              {totalProfit > 0 && <TrendingUp className="w-5 h-5 text-emerald-400" />}
              {totalProfit < 0 && <TrendingDown className="w-5 h-5 text-rose-400" />}
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 mt-6 flex-1 space-y-4">
        {projectsLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full rounded-[20px]" />
            <Skeleton className="h-32 w-full rounded-[20px]" />
          </div>
        ) : projects?.length === 0 ? (
          <div className="text-center py-12 px-4">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <Briefcase className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground mb-2">لا توجد مشاريع</h3>
            <p className="text-muted-foreground text-sm">أضف مشروعك الأول للبدء في تتبع موارده المالية</p>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            <div className="grid grid-cols-1 gap-4">
              {projects?.map((project) => {
                const conf = statusConfig[project.status as keyof typeof statusConfig];
                const isProfitable = project.profit >= 0;
                
                return (
                  <motion.div
                    key={project.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                  >
                    <Link href={`/business/${project.id}`} className="block">
                      <div className="ios-card p-5 block">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h3 className="font-semibold text-lg">{project.name}</h3>
                            <span className={`text-xs px-2 py-1 rounded-md inline-block mt-1 ${conf.color}`}>
                              {conf.label}
                            </span>
                          </div>
                          <div className="bg-muted w-8 h-8 rounded-full flex items-center justify-center">
                            <ArrowRight className="w-4 h-4 text-muted-foreground" />
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-border/50">
                          <div>
                            <p className="text-[10px] text-muted-foreground mb-1">المداخيل</p>
                            <p className="text-sm font-semibold text-emerald-600" dir="ltr">${project.totalIncome.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-[10px] text-muted-foreground mb-1">المصاريف</p>
                            <p className="text-sm font-semibold text-rose-600" dir="ltr">${project.totalExpenses.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-[10px] text-muted-foreground mb-1">الربح</p>
                            <p className={`text-sm font-bold ${isProfitable ? 'text-emerald-600' : 'text-rose-600'}`} dir="ltr">
                              ${project.profit.toLocaleString()}
                            </p>
                          </div>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </AnimatePresence>
        )}
      </div>

      {/* Add Project Sheet */}
      <Sheet open={isAddSheetOpen} onOpenChange={setIsAddSheetOpen}>
        <SheetContent side="bottom" className="rounded-t-[32px] h-[85vh] sm:h-auto sm:max-h-[90vh] overflow-y-auto px-6 pt-8 pb-12">
          <SheetHeader className="mb-6 text-right">
            <SheetTitle className="text-2xl font-bold">إضافة مشروع جديد</SheetTitle>
          </SheetHeader>
          
          <Form {...addForm}>
            <form onSubmit={addForm.handleSubmit(onSubmitAdd)} className="space-y-5">
              <FormField
                control={addForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>اسم المشروع</FormLabel>
                    <FormControl>
                      <Input placeholder="مثال: متجر الكتروني" className="rounded-xl bg-muted/50 border-transparent h-12" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={addForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>الوصف (اختياري)</FormLabel>
                    <FormControl>
                      <Textarea className="rounded-xl bg-muted/50 border-transparent resize-none h-20" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={addForm.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>الحالة</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="rounded-xl bg-muted/50 border-transparent h-12" dir="rtl">
                          <SelectValue placeholder="اختر الحالة" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent dir="rtl">
                        <SelectItem value="active">نشط</SelectItem>
                        <SelectItem value="paused">مؤقت</SelectItem>
                        <SelectItem value="completed">مكتمل</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="pt-4 pb-8">
                <Button type="submit" className="w-full rounded-xl h-12 text-base font-medium shadow-md shadow-slate-900/20 bg-slate-900 hover:bg-slate-800 text-white" disabled={createProject.isPending}>
                  {createProject.isPending ? "جاري الإضافة..." : "إضافة المشروع"}
                </Button>
              </div>
            </form>
          </Form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
