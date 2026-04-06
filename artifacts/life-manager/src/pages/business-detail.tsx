import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { 
  ArrowRight, 
  Plus, 
  TrendingUp, 
  TrendingDown, 
  Wallet,
  Receipt,
  PiggyBank,
  CheckCircle2,
  Package,
  Megaphone,
  Users,
  Wrench,
  Truck,
  MoreHorizontal
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import {
  useGetProject,
  useCreateExpense,
  useCreateIncome,
  getGetProjectQueryKey,
  ExpenseCategory,
} from "@workspace/api-client-react";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const createExpenseSchema = z.object({
  name: z.string().min(2, "اسم المصروف مطلوب"),
  category: z.enum(["operations", "marketing", "salaries", "tools", "shipping", "other"]),
  amount: z.coerce.number().min(0.01, "المبلغ يجب أن يكون أكبر من 0"),
  date: z.string().min(1, "التاريخ مطلوب"),
  notes: z.string().optional()
});

const createIncomeSchema = z.object({
  name: z.string().min(2, "اسم الدخل مطلوب"),
  amount: z.coerce.number().min(0.01, "المبلغ يجب أن يكون أكبر من 0"),
  date: z.string().min(1, "التاريخ مطلوب"),
  notes: z.string().optional()
});

const categoryConfig = {
  operations: { icon: Package, label: "عمليات", color: "bg-blue-100 text-blue-700" },
  marketing: { icon: Megaphone, label: "تسويق", color: "bg-purple-100 text-purple-700" },
  salaries: { icon: Users, label: "رواتب", color: "bg-amber-100 text-amber-700" },
  tools: { icon: Wrench, label: "أدوات", color: "bg-slate-100 text-slate-700" },
  shipping: { icon: Truck, label: "شحن", color: "bg-emerald-100 text-emerald-700" },
  other: { icon: MoreHorizontal, label: "أخرى", color: "bg-gray-100 text-gray-700" },
};

export default function BusinessDetail() {
  const params = useParams();
  const id = Number(params.id);
  
  const [activeTab, setActiveTab] = useState<"expenses" | "income">("expenses");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isAddIncomeOpen, setIsAddIncomeOpen] = useState(false);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: project, isLoading } = useGetProject(id, {
    query: { enabled: !!id, queryKey: getGetProjectQueryKey(id) }
  });

  const createExpense = useCreateExpense({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetProjectQueryKey(id) });
        setIsAddExpenseOpen(false);
        expenseForm.reset();
        toast({ title: "تم إضافة المصروف بنجاح" });
      }
    }
  });

  const createIncome = useCreateIncome({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetProjectQueryKey(id) });
        setIsAddIncomeOpen(false);
        incomeForm.reset();
        toast({ title: "تم إضافة الدخل بنجاح" });
      }
    }
  });

  const expenseForm = useForm<z.infer<typeof createExpenseSchema>>({
    resolver: zodResolver(createExpenseSchema),
    defaultValues: {
      name: "",
      category: "operations",
      amount: 0,
      date: new Date().toISOString().split('T')[0],
      notes: ""
    }
  });

  const incomeForm = useForm<z.infer<typeof createIncomeSchema>>({
    resolver: zodResolver(createIncomeSchema),
    defaultValues: {
      name: "",
      amount: 0,
      date: new Date().toISOString().split('T')[0],
      notes: ""
    }
  });

  function onSubmitExpense(values: z.infer<typeof createExpenseSchema>) {
    createExpense.mutate({ 
      data: {
        ...values,
        projectId: id
      } 
    });
  }

  function onSubmitIncome(values: z.infer<typeof createIncomeSchema>) {
    createIncome.mutate({ 
      data: {
        ...values,
        projectId: id
      } 
    });
  }

  if (isLoading) {
    return (
      <div className="flex flex-col min-h-screen pb-24 p-6">
        <Skeleton className="h-12 w-12 rounded-full mb-6" />
        <Skeleton className="h-10 w-2/3 mb-2" />
        <Skeleton className="h-6 w-1/3 mb-8" />
        <div className="grid grid-cols-3 gap-4 mb-8">
          <Skeleton className="h-24 w-full rounded-[20px]" />
          <Skeleton className="h-24 w-full rounded-[20px]" />
          <Skeleton className="h-24 w-full rounded-[20px]" />
        </div>
        <Skeleton className="h-64 w-full rounded-[20px]" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center">
        <h2 className="text-xl font-bold mb-2">المشروع غير موجود</h2>
        <Link href="/business">
          <Button variant="outline" className="mt-4 rounded-xl">العودة للأعمال</Button>
        </Link>
      </div>
    );
  }

  const filteredExpenses = activeCategory === "all" 
    ? project.expenses 
    : project.expenses?.filter(e => e.category === activeCategory) || [];

  return (
    <div className="flex flex-col min-h-screen pb-24">
      {/* Header */}
      <div className="pt-12 px-6 pb-6 bg-slate-900 text-white rounded-b-[40px] shadow-sm relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none" />
        
        <div className="relative z-10">
          <Link href="/business">
            <button className="w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center backdrop-blur-md mb-6 transition-colors">
              <ArrowRight className="w-5 h-5 text-white" />
            </button>
          </Link>
          
          <h1 className="text-3xl font-bold mb-1">{project.name}</h1>
          {project.description && (
            <p className="text-slate-300 text-sm leading-relaxed">{project.description}</p>
          )}
        </div>

        {/* Financial Summary */}
        <div className="mt-8 grid grid-cols-3 gap-3 relative z-10">
          <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm text-center">
            <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center mx-auto mb-2">
              <TrendingUp className="w-4 h-4" />
            </div>
            <p className="text-[10px] text-slate-300 mb-1">المداخيل</p>
            <p className="text-sm font-bold text-white" dir="ltr">${project.totalIncome.toLocaleString()}</p>
          </div>
          
          <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm text-center">
            <div className="w-8 h-8 rounded-full bg-rose-500/20 text-rose-300 flex items-center justify-center mx-auto mb-2">
              <TrendingDown className="w-4 h-4" />
            </div>
            <p className="text-[10px] text-slate-300 mb-1">المصاريف</p>
            <p className="text-sm font-bold text-white" dir="ltr">${project.totalExpenses.toLocaleString()}</p>
          </div>
          
          <div className={`rounded-2xl p-4 backdrop-blur-sm text-center ${project.profit >= 0 ? 'bg-emerald-500/20' : 'bg-rose-500/20'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center mx-auto mb-2 ${project.profit >= 0 ? 'bg-emerald-500/30 text-emerald-300' : 'bg-rose-500/30 text-rose-300'}`}>
              <Wallet className="w-4 h-4" />
            </div>
            <p className="text-[10px] text-slate-300 mb-1">الربح الصافي</p>
            <p className="text-sm font-bold text-white" dir="ltr">${project.profit.toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div className="px-6 mt-6 flex-1">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
          <TabsList className="w-full grid grid-cols-2 mb-6 p-1 bg-muted rounded-xl">
            <TabsTrigger value="expenses" className="rounded-lg text-sm">المصاريف</TabsTrigger>
            <TabsTrigger value="income" className="rounded-lg text-sm">المداخيل</TabsTrigger>
          </TabsList>

          <TabsContent value="expenses" className="mt-0 outline-none">
            {/* Category Chips */}
            <div className="flex overflow-x-auto pb-4 mb-2 -mx-6 px-6 snap-x hide-scrollbar gap-2">
              <button
                onClick={() => setActiveCategory("all")}
                className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors snap-center ${
                  activeCategory === "all" ? "bg-slate-900 text-white shadow-md" : "bg-white border border-border text-muted-foreground"
                }`}
              >
                الكل
              </button>
              {Object.entries(categoryConfig).map(([key, conf]) => (
                <button
                  key={key}
                  onClick={() => setActiveCategory(key)}
                  className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors snap-center flex items-center gap-2 ${
                    activeCategory === key ? "bg-slate-900 text-white shadow-md" : "bg-white border border-border text-muted-foreground"
                  }`}
                >
                  <conf.icon className={`w-4 h-4 ${activeCategory === key ? 'text-white' : ''}`} />
                  {conf.label}
                </button>
              ))}
            </div>

            <Button 
              className="w-full rounded-xl bg-white border-2 border-dashed border-border text-muted-foreground hover:bg-muted/50 hover:text-foreground mb-6 h-12"
              onClick={() => setIsAddExpenseOpen(true)}
              variant="outline"
            >
              <Plus className="w-4 h-4 ml-2" />
              إضافة مصروف جديد
            </Button>

            {filteredExpenses.length === 0 ? (
              <div className="text-center py-12 px-4">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                  <Receipt className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-medium text-foreground mb-2">لا توجد مصاريف</h3>
                <p className="text-muted-foreground text-sm">سجل مصاريفك لتتبع تكاليف المشروع</p>
              </div>
            ) : (
              <AnimatePresence mode="popLayout">
                <div className="space-y-3">
                  {filteredExpenses.map((expense) => {
                    const conf = categoryConfig[expense.category as keyof typeof categoryConfig];
                    const Icon = conf.icon;
                    return (
                      <motion.div
                        key={`exp-${expense.id}`}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="ios-card p-4 flex items-center gap-4"
                      >
                        <div className={`w-12 h-12 rounded-2xl shrink-0 flex items-center justify-center ${conf.color}`}>
                          <Icon className="w-6 h-6" />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-sm">{expense.name}</h4>
                          <p className="text-xs text-muted-foreground mt-1">{format(new Date(expense.date), 'dd MMM yyyy', { locale: ar })}</p>
                        </div>
                        <div className="text-left shrink-0">
                          <p className="font-bold text-rose-600" dir="ltr">-${expense.amount.toLocaleString()}</p>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </AnimatePresence>
            )}
          </TabsContent>

          <TabsContent value="income" className="mt-0 outline-none">
            <Button 
              className="w-full rounded-xl bg-emerald-50 border-2 border-dashed border-emerald-200 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 hover:border-emerald-300 mb-6 h-12"
              onClick={() => setIsAddIncomeOpen(true)}
              variant="outline"
            >
              <Plus className="w-4 h-4 ml-2" />
              إضافة دخل جديد
            </Button>

            {project.incomeEntries?.length === 0 ? (
              <div className="text-center py-12 px-4">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                  <PiggyBank className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-medium text-foreground mb-2">لا توجد مداخيل</h3>
                <p className="text-muted-foreground text-sm">سجل مداخيل المشروع هنا</p>
              </div>
            ) : (
              <AnimatePresence mode="popLayout">
                <div className="space-y-3">
                  {project.incomeEntries?.map((income) => (
                    <motion.div
                      key={`inc-${income.id}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="ios-card p-4 flex items-center gap-4 border border-emerald-100/50"
                    >
                      <div className="w-12 h-12 rounded-2xl shrink-0 flex items-center justify-center bg-emerald-100 text-emerald-700">
                        <TrendingUp className="w-6 h-6" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-sm">{income.name}</h4>
                        <p className="text-xs text-muted-foreground mt-1">{format(new Date(income.date), 'dd MMM yyyy', { locale: ar })}</p>
                      </div>
                      <div className="text-left shrink-0">
                        <p className="font-bold text-emerald-600" dir="ltr">+${income.amount.toLocaleString()}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </AnimatePresence>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Add Expense Sheet */}
      <Sheet open={isAddExpenseOpen} onOpenChange={setIsAddExpenseOpen}>
        <SheetContent side="bottom" className="rounded-t-[32px] h-[85vh] sm:h-auto sm:max-h-[90vh] overflow-y-auto px-6 pt-8 pb-12">
          <SheetHeader className="mb-6 text-right">
            <SheetTitle className="text-2xl font-bold">مصروف جديد</SheetTitle>
          </SheetHeader>
          
          <Form {...expenseForm}>
            <form onSubmit={expenseForm.handleSubmit(onSubmitExpense)} className="space-y-5">
              <FormField
                control={expenseForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>البيان</FormLabel>
                    <FormControl>
                      <Input placeholder="مثال: إعلانات سناب شات" className="rounded-xl bg-muted/50 border-transparent h-12" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={expenseForm.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>المبلغ ($)</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" className="rounded-xl bg-muted/50 border-transparent h-12" dir="ltr" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={expenseForm.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>التاريخ</FormLabel>
                      <FormControl>
                        <Input type="date" className="rounded-xl bg-muted/50 border-transparent h-12" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={expenseForm.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>التصنيف</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="rounded-xl bg-muted/50 border-transparent h-12" dir="rtl">
                          <SelectValue placeholder="اختر التصنيف" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent dir="rtl">
                        {Object.entries(categoryConfig).map(([key, conf]) => (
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
                control={expenseForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ملاحظات (اختياري)</FormLabel>
                    <FormControl>
                      <Textarea className="rounded-xl bg-muted/50 border-transparent resize-none h-20" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="pt-4 pb-8">
                <Button type="submit" className="w-full rounded-xl h-12 text-base font-medium shadow-md bg-slate-900 hover:bg-slate-800 text-white" disabled={createExpense.isPending}>
                  {createExpense.isPending ? "جاري الإضافة..." : "حفظ المصروف"}
                </Button>
              </div>
            </form>
          </Form>
        </SheetContent>
      </Sheet>

      {/* Add Income Sheet */}
      <Sheet open={isAddIncomeOpen} onOpenChange={setIsAddIncomeOpen}>
        <SheetContent side="bottom" className="rounded-t-[32px] h-[85vh] sm:h-auto sm:max-h-[90vh] overflow-y-auto px-6 pt-8 pb-12">
          <SheetHeader className="mb-6 text-right">
            <SheetTitle className="text-2xl font-bold text-emerald-600">دخل جديد</SheetTitle>
          </SheetHeader>
          
          <Form {...incomeForm}>
            <form onSubmit={incomeForm.handleSubmit(onSubmitIncome)} className="space-y-5">
              <FormField
                control={incomeForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>البيان</FormLabel>
                    <FormControl>
                      <Input placeholder="مثال: مبيعات اليوم الأول" className="rounded-xl bg-muted/50 border-transparent h-12" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={incomeForm.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>المبلغ ($)</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" className="rounded-xl bg-muted/50 border-transparent h-12" dir="ltr" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={incomeForm.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>التاريخ</FormLabel>
                      <FormControl>
                        <Input type="date" className="rounded-xl bg-muted/50 border-transparent h-12" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={incomeForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ملاحظات (اختياري)</FormLabel>
                    <FormControl>
                      <Textarea className="rounded-xl bg-muted/50 border-transparent resize-none h-20" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="pt-4 pb-8">
                <Button type="submit" className="w-full rounded-xl h-12 text-base font-medium shadow-md shadow-emerald-600/20 bg-emerald-600 hover:bg-emerald-700 text-white" disabled={createIncome.isPending}>
                  {createIncome.isPending ? "جاري الإضافة..." : "حفظ الدخل"}
                </Button>
              </div>
            </form>
          </Form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
