import { createClient } from '@/utils/supabase/server';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import ReportView from '@/components/ReportView';

export const dynamic = 'force-dynamic';

export default async function ProjectReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: project } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .single();

  if (!project) {
    notFound();
  }

  const { data: company } = await supabase
    .from('company_settings')
    .select('*')
    .eq('id', 'default')
    .maybeSingle();

  const { data: analysisRecord } = await supabase
    .from('project_analyses')
    .select('*')
    .eq('project_id', id)
    .maybeSingle();

  // Récupération de tous les avenants du chantier
  const { data: changeOrders } = await supabase
    .from('project_change_orders')
    .select('*')
    .eq('project_id', id)
    .order('order_number', { ascending: true });

  // Support both analysis_json column and direct fields
  const analysisData = analysisRecord?.analysis_json || analysisRecord || {};

  return (
    <div className="min-h-screen bg-[#020105] text-white p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Navigation retour */}
        <div className="flex items-center justify-between">
          <Link
            href={`/projects/${id}`}
            className="inline-flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-sm font-semibold py-1.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10"
          >
            <ArrowLeft className="w-4 h-4 text-fuchsia-400" />
            <span>Retour au chantier</span>
          </Link>
          <span className="text-xs text-zinc-500 font-mono">
            ID: {id.slice(0, 8)}
          </span>
        </div>

        {/* Moteur interactif de devis et synthèse */}
        <ReportView
          project={project}
          analysis={analysisData}
          companySettings={company || undefined}
          changeOrders={changeOrders || []}
        />
      </div>
    </div>
  );
}