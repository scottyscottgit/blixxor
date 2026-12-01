import { createClient } from '@/utils/supabase/server';
import { notFound } from 'next/navigation';
import ReportView from '@/components/ReportView';

export const dynamic = 'force-dynamic';

export default async function ProjectReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ type?: string; mode?: string }>;
}) {
  const { id } = await params;
  const { type, mode } = await searchParams;
  const initialType = (type || mode || 'internal') as 'internal' | 'visit' | 'quote';

  const supabase = await createClient();

  const { data: project } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .single();

  if (!project) {
    notFound();
  }

  const { data: notes } = await supabase
    .from('notes')
    .select('*')
    .eq('project_id', id)
    .order('created_at', { ascending: true });

  const { data: company } = await supabase
    .from('company_settings')
    .select('*')
    .eq('id', 'default')
    .maybeSingle();

  const { data: analysis } = await supabase
    .from('project_analyses')
    .select('*')
    .eq('project_id', id)
    .maybeSingle();

  return (
    <ReportView
      project={project}
      notes={notes || []}
      company={company}
      analysis={analysis}
      initialDocType={initialType}
    />
  );
}