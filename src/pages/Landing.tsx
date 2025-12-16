import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  HardHat,
  Users,
  FolderKanban,
  Package,
  Shield,
  BarChart3,
  ArrowRight,
  CheckCircle,
  Building2,
  Wrench,
} from "lucide-react";

const features = [
  {
    icon: Users,
    title: "Worker Management",
    description: "Track attendance, manage teams, and calculate payroll automatically.",
  },
  {
    icon: FolderKanban,
    title: "Project Tracking",
    description: "Monitor progress, manage budgets, and track milestones in real-time.",
  },
  {
    icon: Package,
    title: "Inventory Control",
    description: "Manage materials, tools, and equipment across all your sites.",
  },
  {
    icon: Shield,
    title: "Safety Compliance",
    description: "Document incidents, track certifications, and maintain compliance.",
  },
  {
    icon: BarChart3,
    title: "Financial Insights",
    description: "Track expenses, generate invoices, and monitor cash flow.",
  },
  {
    icon: Wrench,
    title: "Equipment Tracking",
    description: "Log tool usage, schedule maintenance, and track depreciation.",
  },
];

const stats = [
  { value: "500+", label: "Companies Trust Us" },
  { value: "$2.5B", label: "Projects Managed" },
  { value: "50K+", label: "Workers Tracked" },
  { value: "99.9%", label: "Uptime Guaranteed" },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-lg">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-accent">
              <HardHat className="h-6 w-6 text-accent-foreground" />
            </div>
            <span className="font-display text-xl font-bold">BuildPro</span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              Features
            </a>
            <a href="#pricing" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              Pricing
            </a>
            <a href="#about" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              About
            </a>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" asChild>
              <Link to="/auth">Login</Link>
            </Button>
            <Button variant="accent" asChild>
              <Link to="/auth">Get Started</Link>
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-hero opacity-5" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-accent/5 rounded-full blur-3xl" />
        
        <div className="container mx-auto px-4 relative">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-4 py-1.5 text-sm font-medium text-accent mb-6">
              <Building2 className="h-4 w-4" />
              Construction Management Reimagined
            </div>
            
            <h1 className="font-display text-5xl md:text-6xl lg:text-7xl font-bold leading-tight mb-6">
              Build Smarter,{" "}
              <span className="text-gradient">Manage Better</span>
            </h1>
            
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
              The all-in-one platform for construction companies. Manage workers, projects, 
              inventory, and finances—all from one powerful dashboard.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button variant="hero" size="xl" asChild>
                <Link to="/dashboard">
                  Start Free Trial
                  <ArrowRight className="h-5 w-5 ml-2" />
                </Link>
              </Button>
              <Button variant="outline" size="xl">
                Watch Demo
              </Button>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto mt-20">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="font-display text-4xl font-bold text-gradient">{stat.value}</div>
                <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="font-display text-4xl font-bold mb-4">
              Everything You Need to Build
            </h2>
            <p className="text-lg text-muted-foreground">
              Powerful modules designed specifically for construction companies of all sizes.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="group rounded-2xl border border-border bg-card p-8 shadow-card transition-all duration-300 hover:shadow-elevated hover:border-accent/30"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-accent mb-6 group-hover:shadow-glow transition-shadow">
                  <feature.icon className="h-7 w-7 text-accent-foreground" />
                </div>
                <h3 className="font-display text-xl font-bold mb-3">{feature.title}</h3>
                <p className="text-muted-foreground">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="relative rounded-3xl bg-gradient-hero p-12 md:p-16 overflow-hidden">
            <div className="absolute top-0 right-0 w-96 h-96 bg-accent/20 rounded-full blur-3xl" />
            <div className="relative max-w-2xl">
              <h2 className="font-display text-4xl md:text-5xl font-bold text-primary-foreground mb-6">
                Ready to Transform Your Construction Business?
              </h2>
              <p className="text-lg text-primary-foreground/80 mb-8">
                Join hundreds of construction companies already using BuildPro to streamline 
                their operations and boost productivity.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Button variant="accent" size="xl" asChild>
                  <Link to="/dashboard">
                    Get Started Free
                    <ArrowRight className="h-5 w-5 ml-2" />
                  </Link>
                </Button>
                <Button variant="hero-outline" size="xl" className="border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10">
                  Schedule Demo
                </Button>
              </div>
              <div className="flex items-center gap-6 mt-8 text-primary-foreground/80">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-accent" />
                  <span className="text-sm">14-day free trial</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-accent" />
                  <span className="text-sm">No credit card required</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-accent">
                <HardHat className="h-5 w-5 text-accent-foreground" />
              </div>
              <span className="font-display font-bold">BuildPro</span>
            </div>
            <p className="text-sm text-muted-foreground">
              © 2024 BuildPro. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
