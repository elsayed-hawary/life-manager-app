import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { Plus, CheckCircle2, PlayCircle, BookOpen, PenTool, Dumbbell } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import {
  useListTasks,
  useCreateTask,
  useUpdateTask,
  useGetTaskStats,
  getListTasksQueryKey,
  getGetTaskStatsQueryKey,
  TaskType,
  TaskStatus
} from "@workspace/api-client-react";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

const createTaskSchema = z.object({
  title: z.string().min(2, "العنوان مطلوب"),
  description: z.string().optional(),
  benefit: z.string().optional(),
  type: z.enum(["video", "reading", "writing", "practice"])
});

const completeTaskSchema = z.object({
  actualResult: z.string().min(2, "النتيجة الفعلية مطلوبة"),
  whatLearned: z.string().optional(),
  notes: z.string().optional()
});

const typeConfig = {
  video: { icon: PlayCircle, label: "فيديو", color: "bg-blue-100 text-blue-700" },
  reading: { icon: BookOpen, label: "قراءة", color: "bg-purple-100 text-purple-700" },
  writing: { icon: PenTool, label: "كتابة", color: "bg-amber-100 text-amber-700" },
  practice: { icon: Dumbbell, label: "تطبيق", color: "bg-emerald-100 text-emerald-700" },
};

export default function SelfDevelopment() {
  const [activeTab, setActiveTab] = useState<"pending" | "completed">("pending");
  const [isAddSheetOpen, setIsAddSheetOpen] = useState(false);
  const [completingTask, setCompletingTask] = useState<number | null>(null);

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: tasks, isLoading: tasksLoading } = useListTasks({ status: activeTab }, {
    query: { queryKey: getListTasksQueryKey({ status: activeTab }) }
  });

  const { data: stats, isLoading: statsLoading } = useGetTaskStats({
    query: { queryKey: getGetTaskStatsQueryKey() }
  });

  const createTask = useCreateTask({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTaskStatsQueryKey() });
        setIsAddSheetOpen(false);
        addForm.reset();
        toast({ title: "تم إضافة المهمة بنجاح" });
      }
    }
  });

  const updateTask = useUpdateTask({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTaskStatsQueryKey() });
        setCompletingTask(null);
        completeForm.reset();
        toast({ title: "تم إنجاز المهمة، استمر!" });
      }
    }
  });

  const addForm = useForm<z.infer<typeof createTaskSchema>>({
    resolver: zodResolver(createTaskSchema),
    defaultValues: {
      title: "",
      description: "",
      benefit: "",
      type: "reading"
    }
  });

  const completeForm = useForm<z.infer<typeof completeTaskSchema>>({
    resolver: zodResolver(completeTaskSchema),
    defaultValues: {
      actualResult: "",
      whatLearned: "",
      notes: ""
    }
  });

  function onSubmitAdd(values: z.infer<typeof createTaskSchema>) {
    createTask.mutate({ data: values });
  }

  function onSubmitComplete(values: z.infer<typeof completeTaskSchema>) {
    if (completingTask) {
      updateTask.mutate({
        id: completingTask,
        data: {
          ...values,
          status: TaskStatus.completed
        }
      });
    }
  }

  return (
    <div className="flex flex-col min-h-screen pb-24">
      {/* Header */}
      <div className="pt-12 px-6 pb-6 bg-primary text-primary-foreground rounded-b-[40px] shadow-sm relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
        <div className="flex items-center justify-between relative z-10">
          <div>
            <h1 className="text-3xl font-bold mb-1">تطوير الذات</h1>
            <p className="text-primary-foreground/80 text-sm">استثمر في نفسك كل يوم</p>
          </div>
          <Button 
            size="icon" 
            className="rounded-full bg-white/20 hover:bg-white/30 text-white backdrop-blur-md border-0"
            onClick={() => setIsAddSheetOpen(true)}
          >
            <Plus className="w-5 h-5" />
          </Button>
        </div>

        {/* Stats Summary */}
        <div className="mt-8 flex gap-4 relative z-10">
          <div className="flex-1 bg-white/10 rounded-2xl p-4 backdrop-blur-sm">
            <p className="text-xs text-primary-foreground/70 mb-1">إجمالي XP</p>
            <div className="text-2xl font-bold">{statsLoading ? <Skeleton className="h-8 w-16 bg-white/20" /> : stats?.totalXp || 0}</div>
          </div>
          <div className="flex-1 bg-white/10 rounded-2xl p-4 backdrop-blur-sm">
            <p className="text-xs text-primary-foreground/70 mb-1">نسبة الإنجاز</p>
            <div className="text-2xl font-bold">{statsLoading ? <Skeleton className="h-8 w-16 bg-white/20" /> : `${stats?.completionRate || 0}%`}</div>
          </div>
        </div>
      </div>

      <div className="px-6 mt-6 flex-1">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
          <TabsList className="w-full grid grid-cols-2 mb-6 p-1 bg-muted rounded-xl">
            <TabsTrigger value="pending" className="rounded-lg">المهام الحالية</TabsTrigger>
            <TabsTrigger value="completed" className="rounded-lg">سجل الإنجازات</TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="mt-0 outline-none">
            {tasksLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-32 w-full rounded-[20px]" />
                <Skeleton className="h-32 w-full rounded-[20px]" />
              </div>
            ) : tasks?.length === 0 ? (
              <div className="text-center py-12 px-4">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                  <BookOpen className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-medium text-foreground mb-2">لا توجد مهام حالية</h3>
                <p className="text-muted-foreground text-sm">أضف مهمة جديدة للبدء في تطوير مهاراتك</p>
              </div>
            ) : (
              <AnimatePresence mode="popLayout">
                <div className="space-y-4">
                  {tasks?.map((task) => {
                    const conf = typeConfig[task.type as keyof typeof typeConfig] || typeConfig.reading;
                    const Icon = conf.icon;
                    return (
                      <motion.div
                        key={task.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="ios-card p-5"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${conf.color}`}>
                              <Icon className="w-5 h-5" />
                            </div>
                            <div>
                              <h3 className="font-semibold text-base">{task.title}</h3>
                              <p className="text-xs text-muted-foreground">{conf.label}</p>
                            </div>
                          </div>
                        </div>
                        {task.description && (
                          <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{task.description}</p>
                        )}
                        <Button 
                          className="w-full rounded-xl bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
                          onClick={() => setCompletingTask(task.id)}
                        >
                          <CheckCircle2 className="w-4 h-4 ml-2" />
                          إنجاز المهمة
                        </Button>
                      </motion.div>
                    );
                  })}
                </div>
              </AnimatePresence>
            )}
          </TabsContent>

          <TabsContent value="completed" className="mt-0 outline-none space-y-6">
            {!statsLoading && stats && stats.byType.length > 0 && (
              <div className="ios-card p-5 mb-6">
                <h3 className="font-medium text-sm text-muted-foreground mb-4">المهام المنجزة حسب النوع</h3>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.byType} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                      <XAxis dataKey="type" tickFormatter={(val) => typeConfig[val as keyof typeof typeConfig]?.label || val} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                      <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: 'var(--shadow-md)' }} />
                      <Bar dataKey="completed" radius={[6, 6, 6, 6]} barSize={30}>
                        {stats.byType.map((entry, index) => {
                          const conf = typeConfig[entry.type as keyof typeof typeConfig];
                          const colors = ["#3b82f6", "#a855f7", "#f59e0b", "#10b981"];
                          return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                        })}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {tasksLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-24 w-full rounded-[20px]" />
                <Skeleton className="h-24 w-full rounded-[20px]" />
              </div>
            ) : tasks?.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground text-sm">لم تقم بإنجاز أي مهام بعد</p>
              </div>
            ) : (
              <div className="space-y-4">
                {tasks?.map((task) => {
                  const conf = typeConfig[task.type as keyof typeof typeConfig] || typeConfig.reading;
                  const Icon = conf.icon;
                  return (
                    <motion.div key={task.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="ios-card p-4 flex items-start gap-4">
                      <div className={`w-12 h-12 rounded-2xl shrink-0 flex items-center justify-center ${conf.color}`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start mb-1">
                          <h3 className="font-medium">{task.title}</h3>
                          <span className="text-xs font-bold text-amber-600 bg-amber-100 px-2 py-1 rounded-full shrink-0">+{task.xp} XP</span>
                        </div>
                        <p className="text-xs text-muted-foreground mb-2">{task.completedAt ? format(new Date(task.completedAt), 'dd MMM yyyy', { locale: ar }) : ''}</p>
                        {task.actualResult && <p className="text-sm bg-muted/50 p-2 rounded-lg">{task.actualResult}</p>}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Add Task Sheet */}
      <Sheet open={isAddSheetOpen} onOpenChange={setIsAddSheetOpen}>
        <SheetContent side="bottom" className="rounded-t-[32px] h-[85vh] sm:h-auto sm:max-h-[90vh] overflow-y-auto px-6 pt-8 pb-12">
          <SheetHeader className="mb-6 text-right">
            <SheetTitle className="text-2xl font-bold">مهمة تطويرية جديدة</SheetTitle>
          </SheetHeader>
          
          <Form {...addForm}>
            <form onSubmit={addForm.handleSubmit(onSubmitAdd)} className="space-y-5">
              <FormField
                control={addForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>العنوان</FormLabel>
                    <FormControl>
                      <Input placeholder="مثال: قراءة كتاب العادات الذرية" className="rounded-xl bg-muted/50 border-transparent h-12" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={addForm.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>نوع المهمة</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="rounded-xl bg-muted/50 border-transparent h-12" dir="rtl">
                          <SelectValue placeholder="اختر النوع" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent dir="rtl">
                        <SelectItem value="reading">قراءة</SelectItem>
                        <SelectItem value="video">مشاهدة دورة/فيديو</SelectItem>
                        <SelectItem value="writing">كتابة/تدوين</SelectItem>
                        <SelectItem value="practice">تطبيق عملي</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={addForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>الوصف وما المتوقع إنجازه؟ (اختياري)</FormLabel>
                    <FormControl>
                      <Textarea className="rounded-xl bg-muted/50 border-transparent resize-none h-24" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={addForm.control}
                name="benefit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>الفائدة المرجوة (اختياري)</FormLabel>
                    <FormControl>
                      <Input className="rounded-xl bg-muted/50 border-transparent h-12" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="pt-4 pb-8">
                <Button type="submit" className="w-full rounded-xl h-12 text-base font-medium shadow-md shadow-primary/20" disabled={createTask.isPending}>
                  {createTask.isPending ? "جاري الإضافة..." : "إضافة المهمة"}
                </Button>
              </div>
            </form>
          </Form>
        </SheetContent>
      </Sheet>

      {/* Complete Task Sheet */}
      <Sheet open={completingTask !== null} onOpenChange={(open) => !open && setCompletingTask(null)}>
        <SheetContent side="bottom" className="rounded-t-[32px] px-6 pt-8 pb-12">
          <SheetHeader className="mb-6 text-right">
            <SheetTitle className="text-2xl font-bold text-primary">إنجاز رائع!</SheetTitle>
            <p className="text-muted-foreground text-sm">سجل مخرجات هذه المهمة لتوثيق تطورك</p>
          </SheetHeader>
          
          <Form {...completeForm}>
            <form onSubmit={completeForm.handleSubmit(onSubmitComplete)} className="space-y-5">
              <FormField
                control={completeForm.control}
                name="actualResult"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>النتيجة الفعلية</FormLabel>
                    <FormControl>
                      <Textarea placeholder="ماذا أنجزت بالفعل؟" className="rounded-xl bg-muted/50 border-transparent resize-none h-20" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={completeForm.control}
                name="whatLearned"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ماذا تعلمت؟ (اختياري)</FormLabel>
                    <FormControl>
                      <Textarea className="rounded-xl bg-muted/50 border-transparent resize-none h-20" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="pt-4">
                <Button type="submit" className="w-full rounded-xl h-12 text-base font-medium shadow-md shadow-primary/20 bg-emerald-600 hover:bg-emerald-700" disabled={updateTask.isPending}>
                  {updateTask.isPending ? "جاري التوثيق..." : "تأكيد الإنجاز"}
                </Button>
              </div>
            </form>
          </Form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
