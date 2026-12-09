
import ResourcePage from '../components/layout/common/ResourcePage';

const JobsPage = () => (
  <ResourcePage
    title="Job Opportunities"
    description="Explore employment opportunities in your community."
    endpoint="/api/jobs"
  />
);

export default JobsPage;
