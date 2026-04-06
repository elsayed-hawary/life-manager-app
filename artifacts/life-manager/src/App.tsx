import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BookOpen, Activity, Briefcase, Users } from "lucide-react";
import NotFound from "@/pages/not-found";

import SelfDevelopment from "@/pages/self-development";
import PersonalCare from "@/pages/care";
import Business from "@/pages/business";
import BusinessDetail from "@/pages/business-detail";
import Relationships from "@/pages/relationships";
import RelationshipDetail from "@/pages/relationship-detail";

const queryClient = new QueryClient();

function BottomNav() {
  const [location, setLocation] = useLocation();
  
  const tabs = [
    { path: "/", icon: BookOpen, label: "تطوير الذات" },
    { path: "/care", icon: Activity, label: "العناية" },
    { path: "/business", icon: Briefcase, label: "الأعمال" },
    { path: "/relationships", icon: Users, label: "العلاقات" }
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-background/80 backdrop-blur-xl border-t border-border z-50 px-6 pt-2 flex items-center justify-between shadow-[0_-4px_24px_rgba(0,0,0,0.02)] max-w-md mx-auto" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 10px)', minHeight: '64px' }}>
      {tabs.map((tab) => {
        const isActive = location === tab.path || (tab.path !== "/" && location.startsWith(tab.path));
        const Icon = tab.icon;
        
        return (
          <button
            key={tab.path}
            onClick={() => setLocation(tab.path)}
            className={`flex flex-col items-center justify-center gap-1 w-16 transition-all duration-300 ${
              isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <div className={`p-1 rounded-xl transition-all duration-300 ${isActive ? "bg-primary/10" : "bg-transparent"}`}>
              <Icon className="w-6 h-6" strokeWidth={isActive ? 2.5 : 2} />
            </div>
            <span className="text-[10px] font-medium">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function Router() {
  return (
    <div className="min-h-[100dvh] w-full max-w-md mx-auto relative bg-background shadow-xl overflow-hidden">
      <Switch>
        <Route path="/" component={SelfDevelopment} />
        <Route path="/care" component={PersonalCare} />
        <Route path="/business" component={Business} />
        <Route path="/business/:id" component={BusinessDetail} />
        <Route path="/relationships" component={Relationships} />
        <Route path="/relationships/:id" component={RelationshipDetail} />
        <Route component={NotFound} />
      </Switch>
      <BottomNav />
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="bg-muted min-h-[100dvh] w-full flex justify-center">
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
