import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Droplets, Activity, Moon, Coffee, Brain, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import {
  useListHabits,
  useCreateHabit,
  useUpdateHabit,
  useGetTodayHabits,
  getListHabitsQueryKey,
  getGetTodayHabitsQueryKey,
  HabitCategory,
} from "@workspace/api-client-react";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Switch } from "@/components/ui/switch";

const createHabitSchema = z.object({
  name: z.string().min(2, "اسم العادة مطلوب"),
  category: z.enum(["hygiene", "exercise", "sleep", "nutrition", "mental"])
});

const categoryConfig = {
  hygiene: { icon: Droplets, label: "نظافة", color: "bg-cyan-100 text-cyan-700 border-cyan-200" },
  exercise: { icon: Activity, label: "رياضة", color: "bg-rose-100 text-rose-700 border-rose-200" },
  sleep: { icon: Moon, label: "نوم", color: "bg-indigo-100 text-indigo-700 border-indigo-200" },
  nutrition: { icon: Coffee, label: "تغذية", color: "bg-orange-100 text-orange-700 border-orange-200" },
  mental: { icon: Brain, label: "صحة نفسية", color: "bg-violet-100 text-violet-700 border-violet-200" },
};

export default function PersonalCare() {
  const [isAddSheetOpen, setIsAddSheetOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: todayHabits, isLoading: todayLoading } = useGetTodayHabits({
    query: { queryKey: getGetTodayHabitsQueryKey() }
  });

  const { data: habits, isLoading: habitsLoading } = useListHabits({
    query: { queryKey: getListHabitsQueryKey() }
  });

  const createHabit = useCreateHabit({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListHabitsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTodayHabitsQueryKey() });
        setIsAddSheetOpen(false);
        addForm.reset();
        toast({ title: "تم إضافة العادة بنجاح" });
      }
    }
  });

  const updateHabit = useUpdateHabit({
    mutation: {
      onMutate: async (newHabit) => {
        // Optimistic update
        await queryClient.cancelQueries({ queryKey: getListHabitsQueryKey() });
        await queryClient.cancelQueries({ queryKey: getGetTodayHabitsQueryKey() });
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListHabitsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTodayHabitsQueryKey() });
      }
    }
  });

  const addForm = useForm<z.infer<typeof createHabitSchema>>({
    resolver: zodResolver(createHabitSchema),
    defaultValues: {
      name: "",
      category: "hygiene"
    }
  });

  function onSubmitAdd(values: z.infer<typeof createHabitSchema>) {
    createHabit.mutate({ data: values });
  }

  function toggleHabit(id: number, currentCompleted: boolean) {
    updateHabit.mutate({
      id,
      data: { completedToday: !currentCompleted }
    });
  }

  return (
    <div className="flex flex-col min-h-screen pb-24">
      {/* Header */}
      <div className="pt-12 px-6 pb-6 bg-teal-500 text-white rounded-b-[40px] shadow-sm relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
        <div className="flex items-center justify-between relative z-10">
          <div>
            <h1 className="text-3xl font-bold mb-1">العناية الشخصية</h1>
            <p className="text-teal-50 text-sm">اعتني بنفسك، لتبدع أكثر</p>
          </div>
          <Button 
            size="icon" 
            className="rounded-full bg-white/20 hover:bg-white/30 text-white backdrop-blur-md border-0"
            onClick={() => setIsAddSheetOpen(true)}
          >
            <Plus className="w-5 h-5" />
          </Button>
        </div>

        {/* Progress Bar */}
        <div className="mt-8 relative z-10">
          <div className="flex justify-between items-end mb-2">
            <span className="text-sm font-medium">إنجاز اليوم</span>
            <span className="text-2xl font-bold">
              {todayLoading ? <Skeleton className="h-8 w-12 bg-white/20 inline-block" /> : `${todayHabits?.completed || 0}/${todayHabits?.total || 0}`}
            </span>
          </div>
          <div className="h-3 bg-teal-950/20 rounded-full overflow-hidden">
            <motion.div 
              className="h-full bg-white rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${todayHabits?.percentage || 0}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
            />
          </div>
        </div>
      </div>

      <div className="px-6 mt-6 flex-1 space-y-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-semibold text-lg">عاداتك اليومية</h2>
        </div>

        {habitsLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-20 w-full rounded-[20px]" />
            <Skeleton className="h-20 w-full rounded-[20px]" />
            <Skeleton className="h-20 w-full rounded-[20px]" />
          </div>
        ) : habits?.length === 0 ? (
          <div className="text-center py-12 px-4">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <Activity className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground mb-2">لا توجد عادات</h3>
            <p className="text-muted-foreground text-sm">أضف عادة جديدة للبدء في بناء روتينك</p>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            <div className="grid grid-cols-1 gap-4">
              {habits?.map((habit) => {
                const conf = categoryConfig[habit.category as keyof typeof categoryConfig] || categoryConfig.hygiene;
                const Icon = conf.icon;
                const isDone = habit.completedToday;
                
                return (
                  <motion.div
                    key={habit.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className={`ios-card p-4 flex items-center gap-4 transition-all duration-300 ${isDone ? 'opacity-70 bg-muted/30' : ''}`}
                    onClick={() => toggleHabit(habit.id, habit.completedToday)}
                  >
                    <div className={`w-12 h-12 rounded-2xl shrink-0 flex items-center justify-center ${isDone ? 'bg-muted text-muted-foreground' : conf.color}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    
                    <div className="flex-1">
                      <h3 className={`font-semibold ${isDone ? 'line-through text-muted-foreground' : ''}`}>{habit.name}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-muted-foreground">{conf.label}</span>
                        {habit.streak > 0 && (
                          <span className="text-[10px] font-medium bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                            🔥 {habit.streak} يوم
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <div className="shrink-0 flex items-center pr-2" onClick={e => e.stopPropagation()}>
                      <Switch 
                        checked={habit.completedToday}
                        onCheckedChange={() => toggleHabit(habit.id, habit.completedToday)}
                      />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </AnimatePresence>
        )}
      </div>

      {/* Add Habit Sheet */}
      <Sheet open={isAddSheetOpen} onOpenChange={setIsAddSheetOpen}>
        <SheetContent side="bottom" className="rounded-t-[32px] h-[85vh] sm:h-auto sm:max-h-[90vh] overflow-y-auto px-6 pt-8 pb-12">
          <SheetHeader className="mb-6 text-right">
            <SheetTitle className="text-2xl font-bold">إضافة عادة جديدة</SheetTitle>
          </SheetHeader>
          
          <Form {...addForm}>
            <form onSubmit={addForm.handleSubmit(onSubmitAdd)} className="space-y-5">
              <FormField
                control={addForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>اسم العادة</FormLabel>
                    <FormControl>
                      <Input placeholder="مثال: شرب لترين من الماء" className="rounded-xl bg-muted/50 border-transparent h-12" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={addForm.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>القسم</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="rounded-xl bg-muted/50 border-transparent h-12" dir="rtl">
                          <SelectValue placeholder="اختر القسم" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent dir="rtl">
                        <SelectItem value="hygiene">نظافة شخصية</SelectItem>
                        <SelectItem value="exercise">رياضة وحركة</SelectItem>
                        <SelectItem value="sleep">نوم وراحة</SelectItem>
                        <SelectItem value="nutrition">تغذية صحية</SelectItem>
                        <SelectItem value="mental">صحة نفسية وتأمل</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="pt-4 pb-8">
                <Button type="submit" className="w-full rounded-xl h-12 text-base font-medium shadow-md shadow-teal-500/20 bg-teal-500 hover:bg-teal-600 text-white" disabled={createHabit.isPending}>
                  {createHabit.isPending ? "جاري الإضافة..." : "إضافة العادة"}
                </Button>
              </div>
            </form>
          </Form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
