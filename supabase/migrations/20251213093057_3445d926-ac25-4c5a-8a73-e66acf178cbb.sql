
-- Create enum types for various statuses
CREATE TYPE public.attendance_status AS ENUM ('present', 'absent', 'late', 'half_day', 'on_leave');
CREATE TYPE public.task_status AS ENUM ('pending', 'in_progress', 'completed', 'cancelled');
CREATE TYPE public.work_order_priority AS ENUM ('low', 'medium', 'high', 'urgent');
CREATE TYPE public.stock_transaction_type AS ENUM ('in', 'out', 'adjustment');
CREATE TYPE public.payment_method AS ENUM ('cash', 'bank_transfer', 'check', 'online');
CREATE TYPE public.payment_status AS ENUM ('pending', 'paid', 'partial', 'cancelled');
CREATE TYPE public.incident_severity AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE public.incident_status AS ENUM ('open', 'investigating', 'resolved', 'closed');
CREATE TYPE public.inspection_result AS ENUM ('pass', 'fail', 'needs_attention');

-- Add soft delete and additional fields to workers table
ALTER TABLE public.workers ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.workers ADD COLUMN IF NOT EXISTS skills TEXT[];
ALTER TABLE public.workers ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.workers ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE public.workers ADD COLUMN IF NOT EXISTS emergency_contact TEXT;
ALTER TABLE public.workers ADD COLUMN IF NOT EXISTS hire_date DATE DEFAULT CURRENT_DATE;

-- Add soft delete to projects table
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS description TEXT;

-- Add soft delete and additional fields to inventory_items
ALTER TABLE public.inventory_items ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.inventory_items ADD COLUMN IF NOT EXISTS unit_price NUMERIC DEFAULT 0;
ALTER TABLE public.inventory_items ADD COLUMN IF NOT EXISTS warehouse_id UUID;

-- Worker Attendance Table
CREATE TABLE public.attendance (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  worker_id UUID NOT NULL REFERENCES public.workers(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  check_in TIME,
  check_out TIME,
  status attendance_status NOT NULL DEFAULT 'present',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  deleted_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(worker_id, date)
);

-- Worker Timesheets Table
CREATE TABLE public.timesheets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  worker_id UUID NOT NULL REFERENCES public.workers(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  hours_worked NUMERIC NOT NULL DEFAULT 0,
  overtime_hours NUMERIC DEFAULT 0,
  notes TEXT,
  approved BOOLEAN DEFAULT false,
  approved_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Worker Documents Table
CREATE TABLE public.worker_documents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  worker_id UUID NOT NULL REFERENCES public.workers(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL,
  document_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  expiry_date DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Sites Table
CREATE TABLE public.sites (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  address TEXT,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  deleted_at TIMESTAMP WITH TIME ZONE
);

-- Tasks Table
CREATE TABLE public.tasks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  site_id UUID REFERENCES public.sites(id) ON DELETE SET NULL,
  assigned_worker_id UUID REFERENCES public.workers(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  status task_status DEFAULT 'pending',
  priority work_order_priority DEFAULT 'medium',
  due_date DATE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  deleted_at TIMESTAMP WITH TIME ZONE
);

-- Work Orders Table
CREATE TABLE public.work_orders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
  order_number TEXT NOT NULL,
  description TEXT NOT NULL,
  status task_status DEFAULT 'pending',
  priority work_order_priority DEFAULT 'medium',
  estimated_cost NUMERIC,
  actual_cost NUMERIC,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  deleted_at TIMESTAMP WITH TIME ZONE
);

-- Warehouses Table
CREATE TABLE public.warehouses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  location TEXT,
  capacity INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  deleted_at TIMESTAMP WITH TIME ZONE
);

-- Stock Transactions Table
CREATE TABLE public.stock_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  item_id UUID NOT NULL REFERENCES public.inventory_items(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  type stock_transaction_type NOT NULL,
  quantity INTEGER NOT NULL,
  reason TEXT,
  performed_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Expense Categories Table
CREATE TABLE public.expense_categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Payroll Records Table
CREATE TABLE public.payroll_records (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  worker_id UUID NOT NULL REFERENCES public.workers(id) ON DELETE CASCADE,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  hours_worked NUMERIC DEFAULT 0,
  overtime_hours NUMERIC DEFAULT 0,
  gross_amount NUMERIC NOT NULL,
  deductions NUMERIC DEFAULT 0,
  net_amount NUMERIC NOT NULL,
  status payment_status DEFAULT 'pending',
  paid_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Invoices Table
CREATE TABLE public.invoices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_number TEXT NOT NULL UNIQUE,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  client_name TEXT NOT NULL,
  client_email TEXT,
  amount NUMERIC NOT NULL,
  tax_amount NUMERIC DEFAULT 0,
  total_amount NUMERIC NOT NULL,
  due_date DATE NOT NULL,
  status payment_status DEFAULT 'pending',
  paid_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  deleted_at TIMESTAMP WITH TIME ZONE
);

-- Payments Table
CREATE TABLE public.payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  payroll_id UUID REFERENCES public.payroll_records(id) ON DELETE SET NULL,
  invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL,
  amount NUMERIC NOT NULL,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  method payment_method DEFAULT 'bank_transfer',
  reference_number TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Safety Incidents Table
CREATE TABLE public.incidents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  site_id UUID REFERENCES public.sites(id) ON DELETE SET NULL,
  worker_id UUID REFERENCES public.workers(id) ON DELETE SET NULL,
  incident_date DATE NOT NULL DEFAULT CURRENT_DATE,
  description TEXT NOT NULL,
  severity incident_severity DEFAULT 'medium',
  status incident_status DEFAULT 'open',
  resolution TEXT,
  resolved_at TIMESTAMP WITH TIME ZONE,
  reported_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  deleted_at TIMESTAMP WITH TIME ZONE
);

-- Safety Inspections Table
CREATE TABLE public.safety_inspections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  site_id UUID REFERENCES public.sites(id) ON DELETE SET NULL,
  inspector_name TEXT NOT NULL,
  inspection_date DATE NOT NULL DEFAULT CURRENT_DATE,
  result inspection_result,
  findings TEXT,
  recommendations TEXT,
  next_inspection_date DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Safety Documents Table
CREATE TABLE public.safety_documents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  document_type TEXT NOT NULL,
  document_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  expiry_date DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Training Records Table
CREATE TABLE public.training_records (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  worker_id UUID NOT NULL REFERENCES public.workers(id) ON DELETE CASCADE,
  training_type TEXT NOT NULL,
  training_date DATE NOT NULL,
  provider TEXT,
  certificate_url TEXT,
  expiry_date DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Audit Logs Table
CREATE TABLE public.audit_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  action TEXT NOT NULL,
  user_id UUID,
  old_data JSONB,
  new_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add foreign key for warehouse_id in inventory_items
ALTER TABLE public.inventory_items 
ADD CONSTRAINT inventory_items_warehouse_id_fkey 
FOREIGN KEY (warehouse_id) REFERENCES public.warehouses(id) ON DELETE SET NULL;

-- Enable RLS on all new tables
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.warehouses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payroll_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.safety_inspections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.safety_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for all tables (authenticated users can CRUD)
CREATE POLICY "Authenticated users can view attendance" ON public.attendance FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create attendance" ON public.attendance FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update attendance" ON public.attendance FOR UPDATE USING (true);
CREATE POLICY "Authenticated users can delete attendance" ON public.attendance FOR DELETE USING (true);

CREATE POLICY "Authenticated users can view timesheets" ON public.timesheets FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create timesheets" ON public.timesheets FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update timesheets" ON public.timesheets FOR UPDATE USING (true);
CREATE POLICY "Authenticated users can delete timesheets" ON public.timesheets FOR DELETE USING (true);

CREATE POLICY "Authenticated users can view worker_documents" ON public.worker_documents FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create worker_documents" ON public.worker_documents FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update worker_documents" ON public.worker_documents FOR UPDATE USING (true);
CREATE POLICY "Authenticated users can delete worker_documents" ON public.worker_documents FOR DELETE USING (true);

CREATE POLICY "Authenticated users can view sites" ON public.sites FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create sites" ON public.sites FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update sites" ON public.sites FOR UPDATE USING (true);
CREATE POLICY "Authenticated users can delete sites" ON public.sites FOR DELETE USING (true);

CREATE POLICY "Authenticated users can view tasks" ON public.tasks FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create tasks" ON public.tasks FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update tasks" ON public.tasks FOR UPDATE USING (true);
CREATE POLICY "Authenticated users can delete tasks" ON public.tasks FOR DELETE USING (true);

CREATE POLICY "Authenticated users can view work_orders" ON public.work_orders FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create work_orders" ON public.work_orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update work_orders" ON public.work_orders FOR UPDATE USING (true);
CREATE POLICY "Authenticated users can delete work_orders" ON public.work_orders FOR DELETE USING (true);

CREATE POLICY "Authenticated users can view warehouses" ON public.warehouses FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create warehouses" ON public.warehouses FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update warehouses" ON public.warehouses FOR UPDATE USING (true);
CREATE POLICY "Authenticated users can delete warehouses" ON public.warehouses FOR DELETE USING (true);

CREATE POLICY "Authenticated users can view stock_transactions" ON public.stock_transactions FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create stock_transactions" ON public.stock_transactions FOR INSERT WITH CHECK (true);

CREATE POLICY "Authenticated users can view expense_categories" ON public.expense_categories FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create expense_categories" ON public.expense_categories FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update expense_categories" ON public.expense_categories FOR UPDATE USING (true);
CREATE POLICY "Authenticated users can delete expense_categories" ON public.expense_categories FOR DELETE USING (true);

CREATE POLICY "Authenticated users can view payroll_records" ON public.payroll_records FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create payroll_records" ON public.payroll_records FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update payroll_records" ON public.payroll_records FOR UPDATE USING (true);
CREATE POLICY "Authenticated users can delete payroll_records" ON public.payroll_records FOR DELETE USING (true);

CREATE POLICY "Authenticated users can view invoices" ON public.invoices FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create invoices" ON public.invoices FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update invoices" ON public.invoices FOR UPDATE USING (true);
CREATE POLICY "Authenticated users can delete invoices" ON public.invoices FOR DELETE USING (true);

CREATE POLICY "Authenticated users can view payments" ON public.payments FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create payments" ON public.payments FOR INSERT WITH CHECK (true);

CREATE POLICY "Authenticated users can view incidents" ON public.incidents FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create incidents" ON public.incidents FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update incidents" ON public.incidents FOR UPDATE USING (true);
CREATE POLICY "Authenticated users can delete incidents" ON public.incidents FOR DELETE USING (true);

CREATE POLICY "Authenticated users can view safety_inspections" ON public.safety_inspections FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create safety_inspections" ON public.safety_inspections FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update safety_inspections" ON public.safety_inspections FOR UPDATE USING (true);
CREATE POLICY "Authenticated users can delete safety_inspections" ON public.safety_inspections FOR DELETE USING (true);

CREATE POLICY "Authenticated users can view safety_documents" ON public.safety_documents FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create safety_documents" ON public.safety_documents FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update safety_documents" ON public.safety_documents FOR UPDATE USING (true);
CREATE POLICY "Authenticated users can delete safety_documents" ON public.safety_documents FOR DELETE USING (true);

CREATE POLICY "Authenticated users can view training_records" ON public.training_records FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create training_records" ON public.training_records FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update training_records" ON public.training_records FOR UPDATE USING (true);
CREATE POLICY "Authenticated users can delete training_records" ON public.training_records FOR DELETE USING (true);

CREATE POLICY "Authenticated users can view audit_logs" ON public.audit_logs FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create audit_logs" ON public.audit_logs FOR INSERT WITH CHECK (true);

-- Create updated_at triggers for new tables
CREATE TRIGGER update_attendance_updated_at BEFORE UPDATE ON public.attendance FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_timesheets_updated_at BEFORE UPDATE ON public.timesheets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_worker_documents_updated_at BEFORE UPDATE ON public.worker_documents FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_sites_updated_at BEFORE UPDATE ON public.sites FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_work_orders_updated_at BEFORE UPDATE ON public.work_orders FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_warehouses_updated_at BEFORE UPDATE ON public.warehouses FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_payroll_records_updated_at BEFORE UPDATE ON public.payroll_records FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_invoices_updated_at BEFORE UPDATE ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_incidents_updated_at BEFORE UPDATE ON public.incidents FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_safety_inspections_updated_at BEFORE UPDATE ON public.safety_inspections FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_safety_documents_updated_at BEFORE UPDATE ON public.safety_documents FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_training_records_updated_at BEFORE UPDATE ON public.training_records FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default expense categories
INSERT INTO public.expense_categories (name, description) VALUES
  ('Materials', 'Construction materials and supplies'),
  ('Labor', 'Worker wages and labor costs'),
  ('Equipment', 'Equipment rental and purchase'),
  ('Transportation', 'Fuel and vehicle expenses'),
  ('Utilities', 'Electricity, water, and other utilities'),
  ('Administrative', 'Office and administrative expenses'),
  ('Safety', 'Safety equipment and training'),
  ('Other', 'Miscellaneous expenses');
