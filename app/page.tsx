import { WorkspaceLayout } from '@/components/WorkspaceLayout';
import { HomeView } from '@/components/HomeView';

export default function Page() {
  return (
    <WorkspaceLayout>
      <HomeView />
    </WorkspaceLayout>
  );
}
