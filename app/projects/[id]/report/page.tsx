import { createClient } from '@/utils/supabase/server';
import { notFound } from 'next/navigation';
import ReportView from '@/components/ReportView';

export default async function ProjectReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const { id } = await params;
  const { mode } = await searchParams;
  const supabase = await createClient();

  const { data: project } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .single();

  if (!project) {
    notFound();
  }

  const { data: mediaItems } = await supabase
    .from('media')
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

  const initialMode =
    mode === 'client' || mode === 'internal' || mode === 'quote'
      ? (mode as 'quote' | 'client' | 'internal')
      : 'quote';

  return (
    <ReportView
      project={project}
      mediaItems={mediaItems || []}
      company={company}
      analysis={analysis}
      initialMode={initialMode}
    />
  );
}